/* نور — أحاديث للأطفال */
const KID_COLORS = {
  'الأخلاق': ['#e8f5ee', '#d3ecdf', '#0f5132'],
  'السلام': ['#eaf3ff', '#d7e7ff', '#1d4e89'],
  'الأكل': ['#fff4e6', '#ffe6c7', '#8a4b00'],
  'الرحمة': ['#fdeef2', '#fbd9e3', '#8c2f4a'],
  'الحياء': ['#f1ecff', '#e2d9ff', '#4b2f8c'],
  'النظافة': ['#e8f8f8', '#d0f0f0', '#0b6b6b'],
  'بر الوالدين': ['#fff0f6', '#ffdcea', '#8c2f5a'],
  'الصدق': ['#eefbe8', '#dbf6d0', '#2f6b1f'],
  'العلم': ['#eef2ff', '#dbe3ff', '#27357a'],
  'الكلام': ['#fff9e6', '#fff0bf', '#7a5a00'],
  'الابتسامة': ['#fffbe8', '#fff3c4', '#7a6100'],
  'الرفق بالحيوان': ['#eafaf1', '#d4f5e3', '#1f6b47'],
  'الصدقة': ['#fff3e8', '#ffe3c7', '#7a3f00'],
  'الأدب': ['#eaf6ff', '#d6ecff', '#1a4f73'],
  'الرفق': ['#f0fbf4', '#dcf6e6', '#1f6b47'],
  'الأمانة': ['#fdf0f0', '#fbdcdc', '#7a2b2b'],
  'القرآن': ['#eefaf6', '#d8f4ea', '#0f5132'],
  'الدلالة على الخير': ['#f3f0ff', '#e5dfff', '#3d2f7a'],
};

function speakArabic(text) {
  if (!('speechSynthesis' in window)) { toast('الصوت مش مدعوم على المتصفح ده'); return; }
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ar-SA';
    u.rate = 0.85;
    const voices = speechSynthesis.getVoices() || [];
    const v = voices.find(x => (x.lang || '').toLowerCase().startsWith('ar'));
    if (v) u.voice = v;
    if (!v) { toast('مفيش صوت عربي مثبّت على الجهاز — جرّب من إعدادات الموبايل'); }
    speechSynthesis.speak(u);
  } catch (e) { toast('الصوت مش متاح'); }
}

route('/hadith/kids', async (view) => {
  const d = await getJSON('data/kids.json');
  setTitle('أحاديث للأطفال', ar(d.items.length) + ' حديث قصير');
  const topics = [...new Set(d.items.map(x => x.topic))];
  view.innerHTML = `${backBar()}
    <div class="note">${esc(d.note)}</div>
    <div class="chips" style="flex-wrap:wrap">
      <button class="chip on" data-t="">الكل</button>
      ${topics.map(t => `<button class="chip" data-t="${esc(t)}">${esc(t)}</button>`).join('')}
    </div>
    <div id="kids"></div>
    <div class="src-line">${esc(d.source)}</div>`;

  const draw = (topic) => {
    const list = d.items.filter(x => !topic || x.topic === topic);
    $('#kids', view).innerHTML = list.map(x => {
      const c = KID_COLORS[x.topic] || ['#f4f4f4', '#e8e8e8', '#333'];
      return `<div class="kidcard" style="background:linear-gradient(160deg,${c[0]},${c[1]});border-color:${c[2]}22">
        <div class="khead"><span class="ktag" style="background:${c[2]}1a;color:${c[2]}">${esc(x.topic)}</span>
          <button class="ksnd" data-say="${x.id}" style="color:${c[2]}">🔊 اسمع</button></div>
        <div class="ktxt" style="color:${c[2]}">${esc(x.t)}</div>
        <div class="kexp">💡 ${esc(x.exp)}</div>
        <div class="kact" style="background:${c[2]}14;color:${c[2]}">✅ اعملها النهارده: ${esc(x.act)}</div>
        <div class="kfoot">📎 ${esc(x.r)} · ${esc(x.src)}${x.g ? ' · ' + esc(x.g) : ''}</div>
      </div>`;
    }).join('');
  };
  draw('');
  view.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => {
    view.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('on', x === b));
    draw(b.dataset.t);
  }));
  view.addEventListener('click', (e) => {
    const b = e.target.closest('[data-say]');
    if (!b) return;
    const item = d.items.find(x => x.id === +b.dataset.say);
    if (item) speakArabic(item.t);
  });
});
