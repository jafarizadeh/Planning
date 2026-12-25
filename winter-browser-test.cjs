// Isolated synthetic-record regression for the optional winter presentation.
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer');
const assert = require('node:assert/strict');
const URL = process.env.PLANNING_TEST_URL || 'http://127.0.0.1:60965/';
const OUT = process.env.PLANNING_SCREENSHOTS || '/tmp';
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const KEY = 'planning-winter-theme-v1';

(async () => {
  const browser = await puppeteer.launch({executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage']});
  const results = [], errors = [], externalRequests = new Set();
  try {
    const page = await browser.newPage();
    await page.setViewport({width: 375, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (!request.url().startsWith(new globalThis.URL(URL).origin) && /^https?:/.test(request.url())) externalRequests.add(request.url()); });
    page.on('dialog', dialog => dialog.accept());
    await page.evaluateOnNewDocument(() => {
      const RealDate = Date, now = RealDate.parse('2026-11-15T11:00:00Z');
      window.Date = class extends RealDate { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } };
      if (!location.protocol.startsWith('http') || sessionStorage.getItem('winter-fixture')) return;
      sessionStorage.setItem('winter-fixture', 'yes');
      const records = {'2026-10-05': {morning: 'work', timings: {morning: {start: '09:15', end: '12:45', nextDay: false}}}};
      for (let day = 1; day <= 10; day++) records['2026-11-' + String(day).padStart(2, '0')] = {morning: 'work', evening: 'work'};
      const policy = {payMode: 'shift', paymentMode: 'split', shiftRate: 40, hourlyRate: 10, payslipCap: 711, useDefaultTimes: true, defaultTimes: {morning: {start: '10:00', end: '14:00'}, evening: {start: '18:00', end: '22:00'}}};
      localStorage.setItem('shift-planner-archive-v2', JSON.stringify({schemaVersion: 5, savedAt: now - 1000, records, settings: {language: 'fr', theme: 'light', weekStart: 1, ...policy}, monthlyPolicies: {'2026-10': {...policy, hourlyRate: 11}, '2026-11': policy}, audit: []}));
    });
    const ready = async () => { await page.waitForFunction(() => document.documentElement.dataset.archiveReady === 'true' && document.documentElement.dataset.winter); await pause(200); };
    const tap = async selector => { await page.$eval(selector, el => el.scrollIntoView({block: 'center'})); await page.click(selector); };
    const visible = selector => page.$eval(selector, el => !!el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
    const sleighOpen = () => page.$eval('#winter-scene', el => el.getAttribute('aria-pressed') === 'true');
    const showSleigh = async () => {
      if (!await sleighOpen()) await tap('#winter-scene');
      assert.ok(await sleighOpen());
      await page.waitForFunction(() => {
        const image = document.querySelector('.winter-sleigh');
        return image.getAttribute('src') === './winter-santa.gif' && image.complete;
      });
      assert.ok(await visible('.winter-sleigh'));
      assert.ok(await page.$eval('.winter-sleigh', el => el.naturalWidth === 480 && el.naturalHeight === 160));
    };
    const snapshot = () => page.evaluate(async () => {
      const keys = ['shift-planner-records-v1', 'shift-planner-settings-v1', 'shift-planner-archive-v2', 'shift-planner-archive-fallback-v2'];
      const local = Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)]));
      const idb = await new Promise((resolve, reject) => {
        const request = indexedDB.open('shift-planner-history-v2');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result, transaction = db.transaction('archive', 'readonly'), get = transaction.objectStore('archive').get('latest');
          get.onsuccess = () => { resolve(get.result); db.close(); };
          get.onerror = () => { reject(get.error); db.close(); };
        };
      });
      return {local, idb};
    });
    await page.goto(URL, {waitUntil: 'networkidle0'});
    await ready();
    assert.ok(await visible('.ph-panorama #winter-snow'));
    assert.ok(await visible('#winter-scene'));
    assert.equal(await sleighOpen(), false);
    assert.equal(await page.$eval('#salary-total', el => el.textContent.replace(/\s/g, '')), '800,00€');
    assert.equal(await page.$eval('#envelope-amount', el => el.textContent.replace(/\s/g, '')), '89,00€');
    const before = await snapshot();
    await page.evaluate(() => {
      window.winterWrites = [];
      for (const method of ['setItem', 'removeItem', 'clear']) {
        const original = Storage.prototype[method];
        Storage.prototype[method] = function(...args) { window.winterWrites.push({kind: 'storage', method, key: args[0]}); return original.apply(this, args); };
      }
      for (const method of ['put', 'add', 'delete', 'clear']) {
        const original = IDBObjectStore.prototype[method];
        IDBObjectStore.prototype[method] = function(...args) { window.winterWrites.push({kind: 'idb', method, store: this.name}); return original.apply(this, args); };
      }
    });
    await showSleigh();
    assert.equal(await visible('#envelope-amount'), false);
    await tap('#envelope-card');
    assert.equal(await page.$eval('#envelope-card', el => el.getAttribute('aria-expanded')), 'true');
    await pause(450);
    assert.ok(await visible('#envelope-amount'));
    await page.screenshot({path: OUT + '/planning-winter-light.png', fullPage: true});
    await tap('#envelope-card');
    assert.equal(await page.$eval('#envelope-card', el => el.getAttribute('aria-expanded')), 'false');
    assert.equal(await visible('#envelope-amount'), false);
    await tap('#nav-settings');
    assert.equal(await page.$eval('.winter-sleigh', el => el.getAttribute('src')), './winter-sleigh.svg');
    await tap('#winter-toggle');
    assert.equal(await page.$eval('html', el => el.dataset.winter), 'off');
    await tap('#nav-home');
    assert.equal(await visible('#winter-snow'), false);
    assert.equal(await visible('#winter-scene'), false);
    await tap('#nav-settings'); await tap('#winter-toggle');
    assert.equal(await page.$eval('#winter-toggle', el => el.getAttribute('aria-checked')), 'true');
    await tap('#nav-home');
    assert.ok(await visible('#winter-snow'));
    assert.ok(await visible('#winter-scene'));
    await tap('#next-month');
    assert.equal(await page.$eval('#envelope-card', el => el.getAttribute('aria-disabled')), 'true');
    await tap('#envelope-card');
    assert.equal(await page.$eval('#envelope-card', el => el.getAttribute('aria-expanded')), 'false');
    await tap('#previous-month');
    assert.deepEqual(await snapshot(), before, 'Decoration, envelope and month navigation must preserve every existing raw storage value and IndexedDB payload');
    const writes = await page.evaluate(() => window.winterWrites);
    assert.deepEqual(writes, [{kind: 'storage', method: 'setItem', key: KEY}, {kind: 'storage', method: 'setItem', key: KEY}]);
    results.push('Exact payroll localStorage and IndexedDB preserved; only cosmetic preference written');
    results.push('Sleigh and envelope controls, unchanged surplus and locked month behavior');

    await tap('#nav-settings'); await tap('#winter-toggle');
    await page.reload({waitUntil: 'networkidle0'}); await ready();
    assert.equal(await page.$eval('html', el => el.dataset.winter), 'off');
    assert.equal(await visible('#winter-scene'), false);
    await tap('#nav-settings'); await tap('#winter-toggle');
    results.push('Winter preference survives reload; original appearance restored when off');

    // App-language selection remains the existing, independent control.
    await page.select('#language-select', 'fa');
    await tap('.appearance-option:has(input[value="dark"])');
    assert.equal(await page.$eval('#winter-title', el => el.textContent), 'حال‌وهوای زمستانی');
    await page.screenshot({path: OUT + '/planning-winter-settings.png', fullPage: true});
    await tap('#nav-home'); await tap('#envelope-card'); await pause(450);
    assert.equal(await page.$eval('html', el => el.dir), 'rtl');
    await page.screenshot({path: OUT + '/planning-winter-dark-rtl.png', fullPage: true});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    for (const selector of ['#previous-month', '#next-month', '#calendar-grid [data-date="2026-11-15"]']) {
      await page.$eval(selector, el => el.scrollIntoView({block: 'center'}));
      assert.equal(await page.$eval(selector, el => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }), true, selector + ' must receive pointer input');
    }
    results.push('375px light/LTR and dark/RTL screenshots; no overflow or blocked calendar hit targets');

    await tap('#nav-settings');
    await tap('.pay-mode-option:has(input[name="payment-mode"][value="single"])');
    await tap('#nav-home');
    assert.equal(await visible('#envelope-card'), false);
    assert.equal(await visible('.finance-grid'), false);
    results.push('Single-payment mode still hides the entire pay breakdown');
    await tap('#nav-settings');
    await tap('.pay-mode-option:has(input[name="payment-mode"][value="split"])');
    await tap('.pay-mode-option:has(input[name="pay-mode"][value="hourly"])');
    await tap('#nav-home');
    await tap('#calendar-grid [data-date="2026-11-01"]');
    await tap('#sheet-root [data-time-section="morning"] .time-value-button');
    assert.ok(await page.$('.time-picker-sheet'));
    assert.equal(await page.$eval('.time-apply', el => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }), true);
    await tap('.time-picker-close');
    await tap('.quick-close');
    results.push('Shift editor and time picker stay interactive through the snow layer');

    await showSleigh();
    await page.emulateMediaFeatures([{name: 'prefers-reduced-motion', value: 'reduce'}]);
    await page.waitForFunction(() => document.querySelector('.winter-sleigh').getAttribute('src') === './winter-sleigh.svg');
    assert.equal(await visible('#winter-snow'), false);
    assert.equal(await page.$eval('.winter-sleigh', el => getComputedStyle(el).animationName), 'none');
    await page.emulateMediaFeatures([{name: 'prefers-reduced-motion', value: 'no-preference'}]);
    await page.waitForFunction(() => document.querySelector('.winter-sleigh').getAttribute('src') === './winter-santa.gif');
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', {configurable: true, value: true}); document.dispatchEvent(new Event('visibilitychange')); });
    assert.equal(await page.$eval('.winter-flake', el => getComputedStyle(el).animationPlayState), 'paused');
    assert.equal(await page.$eval('.winter-sleigh', el => el.getAttribute('src')), './winter-sleigh.svg');
    await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
    results.push('Reduced-motion stops snow and sleigh; hidden-page handler pauses animation');

    await page.evaluate(async () => { const registration = await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, {once: true})); });
    const cacheCheck = await page.evaluate(async () => Promise.all(['winter-theme.css', 'winter-theme.mjs', 'winter-sleigh.svg', 'winter-pines.svg', 'winter-santa.gif'].map(async file => !!await caches.match(new globalThis.URL(file, location.href)))));
    assert.ok(cacheCheck.every(Boolean));
    const offlineBefore = await snapshot();
    await page.setOfflineMode(true); await page.reload({waitUntil: 'networkidle0'}); await ready();
    assert.equal(await page.$eval('html', el => el.dataset.winter), 'on');
    assert.ok(await visible('#winter-snow'));
    await showSleigh();
    assert.deepEqual(JSON.parse((await snapshot()).local['shift-planner-archive-v2']).records, JSON.parse(offlineBefore.local['shift-planner-archive-v2']).records);
    results.push('All winter assets cached; offline reload retains decoration and work records');
    assert.deepEqual(errors, []); assert.deepEqual([...externalRequests], []);
    console.log(JSON.stringify({passed: true, results, errors, externalRequests: [...externalRequests]}, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
