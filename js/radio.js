/* نور — الراديو: إذاعات قرآن شغالة ٢٤ ساعة */

const RADIO = [
  /* قرآن */
  { id: 'cairo',    g: 'قرآن',   name: 'إذاعة القرآن الكريم — القاهرة',      place: 'مصر',       url: 'https://stream.radiojar.com/8s5u5tpdtwzuv' },
  { id: 'saudi',    g: 'قرآن',   name: 'إذاعة القرآن الكريم — السعودية',    place: 'السعودية',  url: 'https://stream.radiojar.com/0tpy1h0kxtzuv' },
  { id: 'haram',    g: 'قرآن',   name: 'إذاعة الحرم المكي',                  place: 'مكة المكرمة', url: 'https://stream.radiojar.com/4wqre23fytzuv' },
  { id: 'sharjah',  g: 'قرآن',   name: 'إذاعة القرآن الكريم — الشارقة',     place: 'الإمارات',  url: 'https://l3.itworkscdn.net/smcquranlive/quranradiolive/icecast.audio' },
  { id: 'kuwait',   g: 'قرآن',   name: 'راديو القرآن — الكويت',             place: 'الكويت',    url: 'https://radio.mp3islam.com/listen/quran_radio/radio.mp3' },
  { id: 'sanaa',    g: 'قرآن',   name: 'إذاعة القرآن الكريم — صنعاء',       place: 'اليمن',     url: 'https://halo.streamerr.co/listen/quran_kareem/radio.mp3' },
  { id: 'baqarah',  g: 'قرآن',   name: 'سورة البقرة — لعدد من القراء',       place: 'متنوعة',    url: 'https://backup.qurango.net/radio/albaqarah' },
  /* تفسير */
  { id: 'tafseer',  g: 'تفسير',  name: 'تفسير القرآن الكريم',                place: 'متنوعة',    url: 'https://backup.qurango.net/radio/tafseer' },
  /* فتاوى */
  { id: 'uthaymin', g: 'فتاوى',  name: 'فتاوى الشيخ ابن عثيمين',             place: 'السعودية',  url: 'https://serverkw.quran-uni.com:8254/;' },
  { id: 'sharawi',  g: 'فتاوى',  name: 'تفسير وفتاوى الشيخ الشعراوي',       place: 'مصر',       url: 'https://serverkw.quran-uni.com:8202/;' },
  /* تلاوات */
  { id: 'khashi',   g: 'تلاوات', name: 'تلاوات خاشعة',                        place: 'متنوعة',    url: 'https://backup.qurango.net/radio/salma' },
  { id: 'tarateel', g: 'تلاوات', name: 'تراتيل قصيرة مميزة',                  place: 'متنوعة',    url: 'https://backup.qurango.net/radio/tarateel' },
  { id: 'sakeenah', g: 'تلاوات', name: 'إذاعة آيات السكينة',                  place: 'متنوعة',    url: 'https://backup.qurango.net/radio/sakeenah' },
  /* عام */
  { id: 'mix',      g: 'عام',    name: 'الإذاعة العامة — متنوعة لمختلف القراء', place: 'متنوعة',  url: 'https://backup.qurango.net/radio/mix' },
  { id: 'sahabah',  g: 'عام',    name: 'صور من حياة الصحابة رضوان الله عليهم', place: 'متنوعة',  url: 'https://backup.qurango.net/radio/sahabah' },
];

const radioAudio = new Audio();
radioAudio.preload = 'none';
radioAudio.crossOrigin = null;

let radioCur = null;      // id الإذاعة الحالية
let radioStatus = 'idle'; // idle | loading | playing | error
let radioWatch = null;

function radioById(id) { return RADIO.find(r => r.id === id) || null; }

function radioWatchStart(ms) {
  clearTimeout(radioWatch);
  radioWatch = setTimeout(() => {
    if (radioStatus === 'loading') radioFail();
  }, ms);
}

function radioFail() {
  radioStatus = 'error';
  clearTimeout(radioWatch);
  try { radioAudio.pause(); } catch (e) {}
  radioPaint();
}

function stopRadio(silent) {
  clearTimeout(radioWatch);
  try { radioAudio.pause(); radioAudio.removeAttribute('src'); radioAudio.load(); } catch (e) {}
  radioStatus = 'idle';
  radioCur = null;
  if (!silent) radioPaint();
}

function playRadio(id) {
  const st = radioById(id);
  if (!st) return;
  if (typeof stopAdhan === 'function') { try { stopAdhan(); } catch (e) {} }
  radioCur = id;
  radioStatus = 'loading';
  radioPaint();
  try {
    radioAudio.src = st.url;
    radioAudio.load();
    const p = radioAudio.play();
    if (p && p.catch) p.catch(() => radioFail());
  } catch (e) { radioFail(); return; }
  radioWatchStart(12000);
}

