/* نور — القرآن الكريم: الفهرس والقارئ والتفسير والصوت */
route('/quran', async (view) => {
  setTitle('القرآن الكريم', '١١٤ سورة — نص عثماني من مشروع تنزيل');
  const q = await getJSON('data/quran.json');
  const s = App.settings;
  view.innerHTML = `
    <div class="search"><span>🔍</span><input id="q-search" placeholder="دوّر على سورة بالاسم أو الرقم" autocomplete="off"></div>
    <div class="card" style="margin-top:12px;display:flex;align-items:center;gap:12px;cursor:pointer" onclick="location.hash='#/surah/${s.lastSurah}?a=${s.lastAyah}'">
      <div style="font-size:1.6rem">📖</div>
      <div style="flex:1">
        <div style="font-weight:700">كمّل قراءتك</div>
        <div style="font-size:.8rem;color:var(--muted)">سورة ${esc(q[s.lastSurah - 1].name)} — آية ${ar(s.lastAyah)}</div>
      </div>
      <div style="color:var(--primary);font-size:1.3rem">‹</div>
    </div>
    <div class="h2"><span class="dot"></span>السور</div>
    <div class="list" id="sura-list"></div>
    <div class="src-line">النص: مشروع تنزيل للقرآن الكريم (tanzil.net) — رواية حفص عن عاصم، الرسم العثماني. التفسير: التفسير الميسر.</div>`;
  const list = $('#sura-list', view);
  const draw = (filter) => {
    list.innerHTML = q.filter(x => !filter || x.name.includes(filter) || String(x.n) === filter || x.tname.toLowerCase().includes(filter.toLowerCase()))
      .map(x => `<div class="row-item" onclick="location.hash='#/surah/${x.n}'">
        <div class="idx">${ar(x.n)}</div>
        <div class="t">${esc(x.name)}<div class="s">${x.type} — ${ar(x.ayat.length)} آية</div></div>
      </div>`).join('') || '<div class="empty">مفيش نتائج</div>';
  };
  draw('');
  $('#q-search', view).addEventListener('input', e => draw(e.target.value.trim()));
});

async function tafsirFor(n) {
  try { return await getJSON('data/tafsir/' + n + '.json'); } catch (e) { return null; }
}

