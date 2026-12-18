/* نور — الأذان: تشغيل تلقائي، اختيار المؤذن، تكبيرات، تنبيه قبل الصلاة */
const ADHAN_VOICES = {
  husary:     { name: 'أذان الحصري', file: 'audio/adhan/adhan-husary.mp3' },
  minshawi:   { name: 'أذان المنشاوي', file: 'audio/adhan/adhan-minshawi.mp3' },
  alafasy:    { name: 'أذان العفاسي', file: 'audio/adhan/adhan-alafasy.mp3' },
  abdulbasit: { name: 'أذان عبد الباسط عبد الصمد', file: 'audio/adhan/adhan-abdulbasit.mp3' },
  refaat:     { name: 'أذان محمد رفعت', file: 'audio/adhan/adhan-refaat.mp3' },
  fashni:     { name: 'أذان طه الفشني', file: 'audio/adhan/adhan-fashni.mp3' },
  mulla:      { name: 'أذان علي أحمد ملا', file: 'audio/adhan/adhan-mulla.mp3' },
};
const TAKBIR_FILE = 'audio/adhan/takbir.mp3';
const PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

function adhanCfg() {
  if (!App.settings.adhan) {
    App.settings.adhan = { on: true, voice: 'alafasy', per: { fajr: 'full', dhuhr: 'full', asr: 'full', maghrib: 'full', isha: 'full' }, volume: 0.85, preAlert: false, fajrPhrase: true, keepAlive: true };
  }
  const a = App.settings.adhan;
  if (!a.per) a.per = { fajr: 'full', dhuhr: 'full', asr: 'full', maghrib: 'full', isha: 'full' };
  PRAYER_KEYS.forEach(k => { if (!a.per[k]) a.per[k] = 'full'; });
  if (!ADHAN_VOICES[a.voice]) a.voice = 'alafasy';
  if (a.keepAlive === undefined) a.keepAlive = true;
  if (!a.enabled) a.enabled = {};
  PRAYER_KEYS.forEach(k => { if (a.enabled[k] === undefined) a.enabled[k] = true; });
  return a;
}

/* ---------- player ---------- */
const adhanAudio = new Audio();
adhanAudio.preload = 'auto';
let adhanPlaying = false;

function adhanUnlock() {
  // لازم لمسة من المستخدم مرة واحدة عشان المتصفح يسمح بالتشغيل بعد كده
  try {
    if (adhanUnlocked) return;
    adhanAudio.src = ADHAN_VOICES[adhanCfg().voice].file;
    adhanAudio.muted = true;
    const p = adhanAudio.play();
    if (p && p.then) p.then(() => { adhanAudio.pause(); adhanAudio.currentTime = 0; adhanAudio.muted = false; adhanUnlocked = true; }).catch(() => { adhanAudio.muted = false; });
    else { adhanAudio.muted = false; adhanUnlocked = true; }
  } catch (e) {}
  startKeepAlive();
}
let adhanUnlocked = false;

/* ---------- إبقاء الصفحة صاحية في الخلفية (عشان الأذان يشتغل والشاشة مقفولة) ---------- */
const keepAliveAudio = new Audio('audio/silence.mp3');
keepAliveAudio.loop = true;
keepAliveAudio.volume = 0.02;
let keepAliveOn = false;
function startKeepAlive() {
  const cfg = adhanCfg();
  if (!cfg.on || !cfg.keepAlive) return;
  if (keepAliveOn) return;
  const p = keepAliveAudio.play();
  if (!p || !p.then) { keepAliveOn = true; return; }
  p.then(() => {
    keepAliveOn = true;
    try {
      if ('mediaSession' in navigator && window.MediaMetadata) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: 'نور — الأذان شغال في الخلفية', artist: 'سيب التطبيق شغال عشان تسمع الأذان', album: 'نور' });
        navigator.mediaSession.setActionHandler('pause', () => {});
      }
    } catch (e) {}
  }).catch(() => {});
}
function stopKeepAlive() { try { keepAliveAudio.pause(); } catch (e) {} keepAliveOn = false; }
document.addEventListener('visibilitychange', () => { if (!document.hidden) startKeepAlive(); });
window.addEventListener('pointerdown', adhanUnlock, { once: false });
window.addEventListener('touchstart', adhanUnlock, { once: false });

