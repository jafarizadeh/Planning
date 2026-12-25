// Two isolated browser profiles. All installation requests are answered in memory.
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer');
const assert = require('node:assert/strict');
const url = process.env.PLANNING_TEST_URL || 'http://127.0.0.1:60965/';
const endpoint = new URL('/api/installations', url).href;
const standalone = () => Object.defineProperty(navigator, 'standalone', {value: true});

async function checkBadge(page, count) {
  await page.waitForFunction(n => {
    const value = document.querySelector('#install-count')?.textContent.trim();
    return value === String(n) || value === new Intl.NumberFormat(document.documentElement.lang).format(n);
  }, {timeout: 5000}, count);
  assert.ok(await page.evaluate(async () => {
    await document.fonts.ready;
    const badge = document.querySelector('.ph-brand + #install-badge');
    const box = badge.getBoundingClientRect();
    const today = document.getElementById('go-today').getBoundingClientRect();
    return badge.contains(document.getElementById('install-count')) && box.width >= 44 && box.height >= 44 &&
      box.left >= 0 && box.right <= innerWidth &&
      (box.right <= today.left || box.left >= today.right || box.bottom <= today.top) &&
      document.documentElement.scrollWidth <= innerWidth;
  }), 'Installation badge must fit beside Planning and leave Today accessible at 320px');
}

async function checkProfile(browser, startsInstalled) {
  const context = await browser.createBrowserContext();
  try {
    const page = await context.newPage();
    const posts = [], errors = [];
    let reads = 0, failRequests = false;
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewport({width: 320, height: 700, isMobile: true, hasTouch: true});
    await page.setBypassServiceWorker(true);
    await page.setRequestInterception(true);
    page.on('request', request => {
      const target = new URL(request.url());
      if (target.pathname.startsWith('/_vercel/insights/')) return request.abort();
      if (!target.pathname.startsWith('/api/')) return request.continue();
      const method = request.method();
      if (target.href !== endpoint || !['GET', 'POST'].includes(method)) {
        errors.push('Unexpected API request: ' + method + ' ' + target.href);
        return request.abort();
      }
      if (method === 'POST') posts.push(request.postData());
      else reads++;
      if (failRequests) return request.abort('internetdisconnected');
      return request.respond({status: 200, contentType: 'application/json',
        headers: {'cache-control': 'no-store'}, body: JSON.stringify({count: method === 'POST' ? 8 : 7})});
    });
    const ready = () => page.waitForFunction(() => document.documentElement.dataset.archiveReady === 'true');
    if (startsInstalled) await page.evaluateOnNewDocument(standalone);
    await page.goto(url, {waitUntil: 'networkidle0'});
    await ready();
    if (!startsInstalled) {
      await checkBadge(page, 7);
      assert.ok(reads > 0);
      assert.equal(await page.$eval('#install-stale', el => el.hidden), true);
      await page.click('#install-badge');
      assert.ok(await page.$eval('#install-info', el => !el.hidden && !!el.textContent.trim()));
      await page.click('#install-badge');
      assert.ok(await page.$eval('#install-info', el => el.hidden));
      await page.click('#go-today');
      await page.click('.quick-preset-work');
      await page.click('.quick-close');
      await page.click('#nav-history');
      await page.click('#nav-settings');
      await page.select('#language-select', 'fa');
      await page.click('#nav-home');
      assert.equal(await page.$eval('html', root => root.dir), 'rtl');
      assert.equal(await page.$$eval('.ph-date .ph-working', items => items.length), 2);
      await checkBadge(page, 7);
      assert.equal(posts.length, 0, 'Opening the site, editing shifts and navigating must not count');
      await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
      await page.evaluateOnNewDocument(standalone);
    }
    await checkBadge(page, 8);
    assert.equal(posts.length, 1);
    const payload = JSON.parse(posts[0]);
    assert.deepEqual(Object.keys(payload), ['id'], 'Do not include user, device or payroll details');
    assert.match(payload.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

    // Keep the app shell online while the optional count endpoint is unreachable.
    failRequests = startsInstalled;
    await page.reload({waitUntil: 'networkidle0'});
    await ready();
    assert.equal(await page.evaluate(() => navigator.standalone), true);
    if (failRequests) {
      await checkBadge(page, 8);
      await page.waitForSelector('#install-stale', {visible: true, timeout: 5000});
      await page.click('#go-today');
      await page.click('.quick-preset-work');
      await page.click('.quick-close');
      assert.equal(await page.$eval('#month-days', el => el.textContent), '1');
    }
    assert.equal(await page.$$eval('.ph-date .ph-working', items => items.length), 2);
    assert.equal(posts.length, 1, 'Standalone relaunch must not register the same installation twice');
    assert.deepEqual(errors, []);
    return payload.id;
  } finally { await context.close(); }
}

(async () => {
  const browser = await puppeteer.launch({executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
    headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage']});
  try {
    const installed = await checkProfile(browser, false);
    const standaloneId = await checkProfile(browser, true);
    assert.notEqual(installed, standaloneId, 'Independent installations need distinct random IDs');
    console.log('PASS installation count, one UUID per profile, standalone reload, unavailable API, shift edits and RTL layout.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
