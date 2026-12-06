/* دمى من صور حقيقية: إزالة الخلفية، قصّ الأجزاء، تركيب الدمية وتحريكها */
const Rig = (() => {
  const roles = {};           // role -> { parts, cal }
  let faces = null;           // { eyes[8], mouths[10], cal }
  const PART_NAMES = ['head', 'torso', 'upper', 'foreOpen', 'forePoint', 'foreFist', 'forePalm'];
  const PART_AR = { head: 'الرأس', torso: 'الجسد', upper: 'العضد', foreOpen: 'ساعد+يد مفتوحة', forePoint: 'ساعد+إشارة', foreFist: 'ساعد+قبضة', forePalm: 'ساعد+كف مرفوعة' };
  const DEFAULT_CAL = { headScale: 1, headY: 0, headX: 0, eyesY: 0.5, eyesX: 0, eyesScale: 1, mouthY: 0.88, mouthX: 0, mouthScale: 1, shoulderX: 0.41, shoulderY: 0.2, armScale: 0.15, palmFlip: true };

  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
  async function loadImage(src) {
    if (src instanceof Blob) return createImageBitmap(src);
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  }
  const toBlob = c => new Promise(r => c.toBlob(r, 'image/png'));

  /* ---------- إزالة لون الخلفية (يُكتشف من الزوايا) ---------- */
  function keyOut(img) {
    const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight, c = cv(w, h), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0); const id = x.getImageData(0, 0, w, h), d = id.data;
    const px = (X, Y) => { let r = 0, g = 0, b = 0, n = 0; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const o = ((Y + j) * w + X + i) * 4; r += d[o]; g += d[o + 1]; b += d[o + 2]; n++; } return [r / n, g / n, b / n]; };
    const cs = [px(2, 2), px(w - 10, 2), px(2, h - 10), px(w - 10, h - 10)], K = [0, 1, 2].map(i => cs.map(q => q[i]).sort((a, b) => a - b)[1]);
    const LO = 70, HI = 150;
    for (let o = 0; o < d.length; o += 4) {
      const dr = d[o] - K[0], dg = d[o + 1] - K[1], db = d[o + 2] - K[2], dist = Math.sqrt(dr * dr + dg * dg + db * db);
      let a = dist <= LO ? 0 : dist >= HI ? 1 : (dist - LO) / (HI - LO);
      if (a < 1 && a > 0) for (let k = 0; k < 3; k++) d[o + k] = Math.max(0, Math.min(255, (d[o + k] - (1 - a) * K[k]) / a));
      d[o + 3] = Math.round(a * 255);
    }
    x.putImageData(id, 0, 0); return { canvas: c, key: K };
  }

  /* ---------- المكوّنات المتصلة ---------- */
  function components(c, minArea = 500) {
    const w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, lab = new Int32Array(w * h), comps = [], st = [];
    for (let s = 0; s < w * h; s++) {
      if (lab[s] || d[s * 4 + 3] < 110) continue;
      const id = comps.length + 1; let x0 = w, y0 = h, x1 = 0, y1 = 0, area = 0; st.push(s); lab[s] = id;
      while (st.length) {
        const p = st.pop(), px = p % w, py = (p - px) / w; area++; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = px + dx, ny = py + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const q = ny * w + nx; if (!lab[q] && d[q * 4 + 3] >= 110) { lab[q] = id; st.push(q); } }
      }
      comps.push({ id, x0, y0, x1, y1, area });
    }
    return { comps: comps.filter(k => k.area >= minArea), lab, data: d, w, h };
  }
  // دمج المكوّنات القريبة (مثل العينين والحاجبين)
  function merge(comps, gap) {
    const g = comps.map(k => ({ ids: [k.id], x0: k.x0, y0: k.y0, x1: k.x1, y1: k.y1, area: k.area }));
    let ch = true;
    while (ch) {
      ch = false;
      outer: for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
        const a = g[i], b = g[j], dx = Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1)), dy = Math.max(0, Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1));
        if (Math.hypot(dx, dy) <= gap) { a.ids.push(...b.ids); a.x0 = Math.min(a.x0, b.x0); a.y0 = Math.min(a.y0, b.y0); a.x1 = Math.max(a.x1, b.x1); a.y1 = Math.max(a.y1, b.y1); a.area += b.area; g.splice(j, 1); ch = true; break outer; }
      }
    }
    return g;
  }
  // ترتيب القراءة: صفوف من الأعلى للأسفل، وكل صف من اليسار لليمين
  function readingOrder(groups) {
    const gs = [...groups].sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1)), rows = [];
    gs.forEach(g => { const cy = (g.y0 + g.y1) / 2, r = rows.find(r => Math.abs(r.cy - cy) < Math.max(70, (g.y1 - g.y0) * 0.45) && cy - r.top < 330); if (r) { r.items.push(g); r.cy = r.items.reduce((s, q) => s + (q.y0 + q.y1) / 2, 0) / r.items.length; } else rows.push({ cy, top: cy, items: [g] }); });
    return rows.map(r => r.items.sort((a, b) => a.x0 - b.x0));
  }
  function cropGroup(res, g, pad = 3) {
    const x0 = Math.max(0, g.x0 - pad), y0 = Math.max(0, g.y0 - pad), x1 = Math.min(res.w - 1, g.x1 + pad), y1 = Math.min(res.h - 1, g.y1 + pad), w = x1 - x0 + 1, h = y1 - y0 + 1;
    const c = cv(w, h), x = c.getContext('2d'), out = x.createImageData(w, h), ids = new Set(g.ids);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = (y0 + j) * res.w + x0 + i, l = res.lab[s]; if (l === 0 || ids.has(l)) { const o = (j * w + i) * 4, q = s * 4; out.data[o] = res.data[q]; out.data[o + 1] = res.data[q + 1]; out.data[o + 2] = res.data[q + 2]; out.data[o + 3] = res.data[q + 3]; } }
    x.putImageData(out, 0, 0); return c;
  }

  /* ---------- قصّ الورقتين ---------- */
  async function sliceParts(file) {
    const img = await loadImage(file), { canvas } = keyOut(img), res = components(canvas, 300), cs = [...res.comps].sort((a, b) => b.area - a.area);
    if (cs.length < 7) throw new Error(`وجدت ${cs.length} أجزاء بدل 7. تأكد أن الأجزاء لا تتلامس والخلفية سادة، أو أعد توليد الورقة.`);
    const seeds = cs.slice(0, 7).map(k => ({ ids: [k.id], x0: k.x0, y0: k.y0, x1: k.x1, y1: k.y1, area: k.area }));
    cs.slice(7).forEach(k => { let best = null, bd = 1e9; seeds.forEach(s => { const dx = Math.max(0, Math.max(s.x0, k.x0) - Math.min(s.x1, k.x1)), dy = Math.max(0, Math.max(s.y0, k.y0) - Math.min(s.y1, k.y1)), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = s; } }); if (best && bd < 90) { best.ids.push(k.id); best.x0 = Math.min(best.x0, k.x0); best.y0 = Math.min(best.y0, k.y0); best.x1 = Math.max(best.x1, k.x1); best.y1 = Math.max(best.y1, k.y1); } });
    const rows = readingOrder(seeds), flat = rows.flat();
    if (flat.length !== 7) throw new Error(`وجدت ${flat.length} أجزاء بدل 7. تأكد أن الأجزاء لا تتلامس والخلفية سادة، أو أعد توليد الورقة.`);
    const parts = {}; flat.forEach((g, i) => { parts[PART_NAMES[i]] = cropGroup(res, g); });
    return parts;
  }
  async function sliceFaces(file) {
    const img = await loadImage(file), { canvas } = keyOut(img), res = components(canvas, 150);
    let flat = [], rows = [];
    for (const gap of [60, 52, 45, 38, 32, 26, 20, 70, 80]) { const gs = merge(res.comps, gap), rs = readingOrder(gs); if (gs.length === 18) { flat = rs.flat(); rows = rs; break; } if (!flat.length) { flat = rs.flat(); rows = rs; } }
    if (flat.length !== 18) throw new Error(`وجدت ${flat.length} عنصراً بدل 18 (8 عيون + 10 أفواه). أعد توليد الورقة وتأكد من التباعد.`);
    return { eyes: flat.slice(0, 8).map(g => cropGroup(res, g)), mouths: flat.slice(8).map(g => cropGroup(res, g)) };
  }

  /* ---------- معلومات المفصل واتجاه كل ساعد ---------- */
  function analyze(c) {
    const w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    let n = 0, sx = 0, sy = 0, jx = 0, jn = 0; const band = Math.max(2, Math.round(h * 0.08));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 128) { n++; sx += x; sy += y; if (y < band) { jx += x; jn++; } }
    const cx = sx / n, cy = sy / n, joint = jn ? jx / jn : w / 2;
    return { w, h, joint, axis: Math.atan2(cx - joint, cy) };   // axis: ميل الجسم عن العمودي
  }
  function flip180(c) { const o = cv(c.width, c.height), x = o.getContext('2d'); x.translate(c.width, c.height); x.rotate(Math.PI); x.drawImage(c, 0, 0); return o; }

  function prepare(parts, cal) {
    const p = {}; PART_NAMES.forEach(n => { let c = parts[n]; if (n === 'forePalm' && cal.palmFlip) c = flip180(c); p[n] = { c, m: analyze(c) }; });
    return p;
  }
  function setRole(role, parts, cal) { roles[role] = { parts: prepare(parts, { ...DEFAULT_CAL, ...cal }), raw: parts, cal: { ...DEFAULT_CAL, ...cal } }; }
  function setFaces(f) { faces = { eyes: f.eyes, mouths: f.mouths }; }
  const has = role => !!(roles[role] && faces);

  /* ---------- حفظ وتحميل ---------- */
  async function save(DB, role) {
    const r = roles[role], parts = {}; for (const n of PART_NAMES) parts[n] = await toBlob(r.raw[n]);
    await DB.put('assets', { id: 'rig:' + role, parts, cal: r.cal });
  }
  // معايرة خفيفة منفصلة (تُطبَّق فوق الدمى الجاهزة والمرفوعة)
  async function saveCal(DB, role) {
    const d = (await DB.get('assets', 'cal')) || { id: 'cal', roles: {} }; d.roles = d.roles || {};
    d.roles[role] = { ...roles[role].cal }; await DB.put('assets', d);
  }
  async function exportBackup(DB, withImages) {
    const d = (await DB.get('assets', 'cal')) || { roles: {} }, out = { app: 'qaraqouz-workshop', v: 1, cal: { ...d.roles } };
    for (const k in roles) out.cal[k] = { ...roles[k].cal };
    if (withImages) {
      const u = b => new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); });
      out.images = { roles: {}, faces: null };
      for (const k of Object.keys(roles)) { const r = await DB.get('assets', 'rig:' + k); if (r) { out.images.roles[k] = {}; for (const n of PART_NAMES) out.images.roles[k][n] = await u(r.parts[n]); } }
      const f = await DB.get('assets', 'faces'); if (f) out.images.faces = { eyes: await Promise.all(f.eyes.map(u)), mouths: await Promise.all(f.mouths.map(u)) };
    }
    return new Blob([JSON.stringify(out)], { type: 'application/json' });
  }
  async function importBackup(DB, text) {
    const j = JSON.parse(text); if (j.app !== 'qaraqouz-workshop') throw new Error('ملف غير صالح');
    const b = u => fetch(u).then(r => r.blob());
    if (j.images) {
      if (j.images.faces) await DB.put('assets', { id: 'faces', eyes: await Promise.all(j.images.faces.eyes.map(b)), mouths: await Promise.all(j.images.faces.mouths.map(b)) });
      for (const k in j.images.roles) { const parts = {}; for (const n of PART_NAMES) parts[n] = await b(j.images.roles[k][n]); await DB.put('assets', { id: 'rig:' + k, parts, cal: j.cal[k] || {} }); }
    }
    await DB.put('assets', { id: 'cal', roles: j.cal || {} });
  }
  async function saveFaces(DB) { await DB.put('assets', { id: 'faces', eyes: await Promise.all(faces.eyes.map(toBlob)), mouths: await Promise.all(faces.mouths.map(toBlob)) }); }
  async function blobCanvas(b) { const i = await createImageBitmap(b), c = cv(i.width, i.height); c.getContext('2d').drawImage(i, 0, 0); return c; }
  async function loadBuiltin(base = 'rigs/') {
    try {
      const m = await (await fetch(base + 'manifest.json', { cache: 'no-cache' })).json(), img = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => { const c = cv(i.width, i.height); c.getContext('2d').drawImage(i, 0, 0); res(c); }; i.onerror = rej; i.src = u; });
      const eyes = await Promise.all([...Array(8).keys()].map(i => img(`${base}faces/eye${i}.png`))), mouths = await Promise.all([...Array(10).keys()].map(i => img(`${base}faces/mouth${i}.png`)));
      setFaces({ eyes, mouths });
      for (const role of m.roles) { const parts = {}; for (const n of PART_NAMES) parts[n] = await img(`${base}${role}/${n}.png`); setRole(role, parts, (m.cal || {})[role] || {}); }
    } catch (e) { console.warn('builtin rigs', e); }
  }
  async function loadAll(DB, roleIds) {
    await loadBuiltin();
    try {
      const f = await DB.get('assets', 'faces'); if (f) setFaces({ eyes: await Promise.all(f.eyes.map(blobCanvas)), mouths: await Promise.all(f.mouths.map(blobCanvas)) });
      for (const role of roleIds) { const r = await DB.get('assets', 'rig:' + role); if (r) { const parts = {}; for (const n of PART_NAMES) parts[n] = await blobCanvas(r.parts[n]); setRole(role, parts, r.cal); } }
      const c = await DB.get('assets', 'cal');
      if (c) for (const role in c.roles) if (roles[role]) setRole(role, roles[role].raw, c.roles[role]);
    } catch (e) { console.warn('rig load', e); }
  }
  async function remove(DB, role) { delete roles[role]; await DB.del('assets', 'rig:' + role); }

  /* ---------- الرسم ---------- */
  const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const EYE = { neutral: 0, thinking: 0, sleepy: 1, smug: 1, shy: 1, blink: 2, happy: 3, laugh: 3, angry: 4, evil: 4, sad: 5, worried: 5, cry: 5, surprised: 6, scared: 6, love: 7 };
  function mouthIndex(expr, speaking, amp, T) {
    if (speaking && amp > 0.06) {
      if (expr === 'laugh') return 6;
      const v = amp < 0.22 ? 2 : amp < 0.45 ? 3 : amp < 0.75 ? 4 : 4; const alt = hash(Math.floor(T * 11)) > 0.78;
      return amp > 0.7 ? 4 : (alt && amp > 0.3 ? 5 : v);
    }
    return { happy: 1, laugh: 6, sad: 7, cry: 7, worried: 7, angry: 9, evil: 8, smug: 8, scared: 3, surprised: 5, love: 1, shy: 1, sleepy: 0, thinking: 0, neutral: 0 }[expr] ?? 0;
  }
  const POSE_HAND = { point: 'forePoint', pointUp: 'forePoint', fist: 'foreFist', talk: 'forePalm', wave: 'forePalm', armsUp: 'forePalm', shrug: 'forePalm', clap: 'foreOpen' };

  // theta: اتجاه القطعة (0 = للأسفل)، والصورة نفسها قد تكون مائلة فنعوّض ميلها
  function sprite(ctx, s, x, y, theta, scale) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(theta + s.m.axis); ctx.scale(scale, scale);
    ctx.drawImage(s.c, -s.m.joint, 0); ctx.restore();
  }
  // الإحداثيات نسبية للكتف؛ تُرسم عند الأصل (الكتف) وتعيد موضع اليد
  function arm(ctx, r, elbowRel, handRel, fname) {
    const U = r.parts.upper, F = r.parts[fname], as = r.cal.armScale, ul = U.m.h * as, fl = F.m.h * as;
    const t1 = Math.atan2(-elbowRel[0], elbowRel[1]), t2 = Math.atan2(-(handRel[0] - elbowRel[0]), handRel[1] - elbowRel[1]);
    sprite(ctx, U, 0, 0, t1, as);
    const ex = -Math.sin(t1) * ul * 0.92, ey = Math.cos(t1) * ul * 0.92;
    sprite(ctx, F, ex, ey, t2, as);
    return [ex - Math.sin(t2) * fl * 0.9, ey + Math.cos(t2) * fl * 0.9];
  }

  // يرسم بنظام إحداثيات drawActor: الأصل عند القدمين، والأعلى سالب
  function draw(ctx, c, a, POSE, t, amp, speaking, itemFn) {
    const r = roles[c.role]; if (!r) return false;
    const cal = r.cal, P = r.parts, pose = POSE[a.pose] || POSE.idle, expr = a.expr || 'neutral';
    const kt = 116 / P.torso.m.h, tw = P.torso.m.w * kt, th = 116, bob = Math.sin(t * 2.4 + (a.seed || 0)) * 1.8;
    ctx.save(); ctx.translate(a.x, a.y + bob); ctx.scale(a.facing === 'left' ? -1 : 1, 1);
    const lean = (pose.lean || 0) * (speaking ? 1 : 1); ctx.translate(0, -60); ctx.rotate(lean); ctx.translate(0, 60);
    // الجسد
    ctx.drawImage(P.torso.c, -tw / 2, -6 - th, tw, th);
    // الأذرع
    const shY = -6 - th + th * cal.shoulderY, shX = tw * cal.shoulderX, sway = Math.sin(t * 2 + 1) * 2;
    const R = pose.R.map(p => [p[0], p[1]]);
    let L = pose.L === 'mirror' ? pose.R.map(p => [-p[0], p[1]]) : pose.L === 'idle' ? POSE.idle.R.map(p => [-p[0], p[1] + sway]) : pose.L;
    L = L.map(p => [p[0], p[1]]);
    if (pose.wave) { const w = Math.sin(t * 7) * 6; R[1][1] += w; R[0][1] += w * 0.4; }
    if (pose.hello) { const s = Math.sin(t * 8); R[1][0] += s * 12; R[0][0] += s * 3; }
    if (pose.swing) { const s = Math.sin(t * (pose.swing > 1 ? 11 : 7)) * pose.swing; R[1][0] += s * 14; R[0][0] += s * 6; L[1][0] -= s * 14; L[0][0] -= s * 6; }
    const hs = pose.finger || pose.fingerUp ? 'forePoint' : pose.fist ? 'foreFist' : (POSE_HAND[a.pose] || 'foreOpen');
    const rel = (p, s) => [p[0] - s[0], p[1] - s[1]];
    ctx.save(); ctx.translate(-shX, shY); arm(ctx, r, rel(L[0], [-37, -112]), rel(L[1], [-37, -112]), 'foreOpen'); ctx.restore();
    ctx.save(); ctx.translate(shX, shY); const rh = arm(ctx, r, rel(R[0], [37, -112]), rel(R[1], [37, -112]), hs); ctx.restore();
    if (a.item && itemFn) itemFn(ctx, a.item, shX + rh[0], shY + rh[1] - 4);
    // الرأس
    const kh = kt * cal.headScale, hw = P.head.m.w * kh, hh = P.head.m.h * kh, hx = cal.headX, hy = -6 - th + 10 + cal.headY;
    ctx.save(); const bow = pose.headDown ? 0.25 : 0, tilt = Math.sin(t * 1.3 + (a.seed || 0)) * 0.025 + (speaking ? Math.sin(t * 6.5) * 0.04 * amp : 0) + bow;
    ctx.translate(hx, hy); ctx.rotate(tilt);
    ctx.drawImage(P.head.c, -hw / 2, -hh, hw, hh);
    // الوجه
    if (faces) {
      const blink = (t * 0.33 + (a.seed || 0) * 0.37) % 1 > 0.965 || (t + (a.seed || 0)) % 3.7 > 3.58;
      const ei = blink && !['angry', 'evil', 'love', 'surprised', 'scared'].includes(expr) ? 2 : (EYE[expr] ?? 0), eye = faces.eyes[ei], e0 = faces.eyes[0];
      const es = (hw * 0.62 / e0.width) * cal.eyesScale; ctx.drawImage(eye, -eye.width * es / 2 + cal.eyesX, -hh + hh * cal.eyesY - eye.height * es / 2, eye.width * es, eye.height * es);
      const mi = mouthIndex(expr, speaking, amp, t), mo = faces.mouths[mi], m0 = faces.mouths[3], ms = (hw * 0.3 / m0.width) * cal.mouthScale;
      ctx.drawImage(mo, -mo.width * ms / 2 + cal.mouthX, -hh + hh * cal.mouthY - mo.height * ms / 2, mo.width * ms, mo.height * ms);
    }
    ctx.restore();
    ctx.restore();
    return true;
  }

  return { PART_NAMES, PART_AR, DEFAULT_CAL, roles, sliceParts, sliceFaces, setRole, setFaces, has, save, saveCal, exportBackup, importBackup, saveFaces, loadAll, loadBuiltin, remove, draw, get faces() { return faces; } };
})();
