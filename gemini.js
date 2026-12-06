/* واجهة Gemini: مجموعات مفاتيح بالتناوب، البحث عن الترند، كتابة السيناريو، توليد الصوت */
const Gemini = (() => {
  const BASE = 'https://generativelanguage.googleapis.com/v1beta';
  class QuotaError extends Error { constructor(m) { super(m); this.name = 'QuotaError'; } }
  class KeyError extends Error { constructor(m) { super(m); this.name = 'KeyError'; } }

  // مجموعة مفاتيح: تتجاوز المفتاح المستنفد وتعود إليه بعد فترة
  class Pool {
    constructor(entries) { this.items = entries.filter(e => e.key).map(e => ({ ...e, dead: 0, bad: false })); this.i = 0; }
    get size() { return this.items.length; }
    live() { const now = Date.now(); return this.items.filter(x => !x.bad && x.dead < now); }
    next() { const l = this.live(); if (!l.length) return null; const e = l[this.i++ % l.length]; return e; }
    first() { return this.live()[0] || null; }          // للأصوات: نفضّل صوت أول مفتاح صالح
    cool(e, ms = 60 * 60 * 1000) { e.dead = Date.now() + ms; }
    ban(e) { e.bad = true; }
  }

  async function call(path, key, body, signal, method = 'POST') {
    const r = await fetch(`${BASE}/${path}${path.includes('?') ? '&' : '?'}key=${encodeURIComponent(key)}`, {
      method, signal, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined,
    });
    if (r.ok) return r.json();
    let msg = ''; try { msg = (await r.json()).error?.message || ''; } catch {}
    const e = new Error(`HTTP ${r.status}: ${msg}`); e.status = r.status; e.detail = msg; throw e;
  }

  // ينفذ طلباً مع تدوير المفاتيح. pickFn يختار المفتاح من المجموعة
  async function withPool(pool, fn, { signal, log, pick = 'next', label = '' } = {}) {
    if (!pool.size) throw new KeyError('لا توجد مفاتيح مضافة في الإعدادات');
    let attempts = 0, waits = 0;
    while (true) {
      const e = pick === 'first' ? pool.first() : pool.next();
      if (!e) {
        const soon = pool.items.filter(x => !x.bad).map(x => x.dead - Date.now()).sort((a, b) => a - b)[0];
        if (soon !== undefined && soon < 90000 && ++waits <= 2) { log?.(`⏱️ حد الدقيقة: أنتظر ${Math.ceil(soon / 1000)} ثانية`); await new Promise(r => setTimeout(r, soon + 500)); continue; }
        const qe = new QuotaError('استُنفدت الحصة لكل المفاتيح'); qe.zero = !!pool.lastZero; qe.detail = pool.lastDetail || ''; throw qe;
      }
      try { return await fn(e); }
      catch (err) {
        if (signal?.aborted) throw err;
        const st = err.status;
        if (st === 429 || /quota|rate/i.test(err.detail || '')) { const d = err.detail || ''; const zero = /limit:\s*0/i.test(d); pool.lastZero = zero; pool.lastDetail = d; log?.(`⏳ ${label} المفتاح …${e.key.slice(-4)}: ${zero ? 'هذا النموذج/الأداة غير متاحة في الحصة المجانية' : 'بلغ الحد'} — ${d.slice(0, 90)}`); pool.cool(e, zero || /PerDay|per day|daily/i.test(d) ? 8 * 3600e3 : 65e3); }
        else if (st === 400 && /API key|API_KEY/i.test(err.detail || '') || st === 403 || st === 401) { log?.(`⚠️ المفتاح …${e.key.slice(-4)} غير صالح أو غير مصرّح`); pool.ban(e); }
        else if (st >= 500 || !st) { if (++attempts > 3) throw err; log?.(`🔁 خطأ مؤقت، إعادة المحاولة (${attempts})`); await new Promise(r => setTimeout(r, 1500 * attempts)); }
        else throw err;
      }
    }
  }

  async function listModels(key) {
    const out = []; let token = '';
    do {
      const j = await call(`models?pageSize=200${token ? '&pageToken=' + token : ''}`, key, null, undefined, 'GET');
      out.push(...(j.models || [])); token = j.nextPageToken || '';
    } while (token);
    return out.map(m => ({ name: m.name.replace('models/', ''), methods: m.supportedGenerationMethods || [], display: m.displayName }));
  }

  const text = j => (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');

  async function trends(pool, S, { signal, log, avoid = [] }) {
    const prompt = `ابحث على الويب الآن عن المواضيع والأحداث الأكثر رواجاً هذه الأيام في (${S.region}) والتي يتحدث عنها الناس: ظواهر اجتماعية طريفة، غلاء الأسعار، كرة القدم، الأعراس والمناسبات، التكنولوجيا في حياة الناس، أخبار مضحكة. ` +
      `أعطني 5 مواضيع مرتبة حسب الرواج، لكل موضوع: عنوان قصير + لماذا هو رائج + فكرة مسرحية قراقوز ساخرة قصيرة مناسبة لكل الأعمار تُسقط الموضوع على حياة القرية القديمة (بلا سخرية من أشخاص حقيقيين أو دين أو عرق). ` +
      (avoid.length ? `تجنّب هذه المواضيع التي صنعتها سابقاً: ${avoid.slice(-15).join(' | ')}.` : '');
    const j = await withPool(pool, e => call(`models/${S.analysisModel}:generateContent`, e.key, {
      contents: [{ parts: [{ text: prompt }] }], tools: [{ google_search: {} }],
    }, signal), { signal, log, label: 'البحث' });
    return text(j);
  }

  /* ===== مسرحية قراقوز: سيناريو بصيغة مشاهد قابلة للتركيب ===== */
  const V = {
    get bg() { return Theater.BG; }, get prop() { return Theater.PROPS; }, get pose() { return Theater.POSE_NAMES; }, get expr() { return Theater.EXPR_NAMES; },
    get time() { return Theater.TIMES; }, shot: ['wide', 'medium', 'close'], get item() { return Theater.ITEMS; }, get weather() { return Theater.WEATHER; }, get act() { return Theater.ACTS; },
  };
  const GLOSS = {
    bg: 'casbah أزقة القصبة البيضاء بالبحر، courtyard وسط الدار بنافورة، court مجلس القاضي، market سوق، village قرية، farm مزرعة، street شارع، mosque ساحة مسجد، room غرفة، garden حديقة، forest غابة، desert صحراء، oasis واحة، cave كهف، mountain جبال، fortress قلعة، camp مخيم، library مكتبة، palace قصر، city مدينة ليلاً، sea بحر',
    prop: 'couscous كسكس، tajine طاجين، sheep خروف، donkey حمار، bendir بندير، fountain نافورة، sack كيس دقيق، table طاولة، platter طبق، chest صندوق، goldbag كيس ذهب، coins عملات، balance ميزان، door باب، well بئر، tree شجرة، palm نخلة، camel جمل، horse حصان، jar جرة، teapot إبريق شاي، basket سلة، candle شمعة، lamp مصباح، chair كرسي، bench مقعد، bed سرير، mirror مرآة، flag راية، campfire نار، tent خيمة، rock صخرة، key مفتاح، book كتاب، scroll لفافة، sword سيف، throne عرش، crown تاج، cushion وسادة، hourglass ساعة رملية، bookshelf رف كتب، torch مشعل، staff عصا',
    pose: 'talk يتحدث، point يشير، pointUp يشير للأعلى، armsUp يرفع يديه، chest يده على صدره، hold يحمل، wave يلوّح، think يفكّر، cry يبكي، give يمدّ شيئاً، hips يداه على خصره، fist قبضة، bow ينحني، shrug يهزّ كتفيه، clap يصفّق، run يركض، walk يمشي، idle واقف',
    expr: 'laugh يضحك، cry يبكي، evil ماكر، worried قلق، smug مغرور، shy خجول، love معجب، sleepy نعسان، angry غاضب، scared خائف، surprised مندهش، thinking يفكّر، happy سعيد، sad حزين، neutral عادي',
    act: 'hit يضرب شخصاً آخر بالعصا ضرباً كرتونياً مضحكاً (ضع target=id الضحية، وitem=staff)، jump يقفز فرحاً أو فزعاً، hop يتنطّط قليلاً، shake يرتجف خوفاً، spin يدور حول نفسه، fall يسقط ثم يقوم، peek يطلّ ببطء من الأسفل (للمفاجآت)',
  };
  const STORY_TYPES = [
    ['free', 'قصة حرة (يختار Gemini)', 'اختر أطرف حكاية تناسب قراقوز من الأنواع المعروفة'],
    ['prank', 'مقالب وطرائف', 'سلسلة مقالب مضحكة يدبّرها قراقوز أو تنقلب عليه'],
    ['wisdom', 'حكمة وعبرة', 'موقف طريف ينتهي بحكمة شعبية واضحة'],
    ['judge', 'القاضي والحيلة', 'قضية غريبة أمام القاضي وحيلة ذكية تقلب الحكم'],
    ['greed', 'الطمع والبخل', 'شخص طمّاع أو بخيل ينال جزاء طمعه بشكل مضحك'],
    ['cleverfool', 'الذكي والمغفّل', 'قراقوز الشاطر وعيواظ الساذج في موقف ينتج عن سوء فهم'],
    ['souk', 'مواقف السوق والحرف', 'مساومة وبيع وشراء وخداع في السوق'],
    ['family', 'الحياة العائلية', 'الزوجة والحماة والجيران ومواقف البيت'],
    ['jinn', 'الجن والكنز', 'عفريت أو كنز أو سحر ينتهي بذكاء قراقوز'],
    ['kids', 'قصة للأطفال بعبرة', 'قصة بسيطة لطيفة بدون ضرب، وعبرة تربوية'],
    ['festive', 'رمضان والأعياد', 'طرائف المناسبات: السحور والإفطار والعيد والأعراس'],
    ['trend', 'حكاية عن موضوع رائج (يبحث Gemini)', 'اجعل القصة إسقاطاً ساخراً لطيفاً على الموضوع الرائج المذكور'],
  ];
  const typeInfo = id => STORY_TYPES.find(x => x[0] === id) || STORY_TYPES[0];

  const SEEDS = {
    free: ['حلاق يتحول إلى طبيب فجأة', 'سباق حمير في الساحة', 'بائع يبيع الظل', 'تائه يبحث عن بيته ليلاً', 'حارس يحرس كنزاً وهمياً', 'عرس مقلوب', 'مسابقة طبخ', 'ساعة معطلة تُربك المدينة'],
    prank: ['قراقوز يقنع عيواظ أن القمر وقع في البئر', 'مقلب باسم الباي المزيف', 'بيضة ضخمة يُدّعى أنها بيضة عنقاء', 'لافتة مقلوبة تضلل الزبائن', 'قراقوز يتنكر في زي امرأة ليهرب من دين', 'جرس يرن في وقت خاطئ'],
    wisdom: ['الصبر مفتاح الفرج: حمار عنيد', 'من حفر حفرة لأخيه: بئر الحاسد', 'القناعة كنز: ثوب مرقّع', 'الكلمة الطيبة تفتح الأبواب', 'العجلة من الشيطان: سباق السلحفاة'],
    judge: ['خصومة على ظل شجرة', 'اتهام قطة بسرقة الحليب', 'ديك يشهد في المحكمة', 'تاجر يطالب بثمن رائحة طبخ الجار', 'قرض عملة من ذهب الحلم'],
    greed: ['تاجر يخبّئ كنزه فيسرقه الفأر', 'بخيل يرفض أن يدفع للحلاق', 'طمّاع يريد كل الذهب فيغرق في الكيس', 'مرابٍ يحاسب على الهواء', 'مزارع يطمع في بيض الدجاجة الذهبية'],
    cleverfool: ['عيواظ يفهم المثل حرفياً', 'قراقوز يبيع لعيواظ حماره نفسه', 'تعليمات خاطئة تقود إلى فوضى', 'عيواظ يحرس الباب فيغلقه على نفسه', 'سوء فهم كلمة "اخرج" و"ادخل"'],
    souk: ['بائع الزرابي والمساومة العنيدة', 'سمّاك يبيع سمكة تتكلم', 'حرفي النحاس والزبون المتذمر', 'ميزان مغشوش', 'مزاد على بغل عجوز', 'بائع الأحذية الذي لا يملك مقاسك'],
    family: ['الحماة تزور البيت بلا موعد', 'الزوجة تغيّر ديكور البيت', 'جيران يتقاتلون على الحائط', 'عشاء الضيوف المفاجئ', 'نسيان عيد الزواج'],
    jinn: ['مصباح ينفخ فيه قراقوز فيخرج جني كسول', 'كنز تحرسه جنية', 'عفريت يطلب وظيفة', 'خاتم يحقق أمنية معكوسة', 'قراقوز يخدع العفريت بلعبة ذكاء'],
    kids: ['الأرنب الصغير الذي يخاف الظلام', 'مشاركة اللعب مع الأصدقاء', 'الصدق أحسن من الكذب', 'النظافة قبل الأكل', 'احترام الكبار'],
    festive: ['طبّاخ السحور ينسى الملح', 'مدفع الإفطار يتأخر', 'خروف العيد يهرب', 'عرس القرية والزغاريد', 'ليلة الشك والهلال', 'حلويات العيد المختفية'],
    trend: ['إسقاط ساخر لطيف على الموضوع الرائج']
  };

  async function scriptPuppet(pool, S, { trendText, idea, type, avoid }, { signal, log }) {
    const dz = (S.lang || 'dz') === 'dz';
    const langName = dz ? 'الدارجة الجزائرية (بالحروف العربية، لهجة مفهومة وخفيفة، بدون كلمات نابية)' : ({ ar: 'العربية الفصحى المبسّطة', en: 'English', fr: 'Français', es: 'Español', de: 'Deutsch', tr: 'Türkçe' }[S.lang] || S.lang);
    const total = Math.max(8, Math.round(S.targetSeconds / 6));
    const ti = typeInfo(type);
    const roles = Cast.ids.map(r => `- ${r}: ${Cast.ROLES[r][0]} — ${Cast.ROLES[r][1]}`).join('\n');
    const sys = `أنت كاتب مسرحيات قراقوز (العرائس القفازية على مسرح خشبي بستارة) وأنت مخرجها. اللغة: ${langName}.
اكتب مسرحية كوميدية قصيرة بجو جزائري شعبي (القصبة، السوق، المقهى، الحمّام، الورشة، القاضي، الباي، الحقل، البيت... نوّع الأماكن ولا تكرر الأفكار المألوفة) مناسبة لكل الأعمار، فيها بداية جاذبة وتصاعد وحيلة أو مفارقة مضحكة ونهاية بعبرة قصيرة.
نوع القصة: ${ti[1]} — ${ti[2]}.
عدد المشاهد (الجُمل) بالضبط ${total}، كل مشهد جملة واحدة أو جملتان قصيرتان لشخصية واحدة (من 6 إلى 18 كلمة) بمدة نحو 5 إلى 7 ثوانٍ. الحوار حيّ وسريع وطريف مع مبالغات وتلاعب بالكلمات، والراوي (narrator) يتكلم في مشهد أو اثنين فقط (التمهيد والخاتمة).
الأدوار الجاهزة لشكل الشخصيات وأصواتها (اختر منها 2 إلى 5 فقط، ويمكن تكرار دور بمعرّف مختلف مثل "merchant2"):
${roles}
المشاهد تُرسم بمحرّك جاهز، فاستخدم فقط القيم التالية بالحرف:
- bg: ${V.bg.join(' | ')}   (${GLOSS.bg})
- time: ${V.time.join(' | ')}  (dawn فجر)
- weather (اختياري): ${V.weather.join(' | ')}
- shot: wide | medium | close   (wide للمكان، medium للحوار، close للانفعال القوي)
- pose: ${V.pose.join(' | ')}  (${GLOSS.pose})
- expr: ${V.expr.join(' | ')}  (${GLOSS.expr})
- act (اختياري، حركة مسرحية): ${V.act.join(' | ')}  (${GLOSS.act})
- item (اختياري): ${V.item.join(' | ')}
- props.type: ${V.prop.join(' | ')}  (${GLOSS.prop})
- camera: zoomIn | zoomOut | panLeft | panRight | shake
- transition: cut | fade | push
أعد JSON فقط:
{"topic":"عنوان المسرحية",
 "cast":[{"id":"qaraqouz","role":"qaraqouz","name":"قراقوز"}],
 "shots":[{"speaker":"narrator أو id شخصية","narration":"الجملة المنطوقة بالضبط",
   "bg":"..","time":"..","weather":"none","shot":"..","camera":"..","transition":"..",
   "actors":[{"id":"qaraqouz","x":0.3,"pose":"..","expr":"..","facing":"left|right","act":"none","target":"","item":""}],
   "props":[{"type":"<من القائمة أو اتركها فارغة>","x":0.5}]}]}
قواعد: x بين 0 (يسار) و1 (يمين)؛ شخصيتان على x≈0.3 و0.7 وتتواجهان بـ facing (الأولى right والثانية left). الشخصية المتكلمة يجب أن تظهر في actors ومعها المستمعون (حتى 3 شخصيات). ضع في كل مشهد pose وexpr معبّرين وغيّرهما بين المشاهد. استخدم act="hit" مع target وitem="staff" في مشهد ضرب كرتوني مضحك واحد على الأكثر (دون أذى حقيقي، ولا تضرب الأطفال أو النساء أو العجائز)، وact="fall" أو "jump" أو "shake" للمفاجآت. غيّر الخلفية بما يناسب المكان فعلاً (السوق، القاضي، البيت...). اللقطة الأولى خطّاف مضحك والأخيرة العبرة. لا تُظهر الأنبياء أو الصحابة ولا تسخر من دين أو عرق أو أشخاص حقيقيين.`;
    const seedList = SEEDS[type] || SEEDS.free; const seed = seedList[Math.floor(Math.random() * seedList.length)];
    const av = (avoid || []).filter(Boolean).slice(0, 10);
    const user = `${!idea && type !== 'trend' ? `بذرة فكرة عشوائية مقترحة (طوّرها بحرية أو تجاوزها لما هو أطرف، لكن التزم بنوع القصة): ${seed}\n\n` : ''}${av.length ? `مسرحيات سابقة، لا تكرر مواضيعها ولا أماكنها ولا نكاتها: ${av.join(' / ')}\n\n` : ''}${trendText && trendText.trim() ? `المواضيع الرائجة (اختر الأنسب كإسقاط ساخر):\n${trendText}\n\n` : ''}${idea ? `فكرة المستخدم (التزم بها): ${idea}\n\n` : ''}اكتب المسرحية الآن.`;
    const j = await withPool(pool, e => call(`models/${S.analysisModel}:generateContent`, e.key, {
      systemInstruction: { parts: [{ text: sys }] }, contents: [{ parts: [{ text: user }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 1.1 },
    }, signal), { signal, log, label: 'السيناريو' });
    let raw = text(j).trim().replace(/^```json|```$/g, '').trim();
    let obj; try { obj = JSON.parse(raw); } catch { const m = raw.match(/\{[\s\S]*\}/); obj = JSON.parse(m[0]); }
    return normalizePuppet(obj);
  }

  function normalizePuppet(obj) {
    const one = (v, list, d) => list.includes(v) ? v : d, cams = ['zoomIn', 'zoomOut', 'panLeft', 'panRight', 'shake'];
    const seen = new Set();
    const characters = (obj.cast || obj.characters || []).filter(c => c && c.id).slice(0, 6).filter(c => !seen.has(String(c.id)) && seen.add(String(c.id)))
      .map(c => Cast.build(Cast.ROLES[c.role] ? c.role : (Cast.ROLES[c.id] ? c.id : 'qaraqouz'), String(c.id), c.name));
    if (!characters.length) throw new Error('الاستجابة لا تحتوي شخصيات');
    const ids = new Set(characters.map(c => c.id));
    const shots = (obj.shots || []).filter(s => s && s.narration).map((s, i) => {
      const spk = ids.has(s.speaker) ? s.speaker : 'narrator';
      let actors = (s.actors || []).filter(a => a && ids.has(a.id)).slice(0, 3).map((a, j, arr) => ({
        id: a.id, x: Math.min(1, Math.max(0, typeof a.x === 'number' ? a.x : (arr.length > 1 ? 0.3 + j * 0.4 : 0.5))), pose: one(a.pose, V.pose, 'idle'), expr: one(a.expr, V.expr, 'neutral'),
        facing: a.facing === 'left' || a.facing === 'right' ? a.facing : (a.x > 0.5 ? 'left' : 'right'),
        ...(V.act.includes(a.act) && a.act !== 'none' ? { act: a.act } : {}), ...(ids.has(a.target) ? { target: a.target } : {}), ...(V.item.includes(a.item) ? { item: a.item } : {}),
      }));
      if (spk !== 'narrator' && !actors.some(a => a.id === spk)) { actors = [{ id: spk, x: actors.length ? 0.3 : 0.5, pose: 'talk', expr: 'happy', facing: 'right' }, ...actors.map(a => ({ ...a, x: Math.max(a.x, 0.66), facing: 'left' }))].slice(0, 3); }
      actors.forEach(a => { if (a.act === 'hit') { if (!a.target || !actors.some(b => b.id === a.target)) { const o = actors.find(b => b.id !== a.id); if (o) a.target = o.id; else delete a.act; } if (a.act === 'hit') { a.item = 'staff'; a.pose = 'fist'; } } });
      const props = (s.props || []).filter(p => p && V.prop.includes(p.type)).slice(0, 3).map(p => ({ type: p.type, ...(p.facing === 'left' ? { facing: 'left' } : {}), x: Math.min(1, Math.max(0, typeof p.x === 'number' ? p.x : 0.5)) }));
      const txt = String(s.narration).trim();
      return { speaker: spk, narration: txt, speech: txt, bg: one(s.bg, V.bg, 'casbah'), time: one(s.time, V.time, 'day'), weather: one(s.weather, V.weather, 'none'),
        shot: one(s.shot, V.shot, 'medium'), camera: one(s.camera, cams, cams[i % 3]), transition: one(s.transition, ['cut', 'fade', 'push'], 'fade'), actors, props };
    });
    if (shots.length < 6) throw new Error('عدد المشاهد أقل من المطلوب');
    return { topic: obj.topic || 'مسرحية قراقوز', style: 'puppet', characters, shots };
  }

  function b64ToBytes(b64) { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }

  // يعيد { pcm: Float32Array, rate }
  async function tts(pool, S, textToSay, { signal, log, label, voice, style }) {
    return withPool(pool, async e => {
      const body = {
        contents: [{ parts: [{ text: `${style ? 'Say with ' + style : 'Say in a ' + S.style + ' tone'}${S.lang === 'dz' ? ', in Algerian Arabic dialect (Darija)' : ''}: ${textToSay}` }] }],
        generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice || e.voice || 'Kore' } } } },
      };
      const j = await call(`models/${S.ttsModel}:generateContent`, e.key, body, signal);
      const part = (j.candidates?.[0]?.content?.parts || []).find(p => p.inlineData);
      if (!part) { const err = new Error('لم يرجع صوت'); err.status = 502; throw err; }
      const rate = +(/rate=(\d+)/.exec(part.inlineData.mimeType || '')?.[1] || 24000);
      const bytes = b64ToBytes(part.inlineData.data);
      const i16 = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.length / 2));
      let pcm = new Float32Array(i16.length); for (let i = 0; i < i16.length; i++) pcm[i] = i16[i] / 32768;
      return { pcm: trim(pcm, rate), rate, voice: voice || e.voice };
    }, { signal, log, pick: 'first', label: label || 'الصوت' });
  }

  // قص الصمت من الطرفين لزيادة السرعة
  function trim(pcm, rate) {
    const th = 0.012; let a = 0, b = pcm.length - 1;
    while (a < b && Math.abs(pcm[a]) < th) a++;
    while (b > a && Math.abs(pcm[b]) < th) b--;
    a = Math.max(0, a - Math.floor(rate * 0.05)); b = Math.min(pcm.length - 1, b + Math.floor(rate * 0.12));
    return pcm.slice(a, b + 1);
  }

  return { Pool, QuotaError, KeyError, listModels, trends, scriptPuppet, normalizePuppet, tts, STORY_TYPES, typeInfo };
})();
