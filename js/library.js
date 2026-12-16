/* نور — الحديث والسيرة والقصص والأحكام */
route('/hadith', async (view) => {
  setTitle('الحديث النبوي', 'مراجع ودرجات');
  view.innerHTML = `<div class="grid">
    <div class="tile" onclick="location.hash='#/hadith/riyad'"><div class="em">📚</div><div class="lbl">رياض الصالحين</div><div class="hint">١٨٩٦ حديث بأبواب</div></div>
    <div class="tile" onclick="location.hash='#/hadith/nawawi'"><div class="em">🌟</div><div class="lbl">الأربعون النووية</div><div class="hint">٤٢ حديث</div></div>
    <div class="tile" onclick="location.hash='#/hadith/qudsi'"><div class="em">🕊️</div><div class="lbl">الأربعون القدسية</div><div class="hint">٤٠ حديث</div></div>
    <div class="tile" onclick="location.hash='#/hadith/kids'"><div class="em">🧒</div><div class="lbl">أحاديث للأطفال</div><div class="hint">٢٩ حديث قصير</div></div>
    <div class="tile" onclick="location.hash='#/search?t=hadith'"><div class="em">🔍</div><div class="lbl">بحث</div><div class="hint">في الأحاديث</div></div>
  </div>
  <div class="src-line">النصوص منسوخة آليًا من قاعدة بيانات sunnah.com (مجموعة Open Hadith Data). المرجع مكتوب مع كل حديث، والدرجة بتظهر للأحاديث اللي في الصحيحين.</div>`;
});

route('/hadith/riyad', async (view) => {
  const d = await getJSON('data/hadith/riyad.json');
  setTitle('رياض الصالحين', 'الإمام النووي — ' + ar(d.books.length) + ' كتاب');
  view.innerHTML = `${backBar()}<div class="note">${esc(d.note || '')}</div>
    <div class="list">${d.books.map((b, i) => `<div class="row-item" onclick="location.hash='#/hadith/riyad/${i}'">
      <div class="idx">${ar(i + 1)}</div><div class="t">${esc(b.name)}<div class="s">${ar(b.hadiths.length)} حديث</div></div></div>`).join('')}</div>
    <div class="src-line">المصدر: ${esc(d.title)}</div>`;
});

route('/hadith/riyad/:b', async (view, b) => {
  const d = await getJSON('data/hadith/riyad.json');
  const book = d.books[parseInt(b, 10)];
  if (!book) { view.innerHTML = '<div class="empty">مش موجود</div>'; return; }
  setTitle(book.name, ar(book.hadiths.length) + ' حديث');
  const chs = book.chapters || {};
  let lastCh = null;
  view.innerHTML = `${backBar()}<div id="hs"></div><div class="src-line">المصدر: ${esc(d.title)} — النص من sunnah.com</div>`;
  $('#hs', view).innerHTML = book.hadiths.map(h => {
    let head = '';
    if (h.c !== lastCh && h.c != null) {
      const nm = (chs[String(h.c)] || chs[h.c] || '').replace(/^[-\s]+/, '');
      if (nm) head = `<div class="h2"><span class="dot"></span>${esc(nm)}</div>`;
      lastCh = h.c;
    }
    return head + `<div class="dhikr">
      <div class="txt" style="font-size:1.02rem">${esc(h.t)}</div>
      <div class="foot">📎 ${h.r ? 'رواه ' + esc(h.r) : '—'}${h.g ? ' · ' + esc(h.g) : ''}</div>
    </div>`;
  }).join('');
});

async function flatHadith(file, title) {
  const d = await getJSON(file);
  setTitle(title, ar(d.hadiths.length) + ' حديث');
  const view = document.getElementById('view');
  view.innerHTML = `${backBar()}<div id="hs"></div><div class="src-line">المصدر: ${esc(d.title)} — النص من sunnah.com</div>`;
  $('#hs', view).innerHTML = d.hadiths.map(h => `<div class="dhikr">
      <div class="txth" style="font-size:.8rem;color:var(--muted);margin-bottom:6px">الحديث ${ar(h.n)}</div>
      <div class="txt" style="font-size:1.02rem">${esc(h.t)}</div>
      <div class="foot">📎 ${h.r ? 'رواه ' + esc(h.r) : '—'}${h.g ? ' · ' + esc(h.g) : ''}</div>
    </div>`).join('');
}
route('/hadith/nawawi', () => flatHadith('data/hadith/nawawi.json', 'الأربعون النووية'));
route('/hadith/qudsi', () => flatHadith('data/hadith/qudsi.json', 'الأربعون القدسية'));

