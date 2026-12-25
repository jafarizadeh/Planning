// Seasonal decoration only. No imports from, or writes to, the planning archive.
const PREFERENCE_KEY = "planning-winter-theme-v1";
const root = document.documentElement;
const control = document.getElementById("winter-toggle");
const panel = document.getElementById("winter-controls");
const snow = document.getElementById("winter-snow");
const scene = document.getElementById("winter-scene");
const santa = document.querySelector(".winter-sleigh");
const home = document.getElementById("home-view");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const messages = {
  fr: {title: "Ambiance d’hiver", detail: "Neige douce, sapins et cadeaux", quiet: "Décor fixe · animations réduites", temporary: "Ce choix n’a pas pu être enregistré. Il reste actif pour cette session."},
  en: {title: "Winter atmosphere", detail: "Gentle snow, pine trees and gifts", quiet: "Still decorations · reduced motion", temporary: "This choice could not be saved. It applies to this session."},
  fa: {title: "حال‌وهوای زمستانی", detail: "برف ملایم، درخت کاج و هدیه", quiet: "تزئینات ثابت · حرکت کمتر", temporary: "این انتخاب ذخیره نشد و فقط تا بستن برنامه اعمال می‌شود."},
  de: {title: "Winterstimmung", detail: "Sanfter Schnee, Tannen und Geschenke", quiet: "Statische Deko · weniger Bewegung", temporary: "Die Auswahl konnte nicht gespeichert werden. Sie gilt für diese Sitzung."},
  es: {title: "Ambiente de invierno", detail: "Nieve suave, abetos y regalos", quiet: "Adornos estáticos · menos movimiento", temporary: "No se pudo guardar la elección. Se aplica durante esta sesión."},
  zh: {title: "冬日氛围", detail: "轻柔飘雪、松树与礼物", quiet: "静态装饰 · 减少动态效果", temporary: "无法保存此选择，仅在本次使用期间生效。"},
  hi: {title: "सर्दियों का माहौल", detail: "हल्की बर्फ़, देवदार और उपहार", quiet: "स्थिर सजावट · कम गति", temporary: "यह विकल्प सहेजा नहीं जा सका। यह केवल इस सत्र के लिए लागू है।"},
  ur: {title: "سردیوں کا ماحول", detail: "ہلکی برف، صنوبر کے درخت اور تحفے", quiet: "ساکن سجاوٹ · کم حرکت", temporary: "یہ انتخاب محفوظ نہیں ہو سکا۔ یہ صرف اس نشست کے لیے ہے۔"}
};

let enabled = true;
let temporaryChoice = false;
try { enabled = localStorage.getItem(PREFERENCE_KEY) !== "off"; } catch { /* The decoration also works without storage. */ }

function translateControls() {
  const copy = messages[root.lang] || messages.fr;
  document.getElementById("winter-title").textContent = copy.title;
  document.getElementById("winter-detail").textContent = reducedMotion.matches ? copy.quiet : copy.detail;
  const status = document.getElementById("winter-storage-note");
  status.textContent = temporaryChoice ? copy.temporary : "";
  status.hidden = !temporaryChoice;
}

function syncMotion() {
  root.toggleAttribute("data-winter-paused", document.hidden);
  // GIF playback cannot be paused with CSS. Use the existing still illustration
  // when motion is reduced, the app is hidden, or its calendar is not visible.
  const animate = enabled && scene.getAttribute("aria-pressed") === "true" && !reducedMotion.matches && !document.hidden && !home.hidden;
  const source = animate ? "./winter-santa.gif" : "./winter-sleigh.svg";
  if (santa.getAttribute("src") !== source) santa.setAttribute("src", source);
}

function applyPreference() {
  root.dataset.winter = enabled ? "on" : "off";
  control.setAttribute("aria-checked", String(enabled));
  snow.hidden = !enabled;
  scene.setAttribute("aria-pressed","false");
  syncMotion();
}

scene.addEventListener("click", () => {
  scene.setAttribute("aria-pressed", String(scene.getAttribute("aria-pressed") !== "true"));
  syncMotion();
});

// Keep the snow in the panorama, clear of shift controls and amounts.
// The layer is decorative and never receives a tap, swipe or keyboard focus.
const particles = document.createDocumentFragment();
for (let index = 0; index < 20; index++) {
  const flake = document.createElement("i");
  flake.className = "winter-flake";
  flake.style.setProperty("--snow-x", `${(index * 47 + 7) % 100}%`);
  flake.style.setProperty("--snow-size", `${index % 5 === 0 ? 4 : 2 + index % 2}px`);
  flake.style.setProperty("--snow-speed", `${17 + index % 7 * 2}s`);
  flake.style.setProperty("--snow-delay", `${-((index * 7 + 3) % 29)}s`);
  flake.style.setProperty("--snow-drift", `${index % 2 ? -17 : 21}px`);
  flake.style.setProperty("--snow-opacity", `${0.38 + index % 4 * 0.12}`);
  particles.appendChild(flake);
}
snow.replaceChildren(particles);

control.addEventListener("click", () => {
  enabled = !enabled;
  temporaryChoice = false;
  try { localStorage.setItem(PREFERENCE_KEY, enabled ? "on" : "off"); }
  catch { temporaryChoice = true; }
  applyPreference();
  translateControls();
});
window.addEventListener("storage", event => {
  if (event.key !== PREFERENCE_KEY) return;
  enabled = event.newValue !== "off";
  temporaryChoice = false;
  applyPreference();
  translateControls();
});
document.addEventListener("visibilitychange", syncMotion);
window.addEventListener("pageshow", syncMotion);
reducedMotion.addEventListener("change", () => { translateControls(); syncMotion(); });
new MutationObserver(syncMotion).observe(home, {attributes: true, attributeFilter: ["hidden"]});
new MutationObserver(translateControls).observe(root, {attributes: true, attributeFilter: ["lang"]});
translateControls();
applyPreference();
panel.hidden = false;
