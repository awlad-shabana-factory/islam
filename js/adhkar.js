/* نور — الأذكار والأدعية والأسماء الحسنى */
const AR_NUM = { 'واحدة': 1, 'مرة': 1, 'مرتين': 2, 'اثنتين': 2, 'اثنين': 2, 'ثلاث': 3, 'ثلاثا': 3, 'ثلاثاً': 3, 'أربع': 4, 'أربعا': 4, 'أربعاً': 4, 'خمس': 5, 'خمسا': 5, 'خمساً': 5, 'ست': 6, 'ستا': 6, 'سبع': 7, 'سبعا': 7, 'سبعاً': 7, 'ثمان': 8, 'تسع': 9, 'عشر': 10, 'عشرا': 10, 'عشراً': 10, 'إحدى': 1, 'إحدى عشرة': 11, 'اثنتي عشرة': 12, 'مائة': 100, 'مئة': 100, 'ألف': 1000 };
function dhikrCount(text) {
  const m = text.match(/\(([^)]{3,30})\)/);
  if (!m) return 0;
  const inside = m[1];
  if (!/مرة|مرات|مرتين/.test(inside)) return 0;
  for (const k of Object.keys(AR_NUM)) if (inside.includes(k)) return AR_NUM[k];
  return 0;
}

route('/adhkar', async (view) => {
  setTitle('الأذكار', 'حصن المسلم — بمصادرها');
  const d = await getJSON('data/adhkar.json');
  const featured = ['أذكار الصباح والمساء', 'أذكار النوم', 'أذكار الاستيقاظ من النوم'];
  const fi = d.chapters.map((c, i) => [c, i]).filter(([c]) => featured.some(f => c.title.includes(f)));
  view.innerHTML = `
    <div class="grid">
      ${fi.map(([c, i]) => `<div class="tile" onclick="location.hash='#/adhkar/${i}'">
        <div class="em">${c.title.includes('صباح') ? '🌅' : c.title.includes('النوم') ? '🌙' : '☀️'}</div>
        <div class="lbl">${esc(c.title.replace('أذكار ', ''))}</div>
        <div class="hint">${ar(c.items.length)} ذكر</div></div>`).join('')}
      <div class="tile" onclick="location.hash='#/duas'"><div class="em">🤲</div><div class="lbl">أدعية</div><div class="hint">قرآنية ونبوية</div></div>
      <div class="tile" onclick="location.hash='#/names'"><div class="em">✨</div><div class="lbl">أسماء الله</div><div class="hint">٩٩ اسمًا</div></div>
      <div class="tile" onclick="location.hash='#/tasbih'"><div class="em">📿</div><div class="lbl">تسبيح</div><div class="hint">عداد</div></div>
    </div>
    <div class="h2"><span class="dot"></span>كل أبواب الأذكار (${ar(d.chapters.length)})</div>
    <div class="search" style="margin-bottom:10px"><span>🔍</span><input id="ad-search" placeholder="دوّر على ذكر أو باب" autocomplete="off"></div>
    <div class="list" id="ad-list"></div>
    <div class="src-line">المصدر: ${esc(d.book)}. كل ذكر مع تخريجه كما في الكتاب.</div>`;
  const list = $('#ad-list', view);
  const draw = (f) => {
    list.innerHTML = d.chapters.map((c, i) => [c, i])
      .filter(([c]) => !f || c.title.includes(f) || c.items.some(x => x.t.includes(f)))
      .map(([c, i]) => `<div class="row-item" onclick="location.hash='#/adhkar/${i}'">
        <div class="idx">${ar(i + 1)}</div><div class="t">${esc(c.title)}<div class="s">${ar(c.items.length)} ذكر</div></div></div>`).join('') || '<div class="empty">مفيش نتائج</div>';
  };
  draw('');
  $('#ad-search', view).addEventListener('input', e => draw(e.target.value.trim()));
});