/* ---------------- السيرة ---------------- */
const PAGE = 60;
route('/seerah', async (view) => {
  setTitle('السيرة النبوية', 'ابن هشام — مرتبة زمنيًا');
  const d = await getJSON('data/seerah.json');
  view.innerHTML = `${backBar()}
    <div class="note">السيرة من أول النسب والمولد لحد الوفاة، بالنص الأصلي لابن هشام.</div>
    <div class="h2"><span class="dot"></span>محطات</div>
    <div class="chips" style="flex-wrap:wrap">${d.milestones.map(m => `<button class="chip" onclick="location.hash='#/seerah/${m[1]}'">${esc(m[0])}</button>`).join('')}</div>
    <div class="h2"><span class="dot"></span>الفهرس</div>
    <div class="list" id="se-list"></div>
    <div style="text-align:center;margin-top:12px"><button class="chip" id="more">عرض المزيد</button></div>
    <div class="src-line">المصدر: ${esc(d.book)}. النص منسوخ من نسخة OpenITI المحققة، وعلامات الصفحات اتشالت.</div>`;
  let shown = PAGE;
  const draw = () => {
    $('#se-list', view).innerHTML = d.sections.slice(0, shown).map((s, i) => `<div class="row-item" onclick="location.hash='#/seerah/${i}'">
      <div class="idx">${ar(i + 1)}</div><div class="t" style="font-size:.95rem">${esc(s.t || 'مقطع')}</div></div>`).join('');
    $('#more', view).hidden = shown >= d.sections.length;
  };
  draw();
  $('#more', view).addEventListener('click', () => { shown += PAGE; draw(); });
});

route('/seerah/:i', async (view, i) => {
  const idx = parseInt(i, 10);
  const d = await getJSON('data/seerah.json');
  const s = d.sections[idx];
  if (!s) { view.innerHTML = '<div class="empty">مش موجود</div>'; return; }
  setTitle(s.t || 'السيرة', 'مقطع ' + ar(idx + 1) + ' من ' + ar(d.sections.length));
  view.innerHTML = `${backBar()}
    ${s.t ? '<div class="h2"><span class="dot"></span>' + esc(s.t) + '</div>' : ''}
    <div class="card"><div style="font-size:1.08rem;line-height:2.05;text-align:justify">${s.p.map(p => esc(p)).join('<br><br>')}</div></div>
    <div style="display:flex;justify-content:space-between;margin-top:12px">
      <button class="chip" onclick="location.hash='#/seerah/${idx - 1}'" ${idx === 0 ? 'disabled' : ''}>‹ السابق</button>
      <button class="chip" onclick="location.hash='#/seerah/${idx + 1}'" ${idx + 1 >= d.sections.length ? 'disabled' : ''}>التالي ›</button>
    </div>
    <div class="src-line">المصدر: ${esc(d.book)}</div>`;
});

/* ---------------- القصص ---------------- */
route('/stories', async (view) => {
  setTitle('القصص', 'أنبياء وصحابة وقصص القرآن');
  view.innerHTML = `<div class="grid">
    <div class="tile" onclick="location.hash='#/stories/prophets'"><div class="em">🕯️</div><div class="lbl">قصص الأنبياء</div><div class="hint">ابن كثير</div></div>
    <div class="tile" onclick="location.hash='#/stories/sahaba'"><div class="em">⚔️</div><div class="lbl">الصحابة</div><div class="hint">سير أعلام النبلاء</div></div>
    <div class="tile" onclick="location.hash='#/stories/quran'"><div class="em">📖</div><div class="lbl">قصص القرآن</div><div class="hint">ابن كثير</div></div>
  </div>
  <div class="src-line">كل القصص منقولة من كتب أهل العلم المعتمدة بدون إضافات، وكل مقطع مكتوب معاه اسم الكتاب.</div>`;
});

