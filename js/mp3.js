/* نور — قسم MP3: قائمة تشغيل القرآن كامل، تشغيل متواصل في الخلفية */

const MP3_RECS = {
  basit:    { name: 'عبد الباسط عبد الصمد', br: 32035 },
  minshawi: { name: 'محمد صديق المنشاوي',   br: 129381 },
  alafasy:  { name: 'مشاري راشد العفاسي',   br: 129052 },
};

const mp3Audio = new Audio();
mp3Audio.preload = 'none';

const mp3State = {
  rec: (App.settings.mp3Rec && MP3_RECS[App.settings.mp3Rec]) ? App.settings.mp3Rec : 'alafasy',
  n: App.settings.mp3Surah || 1,
  playing: false,
  loading: false,
};

function mp3Dur(rec, n) {
  const sizes = QA_SIZES && QA_SIZES[rec];
  if (!sizes || !sizes[n - 1]) return 0;
  return Math.round(sizes[n - 1] * 8 / MP3_RECS[rec].br);
}

function mp3Fmt(sec) {
  if (!sec || sec < 0) return '—';
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s).padStart(2, '0');
}

async function mp3Play(rec, n, autoplay) {
  if (!MP3_RECS[rec]) rec = 'alafasy';
  mp3State.rec = rec; mp3State.n = n;
  App.settings.mp3Rec = rec; App.settings.mp3Surah = n; saveSettings();
  if (typeof stopRadio === 'function') { try { stopRadio(true); } catch (e) {} }
  mp3State.loading = true;
  mp3BarPaint();
  const src = await qaSrc(rec, n);
  mp3Audio.src = src;
  mp3Audio.load();
  if (autoplay !== false) {
    const p = mp3Audio.play();
    if (p && p.catch) p.catch(() => { mp3State.loading = false; mp3BarPaint(); });
  }
  mp3Session();
  mp3BarPaint();
  document.querySelectorAll('[data-mp3]').forEach(b => {
    b.textContent = (+b.dataset.mp3 === n) ? (mp3State.playing ? '⏸️' : '▶️') : '▶️';
    b.classList.toggle('on', +b.dataset.mp3 === n);
  });
}

function mp3Toggle(rec, n) {
  if (mp3State.n === n && mp3State.rec === rec && !mp3Audio.paused) { mp3Pause(); return; }
  mp3Play(rec, n, true);
}

function mp3Pause() { try { mp3Audio.pause(); } catch (e) {} mp3State.playing = false; mp3BarPaint(); mp3RowsPaint(); }

function mp3Next() {
  const n = mp3State.n >= 114 ? 1 : mp3State.n + 1;
  mp3Play(mp3State.rec, n, true);
}
function mp3Prev() {
  const n = mp3State.n <= 1 ? 114 : mp3State.n - 1;
  mp3Play(mp3State.rec, n, true);
}

function mp3Session() {
  if (!('mediaSession' in navigator) || !window.MediaMetadata) return;
  try {
    const q = App.data['data/quran.json'];
    const name = q && q[mp3State.n - 1] ? 'سورة ' + q[mp3State.n - 1].name : 'سورة ' + mp3State.n;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: name,
      artist: MP3_RECS[mp3State.rec].name,
      album: 'نور — القرآن الكريم',
    });
    navigator.mediaSession.setActionHandler('play', () => { mp3Play(mp3State.rec, mp3State.n, true); });
    navigator.mediaSession.setActionHandler('pause', () => mp3Pause());
    navigator.mediaSession.setActionHandler('previoustrack', () => mp3Prev());
    navigator.mediaSession.setActionHandler('nexttrack', () => mp3Next());
    navigator.mediaSession.setActionHandler('seekto', (d) => { if (d.seekTime != null) mp3Audio.currentTime = d.seekTime; });
  } catch (e) {}
}

mp3Audio.addEventListener('playing', () => { mp3State.playing = true; mp3State.loading = false; mp3BarPaint(); mp3RowsPaint(); });
mp3Audio.addEventListener('pause', () => { mp3State.playing = false; mp3BarPaint(); mp3RowsPaint(); });
mp3Audio.addEventListener('ended', () => { mp3Next(); });
mp3Audio.addEventListener('timeupdate', () => {
  const r = document.getElementById('mp3-range');
  if (r && mp3Audio.duration) {
    r.max = Math.round(mp3Audio.duration);
    if (!r.dataset.drag) r.value = Math.round(mp3Audio.currentTime);
  }
  const t = document.getElementById('mp3-time');
  if (t) t.textContent = mp3Fmt(mp3Audio.currentTime) + ' / ' + mp3Fmt(mp3Audio.duration || 0);
});

function mp3RowsPaint() {
  document.querySelectorAll('[data-mp3]').forEach(b => {
    const on = +b.dataset.mp3 === mp3State.n && b.dataset.mrec === mp3State.rec;
    b.textContent = on ? (mp3State.playing ? '⏸️' : '▶️') : '▶️';
    b.classList.toggle('on', on);
  });
}

