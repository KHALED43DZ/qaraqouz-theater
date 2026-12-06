/* ورشة الشخصيات: رفع ورقة الوجوه المشتركة وأوراق الأجزاء ومعايرة الدمى */
(() => {
  const body = $('#wsBody'); let sel = null, raf = 0, cfg = { pose: 'talk', expr: 'happy', speak: true, facing: 'right' };
  const SLIDERS = [
    ['headScale', 'حجم الرأس', 0.6, 1.6, 0.01], ['headY', 'ارتفاع الرأس', -60, 60, 1], ['headX', 'إزاحة الرأس أفقياً', -40, 40, 1],
    ['eyesY', 'ارتفاع العينين', 0.2, 0.8, 0.005], ['eyesX', 'إزاحة العينين', -30, 30, 1], ['eyesScale', 'حجم العينين', 0.5, 1.6, 0.01],
    ['mouthY', 'ارتفاع الفم', 0.5, 1.0, 0.005], ['mouthX', 'إزاحة الفم', -30, 30, 1], ['mouthScale', 'حجم الفم', 0.5, 1.6, 0.01],
    ['shoulderX', 'عرض الكتفين', 0.2, 0.6, 0.005], ['shoulderY', 'ارتفاع الكتفين', 0, 0.5, 0.005], ['armScale', 'حجم الأذرع', 0.08, 0.3, 0.005],
  ];
  const err = e => toast('⚠️ ' + (e.message || e));

  function pickFile(cb, acc) { const i = el('input', { type: 'file', accept: acc || 'image/*' }); i.onchange = () => i.files[0] && cb(i.files[0]); i.click(); }

  function facesStrip() {
    const f = Rig.faces, c = el('canvas', { class: 'wsStrip' }); c.width = 900; c.height = 150; const x = c.getContext('2d'); if (!f) return null;
    let px = 4; [...f.eyes, ...f.mouths].forEach((im, i) => { const s = Math.min(48 / im.width, 34 / im.height); const y = i < 8 ? 6 : 78; if (i === 8) px = 4; x.drawImage(im, px, y + (34 - im.height * s) / 2, im.width * s, im.height * s); px += Math.max(im.width * s, 40) + 8; });
    return c;
  }

  function render() {
    body.replaceChildren();
    const hasF = !!Rig.faces;
    body.append(el('div', { class: 'card' },
      el('b', {}, '👀 الوجوه المشتركة (العيون والأفواه)'), el('small', {}, ' — ورقة واحدة تخدم كل الشخصيات'),
      el('div', { class: 'row' }, el('span', { class: 'badge ' + (hasF ? 'ok' : '') }, hasF ? '✓ محفوظة' : 'غير مرفوعة'),
        el('button', { class: 'btn small', onclick: () => pickFile(async f => { try { Rig.setFaces(await Rig.sliceFaces(f)); await Rig.saveFaces(DB); toast('✓ قُصّت الوجوه (8 عيون + 10 أفواه)'); render(); } catch (e) { err(e); } }) }, hasF ? 'استبدال الورقة' : '⬆ رفع ورقة التعابير')),
      hasF ? facesStrip() : el('small', {}, 'ارفع ورقة التعابير التي ولّدتها (8 أزواج عيون ثم 10 أفواه على خلفية سادة).')));
    const list = el('div', { class: 'card' }, el('b', {}, '🧍 الشخصيات'), el('small', {}, ' — ارفع ورقة الأجزاء لكل شخصية؛ ما لم يُرفع يُرسم بالرسم البرمجي'));
    Cast.ids.forEach(r => {
      const has = !!Rig.roles[r];
      list.append(el('div', { class: 'wsRow' + (sel === r ? ' on' : '') }, el('span', { class: 'nm' }, Cast.roleName(r)), el('span', { class: 'badge ' + (has ? 'ok' : '') }, has ? '✓ جاهزة' : '—'),
        el('button', { class: 'btn small ghost', onclick: () => pickFile(async f => { try { const parts = await Rig.sliceParts(f); Rig.setRole(r, parts, Rig.roles[r]?.cal || {}); await Rig.save(DB, r); toast('✓ قُصّت الأجزاء السبعة'); sel = r; render(); } catch (e) { err(e); } }) }, has ? 'استبدال' : '⬆ رفع الأجزاء'),
        has ? el('button', { class: 'btn small', onclick: () => { sel = r; render(); } }, 'معايرة') : '',
        has ? el('button', { class: 'btn small danger', onclick: async () => { if (confirm('حذف دمية ' + Cast.roleName(r) + '؟')) { await Rig.remove(DB, r); if (sel === r) sel = null; render(); } } }, '✕') : ''));
    });
    body.append(list);
    const dl = (blob, name) => { const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); };
    body.append(el('div', { class: 'card' }, el('b', {}, '🗄️ نسخة احتياطية للورشة'), el('small', {}, ' — احفظ معايرتك لتستعيدها بعد مسح بيانات المتصفح أو على جهاز آخر'),
      el('div', { class: 'row' },
        el('button', { class: 'btn small', onclick: async () => { try { dl(await Rig.exportBackup(DB, false), 'qaraqouz-workshop-settings.json'); toast('✓ حُفظت المعايرة'); } catch (e) { err(e); } } }, '💾 نسخة المعايرة (خفيفة)'),
        el('button', { class: 'btn small ghost', onclick: async () => { try { dl(await Rig.exportBackup(DB, true), 'qaraqouz-workshop-full.json'); toast('✓ حُفظت النسخة الكاملة'); } catch (e) { err(e); } } }, '📦 نسخة كاملة مع الصور'),
        el('button', { class: 'btn small ghost', onclick: () => pickFile(async f => { try { await Rig.importBackup(DB, await f.text()); await Rig.loadAll(DB, Cast.ids); toast('✓ استُعيدت الإعدادات'); render(); } catch (e) { err(e); } }, '.json,application/json') }, '⬆ استعادة نسخة'))));
    if (sel && Rig.roles[sel]) editor(sel);
    cancelAnimationFrame(raf); if (sel && Rig.roles[sel]) loop();
  }

  let pv;
  function editor(role) {
    const r = Rig.roles[role], c = el('canvas', { id: 'wsCanvas', width: 360, height: 440 }); pv = c;
    const mkSel = (key, items) => { const s = el('select', {}, items.map(v => el('option', { value: v, selected: v === cfg[key] }, v))); s.onchange = () => { cfg[key] = s.value; }; return s; };
    const card = el('div', { class: 'card' }, el('b', {}, '🎛️ معايرة: ' + Cast.roleName(role)), el('div', { class: 'wsPrev' }, c),
      el('div', { class: 'wsCtl' }, mkSel('pose', Theater.POSE_NAMES), mkSel('expr', Theater.EXPR_NAMES), mkSel('facing', ['right', 'left']),
        el('label', { class: 'chk' }, el('input', { type: 'checkbox', checked: cfg.speak, onchange: e => { cfg.speak = e.target.checked; } }), ' يتكلم')));
    SLIDERS.forEach(([k, label, mn, mx, st]) => {
      const out = el('span', { class: 'val' }, String(r.cal[k])), inp = el('input', { type: 'range', min: mn, max: mx, step: st, value: r.cal[k] });
      inp.oninput = () => { r.cal[k] = +inp.value; out.textContent = inp.value; }; card.append(el('label', { class: 'sl' }, el('span', {}, label), inp, out));
    });
    const pf = el('input', { type: 'checkbox', checked: r.cal.palmFlip, onchange: e => { r.cal.palmFlip = e.target.checked; Rig.setRole(role, r.raw, r.cal); } });
    card.append(el('label', { class: 'chk' }, pf, ' اقلب صورة الكف المرفوعة (إن ظهرت مقلوبة)'),
      el('div', { class: 'row' }, el('button', { class: 'btn', onclick: async () => { await Rig.saveCal(DB, role); toast('💾 حُفظت المعايرة'); } }, '💾 حفظ المعايرة'), el('button', { class: 'btn ghost', onclick: () => { Object.assign(Rig.roles[role].cal, Rig.DEFAULT_CAL); Rig.setRole(role, Rig.roles[role].raw, Rig.roles[role].cal); render(); } }, 'إعادة الضبط')));
    body.append(card);
  }
  function loop() {
    const c = $('#wsCanvas'); if (!c || !sel || !Rig.roles[sel]) return;
    const x = c.getContext('2d'), T = performance.now() / 1000, amp = cfg.speak ? 0.5 + 0.5 * Math.sin(T * 9) : 0;
    x.fillStyle = '#f6ead0'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#7a4620'; x.fillRect(0, 392, c.width, 48);
    x.save(); x.beginPath(); x.rect(0, 0, c.width, 392); x.clip(); x.translate(c.width / 2, 392 + 70 * 1.45); x.scale(1.45, 1.45);
    Rig.draw(x, { role: sel }, { x: 0, y: 0, pose: cfg.pose, expr: cfg.expr, facing: cfg.facing, seed: 0 }, Theater._POSE, T, Math.max(0, amp), cfg.speak, Theater.itemFn);
    x.restore(); raf = requestAnimationFrame(loop);
  }
  window.openWorkshop = () => { show('workshop'); render(); };
  window.closeWorkshop = () => { cancelAnimationFrame(raf); show('home'); };
  $('#wsBack').onclick = closeWorkshop; $('#wsOpen').onclick = openWorkshop;
})();