route('/stories/prophets', async (view) => {
  const d = await getJSON('data/stories/prophets.json');
  setTitle('قصص الأنبياء', 'ابن كثير');
  const keys = Object.keys(d.groups);
  view.innerHTML = `${backBar()}<div class="list">${keys.map(k => `<div class="row-item" onclick="location.hash='#/story/prophets/${encodeURIComponent(k)}'">
    <div class="idx">${ar(d.groups[k].length)}</div><div class="t">${esc(k)} عليه السلام</div></div>`).join('')}</div>
    <div class="src-line">المصدر: ${esc(d.book)}</div>`;
});
route('/stories/sahaba', async (view) => {
  const d = await getJSON('data/stories/sahaba.json');
  setTitle('قصص الصحابة', 'الذهبي');
  view.innerHTML = `${backBar()}<div class="list">${Object.keys(d.people).map(k => `<div class="row-item" onclick="location.hash='#/story/sahaba/${encodeURIComponent(k)}'">
    <div class="idx">👤</div><div class="t">${esc(k)}</div></div>`).join('')}</div>
    <div class="src-line">المصدر: ${esc(d.book)}</div>`;
});
route('/stories/quran', async (view) => {
  const d = await getJSON('data/stories/quran.json');
  setTitle('قصص القرآن', 'ابن كثير');
  view.innerHTML = `${backBar()}<div class="list">${d.items.map((s, i) => `<div class="row-item" onclick="location.hash='#/story/quran/${i}'">
    <div class="idx">${ar(i + 1)}</div><div class="t" style="font-size:.95rem">${esc(s.t)}</div></div>`).join('')}</div>
    <div class="src-line">المصدر: ${esc(d.book)}</div>`;
});

route('/story/:kind/:key', async (view, kind, key) => {
  const k = decodeURIComponent(key);
  if (kind === 'prophets') {
    const d = await getJSON('data/stories/prophets.json');
    const arr = d.groups[k] || [];
    setTitle(k, 'قصص الأنبياء — ' + ar(arr.length) + ' مقطع');
    view.innerHTML = backBar() + arr.map(s => `<div class="card" style="margin-bottom:10px">
      <div style="font-weight:700;margin-bottom:8px">${esc(s.t)}</div>
      <div style="font-size:1.02rem;line-height:2;text-align:justify">${s.b.split('\n').map(p => esc(p)).join('<br><br>')}</div>
    </div>`).join('') + `<div class="src-line">المصدر: ${esc(d.book)}</div>`;
  } else if (kind === 'sahaba') {
    const d = await getJSON('data/stories/sahaba.json');
    const p = d.people[k];
    setTitle(k, 'سير أعلام النبلاء');
    view.innerHTML = backBar() + `<div class="card"><div style="font-weight:700;margin-bottom:8px">${esc(p.t)}</div>
      <div style="font-size:1.02rem;line-height:2;text-align:justify">${p.b.split('\n').map(x => esc(x)).join('<br><br>')}</div></div>
      <div class="src-line">المصدر: ${esc(d.book)}</div>`;
  } else {
    const d = await getJSON('data/stories/quran.json');
    const s = d.items[parseInt(k, 10)];
    setTitle(s.t, 'قصص القرآن — ابن كثير');
    view.innerHTML = backBar() + `<div class="card"><div style="font-size:1.02rem;line-height:2;text-align:justify">${s.b.split('\n').map(x => esc(x)).join('<br><br>')}</div></div>
      <div class="src-line">المصدر: ${esc(d.book)}</div>`;
  }
});

/* ---------------- الأحكام ---------------- */
route('/fiqh', async (view) => {
  const d = await getJSON('data/fiqh.json');
  setTitle('أحكام مبسّطة', 'فتاوى الشيخ صالح الفوزان');
  view.innerHTML = `${backBar()}<div class="grid">
    ${Object.entries(d.topics).map(([k, v]) => `<div class="tile" onclick="location.hash='#/fiqh/${encodeURIComponent(k)}'">
      <div class="em">${k === 'الصلاة' ? '🕌' : k === 'الصيام' ? '🌙' : k === 'الزكاة' ? '💰' : '💧'}</div>
      <div class="lbl">${esc(k)}</div><div class="hint">${ar(v.length)} فتوى</div></div>`).join('')}
  </div>
  <div class="src-line">المصدر: ${esc(d.book)}. الفتاوى منقولة كما هي.</div>`;
});

route('/fiqh/:t', async (view, t) => {
  const d = await getJSON('data/fiqh.json');
  const k = decodeURIComponent(t);
  const arr = d.topics[k] || [];
  setTitle('أحكام ' + k, ar(arr.length) + ' فتوى');
  view.innerHTML = `${backBar()}<div class="list">${arr.map((x, i) => `<div class="card" data-i="${i}" style="cursor:pointer;margin-bottom:8px">
    <div style="font-weight:700">${esc(x.q)}</div>
    <div class="ans" hidden style="margin-top:10px;font-size:1rem;line-height:2;text-align:justify">${x.a.split('\n').map(p => esc(p)).join('<br><br>')}</div>
  </div>`).join('') || '<div class="empty">مفيش فتاوى في القسم ده</div>'}</div>
  <div class="src-line">المصدر: ${esc(d.book)}</div>`;
  view.addEventListener('click', (e) => {
    const c = e.target.closest('.card'); if (!c) return;
    const a = c.querySelector('.ans'); if (a) a.hidden = !a.hidden;
  });
});
