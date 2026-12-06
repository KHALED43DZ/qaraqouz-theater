/* منطق التطبيق 4.0: منشئ مسرحيات قراقوز */
const VERSION = '4.3.0';
const $ = s => document.querySelector(s);
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v); }
  kids.flat().forEach(c => e.append(c instanceof Node ? c : document.createTextNode(c ?? '')));
  return e;
};

const FONTS = ['Cairo', 'Tajawal', 'Almarai', 'Readex Pro', 'El Messiri', 'Changa', 'Baloo Bhaijaan 2', 'Lalezar', 'Reem Kufi', 'IBM Plex Sans Arabic', 'Noto Kufi Arabic', 'Rubik', 'Harmattan', 'Markazi Text', 'Amiri', 'Mada'];
// الأصوات: [الاسم، الجنس، الوصف بالعربية]
const VOICE_INFO = [
  ['Zephyr', 'f', 'مشرق'], ['Kore', 'f', 'حازم وواضح'], ['Leda', 'f', 'شابّ'], ['Aoede', 'f', 'خفيف ومنساب'], ['Callirrhoe', 'f', 'مريح'],
  ['Autonoe', 'f', 'مشرق'], ['Despina', 'f', 'ناعم'], ['Erinome', 'f', 'واضح'], ['Laomedeia', 'f', 'مرح'], ['Achernar', 'f', 'هادئ'],
  ['Gacrux', 'f', 'ناضج'], ['Pulcherrima', 'f', 'مباشر'], ['Vindemiatrix', 'f', 'لطيف'], ['Sulafat', 'f', 'دافئ'],
  ['Puck', 'm', 'مرح ونشيط'], ['Charon', 'm', 'معلوماتي رصين'], ['Fenrir', 'm', 'متحمس'], ['Orus', 'm', 'حازم'], ['Enceladus', 'm', 'هامس'],
  ['Iapetus', 'm', 'واضح'], ['Umbriel', 'm', 'مريح'], ['Algieba', 'm', 'ناعم'], ['Algenib', 'm', 'خشن عميق'], ['Rasalgethi', 'm', 'معلوماتي'],
  ['Alnilam', 'm', 'حازم'], ['Schedar', 'm', 'متزن'], ['Achird', 'm', 'ودود'], ['Zubenelgenubi', 'm', 'عفوي'], ['Sadachbia', 'm', 'حيوي'], ['Sadaltager', 'm', 'واسع المعرفة'],
];
// أساليب الراوي: [الاسم بالعربية، التعليمة بالإنجليزية للنموذج]
const STYLES = [
  ['راوي حكايات دافئ', 'warm Arabic storyteller, dramatic but calm, medium pace, clear pronunciation'],
  ['راوي دراما مشوّق وسريع', 'dramatic suspenseful narrator, fast-paced, gripping, clear Arabic pronunciation'],
  ['حكيم هادئ وبطيء', 'calm wise elder narrator, slow and gentle pace, soothing, clear Arabic pronunciation'],
  ['حماسي مثل صنّاع المحتوى', 'energetic fast-paced friendly YouTube explainer, excited, clear Arabic pronunciation'],
  ['فصحى رصينة (نشرة)', 'formal Modern Standard Arabic, professional news-style narrator, measured pace, precise pronunciation'],
  ['غموض وتشويق (همس)', 'mysterious hushed whisper-like narrator, suspenseful, slow pace, clear Arabic pronunciation'],
  ['لهجة مصرية ودودة', 'Egyptian Arabic dialect, friendly and lively storyteller, medium pace'],
  ['لهجة خليجية', 'Gulf Arabic dialect, warm storyteller, medium pace'],
  ['لهجة شامية', 'Levantine Arabic dialect, warm storyteller, medium pace'],
  ['لهجة مغاربية (تجريبية)', 'Maghrebi Arabic dialect, warm storyteller, medium pace'],
];
const keysOf = t => String(t || '').split(/[\s,;]+/).map(x => x.trim()).filter(x => x.length >= 20);
const voiceName = n => { const v = VOICE_INFO.find(x => x[0] === n); return v ? `${v[1] === 'f' ? '♀' : '♂'} ${v[0]} — ${v[1] === 'f' ? 'أنثى' : 'ذكر'} · ${v[2]}` : n; };
const LANGS = [['dz', 'الدارجة الجزائرية'], ['ar', 'العربية الفصحى'], ['en', 'English'], ['fr', 'Français'], ['es', 'Español'], ['de', 'Deutsch'], ['tr', 'Türkçe']];
const REGIONS = [['DZ', 'الجزائر'], ['EG', 'مصر'], ['SA', 'السعودية'], ['MA', 'المغرب'], ['AE', 'الإمارات'], ['IQ', 'العراق'], ['US', 'USA'], ['GB', 'UK'], ['FR', 'France'], ['GLOBAL', 'عالمي']];

let S = Settings.load();
let running = null;

