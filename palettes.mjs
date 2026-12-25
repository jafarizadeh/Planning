// Device preference. The work archive and payroll settings are deliberately independent.
const key = "planning-palette-v1";
const ids = ["ocean", "terracotta", "cinema", "olive", "soleil"];
const copy = {
  fr: ["Palette de couleurs", "Par défaut", "Choix temporaire. Le stockage est indisponible.",
       "Océan", "Terracotta", "Cinéma", "Olive", "Soleil"],
  en: ["Color palette", "Default", "Storage unavailable. This choice is temporary.",
       "Ocean", "Terracotta", "Cinema", "Olive", "Sun"],
  fa: ["پالت رنگ", "پیش‌فرض", "ذخیره‌سازی در دسترس نیست. این انتخاب موقتی است.",
       "اقیانوس", "سفالی", "سینما", "زیتونی", "خورشید"],
  de: ["Farbpalette", "Standard", "Speichern nicht möglich. Diese Auswahl ist vorübergehend.",
       "Ozean", "Terrakotta", "Kino", "Olive", "Sonne"],
  es: ["Paleta de colores", "Predeterminada", "No se puede guardar. La selección es temporal.",
       "Océano", "Terracota", "Cine", "Oliva", "Sol"],
  zh: ["配色方案", "默认", "无法保存，当前选择仅暂时有效。", "海洋", "陶土", "电影", "橄榄", "阳光"],
  hi: ["रंग योजना", "डिफ़ॉल्ट", "सहेजना संभव नहीं है। यह चयन अस्थायी है।", "सागर", "टेराकोटा", "सिनेमा", "जैतून", "सूरज"],
  ur: ["رنگوں کا مجموعہ", "پہلے سے طے شدہ", "محفوظ نہیں ہو سکا۔ یہ انتخاب عارضی ہے۔", "سمندر", "ٹیراکوٹا", "سنیما", "زیتون", "سورج"]
};
const root = document.documentElement;
const byId = id => document.getElementById(id);

// Map swatch indices to landscape layers and readable accents in each mode.
const palettes=[
 {order:[0,1,2,3,4],focus:[2,3],bars:[4,3]},
 {order:[0,4,2,3,1],focus:[2,2],bars:[2,3]},
 {order:[2,4,0,1,3],focus:[0,1],bars:[1,0]},
 {order:[0,2,1,3,4],focus:[2,1],bars:[3,1]},
 {order:[0,1,2,3,4],focus:[1,3],bars:[2,1]}
];

const rgb=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16));
const mix=(a,b,f)=>a.map((v,i)=>Math.round(v+(b[i]-v)*f));
function luminance(c){
 const [r,g,b]=c.map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
function ratio(a,b){const x=luminance(a)+.05,y=luminance(b)+.05;return Math.max(x/y,y/x)}
function readable(a,b,base,min){
 for(let i=0;i<100;i++){const c=mix(a,b,i/100);if(ratio(c,base)>=min)return c}
 return b;
}
let lastMode;
function setColors(){
 const mode=root.dataset.palette+"-"+root.dataset.theme;
 if(mode===lastMode)return;
 const i=ids.indexOf(root.dataset.palette);
 const css=getComputedStyle(root);
 const swatches=Array.from({length:5},(_,index)=>css.getPropertyValue("--p"+(index+1)).trim());
 if(!swatches.every(value=>/^#[0-9a-f]{6}$/i.test(value)))return;
 lastMode=mode;
 const colors=swatches.map(rgb);
 const p=palettes[i], night=root.dataset.theme==='dark';
 const [dark,shade,base,glow,light]=p.order.map(n=>colors[n]);
 const ink=night?light:dark, paper=night?dark:light, surface=night?(i===0?shade:mix(dark,shade,.21)):mix(light,shade,.055);
 const mark=colors[p.focus[+night]], target=night?dark:light;
 const focus=readable(mark,ink,target,4.6);
 const a=colors[p.bars[0]],b=colors[p.bars[1]];
 const am=readable(!night&&i===0?glow:a,ink,paper,3.2);
 const pm=readable(!night&&i===0?shade:!night&&i===1?dark:b,ink,paper,3.2);
 const roles={
  dark,shade,base,glow,light,surface,am,pm,focus,'focus-ink':target,
  'focus-am':readable(a,target,focus,3.1),'focus-pm':readable(b,target,focus,3.1),
  muted:readable(mix(ink,paper,.28),ink,mix(surface,ink,.08),4.6),rest:readable(mix(ink,paper,.52),ink,paper,3.1),
  brand:readable(mark,ink,mix(surface,pm,.14),4.7),gold:readable(a,ink,mix(surface,am,.14),4.7)
 };
 for(const [key,c] of Object.entries(roles))root.style.setProperty('--ph-'+key,'rgb('+c.join(',')+')');
}

function syncBrowserColor() {
  setColors();
  const bg = getComputedStyle(root).getPropertyValue("--app-bg").trim();
  if (bg) document.querySelector('meta[name="theme-color"]').content = bg;
}

export function applyTheme(theme) {
  root.dataset.theme = theme === "dark" ? "dark" : "light";
  syncBrowserColor();
}

export function setupPalettes() {
  const options = byId("palette-options");
  if (!options) return () => {}; // A previously cached shell may still be open.
  const note = byId("palette-note");
  let labels = copy.fr;
  const inputs = ids.map(id => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "palette";
    input.value = id;
    const swatch = document.createElement("span");
    swatch.className = "palette-swatch";
    swatch.dataset.sample = id;
    swatch.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 5; i++) swatch.append(document.createElement("span"));
    label.append(input, swatch);
    options.append(label);
    return input;
  });

  function select(id) {
    const index = Math.max(0, ids.indexOf(id));
    root.dataset.palette = ids[index];
    inputs[index].checked = true;
    byId("palette-name").textContent = labels[index + 3];
    byId("palette-default").hidden = index !== 0;
    syncBrowserColor();
  }
  options.addEventListener("change", event => {
    const input = event.target;
    if (!inputs.includes(input) || !input.checked) return;
    select(input.value);
    try {
      localStorage.setItem(key, input.value);
      note.hidden = true;
    } catch { note.hidden = false; }
  });
  window.addEventListener("storage", event => {
    if (event.key !== key && event.key !== null) return;
    note.hidden = true;
    select(event.newValue);
  });
  let saved;
  try { saved = localStorage.getItem(key); } catch { /* Continue without storage. */ }
  select(saved);
  return language => {
    labels = copy[language] || copy.fr;
    byId("palette-title").textContent = labels[0];
    byId("palette-default").textContent = labels[1];
    note.textContent = labels[2];
    inputs.forEach((input, i) => {
      input.setAttribute("aria-label", labels[i + 3] + (i ? "" : " · " + labels[1]));
      if (input.checked) byId("palette-name").textContent = labels[i + 3];
    });
  };
}
