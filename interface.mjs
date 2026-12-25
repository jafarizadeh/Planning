// Display strings for the calendar, history and month chooser.
export const labels = {
  fr: {history:"Historique",calendarDecor:"Décor du calendrier",off:"Repos",unset:"À saisir",day:"Journée",month:"Mois",chooseMonth:"Choisir un mois",prevYear:"Année précédente",nextYear:"Année suivante",show:"Afficher",unavailable:"Indisponible",workedDays:"jours travaillés",workedDay:"jour travaillé",shifts:"Mes shifts",full:"Journée complète",restDay:"Repos toute la journée"},
  en: {history:"History",calendarDecor:"Calendar decoration",off:"Off",unset:"Unset",day:"Day",month:"Month",chooseMonth:"Choose a month",prevYear:"Previous year",nextYear:"Next year",show:"Show",unavailable:"Unavailable",workedDays:"days worked",workedDay:"day worked"},
  fa: {history:"تاریخچه",calendarDecor:"نمای تقویم",off:"استراحت",unset:"ثبت نشده",day:"روز",month:"ماه",chooseMonth:"انتخاب ماه",prevYear:"سال قبل",nextYear:"سال بعد",show:"نمایش",unavailable:"غیرفعال",workedDays:"روز کاری"},
  de: {history:"Verlauf",calendarDecor:"Kalenderdekoration",off:"Frei",unset:"Offen",day:"Tag",month:"Monat",chooseMonth:"Monat auswählen",prevYear:"Vorjahr",nextYear:"Nächstes Jahr",show:"Anzeigen",unavailable:"Gesperrt",workedDays:"Arbeitstage",workedDay:"Arbeitstag"},
  es: {history:"Historial",calendarDecor:"Decoración del calendario",off:"Libre",unset:"Pendiente",day:"Día",month:"Mes",chooseMonth:"Elegir un mes",prevYear:"Año anterior",nextYear:"Año siguiente",show:"Mostrar",unavailable:"No disponible",workedDays:"días trabajados",workedDay:"día trabajado"},
  zh: {history:"历史记录",calendarDecor:"日历装饰",off:"休息",unset:"待填",day:"当天",month:"本月",chooseMonth:"选择月份",prevYear:"上一年",nextYear:"下一年",show:"显示",unavailable:"不可用",workedDays:"个工作日"},
  hi: {history:"इतिहास",calendarDecor:"कैलेंडर की सजावट",off:"छुट्टी",unset:"दर्ज करें",day:"दिन",month:"महीना",chooseMonth:"महीना चुनें",prevYear:"पिछला साल",nextYear:"अगला साल",show:"दिखाएँ",unavailable:"अनुपलब्ध",workedDays:"दिन काम किया"},
  ur: {history:"تاریخچہ",calendarDecor:"کیلنڈر کی سجاوٹ",off:"چھٹی",unset:"درج کریں",day:"دن",month:"مہینہ",chooseMonth:"مہینہ منتخب کریں",prevYear:"پچھلا سال",nextYear:"اگلا سال",show:"دکھائیں",unavailable:"دستیاب نہیں",workedDays:"دن کام کیا"}
};

const calendar = "M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3M8 3v4m8-4v4M3 10h18";
const paths = {
  calendar,
  users:"M2 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1M9 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7M16 4.2a3.5 3.5 0 0 1 0 6.6M18 14.3a5 5 0 0 1 4 4.9v.8",
  clock:"M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 6v6l4 2",
  calendarDays:calendar+" M8 14h.1m3.9 0h.1m3.9 0h.1M8 17.5h.1m3.9 0h.1",
  gift:"M3 8h18v4H3ZM5 12v9h14v-9M12 8v13M12 8C1 9 6-4 12 8C18-4 23 9 12 8",
  calendarCheck:calendar+" M9 15l2 2 4-4",
  left:"M15 5l-7 7 7 7",right:"M9 5l7 7-7 7",down:"M6 9l6 6 6-6",close:"M6 6l12 12M6 18L18 6",
  mail:"M5 5h14q3 0 3 3v8q0 3-3 3H5q-3 0-3-3V8q0-3 3-3M3 7l9 6 9-6",
  mailOpen:"M2 9l10-7 10 7v9q0 3-3 3H5q-3 0-3-3ZM2 9l10 6 10-6",
  file:"M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2M13 2v6h6M8 12h7M8 16h7",
  eye:"M2 12Q12 -4 22 12Q12 28 2 12ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
  eyeOff:"M3 3l18 18M6 6Q3 8 2 12q5 9 14 7m-6-14q7-2 12 7l-2 3M9 9q-2 7 6 6",
  history:"M3 5v5h5M3 10a9 9 0 1 1 1 7M12 7v5l3 2",
  sliders:"M3 6h4m4 0h10M3 12h11m4 0h3M3 18h6m4 0h8M7 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M9 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0"
};
export function icon(name){
  return '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
}

