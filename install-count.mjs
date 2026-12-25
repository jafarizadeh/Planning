// Device-only state, independent of the work archive and all backups.
const receiptKey = "planning-install-receipt-v1";
const totalKey = "planning-install-total-v1";
const acknowledged = "registered";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function save(key, value) {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}

export function setupInstallCount(render) {
  const standalone = window.matchMedia("(display-mode: standalone)");
  let installed = navigator.standalone === true || standalone.matches;
  const saved = read(totalKey);
  let count = saved && /^\d+$/.test(saved) && Number.isSafeInteger(+saved) ? +saved : null;
  let stale = true;
  let inFlight = false, queued = false, lastAttempt = 0;
  let retry;
  const refreshLabel = () => render(count, stale);
  const markStale = () => { stale = true; refreshLabel(); };

  function pendingReceipt() {
    if (navigator.globalPrivacyControl) return null;
    const value = read(receiptKey);
    if (value === acknowledged) return null;
    if (value && uuid.test(value)) return value;
    if (!installed || !window.crypto?.randomUUID) return null;
    const id = crypto.randomUUID();
    // Never submit an ID that cannot survive a reload or a lost response.
    return save(receiptKey, id) && read(receiptKey) === id ? id : null;
  }

  async function sync() {
    const id = pendingReceipt();
    if (!navigator.onLine) { markStale(); return; }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch("/api/installations", {
        method:id ? "POST" : "GET",
        ...(id ? {headers:{"Content-Type":"application/json"}, body:JSON.stringify({id})} : {}),
        mode:"same-origin", cache:"no-store", referrerPolicy:"origin",
        signal:controller.signal
      });
      if (!response.ok) throw new Error("Counter unavailable");
      const data = await response.json();
      if (!Number.isSafeInteger(data.count) || data.count < (id ? 1 : 0)) throw new Error("Invalid total");
      if (id && read(receiptKey) === id) save(receiptKey, acknowledged);
      // The CDN can briefly return a pre-registration count to another tab.
      count = Math.max(count ?? 0, data.count);
      save(totalKey, String(count));
      stale = false;
      refreshLabel();
    } finally { clearTimeout(timeout); }
  }

  async function refresh() {
    if (inFlight) { queued = true; return; }
    inFlight = true;
    lastAttempt = Date.now();
    clearTimeout(retry);
    try {
      if (navigator.locks?.request) await navigator.locks.request(receiptKey, sync);
      else await sync();
    } catch {
      markStale();
      if (navigator.onLine && !document.hidden) retry = setTimeout(refresh, 60000);
    } finally {
      inFlight = false;
      if (queued) { queued = false; void refresh(); }
    }
  }

  function onInstall() {
    installed = true;
    void refresh();
  }
  window.addEventListener("appinstalled", onInstall);
  standalone.addEventListener?.("change", event => { if (event.matches) onInstall(); });
  window.addEventListener("online", refresh);
  window.addEventListener("offline", markStale);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Date.now() - lastAttempt >= 60000) void refresh();
  });
  document.getElementById("install-badge").addEventListener("click", () => {
    if (stale || Date.now() - lastAttempt >= 30000) void refresh();
  });
  void refresh();
  return refreshLabel;
}
