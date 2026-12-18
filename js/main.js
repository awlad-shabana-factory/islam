/* نور — الرئيسية والإعدادات والتشغيل */
route('/', async (view) => {
  setTitle('نور', 'تطبيقك الإسلامي — قرآن وأذكار ومواقيت');
  const s = App.settings;
  let pt = null, nextKey = null, nextTime = null;
  try { pt = prayerTimes(new Date()); nextKey = pt.nextPrayer(); nextTime = nextKey && nextKey !== 'none' ? pt.timeForPrayer(nextKey) : null; } catch (e) {}
  const hijri = (() => { try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); } catch (e) { return ''; } })();
  view.innerHTML = `
    <div class="hero">
      <div class="lbl">${esc(hijri)}</div>
      <div class="big">${nextTime ? 'الصلاة الجاية: ' + PRAYER_NAMES[nextKey] : 'أهلًا بيك'}</div>
      <div class="meta">${nextTime ? fmtTime(nextTime) + ' — ' + esc(getLoc().city) : ''}</div>
      <div class="next">⏳ <span id="home-count">—</span></div>
    </div>
    <div class="h2"><span class="dot"></span>الأقسام</div>
    <div class="grid3">
      ${[
        ['#/quran', '📖', 'القرآن', '١١٤ سورة'],
        ['#/adhkar', '📿', 'الأذكار', 'حصن المسلم'],
        ['#/prayer', '🕌', 'المواقيت', 'والتنبيه'],
        ['#/qibla', '🧭', 'القبلة', 'بوصلة'],
        ['#/tasbih', '⭕', 'تسبيح', 'عداد'],
        ['#/names', '✨', 'الأسماء', '٩٩ اسمًا'],
        ['#/duas', '🤲', 'أدعية', 'مأثورة'],
        ['#/hadith', '📚', 'الحديث', 'بالمراجع'],
        ['#/hadith/kids', '🧒', 'أحاديث الأطفال', 'قصيرة وسهلة'],
        ['#/seerah', '🌙', 'السيرة', 'ابن هشام'],
        ['#/stories', '🕯️', 'القصص', 'أنبياء وصحابة'],
        ['#/fiqh', '⚖️', 'أحكام', 'فتاوى'],
        ['#/search', '🔍', 'بحث', 'شامل'],
      ].map(([h, e, l, hint]) => `<div class="tile" onclick="location.hash='${h}'"><div class="em">${e}</div><div class="lbl">${l}</div><div class="hint">${hint}</div></div>`).join('')}
    </div>
    <div class="card" style="margin-top:14px;display:flex;align-items:center;gap:12px;cursor:pointer" onclick="location.hash='#/surah/${s.lastSurah}?a=${s.lastAyah}'">
      <div style="font-size:1.5rem">📖</div>
      <div style="flex:1"><div style="font-weight:700">كمّل قراءتك</div>
        <div style="font-size:.8rem;color:var(--muted)">آخر موضع: سورة ${ar(s.lastSurah)} آية ${ar(s.lastAyah)}</div></div>
      <div style="color:var(--primary);font-size:1.3rem">‹</div>
    </div>
    <div class="h2"><span class="dot"></span>ذكر اليوم</div>
    <div id="daily" class="card" style="font-size:1.05rem;line-height:2">…</div>
    <div class="card" style="margin-top:14px;display:flex;align-items:center;gap:12px;cursor:pointer" onclick="promptInstall()">
      <div style="font-size:1.4rem">📲</div>
      <div style="flex:1"><div style="font-weight:700">ثبّت التطبيق على الموبايل</div>
        <div style="font-size:.78rem;color:var(--muted)">من Chrome: ⋮ ← «تثبيت التطبيق» — هيبقى زي أي تطبيق على الشاشة</div></div>
      <div style="color:var(--primary);font-size:1.3rem">‹</div>
    </div>
    <div class="src-line">بدون إعلانات، بدون تتبع، بدون حسابات. النصوص من مصادرها المذكورة في كل قسم.</div>`;
  const upd = () => {
    const now = new Date();
    const p = prayerTimes(now);
    const nk = p.nextPrayer();
    const nt = nk && nk !== 'none' ? p.timeForPrayer(nk) : null;
    const c = document.getElementById('home-count');
    if (c) c.textContent = nt ? 'فاضل ' + fmtDuration(nt - now) + ' على ' + PRAYER_NAMES[nk] : '—';
  };
  upd();
  const t = setInterval(upd, 1000);
  view._cleanup = () => clearInterval(t);

  try {
    const d = await getJSON('data/adhkar.json');
    const ch = d.chapters.find(c => c.title.includes('أذكار الصباح والمساء')) || d.chapters[0];
    const item = ch.items[new Date().getDate() % ch.items.length];
    const box = document.getElementById('daily');
    if (box) box.innerHTML = esc(item.t) + (item.s ? `<div class="foot" style="font-size:.72rem;color:var(--muted);margin-top:6px">📎 ${esc(item.s)}</div>` : '');
  } catch (e) {}
});

