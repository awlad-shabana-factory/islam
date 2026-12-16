/* نور — مواقيت الصلاة والقبلة والتسبيح */
const CITIES = [
  ['القاهرة', 30.0444, 31.2357], ['دسوق', 31.1339, 30.6467], ['الإسكندرية', 31.2001, 29.9187],
  ['طنطا', 30.7865, 31.0004], ['المنصورة', 31.0409, 31.3785], ['كفر الشيخ', 31.1107, 30.9399],
  ['دمياط', 31.4165, 31.8133], ['بورسعيد', 31.2653, 32.3019], ['الزقازيق', 30.5877, 31.5020],
  ['بنها', 30.4667, 31.1833], ['شبين الكوم', 30.5543, 31.0099], ['الجيزة', 30.0131, 31.2089],
  ['الفيوم', 29.3084, 30.8428], ['بني سويف', 29.0661, 31.0994], ['المنيا', 28.1099, 30.7503],
  ['أسيوط', 27.1809, 31.1837], ['سوهاج', 26.5591, 31.6957], ['قنا', 26.1551, 32.7160],
  ['الأقصر', 25.6872, 32.6396], ['أسوان', 24.0889, 32.8998], ['الغردقة', 27.2579, 33.8116],
  ['شرم الشيخ', 27.9158, 34.3300], ['الإسماعيلية', 30.6043, 32.2723], ['السويس', 29.9668, 32.5498],
];
const METHODS = { Egyptian: 'الهيئة المصرية العامة للمساحة', MuslimWorldLeague: 'رابطة العالم الإسلامي', UmmAlQura: 'أم القرى (مكة)', Karachi: 'جامعة العلوم الإسلامية بكراتشي', Dubai: 'دبي', Kuwait: 'الكويت', Qatar: 'قطر', Turkey: 'تركيا' };
const PRAYER_NAMES = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };

function getLoc() {
  if (App.loc) return App.loc;
  const c = CITIES[1]; // دسوق
  return { lat: c[1], lng: c[2], city: c[0] };
}
function setLoc(lat, lng, city) {
  App.loc = { lat, lng, city };
  localStorage.setItem('nour.loc', JSON.stringify(App.loc));
}
function prayerTimes(date) {
  const loc = getLoc();
  const coords = new adhan.Coordinates(loc.lat, loc.lng);
  const params = adhan.CalculationMethod[App.settings.method] ? adhan.CalculationMethod[App.settings.method]() : adhan.CalculationMethod.Egyptian();
  params.madhab = adhan.Madhab.Shafi;
  return new adhan.PrayerTimes(coords, date || new Date(), params);
}

route('/prayer', async (view) => {
  setTitle('مواقيت الصلاة', getLoc().city);
  drawPrayer(view);
  startPrayerTicker(view);
});

