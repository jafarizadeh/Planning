// Isolated browser profile with a synthetic month of 20 shifts.
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer');
const assert = require('node:assert/strict');
const url = process.env.PLANNING_TEST_URL || 'http://127.0.0.1:60965/';
const key = 'planning-palette-v1';
const radios = '#palette-options input[name="palette"]';
const expected = [
  ['ocean', '0d1b2a-1b263b-415a77-778da9-e0e1dd'],
  ['terracotta', '250202-f8f5ef-fd5304-d8cfc3-82746b'],
  ['cinema', 'bf2c1e-fbcb32-1f1d1e-f5ecd7-672e1b'],
  ['olive', '000000-7a8450-570f17-f58f29-eef1bd'],
  ['soleil', '003049-d62828-f77f00-fcbf49-eae2b7']
];

(async () => {
  const browser = await puppeteer.launch({executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
    headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage']});
  try {
    const page = await browser.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setViewport({width: 1024, height: 900});
    await page.evaluateOnNewDocument(() => {
      if (!location.protocol.startsWith('http') || sessionStorage.getItem('palette-seeded')) return;
      sessionStorage.setItem('palette-seeded', '1');
      const now = new Date();
      const month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
      const records = {};
      for (let d = 1; d <= 10; d++) records[month + '-' + String(d).padStart(2, '0')] = {morning: 'work', evening: 'work'};
      const policy = {payMode: 'shift', paymentMode: 'split', shiftRate: 40, payslipCap: 711};
      localStorage.setItem('shift-planner-archive-v2', JSON.stringify({schemaVersion: 5, savedAt: Date.now() - 1000,
        records, settings: {language: 'fr', theme: 'light', ...policy}, monthlyPolicies: {[month]: policy}, audit: []}));
    });
    const ready = () => page.waitForFunction(() => document.documentElement.dataset.archiveReady === 'true');
    const archive = () => page.evaluate(async () => {
      const db = await import('./archive-db.mjs');
      await db.waitForArchiveWrites();
      return {local: localStorage.getItem('shift-planner-archive-v2'), db: await db.loadArchiveFromDb()};
    });
    const amounts = () => page.evaluate(() => ['salary-total', 'payslip-amount', 'envelope-amount']
      .map(id => document.getElementById(id).textContent.replace(/\s/g, '')));
    const selection = () => page.$eval(radios + ':checked', input => [input.value, document.documentElement.dataset.palette]);
    const choose = async value => {
      const label = await page.$eval(radios + '[value="' + value + '"]', input => {
        const el = input.labels[0];
        el.scrollIntoView({block: 'center', behavior: 'instant'});
        const r = el.getBoundingClientRect();
        return {x: r.left + r.width / 2, y: r.top + r.height / 2, fits: r.left >= 0 && r.right <= innerWidth};
      });
      assert.ok(label.fits, value + ' label outside viewport');
      await page.mouse.click(label.x, label.y);
      assert.deepEqual(await selection(), [value, value]);
    };
    await page.goto(url, {waitUntil: 'networkidle0'});
    await ready();
    assert.deepEqual(await selection(), ['ocean', 'ocean']);
    assert.deepEqual(await amounts(), ['800,00€', '711,00€', '89,00€']);
    const controls = 'input[name="palette"], input[name="theme"]';
    assert.equal(await page.$$eval(controls, nodes => nodes.length === 7 &&
      nodes.every(node => !node.getClientRects().length)), true, 'Appearance controls hidden on the calendar');
    await page.click('#nav-settings');
    assert.equal(await page.$$eval(controls, nodes => {
      const firstCard = document.querySelector('#settings-view .settings-card');
      return nodes.every(node => firstCard.contains(node) && node.getClientRects().length) &&
        firstCard.querySelector('input').name === 'palette';
    }), true, 'Palettes and appearance belong at the top of settings');
    const swatches = await page.$$eval(radios, inputs => inputs.map(input => {
      const colors = [...input.labels[0].querySelectorAll('.palette-swatch span')].map(span => {
        const rgb = getComputedStyle(span).backgroundColor.match(/\d+/g);
        return rgb.map(v => Number(v).toString(16).padStart(2, '0')).join('');
      });
      return [input.value, colors.join('-')];
    }));
    assert.deepEqual(swatches, expected);

    for (const mode of ['light', 'dark']) {
      if (mode === 'dark') {
        await page.setViewport({width: 320, height: 700});
        await page.select('#language-select', 'fa');
        const dark = '.appearance-option:has(input[value="dark"])';
        await page.$eval(dark, el => el.scrollIntoView({block: 'center', behavior: 'instant'}));
        await page.click(dark);
        assert.deepEqual(await selection(), ['soleil', 'soleil']);
        assert.equal(await page.$eval('html', root => root.dir), 'rtl');
      }
      const before = await archive(), styles = new Set();
      for (const [value] of expected) {
        await choose(value);
        const result = await page.evaluate(async key => {
          const body = document.body, hero = document.querySelector('.ph-scene');
          await Promise.all([...body.getAnimations(), ...hero.getAnimations()]
            .filter(a => a instanceof CSSTransition).map(a => a.finished));
          // Compare CSS colors by their rendered sRGB bytes, regardless of syntax.
          const ctx = document.createElement('canvas').getContext('2d');
          const pixel = color => {
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, 1, 1);
            return [...ctx.getImageData(0, 0, 1, 1).data].join(',');
          };
          const meta = document.querySelector('meta[name="theme-color"]').content;
          return {mode: document.documentElement.dataset.theme, saved: localStorage.getItem(key),
            body: pixel(getComputedStyle(body).backgroundColor), hero: getComputedStyle(hero).background,
            meta: CSS.supports('color', meta) ? pixel(meta) : null};
        }, key);
        assert.equal(result.mode, mode);
        assert.equal(result.meta, result.body);
        if (value !== 'ocean' || mode === 'dark') assert.equal(result.saved, value);
        styles.add(result.body + result.hero);
      }
      assert.equal(styles.size, 5, 'Each palette must change the rendered app');
      assert.deepEqual(await archive(), before, 'Palette changes must not rewrite either archive');
    }

    const records = JSON.parse((await archive()).local).records;
    await page.reload({waitUntil: 'networkidle0'});
    await ready();
    assert.deepEqual(await selection(), ['soleil', 'soleil']);
    assert.equal(await page.$eval('html', root => root.dataset.theme), 'dark');
    assert.deepEqual(JSON.parse((await archive()).local).records, records);
    await page.select('#language-select', 'fr');
    assert.deepEqual(await amounts(), ['800,00€', '711,00€', '89,00€']);
    const second = await browser.newPage();
    await second.goto(url, {waitUntil: 'networkidle0'});
    await second.evaluate(() => document.querySelector('input[name="palette"][value="cinema"]').click());
    await page.waitForFunction(() => document.documentElement.dataset.palette === 'cinema');
    assert.deepEqual(await selection(), ['cinema', 'cinema']);
    await second.close();
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.setOfflineMode(true);
    await page.reload({waitUntil: 'domcontentloaded'});
    await ready();
    assert.deepEqual(await selection(), ['cinema', 'cinema']);
    assert.deepEqual(await amounts(), ['800,00€', '711,00€', '89,00€']);
    await page.click('#nav-settings');
    await choose('olive');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), key), 'olive');
    await page.setOfflineMode(false);
    await page.evaluate(key => localStorage.setItem(key, 'invalid'), key);
    await page.reload({waitUntil: 'networkidle0'});
    await ready();
    assert.deepEqual(await selection(), ['ocean', 'ocean']);
    await page.click('#nav-settings');
    await page.evaluate(key => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, value) {
        if (k === key) throw new DOMException('Storage unavailable', 'QuotaExceededError');
        return original.call(this, k, value);
      };
    }, key);
    await choose('terracotta');
    assert.equal(await page.$eval('#palette-note', note => !note.hidden && !!note.textContent), true);
    assert.deepEqual(await amounts(), ['800,00€', '711,00€', '89,00€']);
    assert.deepEqual(errors, []);
    console.log('Five palettes, exact colors, light/dark, RTL, persistence, live tab sync, offline, storage failure, invalid fallback and payroll isolation passed.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