function stopAdhan() {
  try { adhanAudio.pause(); adhanAudio.currentTime = 0; } catch (e) {}
  adhanPlaying = false;
  const b = document.getElementById('adhan-now');
  if (b) b.remove();
}

function playAdhan(mode, label) {
  const cfg = adhanCfg();
  if (typeof stopRadio === 'function') { try { stopRadio(true); } catch (e) {} }
  if (typeof mp3Audio !== 'undefined') { try { mp3Audio.pause(); } catch (e) {} }
  const src = mode === 'takbir' ? TAKBIR_FILE : (ADHAN_VOICES[cfg.voice] || ADHAN_VOICES.alafasy).file;
  adhanAudio.src = src;
  adhanAudio.volume = Math.max(0, Math.min(1, cfg.volume));
  adhanAudio.muted = false;
  const p = adhanAudio.play();
  if (p && p.catch) p.catch(() => {
    // المتصفح منع التشغيل التلقائي — نظهر شريط فيه زرار تشغيل بلمسة واحدة
    const old = document.getElementById('adhan-now');
    if (old) old.remove();
    showAdhanBar(label || 'الأذان', true);
  });
  adhanPlaying = true;
  showAdhanBar(label || 'الأذان');
  adhanAudio.onended = () => { adhanPlaying = false; const b = document.getElementById('adhan-now'); if (b) b.remove(); if (label === 'الفجر' && adhanCfg().fajrPhrase) speakFajrPhrase(); };
}

function speakFajrPhrase() {
  if (!('speechSynthesis' in window)) return;
  try {
    const u = new SpeechSynthesisUtterance('الصلاة خير من النوم، الصلاة خير من النوم');
    u.lang = 'ar-SA'; u.rate = 0.9;
    speechSynthesis.speak(u);
  } catch (e) {}
}

/* ---------- تصدير مواعيد الأذان لتقويم الموبايل (بيشتغل والتطبيق مقفول) ---------- */
function icsPad(n) { return String(n).padStart(2, '0'); }
function icsUTC(d) {
  return d.getUTCFullYear() + icsPad(d.getUTCMonth() + 1) + icsPad(d.getUTCDate()) + 'T' +
         icsPad(d.getUTCHours()) + icsPad(d.getUTCMinutes()) + '00Z';
}
function buildAdhanICS(days) {
  const cfg = adhanCfg();
  const now = new Date();
  const stamp = icsUTC(now);
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nour//Adhan//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
  ];
  for (let d = 0; d < days; d++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12, 0, 0);
    let pt;
    try { pt = prayerTimes(day); } catch (e) { continue; }
    PRAYER_KEYS.forEach(k => {
      if (cfg.enabled[k] === false) return;
      const t = pt[k];
      if (!t) return;
      const uid = 'nour-' + day.getFullYear() + icsPad(day.getMonth() + 1) + icsPad(day.getDate()) + '-' + k + '@nour';
      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + uid);
      lines.push('DTSTAMP:' + stamp);
      lines.push('DTSTART:' + icsUTC(t));
      lines.push('DTEND:' + icsUTC(new Date(t.getTime() + 5 * 60000)));
      lines.push('SUMMARY:' + 'أذان ' + PRAYER_NAMES[k] + ' — نور');
      lines.push('DESCRIPTION:' + 'أذان ' + PRAYER_NAMES[k] + ' حسب مواقيت تطبيق نور.');
      lines.push('BEGIN:VALARM');
      lines.push('TRIGGER:PT0S');
      lines.push('ACTION:DISPLAY');
      lines.push('DESCRIPTION:' + 'حان الآن وقت ' + PRAYER_NAMES[k]);
      lines.push('END:VALARM');
      lines.push('END:VEVENT');
    });
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