/* ---------- عام ---------- */
function toast(msg) { const t = el('div', { class: 'toast' }, msg); document.body.append(t); setTimeout(() => t.classList.add('show'), 10); setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 3400); }
function show(view) { ['home', 'progress', 'settings', 'workshop'].forEach(v => $('#' + v).hidden = v !== view); window.scrollTo(0, 0); }
const fontsCfg = () => ({ body: `"${S.bodyFont}", "Cairo", sans-serif` });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
async function wakeLock() { try { return await navigator.wakeLock?.request('screen'); } catch { return null; } }
const b64ToBlob = (b64, mime = 'image/png') => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: mime }); };
const blobToB64 = blob => new Promise(r => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1]); f.readAsDataURL(blob); });
// نسخة قابلة للتخزين (بدون حقول التشغيل المؤقتة)
const clean = p => { const o = {}; for (const [k, v] of Object.entries(p)) if (!k.startsWith('_')) o[k] = v; if (o.shots) o.shots = o.shots.map(s => Object.fromEntries(Object.entries(s).filter(([k]) => !k.startsWith('_')))); return o; };
const save = p => { p.updated = Date.now(); return DB.put('projects', clean(p)); };

/* ---------- الرئيسية ---------- */
async function renderHome() {
  $('#ver').textContent = 'v' + VERSION;
  const projects = (await DB.all('projects')).filter(p => p.status !== 'done').sort((a, b) => b.updated - a.updated);
  const videos = (await DB.all('videos')).sort((a, b) => b.created - a.created);
  const box = $('#unfinished'); box.replaceChildren();
  projects.forEach(p => {
    const nG = p.shots ? p.shots.length : 0, au = (p.audio || []).filter(Boolean).length;
    box.append(el('div', { class: 'card pending' },
      el('div', { class: 'ptitle' }, '⏸️ ' + (p.topic || 'مشروع قيد التحضير')),
      el('div', { class: 'psub' }, nG ? `صوت ${au}/${nG} مشهد` : 'لم تُكتب المسرحية بعد', ' — ', p.reason || 'متوقف'),
      el('div', { class: 'row' },
        el('button', { class: 'btn small', onclick: () => start(p) }, '▶ استكمال'),
        el('button', { class: 'btn small ghost', onclick: async () => { await DB.del('projects', p.id); renderHome(); } }, '🗑 حذف'))));
  });
  $('#unfinishedWrap').hidden = !projects.length;
  const vb = $('#videos'); vb.replaceChildren();
  videos.forEach(v => {
    const url = URL.createObjectURL(v.blob);
    vb.append(el('div', { class: 'card vid' },
      el('video', { src: url, controls: true, playsinline: true, preload: 'metadata' }),
      el('div', { class: 'vmeta' }, el('b', {}, v.topic), el('span', {}, new Date(v.created).toLocaleString('ar'))),
      el('div', { class: 'row' },
        el('a', { class: 'btn small', href: url, download: `${v.topic}.${v.ext}` }, '⬇ تنزيل'),
        el('button', { class: 'btn small ghost', onclick: async () => { await DB.del('videos', v.id); renderHome(); } }, '🗑'))));
  });
  $('#videosWrap').hidden = !videos.length;
  return projects;
}