function drawPrayer(view) {
  const pt = prayerTimes(new Date());
  const loc = getLoc();
  const now = new Date();
  const list = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const nextKey = pt.nextPrayer();
  const nextTime = nextKey && nextKey !== 'none' ? pt.timeForPrayer(nextKey) : null;
  const hijri = (() => {
    try {
      const f = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' });
      return f.format(now);
    } catch (e) { return ''; }
  })();
  view.innerHTML = `
    <div class="hero">
      <div class="lbl">${esc(loc.city)} — ${hijri}</div>
      <div class="big" id="clk">${fmtClock(now)}</div>
      <div class="meta">${nextTime ? 'الصلاة الجاية: ' + PRAYER_NAMES[nextKey] + ' — ' + fmtTime(nextTime) : 'المواقيت'}</div>
      <div class="next">⏳ <span id="count">—</span></div>
    </div>
    <div class="h2"><span class="dot"></span>مواقيت النهاردة</div>
    <div class="pt" id="pt">${list.map(k => `
      <div class="r ${k === nextKey ? 'next' : ''}">
        <div class="n">${PRAYER_NAMES[k]}</div>
        <div class="v">${fmtTime(pt[k])}</div>
      </div>`).join('')}</div>
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
      <button class="chip" id="btn-geo">📍 استخدم موقعي</button>
      <button class="chip" id="btn-city">🏙️ اختار المدينة</button>
      <button class="chip" id="btn-notif">🔔 ${App.settings.notify ? 'التنبيه شغال' : 'شغّل التنبيه'}</button>
    </div>
    <div class="card" style="margin-top:12px;display:flex;align-items:center;gap:12px;cursor:pointer" onclick="location.hash='#/adhan'">
      <div style="font-size:1.5rem">🔊</div>
      <div style="flex:1"><div style="font-weight:700">الأذان</div>
        <div style="font-size:.78rem;color:var(--muted)">${(App.settings.adhan && App.settings.adhan.on !== false) ? 'شغال' : 'مقفول'} — اختار المؤذن، أذان كامل أو تكبيرات، ولكل صلاة لوحدها</div></div>
      <div style="color:var(--primary);font-size:1.3rem">‹</div>
    </div>
    <div class="card" style="margin-top:12px" id="citybox" hidden></div>
    <div class="h2"><span class="dot"></span>طريقة الحساب</div>
    <div class="chips" id="methods">${Object.entries(METHODS).map(([k, v]) => `<button class="chip ${App.settings.method === k ? 'on' : ''}" data-m="${k}">${esc(v)}</button>`).join('')}</div>
    <div class="src-line">الحساب فلكي محلي بالكامل (مكتبة adhan) — بيشتغل أوفلاين بعد ما تحدد موقعك. الطريقة: ${esc(METHODS[App.settings.method] || '')}. للاحتياط، المواقيت بتختلف دقايق عن المسجد اللي جنبك.</div>`;
  const upd = () => {
    const now2 = new Date();
    const pt2 = prayerTimes(now2);
    const nk = pt2.nextPrayer();
    const nt = nk && nk !== 'none' ? pt2.timeForPrayer(nk) : null;
    const c = document.getElementById('clk'); if (c) c.textContent = fmtClock(now2);
    const co = document.getElementById('count');
    if (co) co.textContent = nt ? 'فاضل ' + fmtDuration(nt - now2) + ' على ' + PRAYER_NAMES[nk] : '—';
  };
  upd();
  const timer = setInterval(upd, 1000);
  view._cleanup = () => clearInterval(timer);

  $('#btn-geo', view).addEventListener('click', () => {
    if (!navigator.geolocation) { toast('المتصفح مش بيدعم تحديد الموقع'); return; }
    toast('بندوّر على موقعك…');
    navigator.geolocation.getCurrentPosition(p => {
      setLoc(p.coords.latitude, p.coords.longitude, 'موقعك الحالي');
      toast('تم تحديد موقعك');
      drawPrayer(view);
    }, () => toast('معرفناش نجيب موقعك — اختار المدينة'), { enableHighAccuracy: true, timeout: 12000 });
  });
  $('#btn-city', view).addEventListener('click', () => {
    const box = $('#citybox', view);
    box.hidden = !box.hidden;
    box.innerHTML = '<div class="list">' + CITIES.map((c, i) => `<div class="row-item" data-c="${i}"><div class="t">${esc(c[0])}</div></div>`).join('') + '</div>';
    box.querySelectorAll('[data-c]').forEach(n => n.addEventListener('click', () => {
      const c = CITIES[+n.dataset.c];
      setLoc(c[1], c[2], c[0]); drawPrayer(view);
    }));
  });
  $('#btn-notif', view).addEventListener('click', async () => {
    if (!('Notification' in window)) { toast('الإشعارات مش مدعومة'); return; }
    const p = await Notification.requestPermission();
    if (p === 'granted') { App.settings.notify = true; saveSettings(); toast('التنبيه شغال — هيظهر وقت الصلاة والتطبيق مفتوح'); drawPrayer(view); }
    else toast('الإذن مرفوض من المتصفح');
  });
  view.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => {
    App.settings.method = b.dataset.m; saveSettings(); drawPrayer(view);
  }));
}

let prayerTicker = null;
function startPrayerTicker(view) {
  clearInterval(prayerTicker);
  const fired = new Set();
  prayerTicker = setInterval(() => {
    if (!App.settings.notify) return;
    const pt = prayerTimes(new Date());
    const now = Date.now();
    ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(k => {
      const t = pt[k].getTime();
      const key = todayKey() + k;
      if (Math.abs(now - t) < 30000 && !fired.has(key)) {
        fired.add(key);
        notify('حان الآن وقت ' + PRAYER_NAMES[k], 'الله أكبر — ' + fmtTime(pt[k]));
      }
    });
  }, 20000);
  view._cleanup2 = () => clearInterval(prayerTicker);
}
function notify(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready
        .then(r => r.showNotification(title, { body, icon: 'icons/icon.svg', badge: 'icons/icon.svg', dir: 'rtl', lang: 'ar' }))
        .catch(() => {});
    } else if (Notification.permission === 'granted') {
      new Notification(title, { body, icon: 'icons/icon.svg' });
    }
  } catch (e) {}
}

