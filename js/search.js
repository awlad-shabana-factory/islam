/* نور — البحث الشامل */
const AR_NORM = (s) => String(s || '')
  .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه')
  .toLowerCase();

let SEARCH_INDEX = null;
async function buildIndex() {
  if (SEARCH_INDEX) return SEARCH_INDEX;
  const idx = [];
  const [q, ad, nm, du, riy, nw] = await Promise.all([
    getJSON('data/quran.json'), getJSON('data/adhkar.json'), getJSON('data/names.json'),
    getJSON('data/duas.json'), getJSON('data/hadith/riyad.json'), getJSON('data/hadith/nawawi.json'),
  ]);
  q.forEach((s, si) => s.ayat.forEach((t, ai) => idx.push({ k: 'quran', t: 'سورة ' + s.name + ' — آية ' + (ai + 1), x: t, h: '#/surah/' + s.n + '?a=' + (ai + 1) })));
  ad.chapters.forEach((c, ci) => c.items.forEach((it, ii) => idx.push({ k: 'dhikr', t: c.title, x: it.t, h: '#/adhkar/' + ci })));
  nm.names.forEach(n => idx.push({ k: 'name', t: n.ar, x: n.meaning + ' ' + (n.expl || ''), h: '#/names' }));
  du.cats.forEach((c, ci) => c.items.forEach(it => idx.push({ k: 'dua', t: c.title, x: it.text, h: '#/duas/' + ci })));
  riy.books.forEach((b, bi) => b.hadiths.forEach(h => idx.push({ k: 'hadith', t: b.name + ' — حديث ' + h.n, x: h.t, h: '#/hadith/riyad/' + bi })));
  nw.hadiths.forEach(h => idx.push({ k: 'hadith', t: 'الأربعين النووية — ' + h.n, x: h.t, h: '#/hadith/nawawi' }));
  idx.forEach(o => { o.n = AR_NORM(o.x); o.nt = AR_NORM(o.t); });
  SEARCH_INDEX = idx;
  return idx;
}

const KIND_LABEL = { quran: 'قرآن', dhikr: 'ذكر', name: 'اسم من أسماء الله', dua: 'دعاء', hadith: 'حديث' };

route('/search', async (view, q) => {
  setTitle('بحث', 'في القرآن والأحاديث والأذكار والأدعية');
  view.innerHTML = `
    <div class="search"><span>🔍</span><input id="s-in" placeholder="اكتب كلمة… مثل: الصبر، الجنة، النية" autocomplete="off" value="${esc(q && q.q ? q.q : '')}"></div>
    <div class="chips" id="kinds">
      <button class="chip on" data-k="">الكل</button>
      <button class="chip" data-k="quran">قرآن</button>
      <button class="chip" data-k="hadith">حديث</button>
      <button class="chip" data-k="dhikr">أذكار</button>
      <button class="chip" data-k="dua">أدعية</button>
      <button class="chip" data-k="name">أسماء الله</button>
    </div>
    <div id="res" class="list"></div>
    <div class="src-line">البحث بيشتغل جوّه التطبيق على النصوص المحملة (القرآن، رياض الصالحين، الأربعين النووية، الأذكار، الأدعية، الأسماء) — بدون إنترنت.</div>`;
  const res = $('#res', view);
  let kind = '';
  res.innerHTML = '<div class="empty">اكتب كلمة وابدأ البحث…</div>';
  let idx = null;
  const doSearch = async () => {
    const term = AR_NORM($('#s-in', view).value.trim());
    if (term.length < 2) { res.innerHTML = '<div class="empty">اكتب كلمتين على الأقل</div>'; return; }
    res.innerHTML = '<div class="empty">بيدوّر…</div>';
    idx = idx || await buildIndex();
    const hits = [];
    for (const o of idx) {
      if (kind && o.k !== kind) continue;
      if (o.n.includes(term) || o.nt.includes(term)) {
        hits.push(o);
        if (hits.length > 300) break;
      }
    }
    res.innerHTML = hits.length ? hits.map(o => `<div class="row-item" onclick="location.hash='${o.h}'">
        <div class="idx" style="font-size:.65rem">${KIND_LABEL[o.k]}</div>
        <div class="t" style="font-size:.92rem">${esc(o.t)}
          <div class="s" style="font-size:.8rem;line-height:1.7;margin-top:2px">${esc(o.x.slice(0, 160))}${o.x.length > 160 ? '…' : ''}</div>
        </div></div>`).join('') : '<div class="empty">مفيش نتائج — جرّب كلمة تانية</div>';
  };
  $('#s-in', view).addEventListener('input', () => { clearTimeout(view._st); view._st = setTimeout(doSearch, 250); });
  view.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => {
    kind = b.dataset.k;
    view.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b));
    doSearch();
  }));
  if (q && q.q) doSearch();
});
