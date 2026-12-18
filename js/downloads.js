/* نور — تحميل القرآن للاستخدام أوفلاين (Cache Storage) */

const QAUDIO_CACHE = 'nour-quran-audio';
const QAUDIO_RECS = ['basit', 'minshawi', 'alafasy'];

function qaUrl(rec, n) {
  const r = RECITERS[rec] || RECITERS.alafasy;
  return r.url + pad3(n) + '.mp3';
}

async function qaCache() { return caches.open(QAUDIO_CACHE); }

async function qaHas(rec, n) {
  try {
    const c = await qaCache();
    return !!(await c.match(qaUrl(rec, n)));
  } catch (e) { return false; }
}

/* يرجع لينك التشغيل: من الكاش لو متحمّل (بيشتغل أوفلاين)، وإلا من النت */
async function qaSrc(rec, n) {
  const url = qaUrl(rec, n);
  try {
    const c = await qaCache();
    const hit = await c.match(url);
    if (hit) {
      const blob = await hit.blob();
      if (!qaBlobs[url]) qaBlobs[url] = URL.createObjectURL(blob);
      return qaBlobs[url];
    }
  } catch (e) {}
  return url;
}
const qaBlobs = {};

async function qaSaveOne(rec, n) {
  const url = qaUrl(rec, n);
  const c = await qaCache();
  if (await c.match(url)) return true;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  await c.put(url, res.clone());
  return true;
}

async function qaDelete(rec, n) {
  const url = qaUrl(rec, n);
  try {
    const c = await qaCache();
    await c.delete(url);
    if (qaBlobs[url]) { URL.revokeObjectURL(qaBlobs[url]); delete qaBlobs[url]; }
  } catch (e) {}
}

async function qaDeleteAll(rec) {
  for (let n = 1; n <= 114; n++) await qaDelete(rec, n);
}

async function qaSavedList(rec) {
  const c = await qaCache();
  const keys = await c.keys();
  const out = [];
  keys.forEach(req => {
    const m = req.url.match(/audio\/([^/]+)\/(?:r\d+\/)?(\d{3})\.mp3$/);
    if (!m) return;
    const r = Object.keys(RECITERS).find(k => RECITERS[k].url.includes(m[1]));
    if (r === rec) out.push(+m[2]);
  });
  return out.sort((a, b) => a - b);
}

async function qaUsage() {
  const c = await qaCache();
  const keys = await c.keys();
  let bytes = 0;
  for (const k of keys) {
    const r = await c.match(k);
    if (r) { const b = await r.blob(); bytes += b.size; }
  }
  return { count: keys.length, bytes };
}

/* تقدير الحجم من جدول محفوظ (بايت لكل سورة) */
let QA_SIZES = null;
async function qaSizes() {
  if (QA_SIZES) return QA_SIZES;
  try { QA_SIZES = await getJSON('data/quran-audio.json'); } catch (e) { QA_SIZES = {}; }
  return QA_SIZES;
}
async function qaRecSize(rec) {
  const s = await qaSizes();
  const arr = s[rec] || [];
  return arr.reduce((a, b) => a + (b || 0), 0);
}
async function qaSuarSize(rec, n) {
  const s = await qaSizes();
  const arr = s[rec] || [];
  return arr[n - 1] || 0;
}

function mb(bytes) { return (bytes / 1048576).toFixed(bytes > 10485760 ? 0 : 1); }

/* ---------- تحميل الكل ---------- */
let qaJob = null; // {rec, i, done, failed, total, stop, pause}

function qaJobStop() { if (qaJob) qaJob.stop = true; }
function qaJobPause() { if (qaJob) qaJob.pause = !qaJob.pause; }