route('/more', async (view) => {
  setTitle('المزيد', 'إعدادات ومعلومات');
  const s = App.settings;
  view.innerHTML = `
    <div class="list">
      <div class="row-item" onclick="location.hash='#/settings'"><div class="idx">⚙️</div><div class="t">الإعدادات</div></div>
      <div class="row-item" onclick="location.hash='#/radio'"><div class="idx">📻</div><div class="t">الراديو — إذاعات قرآن مباشرة</div></div>
      <div class="row-item" onclick="location.hash='#/mp3'"><div class="idx">🎧</div><div class="t">MP3 — القرآن كامل بالصوت</div></div>
      <div class="row-item" onclick="location.hash='#/downloads'"><div class="idx">⬇️</div><div class="t">التحميلات — القرآن أوفلاين</div></div>
      <div class="row-item" onclick="location.hash='#/offline'"><div class="idx">📴</div><div class="t">التحميل للأوفلاين</div></div>
      <div class="row-item" onclick="location.hash='#/about'"><div class="idx">ℹ️</div><div class="t">عن التطبيق والمصادر</div></div>
      <div class="row-item" onclick="promptInstall()"><div class="idx">📲</div><div class="t">تثبيت التطبيق على الشاشة</div></div>
    </div>
    <div class="card" style="margin-top:14px">
      <div class="kv"><span>الوضع الليلي</span><button class="chip" id="m-theme">${s.theme === 'dark' ? 'شغال' : 'مقفول'}</button></div>
      <div class="kv"><span>تنبيه الصلاة</span><button class="chip" id="m-notif">${s.notify ? 'شغال' : 'مقفول'}</button></div>
      <div class="kv"><span>حجم خط القرآن</span><span>${ar(s.fontSize.toFixed ? s.fontSize : s.fontSize)}</span></div>
    </div>`;
  $('#m-theme', view).addEventListener('click', () => { App.settings.theme = s.theme === 'dark' ? 'light' : 'dark'; s.theme = App.settings.theme; saveSettings(); render(); });
  $('#m-notif', view).addEventListener('click', async () => {
    if (!('Notification' in window)) { toast('الإشعارات مش مدعومة'); return; }
    if (s.notify) { s.notify = false; saveSettings(); render(); return; }
    const p = await Notification.requestPermission();
    if (p === 'granted') { s.notify = true; saveSettings(); toast('التنبيه شغال'); render(); } else toast('الإذن مرفوض');
  });
});

route('/settings', async (view) => {
  setTitle('الإعدادات', '');
  const s = App.settings;
  view.innerHTML = `${backBar()}
    <div class="card">
      <div class="kv"><span>الوضع الليلي</span><button class="chip" id="s-theme">${s.theme === 'dark' ? 'شغال' : 'مقفول'}</button></div>
      <div class="kv"><span>حجم خط القرآن</span><input type="range" min="1.2" max="2.6" step="0.1" value="${s.fontSize}" id="s-font" style="width:130px"></div>
      <div class="kv"><span>تنبيه الصلاة</span><button class="chip" id="s-notif">${s.notify ? 'شغال' : 'مقفول'}</button></div>
    </div>
    <div class="h2"><span class="dot"></span>القارئ</div>
    <div class="chips" style="flex-wrap:wrap">${Object.entries(RECITERS).map(([k, r]) => `<button class="chip ${s.reciter === k ? 'on' : ''}" data-r="${k}">${esc(r.name)}</button>`).join('')}</div>
    <div class="h2"><span class="dot"></span>طريقة حساب المواقيت</div>
    <div class="chips" style="flex-wrap:wrap">${Object.entries(METHODS).map(([k, v]) => `<button class="chip ${s.method === k ? 'on' : ''}" data-m="${k}">${esc(v)}</button>`).join('')}</div>
    <div class="h2"><span class="dot"></span>آخر موضع قراءة</div>
    <div class="card"><div class="kv"><span>سورة ${ar(s.lastSurah)} — آية ${ar(s.lastAyah)}</span>
      <button class="chip" onclick="location.hash='#/surah/${s.lastSurah}?a=${s.lastAyah}'">افتح</button></div></div>
    <div class="h2"><span class="dot"></span>تنظيف</div>
    <div class="card"><button class="chip" id="s-clear">امسح الكاش المحمّل (الصوت والتفسير)</button></div>`;
  $('#s-theme', view).addEventListener('click', () => { App.settings.theme = s.theme === 'dark' ? 'light' : 'dark'; saveSettings(); render(); });
  $('#s-font', view).addEventListener('input', e => { s.fontSize = +e.target.value; saveSettings(); });
  $('#s-notif', view).addEventListener('click', async () => {
    if (!('Notification' in window)) { toast('الإشعارات مش مدعومة'); return; }
    if (s.notify) { s.notify = false; saveSettings(); render(); return; }
    const p = await Notification.requestPermission();
    if (p === 'granted') { s.notify = true; saveSettings(); render(); } else toast('الإذن مرفوض');
  });
  view.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => { s.reciter = b.dataset.r; saveSettings(); render(); }));
  view.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { s.method = b.dataset.m; saveSettings(); render(); }));
  $('#s-clear', view).addEventListener('click', async () => {
    const names = await caches.keys();
    for (const n of names) if (n !== 'nour-core') await caches.delete(n);
    toast('اتمسح');
  });
});