route('/surah/:n', async (view, n, q) => {
  const num = parseInt(n, 10);
  const data = await getJSON('data/quran.json');
  const surah = data[num - 1];
  if (!surah) { view.innerHTML = '<div class="empty">السورة مش موجودة</div>'; return; }
  setTitle(surah.name, surah.type + ' — ' + ar(surah.ayat.length) + ' آية');
  const s = App.settings;
  if (!RECITERS[s.reciter]) s.reciter = 'alafasy';
  const rec = RECITERS[s.reciter] || RECITERS.alafasy;
  const audioUrl = qaUrl(s.reciter, num);
  const focus = q && q.a ? parseInt(q.a, 10) : 0;

  view.innerHTML = `${backBar()}
    <div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div>
          <div style="font-size:1.3rem;font-weight:700">سورة ${esc(surah.name)}</div>
          <div style="font-size:.78rem;color:var(--muted)">${surah.type} — ${ar(surah.ayat.length)} آية — ترتيبها ${ar(num)}</div>
        </div>
        <button class="mini" id="dl-audio">⬇️ نزّل الصوت</button>
      </div>
      <audio id="qa" controls preload="none" src="${audioUrl}"></audio>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
        ${Object.entries(RECITERS).map(([k, r]) => `<button class="mini ${k === s.reciter ? 'on' : ''}" data-rec="${k}">${esc(r.name)}</button>`).join('')}
      </div>
    </div>
    <div class="card" style="margin-top:12px">
      ${num !== 1 && num !== 9 ? '<div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' : ''}
      <div id="ayat"></div>
    </div>
    <div class="src-line">النص العثماني: مشروع تنزيل. التفسير: التفسير الميسر (مجمع الملك فهد لطباعة المصحف الشريف).</div>`;

  const ayatBox = $('#ayat', view);
  let tafsir = null, showT = false;
  const draw = () => {
    ayatBox.innerHTML = surah.ayat.map((t, i) => `
      <div class="ayah" id="a${i + 1}">
        <div class="txt">${esc(t)} <span class="no">${ar(i + 1)}</span></div>
        <div class="acts">
          <button class="mini" data-taf="${i + 1}">تفسير</button>
          <button class="mini" data-copy="${i + 1}">نسخ</button>
        </div>
        <div class="taf" data-box="${i + 1}"></div>
      </div>`).join('');
  };
  draw();

  ayatBox.addEventListener('click', async (e) => {
    const taf = e.target.closest('[data-taf]');
    const cp = e.target.closest('[data-copy]');
    if (taf) {
      const a = taf.dataset.taf;
      const box = ayatBox.querySelector('[data-box="' + a + '"]');
      if (box.dataset.open === '1') { box.innerHTML = ''; box.dataset.open = '0'; taf.classList.remove('on'); return; }
      box.innerHTML = '<div class="tafsir">بيحمّل…</div>';
      if (!tafsir) tafsir = await tafsirFor(num);
      const txt = tafsir ? (tafsir[a] || 'مفيش تفسير لهذه الآية.') : 'تعذر تحميل التفسير — تأكد إن فيه نت.';
      box.innerHTML = '<div class="tafsir">' + esc(txt).replace(/\n/g, '<br>') + '<div class="src">المصدر: التفسير الميسر</div></div>';
      box.dataset.open = '1'; taf.classList.add('on');
    }
    if (cp) {
      const a = +cp.dataset.copy;
      try { await navigator.clipboard.writeText(surah.ayat[a - 1]); toast('تم النسخ'); } catch (err) { toast('النسخ مش متاح'); }
    }
  });

  const setSrc = async (el2) => {
    const src = await qaSrc(s.reciter, num);
    el2.src = src;
    el2.load();
    const dl = $('#dl-audio', view);
    if (dl) {
      const has = await qaHas(s.reciter, num);
      dl.textContent = has ? '✓ متاحة أوفلاين' : '⬇️ نزّل الصوت';
      dl.classList.toggle('on', has);
    }
  };
  setSrc($('#qa', view));
  view.querySelectorAll('[data-rec]').forEach(b => b.addEventListener('click', () => {
    s.reciter = b.dataset.rec;
    saveSettings();
    view.querySelectorAll('[data-rec]').forEach(x => x.classList.toggle('on', x === b));
    setSrc($('#qa', view));
    toast('القارئ: ' + RECITERS[s.reciter].name);
  }));

  $('#dl-audio', view).addEventListener('click', async () => {
    const btn = $('#dl-audio', view);
    if (await qaHas(s.reciter, num)) { toast('السورة متاحة أوفلاين بالفعل'); return; }
    btn.textContent = '⏳ بنزّل…';
    try {
      await qaSaveOne(s.reciter, num);
      btn.textContent = '✓ متاحة أوفلاين';
      btn.classList.add('on');
      await setSrc($('#qa', view));
      toast('السورة اتحملت — هتشتغل أوفلاين');
    } catch (e) {
      btn.textContent = '⬇️ نزّل الصوت';
      toast('التحميل فشل، جرّب تاني');
    }
  });

  // bookmark
  const audio = $('#qa', view);
  const savePos = () => { s.lastSurah = num; s.lastAyah = Math.max(1, s.lastAyah); saveSettings(); };
  savePos();

  if (focus) {
    setTimeout(() => {
      const node = document.getElementById('a' + focus);
      if (node) node.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 200);
  }

  // track reading position on scroll
  let lastSeen = 1;
  window.onscroll = () => {
    const nodes = ayatBox.querySelectorAll('.ayah');
    for (const nd of nodes) {
      const r = nd.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.6) lastSeen = +nd.id.slice(1);
    }
    if (lastSeen !== s.lastAyah) { s.lastSurah = num; s.lastAyah = lastSeen; saveSettings(); }
  };
  view._cleanup = () => { window.onscroll = null; };
});