function mp3Bar() {
  let bar = document.getElementById('mp3-bar');
  if (!bar) {
    bar = el(`<div id="mp3-bar" style="position:fixed;left:8px;right:8px;bottom:78px;z-index:56;background:var(--primary);color:#fff;border-radius:16px;padding:10px 12px;box-shadow:0 10px 30px rgba(0,0,0,.35)">
      <div style="display:flex;align-items:center;gap:8px">
        <div style="font-size:1.1rem">🎧</div>
        <div style="flex:1;min-width:0">
          <div id="mp3-title" style="font-weight:700;font-size:.9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">—</div>
          <div id="mp3-sub" style="font-size:.72rem;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">—</div>
        </div>
        <button class="chip" id="mp3-prev" style="background:rgba(255,255,255,.18);color:#fff;border:0">⏮️</button>
        <button class="chip" id="mp3-play" style="background:#fff;color:var(--primary);border:0">⏸️</button>
        <button class="chip" id="mp3-next" style="background:rgba(255,255,255,.18);color:#fff;border:0">⏭️</button>
      </div>
      <div style="display:flex;align-items:center;gap:8px;margin-top:6px">
        <span id="mp3-time" style="font-size:.68rem;opacity:.9;min-width:78px">—</span>
        <input id="mp3-range" type="range" min="0" max="100" value="0" style="flex:1;accent-color:#fff">
      </div>
    </div>`);
    document.body.appendChild(bar);
    bar.querySelector('#mp3-prev').addEventListener('click', mp3Prev);
    bar.querySelector('#mp3-next').addEventListener('click', mp3Next);
    bar.querySelector('#mp3-play').addEventListener('click', () => {
      if (mp3Audio.paused) mp3Play(mp3State.rec, mp3State.n, true); else mp3Pause();
    });
    const range = bar.querySelector('#mp3-range');
    range.addEventListener('input', () => { range.dataset.drag = '1'; });
    range.addEventListener('change', () => {
      mp3Audio.currentTime = +range.value;
      delete range.dataset.drag;
    });
  }
  mp3BarPaint();
}

function mp3BarPaint() {
  const bar = document.getElementById('mp3-bar');
  if (!bar) return;
  const q = App.data['data/quran.json'];
  const name = q && q[mp3State.n - 1] ? 'سورة ' + q[mp3State.n - 1].name : 'سورة ' + mp3State.n;
  bar.querySelector('#mp3-title').textContent = name;
  bar.querySelector('#mp3-sub').textContent = MP3_RECS[mp3State.rec].name + (mp3State.loading ? ' — بيحمّل…' : '');
  bar.querySelector('#mp3-play').textContent = mp3State.playing ? '⏸️' : '▶️';
}

/* ---------- الصفحة ---------- */
route('/mp3', async (view) => {
  setTitle('MP3', 'القرآن كامل — تشغيل متواصل');
  const q = await getJSON('data/quran.json');
  await qaSizes();
  if (!MP3_RECS[mp3State.rec]) mp3State.rec = 'alafasy';

  view.innerHTML = `${backBar()}
    <div class="card" style="display:flex;gap:12px;align-items:center">
      <div style="font-size:1.6rem">🎧</div>
      <div style="flex:1;font-size:.84rem;line-height:1.8">شغّل أي سورة على طول، وهي كمّلت لوحدها على اللي بعدها. الصوت بيكمل وانت بتتنقل في التطبيق أو الشاشة مقفولة.</div>
    </div>
    <div class="h2"><span class="dot"></span>القارئ</div>
    <div class="chips" style="flex-wrap:wrap">
      ${Object.entries(MP3_RECS).map(([k, r]) => `<button class="chip ${mp3State.rec === k ? 'on' : ''}" data-mrec="${k}">${esc(r.name)}</button>`).join('')}
    </div>
    <div class="h2"><span class="dot"></span>السور</div>
    <div class="list" id="mp3-list">
      ${q.map(x => `<div class="row-item" style="display:flex;align-items:center;gap:8px">
        <div class="idx">${ar(x.n)}</div>
        <div class="t" style="flex:1;min-width:0" onclick="location.hash='#/surah/${x.n}'">${esc(x.name)}<div class="s">${mp3Fmt(mp3Dur(mp3State.rec, x.n))}</div></div>
        <button class="chip" data-dl="${x.n}" title="تحميل">⬇️</button>
        <button class="chip" data-mp3="${x.n}" data-mrec="${mp3State.rec}">▶️</button>
      </div>`).join('')}
    </div>
    <div class="note">الحجم الكامل للقارئ موجود في صفحة «التحميلات». التحميل هنا بيخزّن السورة على جهازك وتشتغل أوفلاين.</div>`;

  const paintDl = async () => {
    for (const b of view.querySelectorAll('[data-dl]')) {
      const has = await qaHas(mp3State.rec, +b.dataset.dl);
      b.textContent = has ? '✓' : '⬇️';
      b.classList.toggle('on', has);
    }
  };
  paintDl();

  view.querySelectorAll('[data-mrec]').forEach(b => b.addEventListener('click', () => {
    mp3State.rec = b.dataset.mrec;
    App.settings.mp3Rec = mp3State.rec; saveSettings();
    view.querySelectorAll('[data-mrec]').forEach(x => x.classList.toggle('on', x === b));
    view.querySelectorAll('[data-mp3]').forEach(x => { x.dataset.mrec = mp3State.rec; });
    view.querySelectorAll('.row-item .s').forEach((s, i) => { s.textContent = mp3Fmt(mp3Dur(mp3State.rec, i + 1)); });
    mp3RowsPaint();
    paintDl();
    if (mp3State.playing) mp3Play(mp3State.rec, mp3State.n, true);
  }));

  view.querySelectorAll('[data-mp3]').forEach(b => b.addEventListener('click', () => {
    mp3Toggle(mp3State.rec, +b.dataset.mp3);
    mp3Bar();
  }));

  view.querySelectorAll('[data-dl]').forEach(b => b.addEventListener('click', async () => {
    const n = +b.dataset.dl;
    if (await qaHas(mp3State.rec, n)) { toast('السورة متاحة أوفلاين بالفعل'); return; }
    b.textContent = '⏳';
    try { await qaSaveOne(mp3State.rec, n); toast('السورة اتحملت — تشتغل أوفلاين'); }
    catch (e) { toast('التحميل فشل، جرّب تاني'); }
    paintDl();
  }));

  mp3RowsPaint();
  if (mp3State.playing || !mp3Audio.paused) mp3Bar();
});