/* ---------- الإعدادات ---------- */
const option = (v, label, sel) => el('option', { value: v, selected: sel }, label);
function buildSettings() {
  const root = $('#settingsBody'); root.replaceChildren();
  const sec = (title, ...kids) => root.append(el('section', { class: 'card sec' }, el('h3', {}, title), ...kids));
  const field = (label, input, hint) => el('label', { class: 'field' }, el('span', {}, label), input, hint ? el('small', {}, hint) : '');
  const bind = (input, key, num) => { input.addEventListener('change', () => { S[key] = input.type === 'checkbox' ? input.checked : num ? +input.value : input.value; Settings.save(S); }); return input; };
  const check = (label, key) => el('label', { class: 'check' }, bind(el('input', { type: 'checkbox', checked: S[key] }), key), ' ' + label);

  // مربع مفاتيح (نص + رفع ملف txt) — يُستخدم للتحليل/الصور وللصوت
  const keyBox = (title, key, hint) => {
    const ta = el('textarea', { rows: 4, dir: 'ltr', placeholder: 'AIza... (مفتاح في كل سطر)' }); ta.value = S[key];
    const cnt = el('small', {}); const upd = () => { cnt.textContent = `عدد المفاتيح: ${keysOf(ta.value).length}`; };
    ta.addEventListener('change', () => { S[key] = ta.value; Settings.save(S); upd(); }); upd();
    const f = el('input', { type: 'file', accept: '.txt,text/plain', hidden: true });
    f.addEventListener('change', async () => {
      const file = f.files[0]; if (!file) return;
      const found = [...new Set(keysOf(await file.text()))], have = new Set(keysOf(ta.value)), add = found.filter(k => !have.has(k));
      ta.value = [...keysOf(ta.value), ...add].join('\n'); S[key] = ta.value; Settings.save(S); upd(); f.value = '';
      toast(add.length ? `أُضيف ${add.length} مفتاح من الملف` : 'لم أجد مفاتيح جديدة في الملف');
    });
    sec(title, field('المفاتيح (تُستخدم بالتناوب)', ta, hint), cnt, el('div', { class: 'row' }, el('button', { class: 'btn small ghost', onclick: () => f.click() }, '📄 رفع ملف txt بالمفاتيح'), f));
  };
  keyBox('🔑 مفاتيح التحليل والكتابة', 'analysisKeys', 'تُحفظ على جهازك فقط داخل المتصفح.');
  keyBox('🎙️ مفاتيح الصوت', 'voiceKeysText', 'يمكن أن تكون نفس مفاتيح التحليل أو مفاتيح حسابات أخرى.');

  // اختيار صوت الراوي + معاينة
  const vs = el('select', {}, el('optgroup', { label: '♀ أصوات نسائية' }, VOICE_INFO.filter(v => v[1] === 'f').map(v => option(v[0], voiceName(v[0]), v[0] === S.voice))),
    el('optgroup', { label: '♂ أصوات رجالية' }, VOICE_INFO.filter(v => v[1] === 'm').map(v => option(v[0], voiceName(v[0]), v[0] === S.voice))));
  bind(vs, 'voice');
  const pst = el('div', { class: 'status' });
  const pb = el('button', { class: 'btn small', onclick: async () => {
    const keys = keysOf(S.voiceKeysText).length ? keysOf(S.voiceKeysText) : keysOf(S.analysisKeys);
    if (!keys.length) return toast('أضف مفتاح صوت أولاً');
    pb.disabled = true; pst.textContent = '⏳ أولّد المعاينة…'; pst.className = 'status busy';
    try {
      const sample = S.lang === 'ar' ? 'يُحكى أن ملكاً عظيماً، كان يحب الحكمة أكثر من الذهب. هذه معاينة لصوتي في الحكاية.' : 'Once upon a time, there was a wise king who loved wisdom more than gold. This is a preview of my voice.';
      const r = await Gemini.tts(new Gemini.Pool(keys.map(k => ({ key: k, voice: vs.value }))), S, sample, { log: m => { pst.textContent = m; }, label: 'المعاينة' });
      const ac = new (window.AudioContext || window.webkitAudioContext)(); await ac.resume();
      const buf = ac.createBuffer(1, r.pcm.length, r.rate); buf.copyToChannel(r.pcm, 0);
      const src = ac.createBufferSource(); src.buffer = buf; src.connect(ac.destination); src.start(); src.onended = () => ac.close();
      pst.textContent = '🔊 ' + voiceName(vs.value); pst.className = 'status ok';
    } catch (e) { pst.textContent = '❌ ' + (e.detail || e.message); pst.className = 'status err'; }
    pb.disabled = false;
  } }, '▶ معاينة الصوت');
  sec('🗣️ صوت الراوي', field('اختر الصوت', vs, 'الأصوات مقسّمة إلى نسائية ورجالية مع وصف لطابع كل صوت.'), el('div', { class: 'row' }, pb), pst);

  // النماذج: القوائم المستدعاة تُحفظ في الإعدادات
  const M = S.models || { txt: [], tts: [] };
  const mk = (arr, cur) => { const names = [...new Set([cur, ...(arr || [])])].filter(Boolean); return el('select', {}, names.map(n => option(n, n, n === cur))); };
  const am = mk(M.txt, S.analysisModel), tm = mk(M.tts, S.ttsModel);
  bind(am, 'analysisModel'); bind(tm, 'ttsModel');
  const status = el('div', { class: 'status' + (S.modelsAt ? ' ok' : '') });
  if (S.modelsAt) status.textContent = `✅ المحفوظة: ${M.txt.length} تحليل، ${M.tts.length} صوت — آخر استدعاء ${new Date(S.modelsAt).toLocaleString('ar')}`;
  const fetchBtn = el('button', { class: 'btn', onclick: async () => {
    const key = keysOf(S.analysisKeys)[0] || keysOf(S.voiceKeysText)[0];
    if (!key) return toast('أضف مفتاحاً أولاً');
    fetchBtn.disabled = true; status.textContent = '⏳ جاري الاتصال بـ Gemini…'; status.className = 'status busy';
    try {
      const ms = await Gemini.listModels(key), gen = ms.filter(m => m.methods.includes('generateContent'));
      const tts = gen.filter(m => /tts/i.test(m.name)).map(m => m.name);
      const txt = gen.filter(m => /^gemini/.test(m.name) && !/tts|image|embedding|live|audio|robotics|computer/i.test(m.name)).map(m => m.name);
      S.models = { txt, tts }; S.modelsAt = Date.now();
      const pick = (arr, cur, prefer) => arr.includes(cur) ? cur : ((prefer && arr.find(n => prefer.test(n))) || arr[0] || cur);
      S.analysisModel = pick(txt, S.analysisModel, /2\.5-flash$/); S.ttsModel = pick(tts, S.ttsModel);
      Settings.save(S);
      const refill = (sel, arr, cur) => { sel.replaceChildren(...[...new Set([cur, ...arr])].filter(Boolean).map(n => option(n, n, n === cur))); };
      refill(am, txt, S.analysisModel); refill(tm, tts, S.ttsModel);
      status.textContent = `✅ حُفظت القوائم: ${txt.length} تحليل، ${tts.length} صوت`; status.className = 'status ok';
    } catch (e) { status.textContent = '❌ ' + e.message; status.className = 'status err'; }
    fetchBtn.disabled = false;
  } }, '🔄 استدعاء النماذج وحفظها');
  sec('🤖 النماذج', field('نموذج الكتابة والتحليل', am), field('نموذج الصوت', tm), fetchBtn, status);

  const fs = el('select', {}, FONTS.map(f => option(f, f, f === S.bodyFont))), cc = el('input', { type: 'color', value: S.capColor });
  const cp = el('select', {}, [['bottom', 'على الكاونتر الخشبي (موصى به)'], ['middle', 'وسط الشاشة']].map(([v, n]) => option(v, n, v === S.capPos)));
  const prev = el('div', { class: 'fontprev' }, el('span', { class: 'w' }, 'كلمة '), el('span', { class: 'w act' }, 'ملوّنة '), el('span', { class: 'w' }, 'هنا'));
  const pv = () => { prev.style.fontFamily = `"${S.bodyFont}"`; prev.querySelector('.act').style.color = S.capColor; };
  fs.addEventListener('change', pv); cc.addEventListener('input', () => { S.capColor = cc.value; pv(); });
  bind(fs, 'bodyFont'); bind(cc, 'capColor'); bind(cp, 'capPos'); pv();
  sec('🔤 الترجمة (كلمة بكلمة)', field('الخط', fs), field('لون الكلمة الحالية', cc), field('موضع الترجمة', cp), prev);

  const styleKnown = STYLES.some(x => x[1] === S.style);
  const styleSel = el('select', {}, [...STYLES.map(([n, v]) => option(v, n, v === S.style)), ...(styleKnown ? [] : [option(S.style, 'مخصص (من الإعدادات السابقة)', true)])]);
  bind(styleSel, 'style');
  const lang = el('select', {}, LANGS.map(([c, n]) => option(c, n, c === S.lang))), reg = el('select', {}, REGIONS.map(([c, n]) => option(c, n, c === S.region)));
  sec('🎭 المسرحية', field('لغة الحوار', bind(lang, 'lang'), 'الدارجة الجزائرية تناسب القراقوز أكثر.'), field('بلد الجمهور (للبحث عن الترند)', bind(reg, 'region')),
    field('مدة المسرحية المستهدفة (ثانية)', bind(el('input', { type: 'number', min: 40, max: 300, value: S.targetSeconds }), 'targetSeconds', true)),
    field('أسلوب الراوي (التمهيد والخاتمة)', styleSel));
  // أصوات الشخصيات
  const rv = el('div', { class: 'rolevoices' });
  Cast.ids.forEach(r => {
    const sel = el('select', {}, [el('optgroup', { label: '♀ نسائية' }, VOICE_INFO.filter(v => v[1] === 'f').map(v => option(v[0], voiceName(v[0]), v[0] === Cast.voiceOf(S, r)))), el('optgroup', { label: '♂ رجالية' }, VOICE_INFO.filter(v => v[1] === 'm').map(v => option(v[0], voiceName(v[0]), v[0] === Cast.voiceOf(S, r))))]);
    sel.addEventListener('change', () => { S.roleVoices = { ...(S.roleVoices || {}), [r]: sel.value }; Settings.save(S); });
    rv.append(field(Cast.roleName(r), sel));
  });
  sec('🎙️ أصوات الشخصيات', el('small', {}, 'لكل شخصية صوتها وطريقة أدائها. غيّر ما لا يعجبك ثم جرّب المعاينة من قسم صوت الراوي.'), rv);

  const mstat = el('div', { class: 'status' }), mf = el('input', { type: 'file', accept: 'audio/*' });
  DB.get('assets', 'music').then(m => { mstat.textContent = m ? '🎵 الحالية: ' + m.name : 'لا توجد موسيقى'; });
  mf.addEventListener('change', async () => { const f = mf.files[0]; if (!f) return; await DB.put('assets', { id: 'music', name: f.name, blob: f }); mstat.textContent = '🎵 الحالية: ' + f.name; toast('حُفظت الموسيقى'); });
  sec('🎵 موسيقى خلفية (اختيارية)', field('ملف صوتي', mf), mstat, el('button', { class: 'btn small ghost', onclick: async () => { await DB.del('assets', 'music'); mstat.textContent = 'لا توجد موسيقى'; } }, 'حذف الموسيقى'));

  const q = el('select', {}, [['480', '480p — الأسرع'], ['720', '720p — متوازن'], ['1080', '1080p — أعلى جودة']].map(([v, n]) => option(v, n, v === S.quality)));
  const fps = el('select', {}, [['24', '24 إطار'], ['30', '30 إطار']].map(([v, n]) => option(v, n, +v === +S.fps)));
  const enc = el('select', {}, [['fast', 'سريع (WebCodecs → MP4) مع رجوع تلقائي'], ['realtime', 'تسجيل حي (بطيء ومتوافق)']].map(([v, n]) => option(v, n, v === S.encoder)));
  sec('⚡ التسريع والتصدير',
    field('طريقة الترميز', bind(enc, 'encoder')), field('الدقة', bind(q, 'quality')), field('الإطارات', bind(fps, 'fps', true)),
    field('طلبات الصوت المتوازية', bind(el('input', { type: 'number', min: 1, max: 6, value: S.concurrency }), 'concurrency', true)),
    check('تنزيل الفيديو تلقائياً عند الانتهاء', 'autoDownload'),
    check('استكمال المشروع غير المكتمل تلقائياً عند فتح التطبيق في يوم جديد', 'autoResume'));
}

