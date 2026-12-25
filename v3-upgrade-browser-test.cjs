// PLANNING_BASE_DIR must point to the deployed app/personal build (publish/).
// Run node prepare_publish.mjs in this checkout first. Both versions use one origin.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const puppeteer = require(process.env.PUPPETEER_MODULE || "puppeteer");

assert.ok(process.env.PLANNING_BASE_DIR, "Set PLANNING_BASE_DIR to the v2 publish directory");
const base = path.resolve(process.env.PLANNING_BASE_DIR);
const next = path.join(__dirname, "publish");
const revision = dir => JSON.parse(fs.readFileSync(path.join(dir, "version.json"), "utf8")).revision;
assert.notEqual(revision(base), revision(next), "Use two different PWA builds");
const types = {html:"text/html", css:"text/css", mjs:"text/javascript", js:"text/javascript",
  webmanifest:"application/manifest+json", json:"application/json", svg:"image/svg+xml",
  png:"image/png", gif:"image/gif", woff2:"font/woff2", woff:"font/woff", ttf:"font/ttf"};
let root = base;
const server = http.createServer((req, res) => {
  if (!root) return res.destroy(); // Also prevent the service worker from reaching the server offline.
  const name = new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
  if (name === "seed") return res.writeHead(200, {"Content-Type":"text/html"}).end("<title>Fixture</title>");
  if (!/^[\w-][\w.-]*$/.test(name)) return res.writeHead(404).end();
  const file = path.join(root, name);
  if (!fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, {"Content-Type":types[path.extname(name).slice(1)] || "application/octet-stream",
    "Cache-Control":"no-store"}).end(fs.readFileSync(file));
});

async function checkNewInstall(browser, url) {
  const context = await browser.createBrowserContext();
  try {
    const page = await context.newPage();
    await page.setViewport({width:320,height:640,isMobile:true,hasTouch:true});
    await page.goto(url, {waitUntil:"networkidle0"});
    await page.waitForFunction(() => document.documentElement.dataset.archiveReady === "true");
    assert.deepEqual(await page.evaluate(() => {
      const root=document.documentElement;
      return [root.dataset.theme,root.dataset.palette,document.getElementById("month-days").textContent,
        document.querySelectorAll(".ph-date .ph-working").length,
        document.getElementById("envelope-card").getAttribute("aria-disabled")];
    }),["dark","ocean","0",0,"true"],"No example data should ship to a new device");
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.fonts.check("800 24px Manrope")));
    await page.click("#go-today");
    await page.click(".quick-preset-work");
    assert.deepEqual(await page.evaluate(() => ["shift-day-pay","shift-month-pay","salary-total"].map(
      id=>document.getElementById(id).textContent.replace(/\s/g,""))),["80,00€","80,00€","80,00€"]);
    await page.click(".quick-close");
    await page.reload({waitUntil:"networkidle0"});
    assert.equal(await page.$$eval(".ph-date .ph-working", x=>x.length),2);
    assert.equal(await page.$eval("#month-days", x=>x.textContent),"1");
  } finally { await context.close(); }
}