async function qaDownloadAll(rec, onTick) {
  if (qaJob && !qaJob.stop) return;
  qaJob = { rec, i: 0, done: 0, failed: 0, total: 114, stop: false, pause: false };
  for (let n = 1; n <= 114; n++) {
    if (qaJob.stop) break;
    while (qaJob.pause && !qaJob.stop) await new Promise(r => setTimeout(r, 400));
    if (qaJob.stop) break;
    qaJob.i = n;
    if (await qaHas(rec, n)) { qaJob.done++; onTick && onTick(qaJob); continue; }
    let ok = false;
    for (let attempt = 0; attempt < 2 && !ok; attempt++) {
      try { await qaSaveOne(rec, n); ok = true; } catch (e) { ok = false; }
    }
    if (ok) qaJob.done++; else qaJob.failed++;
    onTick && onTick(qaJob);
  }
  qaJob.finished = true;
  onTick && onTick(qaJob);
  return qaJob;
}

/* ---------- صفحة التحميلات ---------- */
route('/downloads', async (view) => {
  setTitle('التحميلات', 'القرآن أوفلاين');
  const s = App.settings;
  if (!RECITERS[s.reciter]) s.reciter = 'alafasy';
  const sizes = await qaSizes();
  const usage = await qaUsage();

  view.innerHTML = `${backBar()}
    <div class="card" style="display:flex;gap:12px;align-items:center">
      <div style="font-size:1.6rem">⬇️</div>
      <div style="flex:1;font-size:.84rem;line-height:1.8">نزّل السور على جهازك مرة واحدة، وبعدها تسمعها من غير إنترنت.</div>
    </div>
    <div class="h2"><span class="dot"></span>القارئ</div>
    <div class="chips" style="flex-wrap:wrap">
      ${QAUDIO_RECS.map(k => `<button class="chip ${s.reciter === k ? 'on' : ''}" data-qrec="${k}">${esc(RECITERS[k].name)}</button>`).join('')}
    </div>
    <div class="card" id="qrec-box" style="margin-top:12px"></div>
    <div class="h2"><span class="dot"></span>المحمّل على الجهاز</div>
    <div class="card" id="qsaved"></div>
    <div class="note">لو المساحة قليلة، نزّل السور اللي بتسمعها بس. التطبيق بيقولك الحجم قبل ما تبدأ.</div>`;

  const box = $('#qrec-box', view);
  const savedBox = $('#qsaved', view);

  async function paintRec() {
    const rec = s.reciter;
    const total = await qaRecSize(rec);
    const list = await qaSavedList(rec);
    const savedBytes = list.reduce((a, n) => a + ((sizes[rec] || [])[n - 1] || 0), 0);
    box.innerHTML = `
      <div class="kv"><span>حجم القرآن كامل — ${esc(RECITERS[rec].name)}</span><span>${total ? mb(total) + ' ميجا' : '—'}</span></div>
      <div class="kv"><span>المحمّل من القارئ ده</span><span>${ar(list.length)} سورة — ${mb(savedBytes)} ميجا</span></div>
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
        <button class="chip on" id="dl-all">⬇️ حمّل كل السور</button>
        <button class="chip" id="dl-pause" hidden>⏸️ وقّف مؤقتًا</button>
        <button class="chip" id="dl-stop" hidden>⏹️ إلغاء</button>
        <button class="chip" id="dl-del" ${list.length ? '' : 'hidden'}>🗑️ امسح المحمّل</button>
      </div>
      <div class="note" id="dl-prog"></div>`;
    bindRec(list);
  }

  function bindRec(list) {
    const rec = s.reciter;
    $('#dl-all', box).addEventListener('click', async () => {
      if (qaJob && !qaJob.finished && !qaJob.stop) { toast('فيه تحميل شغال بالفعل'); return; }
      const total = await qaRecSize(rec);
      let est = '؟';
      try {
        if (navigator.storage && navigator.storage.estimate) {
          const e = await navigator.storage.estimate();
          est = mb(e.quota - e.usage) + ' ميجا فاضلة';
        }
      } catch (e) {}
      if (total && total > 0 && est !== '؟') {
        const free = parseFloat(est);
        if (free < (total / 1048576) * 1.15) {
          const go = confirm('المساحة الفاضلة على الجهاز ' + est + ' والحجم المطلوب ' + mb(total) + ' ميجا. تحب نكمل؟');
          if (!go) return;
        }
      }
      $('#dl-all', box).hidden = true;
      $('#dl-pause', box).hidden = false;
      $('#dl-stop', box).hidden = false;
      const prog = $('#dl-prog', box);
      await qaDownloadAll(rec, (j) => {
        const pct = Math.round(((j.done + j.failed) / j.total) * 100);
        prog.textContent = 'بنزّل… ' + ar(pct) + '٪ — ' + ar(j.done) + ' من ' + ar(j.total) + ' سورة' + (j.failed ? ' (' + ar(j.failed) + ' فشلت)' : '');
      });
      const j = qaJob;
      prog.textContent = j.stop ? 'اتلغى التحميل — اللي نزل فضل محفوظ.' : 'خلص التحميل: ' + ar(j.done) + ' سورة' + (j.failed ? '، ' + ar(j.failed) + ' فشلت — جرّب تاني' : ' ✓');
      $('#dl-pause', box).hidden = true;
      $('#dl-stop', box).hidden = true;
      $('#dl-all', box).hidden = false;
      paintSaved();
    });
    $('#dl-pause', box).addEventListener('click', () => {
      qaJobPause();
      $('#dl-pause', box).textContent = qaJob && qaJob.pause ? '▶️ كمّل' : '⏸️ وقّف مؤقتًا';
    });
    $('#dl-stop', box).addEventListener('click', () => { qaJobStop(); toast('بنوقف…'); });
    const delBtn = $('#dl-del', box);
    if (delBtn) delBtn.addEventListener('click', async () => {
      if (!confirm('تمسح كل سور ' + RECITERS[rec].name + ' المحمّلة؟')) return;
      await qaDeleteAll(rec);
      toast('اتمسحت');
      paintRec(); paintSaved();
    });
  }

  async function paintSaved() {
    const u = await qaUsage();
    const q = await getJSON('data/quran.json');
    const all = [];
    for (const rec of QAUDIO_RECS) {
      const list = await qaSavedList(rec);
      if (list.length) all.push({ rec, list });
    }
    if (!all.length) {
      savedBox.innerHTML = '<div class="empty">مفيش حاجة محمّلة لحد الآن</div>';
    } else {
      savedBox.innerHTML = `<div class="kv"><span>المساحة المستخدمة</span><span>${mb(u.bytes)} ميجا</span></div>` +
        all.map(g => `<div style="margin-top:10px"><div style="font-weight:700;margin-bottom:6px">${esc(RECITERS[g.rec].name)} — ${ar(g.list.length)} سورة</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">${g.list.map(n => `<button class="chip" data-play="${g.rec}:${n}">${esc(q[n - 1].name)}</button>`).join('')}</div>
          <button class="chip" data-delrec="${g.rec}" style="margin-top:8px">🗑️ امسح ${esc(RECITERS[g.rec].name)}</button></div>`).join('');
      savedBox.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', async () => {
        const [rec, n] = b.dataset.play.split(':');
        const src = await qaSrc(rec, +n);
        const a = document.getElementById('dl-audio') || (() => {
          const el2 = document.createElement('audio');
          el2.id = 'dl-audio'; el2.controls = true; el2.style.width = '100%'; el2.style.marginTop = '10px';
          savedBox.appendChild(el2); return el2;
        })();
        a.src = src; a.play().catch(() => {});
      }));
      savedBox.querySelectorAll('[data-delrec]').forEach(b => b.addEventListener('click', async () => {
        if (!confirm('تمسح كل سور ' + RECITERS[b.dataset.delrec].name + '؟')) return;
        await qaDeleteAll(b.dataset.delrec);
        paintRec(); paintSaved();
      }));
    }
  }

  view.querySelectorAll('[data-qrec]').forEach(b => b.addEventListener('click', () => {
    s.reciter = b.dataset.qrec; saveSettings();
    view.querySelectorAll('[data-qrec]').forEach(x => x.classList.toggle('on', x === b));
    paintRec();
  }));

  await paintRec();
  await paintSaved();
});