function downloadICS(days) {
  const txt = buildAdhanICS(days || 60);
  const blob = new Blob([txt], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'nour-adhan.ics';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}

function showAdhanBar(label, needTap) {
  let b = document.getElementById('adhan-now');
  if (!b) {
    b = el(`<div id="adhan-now" style="position:fixed;left:10px;right:10px;bottom:82px;z-index:55;background:var(--primary);color:#fff;border-radius:16px;padding:12px 14px;display:flex;align-items:center;gap:10px;box-shadow:0 10px 30px rgba(0,0,0,.3)">
      <div style="font-size:1.2rem">🔊</div>
      <div style="flex:1"><div style="font-weight:700" id="adhan-now-t">الأذان</div><div style="font-size:.75rem;opacity:.9">${needTap ? 'المتصفح محتاج لمسة واحدة لتشغيل الصوت' : 'بيشتغل دلوقتي…'}</div></div>
      ${needTap ? '<button class="chip" style="background:#fff;color:var(--primary);border:0" onclick="adhanAudio.play();this.remove()">▶️ شغّل</button>' : ''}
      <button class="chip" style="background:#fff;color:var(--primary);border:0" onclick="stopAdhan()">إيقاف</button>
    </div>`);
    document.body.appendChild(b);
  }
  const t = document.getElementById('adhan-now-t');
  if (t) t.textContent = 'أذان ' + label;
}

/* ---------- scheduler ---------- */
let adhanFired = (() => { try { return JSON.parse(localStorage.getItem('nour.adhanFired') || '{}'); } catch (e) { return {}; } })();
let adhanPreFired = {};
function markAdhanFired(key) {
  adhanFired[key] = Date.now();
  const day = todayKey() + ':';
  Object.keys(adhanFired).forEach(k => { if (!k.startsWith(day)) delete adhanFired[k]; });
  try { localStorage.setItem('nour.adhanFired', JSON.stringify(adhanFired)); } catch (e) {}
}

function adhanTick() {
  const cfg = adhanCfg();
  if (!cfg.on) return;
  let pt;
  try { pt = prayerTimes(new Date()); } catch (e) { return; }
  const now = Date.now();
  PRAYER_KEYS.forEach(k => {
    if (cfg.enabled[k] === false) return;
    const t = pt[k].getTime();
    const key = todayKey() + ':' + k;
    const mode = cfg.per[k] || 'full';
    // التنبيه قبل الأذان بخمس دقايق
    if (cfg.preAlert && !adhanPreFired[key + ':pre'] && now >= t - 5 * 60000 && now < t - 5 * 60000 + 120000) {
      adhanPreFired[key + ':pre'] = 1;
      toast('فاضل ٥ دقايق على ' + PRAYER_NAMES[k], 5000);
      notify('فاضل ٥ دقايق على ' + PRAYER_NAMES[k], fmtTime(pt[k]));
    }
    // وقت الصلاة
    if (!adhanFired[key] && now >= t && now < t + 120000) {
      markAdhanFired(key);
      playAdhan(mode, PRAYER_NAMES[k]);
      notify('حان الآن وقت ' + PRAYER_NAMES[k], mode === 'takbir' ? 'تكبيرات الصلاة' : 'الله أكبر');
    }
  });
}

/* ---------- صفحة الإعدادات ---------- */
route('/adhan', async (view) => {
  setTitle('الأذان', 'الصوت وإعداداته');
  const cfg = adhanCfg();
  const ptNow = (() => { try { return prayerTimes(new Date()); } catch (e) { return {}; } })();
  const modeChip = (k, m) => `<button class="chip ${cfg.per[k] === m ? 'on' : ''}" data-p="${k}" data-m="${m}">${m === 'full' ? 'أذان كامل' : 'تكبيرات فقط'}</button>`;
  view.innerHTML = `${backBar()}
    <div class="card">
      <div class="kv"><span>صوت الأذان</span><button class="chip" id="a-on">${cfg.on ? 'شغال' : 'مقفول'}</button></div>
      <div class="kv"><span>التنبيه قبل الصلاة بـ٥ دقايق</span><button class="chip" id="a-pre">${cfg.preAlert ? 'شغال' : 'مقفول'}</button></div>
      <div class="kv"><span>«الصلاة خير من النوم» في الفجر</span><button class="chip" id="a-fajr">${cfg.fajrPhrase ? 'شغال' : 'مقفول'}</button></div>
      <div class="kv"><span>محاولة إبقاء التطبيق صاحي في الخلفية</span><button class="chip" id="a-keep">${cfg.keepAlive ? 'شغال' : 'مقفول'}</button></div>
      <div class="kv"><span>إشعار وقت الصلاة</span><button class="chip" id="a-notif">${('Notification' in window && Notification.permission === 'granted') ? 'شغال' : 'مقفول'}</button></div>
      <div class="kv"><span>مستوى الصوت</span><input id="a-vol" type="range" min="0" max="100" value="${Math.round(cfg.volume * 100)}" style="width:140px"></div>
    </div>
    <div class="note" id="a-state"></div>

    <div class="h2"><span class="dot"></span>تنبيه والتطبيق مقفول</div>
    <div class="card">
      <div style="font-size:.84rem;line-height:1.9">المتصفح على الأندرويد بيوقف التطبيق لما الشاشة تقفل، فمهما عملنا جوه التطبيق الصوت مش هيطلع والتطبيق مقفول. الحل اللي بيشتغل فعلًا: نحط مواعيد الأذان في تقويم الموبايل، والتقويم بينبّهك بصوت في وقته حتى لو التطبيق مقفول خالص.</div>
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
        <button class="chip on" id="a-ics">📅 نزّل مواعيد ٦٠ يوم</button>
        <button class="chip" id="a-ics30">٣٠ يوم</button>
      </div>
      <div class="note">بعد ما ينزل الملف: افتحه وهيضيف المواعيد في تقويم جوجل (أو تقويم سامسونج) مع تنبيه لكل صلاة. الأذان نفسه بيضرب من التطبيق بس وهو مفتوح — التقويم بينبّه بصوت التنبيه بتاع الموبايل.</div>
    </div>

    <div class="h2"><span class="dot"></span>صوت الأذان</div>
    <div class="chips" style="flex-wrap:wrap">
      ${Object.entries(ADHAN_VOICES).map(([k, v]) => `<button class="chip ${cfg.voice === k ? 'on' : ''}" data-v="${k}">${esc(v.name)}</button>`).join('')}
    </div>

    <div class="h2"><span class="dot"></span>كل صلاة لوحدها</div>
    <div class="card">
      ${PRAYER_KEYS.map(k => {
        const on = cfg.enabled[k] !== false;
        return `<div style="padding:10px 0;border-bottom:1px solid var(--line,#eee)">
          <div style="display:flex;align-items:center;gap:10px">
            <div style="flex:1"><div style="font-weight:700">${PRAYER_NAMES[k]} <span style="color:var(--muted);font-weight:400">— ${fmtTime(ptNow[k])}</span></div>
              <div style="font-size:.74rem;color:var(--muted)">${on ? 'هيأذن وقت الصلاة' : 'مش هيأذن خالص في ' + PRAYER_NAMES[k]}</div></div>
            <button class="chip ${on ? 'on' : ''}" data-e="${k}">${on ? '🔔 بيأذن' : '🔕 مقفول'}</button>
          </div>
          ${on ? `<div style="display:flex;gap:6px;margin-top:8px">${modeChip(k, 'full')}${modeChip(k, 'takbir')}</div>` : ''}
        </div>`;
      }).join('')}
    </div>
    <div class="note">اقفل أي صلاة مش عايز فيها أذان — زي الفجر مثلًا لو نايم. الإعداد بيتحفظ على جهازك وبيفضل بعد ما تقفل التطبيق.</div>

    <div class="h2"><span class="dot"></span>تجربة</div>
    <div class="card">
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="chip" id="t-full">▶️ جرّب الأذان الكامل</button>
        <button class="chip" id="t-tak">▶️ جرّب التكبيرات</button>
        <button class="chip" id="t-auto">⏱️ تجربة تلقائية (بعد ١٠ ثوانٍ)</button>
        <button class="chip" id="t-stop">⏹️ وقّف</button>
      </div>
      <div class="note" id="t-status"></div>
    </div>

    <div class="src-line">
      مصادر كل أذان (الرابط جوه التطبيق):<br>
      • أذان الحصري — الشيخ محمود خليل الحصري — أرشيف الإنترنت:
        <a href="https://archive.org/details/123-128_202509" target="_blank" rel="noopener">archive.org/details/123-128_202509</a><br>
      • أذان المنشاوي — الشيخ محمد صديق المنشاوي — أرشيف الإنترنت:
        <a href="https://archive.org/details/Athanlelmenshawy" target="_blank" rel="noopener">archive.org/details/Athanlelmenshawy</a><br>
      • أذان العفاسي — الشيخ مشاري راشد العفاسي — مكتبة إسلام ويب الصوتية:
        <a href="https://audio.islamweb.net/audio/info/206930" target="_blank" rel="noopener">audio.islamweb.net/audio/info/206930</a><br>
      • أذان عبد الباسط عبد الصمد — شبكة الشفاء الإسلامية:
        <a href="https://www.ashefaa.com/play-14329.html" target="_blank" rel="noopener">ashefaa.com/play-14329.html</a><br>
      • أذان محمد رفعت (أذان القاهرة) — شبكة الشفاء الإسلامية:
        <a href="https://www.ashefaa.com/play-14332.html" target="_blank" rel="noopener">ashefaa.com/play-14332.html</a><br>
      • أذان طه الفشني — تسجيل مرفوع على ساوند كلاود:
        <a href="https://soundcloud.com/shsamirmostafa/azan_fashne" target="_blank" rel="noopener">soundcloud.com/shsamirmostafa/azan_fashne</a><br>
      • أذان علي أحمد ملا (مكة المكرمة) — شبكة الشفاء الإسلامية:
        <a href="https://www.ashefaa.com/play-14375.html" target="_blank" rel="noopener">ashefaa.com/play-14375.html</a><br>
      • التكبيرات: مقتطف من أول أذان العفاسي.<br>
      كل التسجيلات دي تسجيلات متاحة علنًا على النت، بس الحقوق مش موثّقة رسميًا (مفيش رخصة مكتوبة على أي ملف منهم)، وبتستخدم هنا للاستخدام الشخصي. الملفات اتحوّلت MP3 أحادي ٦٤ كيلوبت واتوحّد مستوى صوتها، والمحتوى نفسه ما اتغيّرش.
    </div>
    <div class="note">الحقيقة بصراحة: التطبيق بيشتغل كموقع/تطبيق ويب، والأندرويد بيجمّد صفحات الويب لما الشاشة تقفل أو التطبيق يروح للخلفية — فمهما عملنا جوه التطبيق، الأذان مش هيضرب والتطبيق مقفول. الأذان بيضرب من التطبيق بس وهو مفتوح قدامك. للحالة التانية استخدم «تنبيه والتطبيق مقفول» فوق (تقويم الموبايل).</div>`;

  $('#a-on', view).addEventListener('click', () => { cfg.on = !cfg.on; saveSettings(); render(); });
  $('#a-pre', view).addEventListener('click', () => { cfg.preAlert = !cfg.preAlert; saveSettings(); render(); });
  $('#a-fajr', view).addEventListener('click', () => { cfg.fajrPhrase = !cfg.fajrPhrase; saveSettings(); render(); });
  $('#a-ics', view).addEventListener('click', () => { downloadICS(60); toast('بنزّل ملف التقويم — افتحه وأضفه'); });
  $('#a-ics30', view).addEventListener('click', () => { downloadICS(30); toast('بنزّل ملف التقويم — افتحه وأضفه'); });
  $('#a-notif', view).addEventListener('click', async () => {
    if (!('Notification' in window)) { toast('الإشعارات مش مدعومة في المتصفح ده'); return; }
    const p = await Notification.requestPermission();
    if (p === 'granted') { App.settings.notify = true; saveSettings(); toast('الإشعارات شغالة — هيجيلك إشعار وقت كل صلاة'); }
    else toast('الإذن مرفوض من المتصفح');
    render();
  });
  $('#a-keep', view).addEventListener('click', () => {
    cfg.keepAlive = !cfg.keepAlive; saveSettings();
    if (cfg.keepAlive) startKeepAlive(); else stopKeepAlive();
    render();
  });
  $('#a-vol', view).addEventListener('input', e => { cfg.volume = +e.target.value / 100; saveSettings(); adhanAudio.volume = cfg.volume; });
  view.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => { cfg.voice = b.dataset.v; saveSettings(); render(); }));
  view.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { cfg.per[b.dataset.p] = b.dataset.m; saveSettings(); render(); }));
  view.querySelectorAll('[data-e]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.e;
    cfg.enabled[k] = (cfg.enabled[k] === false);
    saveSettings();
    toast(cfg.enabled[k] ? 'الأذان شغال في ' + PRAYER_NAMES[k] : 'الأذان مقفول في ' + PRAYER_NAMES[k]);
    render();
  }));

  const paintState = () => {
    const n = $('#a-state', view);
    if (!n) return;
    const pt = prayerTimes(new Date());
    const nk = pt.nextPrayer();
    const nt = nk && nk !== 'none' ? pt.timeForPrayer(nk) : null;
    const next = nt ? 'الصلاة الجاية: ' + PRAYER_NAMES[nk] + ' — ' + fmtTime(nt) + '.' : '';
    if (!cfg.on) { n.textContent = 'الأذان مقفول من فوق — مفيش صوت هيشتغل.'; return; }
    if (cfg.keepAlive) {
      n.textContent = next + ' التطبيق بيحاول يفضل صاحي، بس الأندرويد بيوقفه لما الشاشة تقفل — عشان كده استخدم «تنبيه والتطبيق مقفول» تحت.';
    } else {
      n.textContent = next + ' الأذان هيشتغل بس والتطبيق مفتوح قدامك.';
    }
  };
  paintState();
  setTimeout(paintState, 1200);
  $('#t-full', view).addEventListener('click', () => { playAdhan('full', 'تجربة'); });
  $('#t-tak', view).addEventListener('click', () => { playAdhan('takbir', 'تجربة'); });
  $('#t-stop', view).addEventListener('click', () => { stopAdhan(); toast('اتوقف'); });
  $('#t-auto', view).addEventListener('click', () => {
    const st = $('#t-status', view);
    let left = 10;
    st.textContent = 'التجربة هتبدأ بعد ' + ar(left) + ' ثانية… سيبه في الصفحة دي.';
    const iv = setInterval(() => {
      left--;
      if (left > 0) { st.textContent = 'التجربة هتبدأ بعد ' + ar(left) + ' ثانية…'; return; }
      clearInterval(iv);
      st.textContent = 'بنشغّل دلوقتي…';
      const mode = cfg.per.dhuhr || 'full';
      playAdhan(mode, 'تجربة تلقائية');
      st.textContent = 'التجربة اشتغلت — الصوت شغال دلوقتي (لو مش سامع، ارفع صوت الموبايل).';
    }, 1000);
  });
});

/* ---------- تشغيل الفحص الدوري ---------- */
setInterval(adhanTick, 15000);