const installLabels = {
  fr: ["Installations cumulées", "Dernier total connu", "Indisponible",
    "Chaque profil de navigateur compte une fois. Les installations existantes sont ajoutées à la prochaine ouverture de l’app. Ce total ne mesure ni les personnes distinctes ni les utilisateurs actifs."],
  en: ["Total installations", "Last known total", "Unavailable",
    "Each browser profile counts once. Existing installations are added the next time the app opens. This total counts neither unique people nor active users."],
  fa: ["مجموع نصب‌ها", "آخرین آمار ثبت‌شده", "در دسترس نیست",
    "هر پروفایل مرورگر یک‌بار شمرده می‌شود. نصب‌های قبلی با باز شدن بعدی برنامه به مجموع اضافه می‌شوند. این عدد تعداد افراد یکتا یا کاربران فعال را نشان نمی‌دهد."],
  de: ["Installationen insgesamt", "Letzter bekannter Stand", "Nicht verfügbar",
    "Jedes Browserprofil zählt einmal. Bestehende Installationen werden beim nächsten Öffnen der App erfasst. Die Zahl gibt weder die Anzahl verschiedener Personen noch die der aktiven Nutzer an."],
  es: ["Instalaciones acumuladas", "Último total conocido", "No disponible",
    "Cada perfil del navegador cuenta una vez. Las instalaciones anteriores se suman al volver a abrir la aplicación. El total no representa personas distintas ni usuarios activos."],
  zh: ["累计安装次数", "上次记录的总数", "暂时无法获取",
    "每个浏览器配置文件只计一次。已有的安装会在下次打开应用时计入。该总数不代表独立用户数或活跃用户数。"],
  hi: ["कुल इंस्टॉलेशन", "पिछली बार दर्ज कुल संख्या", "उपलब्ध नहीं है",
    "हर ब्राउज़र प्रोफ़ाइल एक बार गिनी जाती है। पुराने इंस्टॉलेशन अगली बार ऐप खोलने पर जुड़ते हैं। यह संख्या अलग-अलग व्यक्तियों या सक्रिय उपयोगकर्ताओं की गिनती नहीं है।"],
  ur: ["کل انسٹالیشنز", "آخری دستیاب تعداد", "دستیاب نہیں",
    "ہر براؤزر پروفائل ایک بار گنا جاتا ہے۔ پہلے سے انسٹال شدہ ایپس اگلی بار کھلنے پر شمار ہوتی ہیں۔ یہ تعداد الگ الگ افراد یا فعال صارفین کی گنتی نہیں ہے۔"]
};

export function renderInstallCount(count, stale = false) {
  const badge = document.getElementById("install-badge");
  if (!badge) return;
  const language = document.documentElement.lang || "fr";
  const [title, cached, unavailable, description] = installLabels[language] || installLabels.fr;
  const valid = Number.isSafeInteger(count) && count >= 0;
  const full = valid ? count.toLocaleString(language) : unavailable;
  const brief = valid && count >= 10000
    ? count.toLocaleString(language, {notation:"compact", maximumFractionDigits:1})
    : full;
  const heading = [title, valid && stale ? cached : "", full].filter(Boolean).join(" · ");
  document.getElementById("install-count").textContent = valid ? brief : "—";
  document.getElementById("install-stale").hidden = !(valid && stale);
  document.getElementById("install-heading").textContent = heading;
  document.getElementById("install-description").textContent = description;
  badge.setAttribute("aria-label", heading);
}

function setupInstallBadge() {
  const badge = document.getElementById("install-badge");
  const info = document.getElementById("install-info");
  if (!badge || !info) return;
  function show(open) {
    info.hidden = !open;
    badge.setAttribute("aria-expanded", String(open));
  }
  badge.addEventListener("click", () => show(info.hidden));
  function closeOutside(event) {
    if (!info.hidden && !badge.contains(event.target) && !info.contains(event.target)) show(false);
  }
  document.addEventListener("click", closeOutside);
  document.addEventListener("focusin", closeOutside);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !info.hidden) {
      show(false);
      badge.focus({preventScroll:true});
    }
  });
}

export function setupArtwork(){
  for(const node of document.querySelectorAll("[data-icon]")) node.innerHTML=icon(node.dataset.icon);
  setupInstallBadge();
  const el=id=>document.getElementById("ph-"+id);

  const tree=(x,y,h,color)=>'<span class="ph-tr" style="left:'+x+'%;bottom:'+y+'%;height:'+h+'%;width:'+h*.205+'%;background:var(--ph-'+color+')"></span>';
  let near='',far='',flakes='';
  for(let i=0;i<48;i++){
   const x=i*2.15;
   far+=tree(x,Math.max(20,23+Math.abs(x-58)*.28)-2,4+(i*19%10),'wood');
   if(x<40||x>80)near+=tree(x,8+Math.abs(x-62)*.35-3,5+i*13%12,'pine');
  }
  for(const [x,y,h] of [[89,16,32],[95,16,46],[84,13,22],[55,5,21],[59,5,15],[37,10,26],[77,6,12],[86,4,25],[92,3,34]])near+=tree(x,y,h,'pine');
  for(let j=0;j<39;j++){
   const d=[1.4,1,1.8,2.4,1][j%5];
   flakes+='<span class="ph-speck" style="left:'+(j*73%101)+'%;top:'+(j*37%91)+'%;opacity:'+(0.45+j%5/10)+';width:'+d+'px;height:'+d+'px"></span>';
  }
  el('grove').innerHTML=far;el('trees').innerHTML=near;el('flakes').innerHTML=flakes;
}
