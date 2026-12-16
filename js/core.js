/* نور — core: state, storage, router, helpers */
const App = {
  data: {},           // cached json
  cache: {},          // fetch promise cache
  settings: {
    theme: 'light', fontSize: 1.6, reciter: 'mishary', method: 'Egyptian',
    notify: false, lastSurah: 1, lastAyah: 1, tasbih: 0, tasbihLabel: 'سبحان الله'
  },
  loc: null,          // {lat,lng,city}
  route: '',
};

const RECITERS = {
  mishary:  { name: 'مشاري العفاسي',    url: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/' },
  maher:    { name: 'ماهر المعيقلي',    url: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/' },
  minshawi: { name: 'محمد صديق المنشاوي', url: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/' },
  yasser:   { name: 'ياسر الدوسري',     url: 'https://cdn.mp3quran.net/audio/yasser-dosari/r1/' },
  saad:     { name: 'سعد الغامدي',      url: 'https://cdn.mp3quran.net/audio/saad-ghamdi/r1/' },
  khalid:   { name: 'خالد الجليل',      url: 'https://cdn.mp3quran.net/audio/khalid-jalil/r1/' },
};

/* ---------- storage ---------- */
function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem('nour.settings') || '{}');
    Object.assign(App.settings, s);
  } catch (e) {}
  try { App.loc = JSON.parse(localStorage.getItem('nour.loc') || 'null'); } catch (e) {}
  applyTheme();
}
function saveSettings() {
  localStorage.setItem('nour.settings', JSON.stringify(App.settings));
  applyTheme();
}
function applyTheme() {
  document.documentElement.setAttribute('data-theme', App.settings.theme);
  document.documentElement.style.setProperty('--qfs', App.settings.fontSize + 'rem');
  const b = document.getElementById('btn-theme');
  if (b) b.textContent = App.settings.theme === 'dark' ? '☀️' : '🌙';
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.setAttribute('content', App.settings.theme === 'dark' ? '#0c1411' : '#0f5132');
}

/* ---------- data ---------- */
async function getJSON(path) {
  if (App.data[path]) return App.data[path];
  if (!App.cache[path]) {
    App.cache[path] = fetch(path).then(r => {
      if (!r.ok) throw new Error('تعذر تحميل ' + path);
      return r.json();
    }).then(j => { App.data[path] = j; return j; }).catch(e => { delete App.cache[path]; throw e; });
  }
  return App.cache[path];
}

/* ---------- helpers ---------- */
const $ = (sel, root) => (root || document).querySelector(sel);
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/\d/g, d => AR_DIGITS[+d]);
const pad3 = (n) => String(n).padStart(3, '0');

function toast(msg, ms) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), ms || 2200);
}
function vibrate(ms) { if (navigator.vibrate) navigator.vibrate(ms || 12); }

function fmtTime(d) {
  if (!d) return '—';
  let h = d.getHours(), m = d.getMinutes();
  const suf = h < 12 ? 'ص' : 'م';
  let hh = h % 12; if (hh === 0) hh = 12;
  return ar(hh) + ':' + ar(String(m).padStart(2, '0')) + ' ' + suf;
}
function fmtClock(d) {
  const h = d.getHours(), m = d.getMinutes(), s = d.getSeconds();
  const suf = h < 12 ? 'ص' : 'م';
  let hh = h % 12; if (hh === 0) hh = 12;
  return ar(hh) + ':' + ar(String(m).padStart(2, '0')) + ':' + ar(String(s).padStart(2, '0')) + ' ' + suf;
}
function fmtDuration(ms) {
  if (ms < 0) ms = 0;
  const t = Math.floor(ms / 1000);
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  if (h > 0) return ar(h) + ' س ' + ar(m) + ' د';
  if (m > 0) return ar(m) + ' د ' + ar(s) + ' ث';
  return ar(s) + ' ث';
}
function todayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

/* ---------- router ---------- */
const routes = [];
function route(pattern, fn) { routes.push({ pattern, fn }); }

function navigate(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function parseHash() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = h.split('?');
  const q = {};
  if (qs) qs.split('&').forEach(p => { const [k, v] = p.split('='); q[decodeURIComponent(k)] = decodeURIComponent(v || ''); });
  return { path, q };
}

async function render() {
  const { path, q } = parseHash();
  App.route = path;
  const view = document.getElementById('view');
  let matched = null, params = null;
  for (const r of routes) {
    const re = new RegExp('^' + r.pattern.replace(/:[a-zA-Z]+/g, '([^/]+)') + '$');
    const m = path.match(re);
    if (m) { matched = r; params = m.slice(1); break; }
  }
  document.querySelectorAll('nav.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.go === '#' + path || (b.dataset.go === '#/' && path === '/')));
  const back = document.getElementById('btn-back');
  if (back) back.hidden = (path === '/' || path === '/more');
  window.scrollTo(0, 0);
  if (!matched) { view.innerHTML = '<div class="empty">الصفحة مش موجودة</div>'; return; }
  try {
    view.innerHTML = '';
    await matched.fn(view, ...params, q);
  } catch (e) {
    console.error(e);
    view.innerHTML = '<div class="empty">حصل خطأ في التحميل: ' + esc(e.message) + '<br><br><button class="chip" onclick="location.reload()">جرّب تاني</button></div>';
  }
}

function setTitle(t, s) {
  const a = document.getElementById('page-title'); if (a) a.textContent = t;
  const b = document.getElementById('page-sub'); if (b) b.textContent = s || '';
}

function backBar() {
  return '<div class="back" onclick="history.back()">‹ رجوع</div>';
}

/* install prompt */
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; });
async function promptInstall() {
  if (!deferredPrompt) { toast('من قائمة المتصفح ⋮ اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»', 4500); return; }
  deferredPrompt.prompt();
  const r = await deferredPrompt.userChoice;
  if (r.outcome === 'accepted') toast('تم التثبيت ✓');
  deferredPrompt = null;
}

/* service worker */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