async function run(browser, url) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  await page.setViewport({width:390, height:844, isMobile:true, hasTouch:true});
  await page.evaluateOnNewDocument(() => {
    const RealDate = Date, now = new RealDate(2026, 11, 25, 12).getTime();
    window.Date = class extends RealDate {
      constructor(...args) { super(...(args.length ? args : [now])); }
      static now() { return now; }
    };
  });
  // Seed once, outside either application. No reload can silently recreate lost records.
  await page.goto(url + "seed");
  await page.evaluate(() => {
    const records = {
      "2026-11-18": {morning:"work", evening:"work", timings:{evening:{start:"19:30",end:"00:15",nextDay:true}}},
      "2026-12-18": {morning:"work", evening:"off"}, "2026-12-25": {morning:"off", evening:"off"}
    };
    for (let d=1; d<=17; d++) records["2026-12-" + String(d).padStart(2,"0")] = {morning:"work", evening:"work"};
    const policy = {payMode:"shift", paymentMode:"split", shiftRate:40, hourlyRate:12.75, payslipCap:711,
      useDefaultTimes:true, defaultTimes:{morning:{start:"09:30",end:"13:00"},evening:{start:"18:00",end:"22:00"}}};
    localStorage.setItem("shift-planner-archive-v2", JSON.stringify({schemaVersion:5, savedAt:Date.now()-1000, records,
      settings:{...policy, language:"fr", theme:"dark", weekStart:1, morningName:"Ancien matin", eveningName:"Ancien soir"},
      monthlyPolicies:{"2026-11":{...policy,shiftRate:52.75,payslipCap:94}, "2026-12":policy},
      audit:[{id:"fixture",at:"2026-11-18T12:00:00Z",type:"shift",period:"2026-11",detail:"evening"}]}));
    localStorage.setItem("planning-winter-theme-v1", "off");
  });
  const ready = () => page.waitForFunction(() => document.documentElement.dataset.archiveReady === "true");
  const snapshot = () => page.evaluate(async () => {
    const db = await import("./archive-db.mjs");
    await db.waitForArchiveWrites();
    // savedAt is updated on every startup, including in the baseline build.
    const payload = ({savedAt, ...rest}) => rest;
    const read = key => JSON.parse(localStorage.getItem(key));
    return {archive:payload(read("shift-planner-archive-v2")), db:payload(await db.loadArchiveFromDb()),
      records:read("shift-planner-records-v1"), settings:read("shift-planner-settings-v1"),
      winter:localStorage.getItem("planning-winter-theme-v1")};
  });
  const pay = () => page.evaluate(() => ["month-days","salary-total","payslip-amount","envelope-amount"]
    .map(id => document.getElementById(id).textContent.replace(/\s/g,"")));
  const visible = selector => page.$eval(selector, el => !!el.getClientRects().length);
  await page.goto(url, {waitUntil:"networkidle0"});
  await ready();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  assert.equal(await page.$("#nav-history"), null, "Start with the pre-redesign app");
  const before = await snapshot();
  assert.deepEqual(before.db, before.archive);
  assert.equal(before.archive.audit[0].id, "fixture");
  assert.equal(before.archive.records["2026-11-18"].timings.evening.nextDay, true);
  const december = await pay();
  assert.deepEqual(december, ["17,5","1400,00€","711,00€","689,00€"]);

  // Accept the real waiting worker from the old UI. No cache or storage reset.
  root = next;
  await page.evaluate(async () => { const reg = await navigator.serviceWorker.ready; await reg.update(); });
  await page.waitForSelector("#pwa-update-banner", {visible:true, timeout:15000});
  await Promise.all([page.waitForNavigation({waitUntil:"networkidle0",timeout:20000}), page.click("#pwa-update-now")]);
  await ready();
  assert.equal(await visible("#nav-history"), true);
  assert.deepEqual(await snapshot(), before, "Upgrade changed stored user data");
  assert.deepEqual(await pay(), december);
  assert.equal(await visible("#palette-options"), false);
  await page.click("#payslip-card");
  assert.ok(await visible("#payslip-details"));
  assert.equal(await page.$eval("#payslip-cap", n => n.textContent.replace(/\s/g,"")), "711,00€");
  assert.equal(await page.$eval("#payslip-meter", n => n.getAttribute("aria-valuenow")), "100");
  await page.click("#payslip-card");
  assert.equal(await visible("#payslip-details"),false);
  await page.click("#envelope-card");
  assert.equal(await page.$eval("#envelope-card", n => n.getAttribute("aria-expanded")), "true");
  await page.click("#nav-settings");
  assert.equal(await visible("#palette-options"), true);
  assert.equal(await page.$$eval("#palette-options input", nodes => nodes.length), 5);
  assert.equal(await page.$eval("html", el => el.dataset.theme), "dark");
  await page.click("#nav-history");
  assert.equal(await visible("#history-months"), true);
  await page.click('#history-months [data-period="2026-11"]');
  assert.equal(await visible("#calendar-grid"), true);
  assert.equal(await visible("#envelope-amount"),false);
  assert.deepEqual(await pay(), ["1","105,50€","94,00€","11,50€"]);
  await page.click("#go-today");
  await page.waitForSelector(".quick-sheet", {visible:true});
  assert.deepEqual(await pay(), december);
  assert.equal(await page.$eval("#shift-month-pay", n => n.textContent.replace(/\s/g,"")),december[1]);
  assert.equal(await page.$eval("#shift-day-pay", n => n.textContent.replace(/\s/g,"")),"0,00€");
  assert.deepEqual(await snapshot(), before, "Navigation wrote user data");

  await checkNewInstall(browser,url);
  root = null;
  await page.setOfflineMode(true);
  await page.reload({waitUntil:"domcontentloaded"});
  await ready();
  assert.equal(await visible("#nav-history"), true, "Offline reload returned the old app shell");
  assert.deepEqual(await pay(), december);
  assert.deepEqual(await snapshot(), before, "Offline restart changed user data");
  assert.deepEqual(errors, []);
  console.log("PASS: real v2 to v3 update, both archives, records, settings, policies, audit, pay, envelope, navigation and offline restart.");
}

(async () => {
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
  const browser = await puppeteer.launch({executablePath:process.env.CHROME_PATH || "/usr/bin/google-chrome",
    headless:true, args:["--no-sandbox","--disable-dev-shm-usage"]});
  try { await run(browser, "http://127.0.0.1:" + server.address().port + "/"); }
  finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;}).finally(() => server.close());