radioAudio.addEventListener('playing', () => {
  clearTimeout(radioWatch);
  radioStatus = 'playing';
  radioPaint();
  radioSession();
});
radioAudio.addEventListener('waiting', () => {
  if (radioStatus === 'playing') { radioStatus = 'loading'; radioPaint(); radioWatchStart(20000); }
});
radioAudio.addEventListener('stalled', () => {
  if (radioStatus === 'playing') { radioStatus = 'loading'; radioPaint(); radioWatchStart(20000); }
});
radioAudio.addEventListener('error', () => { if (radioCur) radioFail(); });
radioAudio.addEventListener('ended', () => { if (radioCur) radioFail(); });

function radioSession() {
  const st = radioById(radioCur);
  if (!st || !('mediaSession' in navigator) || !window.MediaMetadata) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: st.name, artist: 'نور — راديو القرآن', album: st.place });
    navigator.mediaSession.setActionHandler('pause', () => stopRadio());
    navigator.mediaSession.setActionHandler('stop', () => stopRadio());
    navigator.mediaSession.setActionHandler('play', () => { if (radioCur) playRadio(radioCur); });
  } catch (e) {}
}

function radioStatusText() {
  const st = radioById(radioCur);
  if (!st) return '';
  if (radioStatus === 'loading') return 'بيحمّل…';
  if (radioStatus === 'playing') return 'شغالة دلوقتي';
  if (radioStatus === 'error') return 'مش متاحة دلوقتي';
  return '';
}

function radioPaint() {
  const bar = document.getElementById('radio-now');
  if (bar) {
    const st = radioById(radioCur);
    if (!st) { bar.remove(); }
    else {
      const t = bar.querySelector('#rn-name');
      const s = bar.querySelector('#rn-state');
      if (t) t.textContent = st.name;
      if (s) {
        s.textContent = radioStatusText();
        s.style.color = radioStatus === 'error' ? '#ffd7d7' : 'rgba(255,255,255,.85)';
      }
      bar.querySelector('#rn-stop').textContent = radioStatus === 'error' ? '✕' : '⏹️ إيقاف';
    }
  }
  document.querySelectorAll('[data-r]').forEach(b => {
    const on = b.dataset.r === radioCur && radioStatus !== 'idle';
    b.textContent = on ? (radioStatus === 'loading' ? '⏳ بيحمّل…' : radioStatus === 'error' ? '⚠️ مش متاحة' : '⏸️ شغالة') : '▶️ تشغيل';
    b.classList.toggle('on', on);
  });
}

function radioBar() {
  if (document.getElementById('radio-now')) return;
  const b = el(`<div id="radio-now" style="position:fixed;left:10px;right:10px;bottom:82px;z-index:55;background:var(--primary);color:#fff;border-radius:16px;padding:12px 14px;display:flex;align-items:center;gap:10px;box-shadow:0 10px 30px rgba(0,0,0,.3)">
    <div style="font-size:1.2rem">📻</div>
    <div style="flex:1;min-width:0"><div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" id="rn-name">—</div><div style="font-size:.75rem" id="rn-state">—</div></div>
    <button class="chip" id="rn-stop" style="background:#fff;color:var(--primary);border:0">⏹️ إيقاف</button>
  </div>`);
  document.body.appendChild(b);
  b.querySelector('#rn-stop').addEventListener('click', () => stopRadio());
}

/* ---------- الصفحة ---------- */
route('/radio', async (view) => {
  setTitle('الراديو', 'إذاعات قرآن مباشرة');
  view.innerHTML = `${backBar()}
    <div class="card" style="display:flex;gap:12px;align-items:center">
      <div style="font-size:1.7rem">📻</div>
      <div style="flex:1;font-size:.86rem;line-height:1.8">إذاعات قرآن شغالة ٢٤ ساعة. البث محتاج إنترنت، وبيشتغل والشاشة مقفولة. مفيش إعلانات ولا تتبع.</div>
    </div>
    ${['قرآن', 'تفسير', 'فتاوى', 'تلاوات', 'عام'].map(g => {
      const list = RADIO.filter(r => r.g === g);
      if (!list.length) return '';
      return `<div class="h2"><span class="dot"></span>${g}</div>
      <div class="list">
        ${list.map(r => `<div class="row-item" style="display:flex;align-items:center;gap:10px">
          <div style="flex:1;min-width:0"><div class="t">${esc(r.name)}</div><div style="font-size:.74rem;color:var(--muted)">${esc(r.place)}</div></div>
          <button class="chip" data-r="${r.id}">▶️ تشغيل</button>
        </div>`).join('')}
      </div>`;
    }).join('')}
    <div class="note">لو إذاعة وقفت أو الشبكة قطعت، التطبيق بيقول «مش متاحة دلوقتي» وبيسيبك تختار غيرها. البث من سيرفرات الإذاعات نفسها، والتطبيق مجرد مشغّل.</div>`;

  view.querySelectorAll('[data-r]').forEach(b => {
    b.addEventListener('click', () => {
      const id = b.dataset.r;
      if (radioCur === id && radioStatus === 'playing') { stopRadio(); return; }
      playRadio(id);
      radioBar();
    });
  });

  const bar = document.getElementById('radio-now');
  if (radioCur && bar) { bar.remove(); radioBar(); }
  radioPaint();
});