/* ---------------- القبلة ---------------- */
route('/qibla', async (view) => {
  setTitle('اتجاه القبلة', getLoc().city);
  const loc = getLoc();
  const coords = new adhan.Coordinates(loc.lat, loc.lng);
  const qibla = adhan.Qibla(coords);
  view.innerHTML = `${backBar()}
    <div class="card" style="text-align:center">
      <div style="font-size:.85rem;color:var(--muted)">اتجاه القبلة من ${esc(loc.city)}</div>
      <div style="font-size:2rem;font-weight:700;margin:6px 0" id="qdeg">${ar(Math.round(qibla))}°</div>
      <div style="font-size:.78rem;color:var(--muted)">من الشمال الحقيقي (باتجاه عقارب الساعة)</div>
      <div class="compass" id="compass">
        <div class="kaaba">🕋</div>
        <div class="n">N</div>
        <div class="needle" id="needle" style="transform:rotate(${qibla}deg)"><div class="arrow"></div></div>
        <div class="deg" id="live">شمال أعلى الشاشة</div>
      </div>
      <button class="chip" id="enable-compass">فعّل البوصلة</button>
      <div class="src-line">لو البوصلة مش شغالة على موبايلك، استخدم الرقم: لفّ الموبايل لحد ما الشمال يبقى على ${ar(Math.round(qibla))}°. البوصلة المغناطيسية ممكن تحتاج تحريك الموبايل على شكل ٨ مرة.</div>
    </div>`;
  const needle = $('#needle', view), live = $('#live', view);
  let heading = null;
  const onOrient = (e) => {
    let h = null;
    if (e.webkitCompassHeading != null) h = e.webkitCompassHeading;
    else if (e.alpha != null) h = 360 - e.alpha;
    if (h == null) return;
    heading = h;
    const rot = (qibla - h + 360) % 360;
    needle.style.transform = 'rotate(' + rot + 'deg)';
    live.textContent = 'بوصلة: ' + ar(Math.round(h)) + '° — ' + (Math.abs(((rot + 180) % 360) - 180) < 8 ? 'أنت في اتجاه القبلة ✅' : 'لفّ ' + ar(Math.round(Math.abs(((rot + 180) % 360) - 180))) + '°');
  };
  $('#enable-compass', view).addEventListener('click', async () => {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) {
        const p = await DeviceOrientationEvent.requestPermission();
        if (p !== 'granted') { toast('الإذن مرفوض'); return; }
      }
      window.addEventListener('deviceorientationabsolute', onOrient, true);
      window.addEventListener('deviceorientation', onOrient, true);
      toast('البوصلة شغالة — حرّك الموبايل على شكل ٨');
    } catch (e) { toast('البوصلة مش متاحة على الجهاز'); }
  });
  view._cleanup = () => {
    window.removeEventListener('deviceorientationabsolute', onOrient, true);
    window.removeEventListener('deviceorientation', onOrient, true);
  };
});

/* ---------------- التسبيح ---------------- */
route('/tasbih', async (view) => {
  setTitle('التسبيح', 'عداد');
  const presets = [['سبحان الله', 33], ['الحمد لله', 33], ['الله أكبر', 34], ['لا إله إلا الله', 100], ['أستغفر الله', 100], ['لا حول ولا قوة إلا بالله', 100], ['سبحان الله وبحمده', 100]];
  let cur = App.settings.tasbihLabel || 'سبحان الله';
  let count = App.settings.tasbih || 0;
  const target = () => (presets.find(p => p[0] === cur) || [cur, 0])[1];
  const draw = () => {
    view.innerHTML = `${backBar()}
      <div class="tasbih-wrap">
        <div class="tlabel">${esc(cur)}</div>
        <button class="tbtn" id="tap">${ar(count)}</button>
        <div style="font-size:.9rem;color:var(--muted)">${target() ? 'الهدف ' + ar(target()) : ''} — الإجمالي النهاردة ${ar(totalTasbih())}</div>
        <div style="display:flex;gap:8px">
          <button class="chip" id="reset">صفّر</button>
          <button class="chip" id="minus">−١</button>
        </div>
      </div>
      <div class="h2"><span class="dot"></span>اختار الذكر</div>
      <div class="chips" style="flex-wrap:wrap">${presets.map(p => `<button class="chip ${p[0] === cur ? 'on' : ''}" data-p="${esc(p[0])}">${esc(p[0])}${p[1] ? ' (' + ar(p[1]) + ')' : ''}</button>`).join('')}</div>
      <div class="src-line">فضل التسبيح: «كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن: سبحان الله وبحمده، سبحان الله العظيم» — متفق عليه.</div>`;
    $('#tap', view).addEventListener('click', () => {
      count++;
      App.settings.tasbih = count; saveSettings();
      bumpTotal();
      $('#tap', view).textContent = ar(count);
      vibrate(12);
      if (target() && count === target()) { toast('كمّلت ' + ar(count) + ' ✓'); vibrate([30, 50, 30]); }
    });
    $('#reset', view).addEventListener('click', () => { count = 0; App.settings.tasbih = 0; saveSettings(); draw(); });
    $('#minus', view).addEventListener('click', () => { count = Math.max(0, count - 1); App.settings.tasbih = count; saveSettings(); draw(); });
    view.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { cur = b.dataset.p; App.settings.tasbihLabel = cur; saveSettings(); draw(); }));
  };
  draw();
});
function totalTasbih() {
  const k = 'nour.tasbih.total.' + todayKey();
  return +(localStorage.getItem(k) || 0);
}
function bumpTotal() {
  const k = 'nour.tasbih.total.' + todayKey();
  localStorage.setItem(k, String(totalTasbih() + 1));
}