route('/adhkar/:i', async (view, i) => {
  const idx = parseInt(i, 10);
  const d = await getJSON('data/adhkar.json');
  const ch = d.chapters[idx];
  if (!ch) { view.innerHTML = '<div class="empty">الباب مش موجود</div>'; return; }
  setTitle(ch.title, ar(ch.items.length) + ' ذكر');
  const key = 'nour.dhikr.' + todayKey() + '.' + idx;
  let counts = {};
  try { counts = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) {}
  let audioMap = {};
  try { audioMap = await getJSON('data/adhkar-audio.json'); } catch (e) {}
  const aUrl = audioMap[ch.title];
  view.innerHTML = `${backBar()}
    ${aUrl ? `<div class="card" style="margin-bottom:10px"><div style="font-size:.85rem;color:var(--muted);margin-bottom:6px">🎧 اسمع الباب بصوت الشيخ حمد الدريهم</div>
      <audio controls preload="none" src="${aUrl}"></audio>
      <button class="mini" id="dl-ad" style="margin-top:8px">⬇️ نزّله أوفلاين</button></div>` : ''}
    <div class="note">دوس على الزرار كل مرة تقول الذكر. المصدر مكتوب تحت كل ذكر.</div>
    <div id="items"></div>
    <div class="src-line">المصدر: ${esc(d.book)}.</div>`;
  const dl = $('#dl-ad', view);
  if (dl) dl.addEventListener('click', async () => {
    try { const c = await caches.open('nour-audio'); await c.add(aUrl); toast('اتحمل — هيشتغل أوفلاين'); }
    catch (e) { toast('التحميل فشل'); }
  });
  const box = $('#items', view);
  box.innerHTML = ch.items.map((it, k) => {
    const need = dhikrCount(it.t);
    const done = counts[k] || 0;
    return `<div class="dhikr">
      <div class="txt">${esc(it.t)}</div>
      ${it.s ? `<div class="foot">📎 ${esc(it.s)}</div>` : ''}
      <div class="bar">
        <button class="cbtn ${need && done >= need ? 'done' : ''}" data-k="${k}" data-need="${need}">
          ${need ? 'عدّ' : 'سبّح'}
        </button>
        <span class="ccount" id="c${k}">${ar(done)}${need ? ' / ' + ar(need) : ''}</span>
      </div>
    </div>`;
  }).join('');
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const k = +b.dataset.k, need = +b.dataset.need;
    counts[k] = (counts[k] || 0) + 1;
    localStorage.setItem(key, JSON.stringify(counts));
    document.getElementById('c' + k).textContent = ar(counts[k]) + (need ? ' / ' + ar(need) : '');
    vibrate(10);
    if (need && counts[k] >= need) { b.classList.add('done'); toast('تم ✓'); vibrate([20, 40, 20]); }
  });
});

/* ---------------- الأدعية ---------------- */
route('/duas', async (view) => {
  setTitle('الأدعية المأثورة', 'قرآنية ونبوية بمصادرها');
  const d = await getJSON('data/duas.json');
  view.innerHTML = `<div class="grid">
    ${d.cats.map((c, i) => `<div class="tile" onclick="location.hash='#/duas/${i}'">
      <div class="em">${['📖', '🤲', '🛡️'][i] || '🤲'}</div>
      <div class="lbl">${esc(c.title)}</div><div class="hint">${ar(c.items.length)} دعاء</div></div>`).join('')}
  </div>`;
});

route('/duas/:i', async (view, i) => {
  const idx = parseInt(i, 10);
  const d = await getJSON('data/duas.json');
  const c = d.cats[idx];
  if (!c) { view.innerHTML = '<div class="empty">مش موجود</div>'; return; }
  setTitle(c.title, c.sub + ' — ' + ar(c.items.length) + ' دعاء');
  view.innerHTML = `${backBar()}<div id="items"></div>`;
  $('#items', view).innerHTML = c.items.map(it => `<div class="dhikr">
      <div class="txt">${esc(it.text)}</div>
      ${it.info ? `<div class="foot">📎 ${esc(it.info)}</div>` : ''}
    </div>`).join('');
});

/* ---------------- أسماء الله الحسنى ---------------- */
route('/names', async (view) => {
  setTitle('أسماء الله الحسنى', '٩٩ اسمًا بمعانيها');
  const d = await getJSON('data/names.json');
  view.innerHTML = `<div class="note">اضغط على الاسم تشوف معناه وشرحه والأدلة.</div>
    <div class="list" id="nm-list"></div>
    <div class="src-line">المصدر: ${esc(d.book)}.</div>`;
  const list = $('#nm-list', view);
  list.innerHTML = d.names.map((n, i) => `
    <div class="card" data-i="${i}" style="cursor:pointer">
      <div style="display:flex;align-items:center;gap:10px">
        <div class="idx" style="min-width:34px;height:34px;border-radius:10px;background:var(--bg2);display:grid;place-items:center;font-size:.8rem">${ar(n.id)}</div>
        <div style="flex:1"><div style="font-size:1.25rem;font-weight:700">${esc(n.ar)}</div>
        <div style="font-size:.82rem;color:var(--muted)">${esc(n.meaning)}</div></div>
      </div>
      <div class="body" hidden style="margin-top:10px;font-size:.9rem;line-height:1.9">
        ${esc(n.expl).replace(/\n/g, '<br>')}
        ${(n.quran || []).length ? '<div class="foot" style="margin-top:8px"><b>من القرآن:</b><br>' + n.quran.map(x => esc(x)).join('<br>') + '</div>' : ''}
        ${(n.hadith || []).length ? '<div class="foot"><b>من السنة:</b><br>' + n.hadith.map(x => esc(x)).join('<br>') + '</div>' : ''}
      </div>
    </div>`).join('');
  list.addEventListener('click', (e) => {
    const c = e.target.closest('.card'); if (!c) return;
    const b = c.querySelector('.body'); if (b) b.hidden = !b.hidden;
  });
});