route('/offline', async (view) => {
  setTitle('التحميل للأوفلاين', 'خلي التطبيق يشتغل بدون نت');
  view.innerHTML = `${backBar()}
    <div class="card">
      <div style="font-weight:700;margin-bottom:6px">الأساسيات محمّلة</div>
      <div style="font-size:.9rem;color:var(--muted)">القرآن والتفسير الأساسي والأذكار والأدعية والأسماء والأحاديث والسيرة والقصص والفتاوى بتتحفظ تلقائيًا أول ما تفتحها.</div>
    </div>
    <div class="h2"><span class="dot"></span>تحميل التفسير كله</div>
    <div class="card"><div class="note">١١٤ سورة — حوالي ٣ ميجا. دوسة واحدة ويشتغل أوفلاين.</div>
      <button class="chip" id="dl-taf">نزّل التفسير كله</button>
      <div class="note" id="dl-taf-s"></div></div>
    <div class="h2"><span class="dot"></span>الصوت</div>
    <div class="card"><div class="note">الصوت بيتحمل سورة سورة من صفحة السورة (زرار «نزّل الصوت»). تقدر تنزّل السور اللي بتحبها بس.</div></div>`;
  $('#dl-taf', view).addEventListener('click', async () => {
    const st = $('#dl-taf-s', view);
    let ok = 0;
    for (let i = 1; i <= 114; i++) {
      st.textContent = 'بنزّل… ' + ar(i) + ' من ١١٤';
      try { await getJSON('data/tafsir/' + i + '.json'); ok++; } catch (e) {}
    }
    st.textContent = 'خلص: ' + ar(ok) + ' سورة محمّلة ✓';
  });
});

route('/about', async (view) => {
  setTitle('عن التطبيق', 'المصادر');
  view.innerHTML = `${backBar()}
    <div class="card">
      <div style="font-weight:700;margin-bottom:8px">نور — تطبيق إسلامي شامل</div>
      <div style="font-size:.92rem;line-height:1.9">تطبيق مجاني بدون إعلانات وبدون تتبع وبدون حسابات. بيشتغل أوفلاين بعد أول فتح. بياناتك (آخر موضع قراءة، التسبيح، الإعدادات) بتتحفظ على جهازك بس.</div>
    </div>
    <div class="h2"><span class="dot"></span>المصادر</div>
    <div class="card" style="font-size:.9rem;line-height:2">
      <div class="kv"><span>نص القرآن</span><span>مشروع تنزيل (tanzil.net)</span></div>
      <div class="kv"><span>التفسير</span><span>التفسير الميسر</span></div>
      <div class="kv"><span>الأذكار</span><span>حصن المسلم — القحطاني</span></div>
      <div class="kv"><span>الأسماء الحسنى</span><span>شرح أسماء الله الحسنى — القحطاني</span></div>
      <div class="kv"><span>الأحاديث</span><span>sunnah.com (رياض الصالحين، النووية، القدسية)</span></div>
      <div class="kv"><span>السيرة</span><span>السيرة النبوية لابن هشام</span></div>
      <div class="kv"><span>القصص</span><span>البداية والنهاية لابن كثير — سير أعلام النبلاء للذهبي</span></div>
      <div class="kv"><span>الأحكام</span><span>مجموع فتاوى الشيخ صالح الفوزان</span></div>
      <div class="kv"><span>الصوت</span><span>mp3quran.net</span></div>
      <div class="kv"><span>حساب المواقيت</span><span>مكتبة adhan</span></div>
    </div>
    <div class="src-line">كل النصوص منسوخة آليًا من الملفات الأصلية للمصادر، مفيش نص ديني مكتوب من الذاكرة. الأحاديث في رياض الصالحين أوردها النووي من الصحيحين والسنن بشرطه، والدرجة مكتوبة للأحاديث اللي في الصحيحين.</div>`;
});

/* ---------------- boot ---------------- */
loadSettings();
window.addEventListener('hashchange', render);
document.querySelectorAll('nav.tabbar button').forEach(b => b.addEventListener('click', () => { location.hash = b.dataset.go; }));
document.getElementById('btn-theme').addEventListener('click', () => {
  App.settings.theme = App.settings.theme === 'dark' ? 'light' : 'dark'; saveSettings();
});
document.getElementById('btn-back').addEventListener('click', () => history.back());
window.addEventListener('popstate', render);
render();