/* ---------- شاشة التقدم ---------- */
const STEPS = [
  ['trend', '🔎', 'البحث عن الموضوع الرائج'], ['script', '✍️', 'كتابة المسرحية وتوزيع الأدوار'], ['voice', '🎙️', 'توليد أصوات الشخصيات'],
  ['render', '🎭', 'رفع الستارة وتصوير العرض'], ['save', '💾', 'الحفظ والتنزيل'],
];
const ui = {
  init(project) {
    const ol = $('#steps'); ol.replaceChildren();
    STEPS.forEach(([id, ic, name]) => ol.append(el('li', { id: 'st-' + id, class: 'step' }, el('span', { class: 'sic' }, ic), el('span', { class: 'sname' }, name), el('span', { class: 'sstate' }), el('div', { class: 'sbar' }, el('i')))));
    $('#log').replaceChildren(); $('#beacon').className = 'beacon'; $('#beaconText').textContent = 'جاهز';
    $('#pTitle').textContent = project.topic || 'مسرحية جديدة'; $('#pausedBox').hidden = true; $('#stopBtn').hidden = false; $('#previewWrap').hidden = true; $('#doneBox').hidden = true;
  },
  step(id, state, detail, pct) {
    const li = $('#st-' + id); if (!li) return; li.className = 'step ' + state;
    li.querySelector('.sstate').textContent = { active: '…', done: '✓', error: '✕', skip: '↷', pending: '' }[state] + (detail ? ' ' + detail : '');
    if (pct != null) li.querySelector('.sbar i').style.width = Math.round(pct * 100) + '%';
  },
  beacon(on, text) { $('#beacon').className = 'beacon' + (on ? ' on' : ''); $('#beaconText').textContent = text; },
  log(msg) { const l = $('#log'); l.prepend(el('div', {}, el('time', {}, new Date().toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit', second: '2-digit' })), ' ' + msg)); },
};

/* ---------- المسار ---------- */
function pools() {
  return {
    analysis: new Gemini.Pool(keysOf(S.analysisKeys).map(k => ({ key: k }))),
    voice: new Gemini.Pool((keysOf(S.voiceKeysText).length ? keysOf(S.voiceKeysText) : keysOf(S.analysisKeys)).map(k => ({ key: k, voice: S.voice }))),
  };
}
// صوت المشهد وأسلوبه حسب المتكلم
function voiceFor(project, shot) {
  if (shot.speaker && shot.speaker !== 'narrator') {
    const c = (project.characters || []).find(x => x.id === shot.speaker);
    if (c) return { voice: Cast.voiceOf(S, c.role), style: Cast.styleOf(c.role), base: { qaraqouz: 175, aiwaz: 85, qadi: 115, bey: 100, merchant: 135, wife: 210, granny: 195, child: 250 }[c.role] || 140 };
  }
  return { voice: S.voice, style: null, base: 125 };
}

async function start(project) {
  if (running) return toast('هناك مسرحية قيد الإنشاء الآن');
  const demo = project?.demo;
  if (!demo && !keysOf(S.analysisKeys).length && !keysOf(S.voiceKeysText).length) { toast('أضف مفاتيح Gemini في الإعدادات أولاً'); show('settings'); return; }
  project = project || { id: uid(), created: Date.now(), updated: Date.now(), status: 'running', topic: '', shots: null, trendText: '', storyType: S.storyType || 'free', orient: S.orient === 'landscape' ? 'landscape' : 'portrait', idea: ($('#idea')?.value || '').trim() };
  if (project.shots && project.style !== 'puppet' && !demo) { project.shots = null; project.audio = []; project.trendText = ''; }
  project.orient = project.orient || 'portrait';
  { const pc = $('#previewCanvas'), L = project.orient === 'landscape'; pc.style.aspectRatio = L ? '16/9' : '9/16'; pc.style.maxWidth = L ? '520px' : '300px'; }
  project.status = 'running'; project.reason = ''; project.mode = 'theater';
  const ctrl = new AbortController(); running = { ctrl, project };
  show('progress'); ui.init(project);
  const lock = await wakeLock(), log = ui.log;
  try {
    const P = pools();
    // 1) الترند (فقط لنوع «موضوع رائج»)
    if (!project.shots && project.storyType === 'trend' && !project.trendText && !demo) {
      ui.step('trend', 'active'); ui.beacon(true, `يتصل بـ ${S.analysisModel} مع بحث Google…`); log('🔎 أبحث عن الموضوعات الرائجة…');
      const past = (await DB.all('videos')).map(v => v.topic);
      try { project.trendText = await Gemini.trends(P.analysis, S, { signal: ctrl.signal, log, avoid: past }); ui.step('trend', 'done'); log('✅ وجدت الأفكار الرائجة'); }
      catch (e) {
        if (ctrl.signal.aborted || !(e instanceof Gemini.QuotaError)) throw e;
        project.trendText = ' '; ui.step('trend', 'skip', 'تخطّيته'); log('↷ البحث غير متاح بحصتك الآن، أكمل بدونه');
        P.analysis.items.forEach(x => { x.dead = 0; });
      }
      await save(project);
    } else ui.step('trend', 'skip', project.storyType === 'trend' ? 'محفوظ' : 'غير مطلوب');

    // 2) المسرحية
    if (!project.shots) {
      ui.step('script', 'active'); ui.beacon(true, `${S.analysisModel} يكتب المسرحية…`); log('✍️ أكتب المسرحية وأوزّع الأدوار…');
      const r = demo ? Gemini.normalizePuppet(DEMO_P) : await Gemini.scriptPuppet(P.analysis, S, { trendText: project.trendText, idea: project.idea, type: project.storyType, avoid: [...(await DB.all('videos').catch(() => [])), ...(await DB.all('projects').catch(() => [])).filter(p => p.id !== project.id)].filter(p => p.topic).sort((x, y) => (y.created || 0) - (x.created || 0)).slice(0, 10).map(p => p.topic) }, { signal: ctrl.signal, log });
      Object.assign(project, { topic: r.topic, style: r.style, characters: r.characters, shots: r.shots, audio: [] });
      await save(project); $('#pTitle').textContent = project.topic;
      ui.step('script', 'done', `${r.shots.length} مشهد`); log(`✅ المسرحية جاهزة: ${project.topic} — ${r.shots.length} مشهد، ${r.characters.map(c => c.name).join('، ')}`);
    } else { ui.step('script', 'skip', 'محفوظة'); $('#pTitle').textContent = project.topic; }
    const n = project.shots.length; project.audio = project.audio || [];

    // 3) الأصوات (لكل مشهد صوت المتكلم)
    const fails = { voice: null }, queue = [...Array(n).keys()].filter(i => !project.audio[i]);
    const prog = () => { const c = project.audio.filter(Boolean).length; ui.step('voice', c === n ? 'done' : 'active', `${c}/${n}`, c / n); };
    prog(); if (queue.length) log(`🎙️ أولّد ${queue.length} صوتاً…`);
    ui.beacon(true, demo ? 'وضع تجريبي: صوت اصطناعي' : `${S.ttsModel} ينطق…`);
    let stop = false;
    const worker = async () => {
      while (queue.length && !stop && !ctrl.signal.aborted) {
        const i = queue.shift(), shot = project.shots[i], v = voiceFor(project, shot);
        try {
          const r = demo ? synthSpeech(shot.speech, v.base) : await Gemini.tts(P.voice, S, shot.speech, { signal: ctrl.signal, log, label: `المشهد ${i + 1}`, voice: v.voice, style: v.style });
          project.audio[i] = { pcm: r.pcm.buffer.slice(r.pcm.byteOffset, r.pcm.byteOffset + r.pcm.byteLength), rate: r.rate }; await save(project); prog();
        } catch (e) { if (ctrl.signal.aborted) return; if (e instanceof Gemini.QuotaError) { stop = true; fails.voice = e; } else throw e; }
      }
    };
    await Promise.all(Array.from({ length: Math.max(1, demo ? 3 : S.concurrency) }, worker));
    if (ctrl.signal.aborted) throw new Error('aborted');
    if (project.audio.filter(Boolean).length < n) return pause(project, (P.voice.lastZero ? `نموذج الصوت ${S.ttsModel} غير متاح في حصتك (الحد صفر)` : 'نفدت حصة الصوت اليوم') + ' — يُكمل عند توفر الحصة');

    // 4) التصوير
    ui.step('render', 'active', 'أجهّز المسرح', 0); ui.beacon(true, 'أجهّز المسرح…');
    const mus = await DB.get('assets', 'music'); const music = mus ? await mus.blob.arrayBuffer() : null;
    log('🎭 أرفع الستارة وأبدأ التصوير…'); $('#previewWrap').hidden = false;
    const out = await Recorder.render({
      project, K: 1, S, fonts: fontsCfg(), canvas: $('#previewCanvas'), music, signal: ctrl.signal,
      onProgress: p => ui.step('render', 'active', Math.round(p * 100) + '%', p),
      onMode: m => log(m === 'fast' ? '⚡ ترميز سريع (WebCodecs)' : m === 'fallback' ? '↩️ تعذر الترميز السريع، أنتقل للتسجيل الحي' : '🔴 تسجيل حي (يعمل بسرعة الفيديو)'),
    });
    ui.step('render', 'done', null, 1);

    // 5) الحفظ
    ui.step('save', 'active'); ui.beacon(true, 'أحفظ الفيديو…');
    const v = { id: project.id, topic: project.topic, created: Date.now(), blob: out.blob, ext: out.ext, seconds: out.total };
    await DB.put('videos', v); project.status = 'done'; await DB.del('projects', project.id);
    const url = URL.createObjectURL(out.blob);
    if (S.autoDownload) { const a = el('a', { href: url, download: `${v.topic}.${v.ext}` }); document.body.append(a); a.click(); a.remove(); }
    ui.step('save', 'done'); ui.beacon(false, 'اكتمل'); log('🎉 المسرحية جاهزة');
    $('#stopBtn').hidden = true; $('#doneBox').hidden = false; $('#doneVideo').src = url; $('#doneDl').href = url; $('#doneDl').download = `${v.topic}.${v.ext}`;
  } catch (e) {
    if (ctrl.signal.aborted || e.message === 'aborted') await pause(project, 'أوقفته يدوياً');
    else if (e instanceof Gemini.QuotaError) await pause(project, e.zero ? `النموذج غير متاح في حصتك المجانية (الحد صفر): ${e.detail.slice(0, 80)}` : 'نفدت الحصة اليوم — يُكمل عند توفرها');
    else { console.error(e); log('❌ ' + e.message); ui.beacon(false, 'توقف بخطأ'); await pause(project, 'خطأ: ' + e.message); }
  } finally { try { lock?.release(); } catch {} running = null; }
}

async function pause(project, reason) {
  project.status = 'paused'; project.reason = reason; project.pausedDay = new Date().toDateString(); await save(project);
  ui.beacon(false, 'متوقف — المشروع محفوظ'); ui.log('💾 ' + reason + ' — حفظت ما أُنجز');
  document.querySelectorAll('.step.active').forEach(x => x.classList.replace('active', 'error'));
  $('#stopBtn').hidden = true; $('#pausedBox').hidden = false; $('#pausedMsg').textContent = '💾 ' + reason + '. تم حفظ ما أُنجز في «مشروع غير مكتمل».';
}

/* ---------- وضع تجريبي (صوت اصطناعي) ---------- */
const DEMO_P = {
  topic: 'قراقوز والقاضي والكنز',
  cast: [{ id: 'qaraqouz', role: 'qaraqouz' }, { id: 'aiwaz', role: 'aiwaz' }, { id: 'qadi', role: 'qadi' }],
  shots: [
    { speaker: 'narrator', narration: 'في قصبة الجزائر القديمة عاش قراقوز الشاطر وصاحبه عيواظ الجيعان', bg: 'casbah', time: 'dawn', shot: 'wide', camera: 'zoomIn', transition: 'fade', actors: [{ id: 'qaraqouz', x: 0.3, pose: 'wave', expr: 'happy', facing: 'right' }, { id: 'aiwaz', x: 0.72, pose: 'idle', expr: 'sleepy', facing: 'left' }], props: [] },
    { speaker: 'qaraqouz', narration: 'يا عيواظ لقيت كنز كبير بصح لازم نقسموه عند القاضي', bg: 'casbah', time: 'day', shot: 'medium', camera: 'zoomIn', transition: 'fade', actors: [{ id: 'qaraqouz', x: 0.3, pose: 'talk', expr: 'happy', facing: 'right', act: 'hop' }, { id: 'aiwaz', x: 0.72, pose: 'chest', expr: 'surprised', facing: 'left' }], props: [{ type: 'goldbag', x: 0.5 }] },
    { speaker: 'aiwaz', narration: 'كنز؟ واش راك تقول؟ أنا نبغي الكسكس قبل كلش', bg: 'casbah', time: 'day', shot: 'close', camera: 'shake', transition: 'cut', actors: [{ id: 'aiwaz', x: 0.5, pose: 'hips', expr: 'love', facing: 'right' }], props: [{ type: 'couscous', x: 0.15 }] },
    { speaker: 'qadi', narration: 'اسكتوا! أنا القاضي وكل كنز يمشي للقاضي أولاً', bg: 'court', time: 'day', shot: 'medium', camera: 'zoomIn', transition: 'push', actors: [{ id: 'qadi', x: 0.62, pose: 'point', expr: 'angry', facing: 'left' }, { id: 'qaraqouz', x: 0.25, pose: 'shrug', expr: 'scared', facing: 'right', act: 'shake' }], props: [{ type: 'balance', x: 0.1 }] },
    { speaker: 'qaraqouz', narration: 'آه يا سيدي القاضي الكنز هذا كيس ملح وملحك مالح قوي', bg: 'court', time: 'day', shot: 'wide', camera: 'panLeft', transition: 'fade', actors: [{ id: 'qaraqouz', x: 0.3, pose: 'fist', expr: 'evil', facing: 'right', act: 'hit', target: 'aiwaz' }, { id: 'aiwaz', x: 0.7, pose: 'idle', expr: 'surprised', facing: 'left' }], props: [] },
    { speaker: 'aiwaz', narration: 'آي آي آي! علاش تضربني أنا؟ أنا ما درت والو', bg: 'courtyard', time: 'dusk', shot: 'medium', camera: 'zoomIn', transition: 'fade', actors: [{ id: 'aiwaz', x: 0.7, pose: 'cry', expr: 'cry', facing: 'left', act: 'jump' }, { id: 'qaraqouz', x: 0.3, pose: 'hips', expr: 'laugh', facing: 'right' }], props: [{ type: 'fountain', x: 0.5 }] },
    { speaker: 'qadi', narration: 'الحكم: قراقوز يدفع العشاء لعيواظ والكسكس على حسابه', bg: 'court', time: 'day', shot: 'medium', camera: 'zoomOut', transition: 'fade', actors: [{ id: 'qadi', x: 0.5, pose: 'talk', expr: 'smug', facing: 'right' }], props: [{ type: 'table', x: 0.12 }] },
    { speaker: 'narrator', narration: 'وهكذا تعلمنا أن اللي يحفر حفرة لخاه يطيح فيها', bg: 'courtyard', time: 'dusk', shot: 'wide', camera: 'zoomOut', transition: 'fade', actors: [{ id: 'qaraqouz', x: 0.3, pose: 'bow', expr: 'sad', facing: 'right' }, { id: 'aiwaz', x: 0.72, pose: 'clap', expr: 'laugh', facing: 'left' }], props: [{ type: 'fountain', x: 0.5 }] },
  ],
};
function synthSpeech(text, base = 125) {
  const rate = 24000, words = text.split(/\s+/).length, dur = Math.max(2.5, words * 0.36), n = Math.floor(rate * dur), pcm = new Float32Array(n);
  let seed = text.length * 7919; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const segs = []; let t = 0.05; while (t < dur - 0.1) { const w = 0.14 + rnd() * 0.25; segs.push([t, t + w]); t += w + 0.02 + (rnd() < 0.15 ? 0.2 : 0); }
  segs.forEach(([a, b]) => { const f0 = base * 0.8 + rnd() * base * 0.5; for (let i = Math.floor(a * rate); i < Math.min(n, Math.floor(b * rate)); i++) { const xx = (i / rate - a) / (b - a), env = Math.sin(Math.PI * xx) ** 0.7, ph = 2 * Math.PI * f0 * i / rate; pcm[i] = env * 0.35 * (Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.25 * Math.sin(3 * ph)) / 1.75; } });
  return { pcm, rate };
}

/* ---------- ربط الأحداث ---------- */
async function init() {
  $('#ver').textContent = 'v' + VERSION;
  Rig.loadAll(DB, Cast.ids);
  $('#btnSettings').onclick = () => { buildSettings(); show('settings'); };
  $('#backFromSettings').onclick = () => { show('home'); renderHome(); };
  const st = $('#storyType'); Gemini.STORY_TYPES.forEach(([id, n]) => st.append(option(id, n, id === S.storyType)));
  const hint = () => { $('#typeHint').textContent = Gemini.typeInfo(S.storyType)[2]; }; hint();
  const ori = $('#orient'); ori.value = S.orient === 'landscape' ? 'landscape' : 'portrait';
  const fit = () => { $('#previewCanvas').style.aspectRatio = ori.value === 'landscape' ? '16/9' : '9/16'; $('#previewCanvas').style.maxWidth = ori.value === 'landscape' ? '520px' : '300px'; }; fit();
  ori.addEventListener('change', () => { S.orient = ori.value; Settings.save(S); fit(); });
  st.addEventListener('change', () => { S.storyType = st.value; Settings.save(S); hint(); });
  $('#newVideo').onclick = () => start(null);
  $('#demoBtn').onclick = () => start({ id: uid(), created: Date.now(), updated: Date.now(), status: 'running', topic: '', shots: null, demo: true, orient: S.orient === 'landscape' ? 'landscape' : 'portrait' });
  $('#stopBtn').onclick = () => running?.ctrl.abort();
  $('#backHome').onclick = () => { show('home'); renderHome(); };
  $('#doneBack').onclick = () => { show('home'); renderHome(); };
  const projects = await renderHome(); show('home');
  const p = projects.find(x => x.status === 'paused' && !x.demo && x.pausedDay !== new Date().toDateString());
  if (p && S.autoResume) { toast('يوم جديد — أستكمل المشروع غير المكتمل'); setTimeout(() => start(p), 1200); }
  else if (projects.length) toast('لديك مشروع غير مكتمل جاهز للاستكمال');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.addEventListener('DOMContentLoaded', init);
window.__vf = { start, DEMO_P, synthSpeech, fontsCfg, get S() { return S; }, set S(v) { S = v; } };
