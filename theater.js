/* المسرح المرسوم: شخصيات بارامترية + خلفيات + أدوات + كاميرا — كله مرسوم بالكود (بدون نموذج صور) */
const Theater = (() => {
  const WW = 360, WH = 640, GROUND = 520;
  const OUT = '#2a1810';
  const SKIN = { light: '#F6D2B0', tan: '#E8B88A', brown: '#B9805A', dark: '#7A4B34' };
  const TOD = { day: ['#7fcdf2', '#e9f7ff'], dusk: ['#f08a5d', '#ffe2a8'], night: ['#0a1838', '#2a4672'], dawn: ['#f7b7a3', '#ffe8c2'] };
  const TIMES = ['day', 'dusk', 'night', 'dawn'];
  let CT = 0;
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const ease = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

  function shade(hex, amt) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex || '#888';
    const n = parseInt(m[1], 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = v => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  }
  function fillStroke(ctx, fill, lw = 3) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  function ell(ctx, x, y, rx, ry, fill, lw = 3, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, 7); fillStroke(ctx, fill, lw); }
  function rect(ctx, x, y, w, h, fill, lw = 3, r = 4) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); fillStroke(ctx, fill, lw); }
  function poly(ctx, pts, fill, lw = 3) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); fillStroke(ctx, fill, lw); }
  function limb(ctx, a, b, w, col) {
    ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    ctx.strokeStyle = OUT; ctx.lineWidth = w + 5; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
  }

  /* ================= الخلفيات ================= */
  function sky(ctx, tod, h = 470) {
    const g = ctx.createLinearGradient(0, -40, 0, h); const c = TOD[tod] || TOD.day; g.addColorStop(0, c[0]); g.addColorStop(1, c[1]);
    ctx.fillStyle = g; ctx.fillRect(-120, -60, WW + 240, h + 60);
    if (tod !== 'night') { ctx.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 4; i++) { const cx = ((hash(i + 50) * 600 + CT * (4 + i * 2)) % 600) - 120, cy = 50 + hash(i + 60) * 120; [[0, 0, 28, 12], [22, -6, 22, 11], [-22, -3, 20, 9]].forEach(([dx, dy, rx, ry]) => { ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, rx, ry, 0, 0, 7); ctx.fill(); }); } }
  }
  function stars(ctx, t) { for (let i = 0; i < 40; i++) { ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.2 + i * 3)); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hash(i) * WW * 1.4 - 40, hash(i + 40) * 300, 0.8 + hash(i + 9) * 1.4, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  function sunmoon(ctx, tod, x, y) {
    if (tod === 'night') { ell(ctx, x, y, 22, 22, '#fff4c8', 0); ell(ctx, x + 9, y - 3, 19, 19, '#1c2f5a', 0); }
    else { const g = ctx.createRadialGradient(x, y, 6, x, y, 60); g.addColorStop(0, 'rgba(255,240,170,.9)'); g.addColorStop(1, 'rgba(255,240,170,0)'); ctx.fillStyle = g; ctx.fillRect(x - 70, y - 70, 140, 140); ell(ctx, x, y, 24, 24, tod === 'dusk' ? '#ffb347' : '#ffe27a', 0); }
  }
  function dome(ctx, x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, r, Math.PI, 0); ctx.closePath(); fillStroke(ctx, col, 2.5); ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x, y - r - 14); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke(); ell(ctx, x, y - r - 16, 3, 3, '#f2c14e', 1.5); }
  function minaret(ctx, x, y, h, col) { rect(ctx, x - 7, y - h, 14, h, col, 2.5, 2); rect(ctx, x - 11, y - h + 22, 22, 6, shade(col, -0.15), 2, 2); ctx.beginPath(); ctx.moveTo(x - 8, y - h); ctx.lineTo(x, y - h - 22); ctx.lineTo(x + 8, y - h); ctx.closePath(); fillStroke(ctx, '#b0453a', 2.5); }
  function windowArch(ctx, x, y, w, h, tod, t) {
    ctx.save(); ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.clip();
    const g = ctx.createLinearGradient(0, y, 0, y + h); const c = TOD[tod] || TOD.day; g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    if (tod === 'night') { ctx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { ctx.globalAlpha = .5 + .5 * Math.sin(t + i); ctx.fillRect(x + hash(i) * w, y + hash(i + 3) * h * .6, 1.6, 1.6); } ctx.globalAlpha = 1; }
    ctx.restore(); ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.lineWidth = 4; ctx.strokeStyle = '#8a5a2b'; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
  }
  const BG = {
    palace(ctx, t, tod) {
      ctx.fillStyle = '#e9cf9c'; ctx.fillRect(-120, -60, WW + 240, 540);
      for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? 'rgba(200,150,70,.18)' : 'rgba(255,255,255,.10)'; ctx.fillRect(-120 + i * 60, -60, 30, 540); }
      windowArch(ctx, 62, 70, 90, 200, tod, t); windowArch(ctx, 208, 70, 90, 200, tod, t);
      [[22, 0], [338, 0]].forEach(([cx]) => { rect(ctx, cx - 16, -20, 32, 500, '#d8b878', 3, 3); rect(ctx, cx - 22, -20, 44, 22, '#b88a45', 3, 3); rect(ctx, cx - 22, 456, 44, 24, '#b88a45', 3, 3); });
      ctx.fillStyle = '#9b6b3f'; ctx.fillRect(-120, 470, WW + 240, 230);
      for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.07)'; ctx.fillRect(-120, 470 + i * 26, WW + 240, 26); }
      ctx.beginPath(); ctx.moveTo(130, 470); ctx.lineTo(230, 470); ctx.lineTo(300, 700); ctx.lineTo(60, 700); ctx.closePath(); fillStroke(ctx, '#a62b32', 3);
      ctx.beginPath(); ctx.moveTo(140, 470); ctx.lineTo(220, 470); ctx.lineTo(268, 700); ctx.lineTo(92, 700); ctx.closePath(); ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3; ctx.stroke();
      [100, 260].forEach((lx, i) => { ctx.beginPath(); ctx.moveTo(lx, -20); ctx.lineTo(lx, 40 + Math.sin(t * 1.5 + i) * 2); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke(); ell(ctx, lx, 50, 11, 14, '#f2c14e', 2.5); ell(ctx, lx, 52, 5, 7, '#fff3b0', 0); });
    },
    desert(ctx, t, tod) {
      sky(ctx, tod, 440); if (tod === 'night') stars(ctx, t); sunmoon(ctx, tod, 255, 130);
      const dunes = [['#e8c27a', 360, 70], ['#dca95c', 400, 55], ['#cf9648', 450, 40]];
      dunes.forEach(([c, y, a], i) => { ctx.beginPath(); ctx.moveTo(-120, 700); ctx.lineTo(-120, y); for (let x = -120; x <= 480; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.018 + i * 2) * a * 0.5); ctx.lineTo(480, 700); ctx.closePath(); fillStroke(ctx, c, 2.5); });
      ctx.fillStyle = '#c98d44'; ctx.fillRect(-120, 480, WW + 240, 220);
      BG._palm(ctx, 40, 470, 0.9); BG._palm(ctx, 310, 460, 0.7);
    },
    _palm(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(10, -80, 2, -150); ctx.lineTo(10, -150); ctx.quadraticCurveTo(20, -80, 8, 0); ctx.closePath(); fillStroke(ctx, '#8b5a2b', 3); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.55; ctx.beginPath(); ctx.moveTo(6, -150); ctx.quadraticCurveTo(6 + Math.cos(a) * 40, -150 + Math.sin(a) * 40 - 14, 6 + Math.cos(a) * 80, -150 + Math.sin(a) * 60 + 18); ctx.quadraticCurveTo(6 + Math.cos(a) * 40, -150 + Math.sin(a) * 40 + 4, 6, -148); ctx.closePath(); fillStroke(ctx, '#3f8f4a', 2.5); } ctx.restore(); },
    market(ctx, t, tod) {
      sky(ctx, tod, 420); if (tod === 'night') stars(ctx, t);
      const bl = [[-30, 160, 120, '#d9a76a'], [90, 120, 100, '#c98d58'], [200, 170, 110, '#e1b47a'], [300, 130, 120, '#cf9a60']];
      bl.forEach(([x, h, w, c], i) => { rect(ctx, x, 470 - h - 100, w, h + 100, c, 3, 2); for (let j = 0; j < 2; j++) { windowArch(ctx, x + 14 + j * (w / 2 - 6), 470 - h - 70, 26, 44, tod === 'day' ? 'dusk' : 'night', t); } });
      dome(ctx, 150, 322, 26, '#4a8fa0'); minaret(ctx, 330, 360, 150, '#e8d3a8');
      ctx.fillStyle = '#b98a58'; ctx.fillRect(-120, 470, WW + 240, 230); for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 2 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.06)'; ctx.fillRect(-120 + i * 40, 470, 20, 230); }
      [[10, '#c8453a'], [240, '#2f7f8f']].forEach(([x, c]) => { for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x + i * 18, 390); ctx.lineTo(x + i * 18 + 18, 390); ctx.lineTo(x + i * 18 + 14, 420); ctx.lineTo(x + i * 18 + 4, 420); ctx.closePath(); fillStroke(ctx, i % 2 ? '#fff' : c, 2); } rect(ctx, x - 2, 420, 112, 50, '#8a5a2b', 3, 2); });
      for (let i = 0; i < 7; i++) { const lx = -20 + i * 62, ly = 255 + Math.sin(i + t * 1.2) * 3; ell(ctx, lx, ly, 8, 11, '#ffcc4d', 2); }
    },
    city(ctx, t, tod) {
      tod = tod === 'day' ? 'night' : tod; sky(ctx, tod, 470); stars(ctx, t); sunmoon(ctx, tod, 70, 110);
      const col = '#14223f'; [[20, 360, 60, 110], [90, 340, 50, 130], [150, 380, 70, 90], [225, 350, 55, 120], [290, 370, 70, 100]].forEach(([x, y, w, h]) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h + 120); });
      dome(ctx, 125, 340, 26, '#1d3560'); dome(ctx, 252, 350, 20, '#1d3560'); minaret(ctx, 32, 360, 130, '#1d3560'); minaret(ctx, 330, 370, 150, '#1d3560');
      for (let i = 0; i < 36; i++) { if (hash(i + 7) > 0.35) { ctx.fillStyle = hash(i) > 0.5 ? '#ffd76a' : '#ffb347'; ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 2 + i); ctx.fillRect(25 + hash(i + 20) * 300, 390 + hash(i + 50) * 70, 5, 8); ctx.globalAlpha = 1; } }
      ctx.fillStyle = '#1b2b4d'; ctx.fillRect(-120, 480, WW + 240, 220);
    },
    room(ctx, t, tod) {
      ctx.fillStyle = '#ecd5ac'; ctx.fillRect(-120, -60, WW + 240, 540); ctx.fillStyle = 'rgba(160,110,60,.15)'; for (let i = 0; i < 10; i++) ctx.fillRect(-120 + i * 52, -60, 26, 540);
      windowArch(ctx, 120, 90, 120, 190, tod, t); ctx.beginPath(); ctx.moveTo(105, 80); ctx.lineTo(135, 80); ctx.quadraticCurveTo(150, 190, 128, 300); ctx.lineTo(100, 300); ctx.closePath(); fillStroke(ctx, '#a62b32', 2.5);
      ctx.beginPath(); ctx.moveTo(255, 80); ctx.lineTo(225, 80); ctx.quadraticCurveTo(210, 190, 232, 300); ctx.lineTo(260, 300); ctx.closePath(); fillStroke(ctx, '#a62b32', 2.5);
      rect(ctx, 10, 190, 70, 8, '#8a5a2b', 3, 2); rect(ctx, 14, 160, 18, 30, '#3f7f9a', 2, 2); rect(ctx, 36, 168, 16, 22, '#c8453a', 2, 2); ell(ctx, 66, 178, 8, 12, '#f2c14e', 2);
      ctx.fillStyle = '#8a5f3a'; ctx.fillRect(-120, 470, WW + 240, 230); for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.05)'; ctx.fillRect(-120, 470 + i * 20, WW + 240, 20); }
      rect(ctx, 60, 540, 240, 60, '#b8433b', 3, 6); rect(ctx, 80, 550, 200, 40, '#e0a64a', 2, 4);
    },
    garden(ctx, t, tod) {
      sky(ctx, tod, 430); if (tod === 'night') stars(ctx, t); sunmoon(ctx, tod, 280, 100);
      [[30, 400, 70], [320, 410, 80], [120, 420, 50]].forEach(([x, y, r]) => { rect(ctx, x - 8, y, 16, 80, '#7a4a28', 3, 2); ell(ctx, x, y - 10, r * 0.9, r * 0.8, '#3f9a52', 3); ell(ctx, x - r * 0.3, y - 20, r * 0.4, r * 0.35, '#58b866', 0); });
      ctx.fillStyle = '#4cae5e'; ctx.fillRect(-120, 440, WW + 240, 260);
      for (let i = 0; i < 18; i++) ell(ctx, hash(i) * 400 - 20, 450 + hash(i + 9) * 40, 14, 9, '#3f9a52', 2);
      ctx.beginPath(); ctx.moveTo(150, 440); ctx.lineTo(210, 440); ctx.lineTo(300, 700); ctx.lineTo(40, 700); ctx.closePath(); fillStroke(ctx, '#e1cf9f', 3);
      for (let i = 0; i < 12; i++) { const fx = hash(i + 100) * 360, fy = 450 + hash(i + 140) * 200; ell(ctx, fx, fy, 3, 3, ['#ff6b81', '#ffd166', '#fff'][i % 3], 1); }
    },
    forest(ctx, t, tod) {
      sky(ctx, tod, 460); if (tod === 'night') stars(ctx, t);
      for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 6; i++) { const x = i * 80 - 40 + layer * 26, h = 150 + layer * 40 + hash(i + layer) * 40, c = ['#2f6f4a', '#2a8a52', '#1f6a3f'][layer]; ctx.beginPath(); ctx.moveTo(x, 470 + layer * 12); ctx.lineTo(x + 40, 470 - h + layer * 12); ctx.lineTo(x + 80, 470 + layer * 12); ctx.closePath(); fillStroke(ctx, c, 2.5); }
      ctx.fillStyle = '#4b7f3a'; ctx.fillRect(-120, 480, WW + 240, 220); for (let i = 0; i < 12; i++) ell(ctx, hash(i + 5) * 400 - 20, 490 + hash(i) * 150, 18, 8, '#3d6e2f', 2);
      ctx.save(); ctx.globalAlpha = .14; ctx.fillStyle = '#fff6b0'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(60 + i * 100, -20); ctx.lineTo(100 + i * 100, -20); ctx.lineTo(60 + i * 100 + 90, 480); ctx.lineTo(i * 100 + 20, 480); ctx.closePath(); ctx.fill(); } ctx.restore();
    },
    sea(ctx, t, tod) {
      sky(ctx, tod, 380); if (tod === 'night') stars(ctx, t); sunmoon(ctx, tod, 180, 250);
      const g = ctx.createLinearGradient(0, 380, 0, 700); g.addColorStop(0, tod === 'night' ? '#16315e' : '#2f8fc4'); g.addColorStop(1, tod === 'night' ? '#0c1c3a' : '#1a5f8f'); ctx.fillStyle = g; ctx.fillRect(-120, 380, WW + 240, 320);
      for (let r = 0; r < 7; r++) { ctx.beginPath(); for (let x = -120; x <= 480; x += 12) ctx.lineTo(x, 400 + r * 40 + Math.sin(x * 0.05 + t * 1.6 + r) * 4); ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.fillStyle = '#e8c27a'; ctx.beginPath(); ctx.moveTo(-120, 700); ctx.lineTo(-120, 520); ctx.quadraticCurveTo(180, 470, 480, 540); ctx.lineTo(480, 700); ctx.closePath(); fillStroke(ctx, '#e8c27a', 3);
    },
  };

  /* ================= الأدوات ================= */
  const PROPS = {
    throne(ctx, x, y) { rect(ctx, x - 52, y - 190, 104, 190, '#a62b32', 3.5, 14); ctx.beginPath(); ctx.arc(x, y - 190, 52, Math.PI, 0); fillStroke(ctx, '#a62b32', 3.5); ell(ctx, x, y - 205, 14, 14, '#f2c14e', 3); rect(ctx, x - 60, y - 70, 120, 40, '#f2c14e', 3.5, 8); rect(ctx, x - 70, y - 40, 140, 40, '#d99a2b', 3.5, 8); rect(ctx, x - 78, y - 110, 18, 80, '#f2c14e', 3, 6); rect(ctx, x + 60, y - 110, 18, 80, '#f2c14e', 3, 6); },
    table(ctx, x, y) { rect(ctx, x - 60, y - 70, 120, 14, '#8a5a2b', 3.5, 4); rect(ctx, x - 52, y - 56, 10, 56, '#6f4520', 3, 2); rect(ctx, x + 42, y - 56, 10, 56, '#6f4520', 3, 2); },
    platter(ctx, x, y) { ell(ctx, x, y - 6, 42, 9, '#d9d9d9', 3); ell(ctx, x - 16, y - 18, 11, 11, '#d94a3a', 2.5); ell(ctx, x + 6, y - 20, 12, 12, '#f0b429', 2.5); ell(ctx, x + 24, y - 15, 9, 9, '#8fcf4a', 2.5); rect(ctx, x - 6, y - 36, 16, 18, '#c98d58', 2.5, 5); },
    book(ctx, x, y) { rect(ctx, x - 20, y - 12, 40, 12, '#2f7f8f', 3, 2); rect(ctx, x - 18, y - 18, 36, 8, '#f6e8c8', 2.5, 2); },
    scroll(ctx, x, y) { rect(ctx, x - 24, y - 12, 48, 14, '#f6e8c8', 3, 7); ell(ctx, x - 24, y - 5, 5, 8, '#e4cf9f', 2.5); ell(ctx, x + 24, y - 5, 5, 8, '#e4cf9f', 2.5); },
    goldbag(ctx, x, y) { ctx.beginPath(); ctx.moveTo(x - 10, y - 46); ctx.quadraticCurveTo(x - 36, y - 20, x - 28, y); ctx.lineTo(x + 28, y); ctx.quadraticCurveTo(x + 36, y - 20, x + 10, y - 46); ctx.closePath(); fillStroke(ctx, '#a8763e', 3.5); rect(ctx, x - 14, y - 52, 28, 10, '#7a4a28', 3, 4); ell(ctx, x, y - 22, 9, 9, '#f2c14e', 2.5); },
    chest(ctx, x, y) { rect(ctx, x - 44, y - 40, 88, 40, '#8a5a2b', 3.5, 5); ctx.beginPath(); ctx.moveTo(x - 44, y - 40); ctx.quadraticCurveTo(x, y - 76, x + 44, y - 40); ctx.closePath(); fillStroke(ctx, '#a8763e', 3.5); rect(ctx, x - 6, y - 52, 12, 22, '#f2c14e', 2.5, 3); for (let i = 0; i < 5; i++) ell(ctx, x - 30 + i * 15, y - 44, 7, 5, '#f2c14e', 2); },
    sword(ctx, x, y) { ctx.save(); ctx.translate(x, y - 40); ctx.rotate(-0.5); rect(ctx, -4, -70, 8, 70, '#d9e2ec', 3, 2); rect(ctx, -14, 0, 28, 7, '#f2c14e', 3, 3); rect(ctx, -3, 7, 6, 20, '#6f4520', 3, 2); ctx.restore(); },
    lamp(ctx, x, y) { rect(ctx, x - 5, y - 40, 10, 40, '#d99a2b', 3, 2); ell(ctx, x, y - 52, 14, 18, '#ffd76a', 3); ell(ctx, x, y - 52, 6, 9, '#fff3b0', 0); },
    palm(ctx, x, y) { BG._palm(ctx, x, y, 0.9); },
    bed(ctx, x, y) { rect(ctx, x - 80, y - 54, 160, 54, '#8a5a2b', 3.5, 8); rect(ctx, x - 74, y - 76, 148, 32, '#f3ead6', 3, 12); rect(ctx, x - 74, y - 56, 148, 30, '#3f7f9a', 3, 6); rect(ctx, x - 70, y - 88, 46, 22, '#fff', 3, 10); },
    cushion(ctx, x, y) { ell(ctx, x, y - 12, 34, 14, '#b8433b', 3); ell(ctx, x, y - 20, 28, 9, '#d9695c', 2); },
  };

  /* ===== خلفيات إضافية ===== */
  function hillLayer(ctx, y, amp, col, ph = 0, f = 0.02) { ctx.beginPath(); ctx.moveTo(-120, 700); ctx.lineTo(-120, y); for (let x = -120; x <= 480; x += 16) ctx.lineTo(x, y + Math.sin(x * f + ph) * amp); ctx.lineTo(480, 700); ctx.closePath(); fillStroke(ctx, col, 2.5); }
  function brickWall(ctx, y0, y1, col, line) { ctx.fillStyle = col; ctx.fillRect(-120, y0, WW + 240, y1 - y0); ctx.strokeStyle = line; ctx.lineWidth = 1.4; for (let y = y0; y < y1; y += 22) { ctx.beginPath(); ctx.moveTo(-120, y); ctx.lineTo(480, y); ctx.stroke(); for (let x = -120 + ((y / 22) % 2) * 30; x < 480; x += 60) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 22); ctx.stroke(); } } }
  Object.assign(BG, {
    mosque(ctx, t, tod) {
      ctx.fillStyle = '#efe3c8'; ctx.fillRect(-120, -60, WW + 240, 540);
      for (let i = 0; i < 4; i++) { const x = -40 + i * 130; ctx.beginPath(); ctx.moveTo(x, 470); ctx.lineTo(x, 190); ctx.arc(x + 45, 190, 45, Math.PI, 0); ctx.lineTo(x + 90, 470); ctx.closePath(); fillStroke(ctx, i % 2 ? '#d9c79a' : '#e6d6ad', 3); ctx.beginPath(); ctx.moveTo(x + 14, 470); ctx.lineTo(x + 14, 196); ctx.arc(x + 45, 196, 31, Math.PI, 0); ctx.lineTo(x + 76, 470); ctx.strokeStyle = '#2f8a7a'; ctx.lineWidth = 4; ctx.stroke(); }
      rect(ctx, 120, 140, 120, 330, '#2f6f5f', 3.5, 4); ctx.beginPath(); ctx.moveTo(130, 470); ctx.lineTo(130, 230); ctx.arc(180, 230, 50, Math.PI, 0); ctx.lineTo(230, 470); ctx.closePath(); fillStroke(ctx, '#1f5a4a', 3); ell(ctx, 180, 236, 30, 30, '#f2c14e', 2.5);
      ctx.fillStyle = '#c9b48a'; ctx.fillRect(-120, 470, WW + 240, 230); for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#2f8a7a' : '#b8433b'; ctx.fillRect(-120 + i * 80 - 10, 480, 60, 220); }
      [60, 300].forEach((lx, i) => { limb(ctx, [lx, -20], [lx, 60 + Math.sin(t + i) * 2], 2, OUT); ell(ctx, lx, 74, 13, 16, '#f2c14e', 2.5); ell(ctx, lx, 76, 6, 8, '#fff3b0', 0); });
    },
    oasis(ctx, t, tod) {
      sky(ctx, tod, 430); if (tod === 'night') stars(ctx, t); sunmoon(ctx, tod, 70, 120);
      hillLayer(ctx, 400, 30, '#e8c27a', 1, 0.02); hillLayer(ctx, 440, 20, '#dca95c', 3, 0.03);
      ctx.fillStyle = '#c98d44'; ctx.fillRect(-120, 480, WW + 240, 220);
      ctx.beginPath(); ctx.ellipse(180, 520, 150, 42, 0, 0, 7); fillStroke(ctx, '#3f9a52', 3); ctx.beginPath(); ctx.ellipse(180, 522, 120, 30, 0, 0, 7); fillStroke(ctx, tod === 'night' ? '#244a7a' : '#3fa9d9', 3);
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(150 + i * 20, 520 + Math.sin(t * 2 + i) * 2, 14, 3, 0, 0, 7); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.5; ctx.stroke(); }
      BG._palm(ctx, 40, 500, 1.0); BG._palm(ctx, 320, 495, 0.9); BG._palm(ctx, 90, 480, 0.7);
    },
    cave(ctx, t, tod) {
      const g = ctx.createLinearGradient(0, -40, 0, 700); g.addColorStop(0, '#2a2038'); g.addColorStop(1, '#4a3a4a'); ctx.fillStyle = g; ctx.fillRect(-120, -60, WW + 240, 780);
      for (let i = 0; i < 9; i++) { const x = -60 + i * 52, h = 70 + hash(i) * 90; poly(ctx, [[x, -40], [x + 52, -40], [x + 26, h]], '#3a2c48', 3); }
      ctx.fillStyle = '#5a4a58'; ctx.fillRect(-120, 480, WW + 240, 220); for (let i = 0; i < 6; i++) ell(ctx, hash(i + 3) * 400 - 20, 500 + hash(i) * 150, 22, 9, '#4a3a48', 2.5);
      const f = 0.85 + Math.sin(t * 9) * 0.08; const gl = ctx.createRadialGradient(60, 330, 10, 60, 330, 260 * f); gl.addColorStop(0, 'rgba(255,170,60,.55)'); gl.addColorStop(1, 'rgba(255,170,60,0)'); ctx.fillStyle = gl; ctx.fillRect(-120, 60, 420, 640);
      for (let i = 0; i < 5; i++) { ell(ctx, 200 + hash(i) * 120, 380 + hash(i + 8) * 90, 5, 8, ['#6ec6ff', '#ff6bd0', '#7dff9a'][i % 3], 1.5); }
    },
    mountain(ctx, t, tod) {
      sky(ctx, tod, 440); if (tod === 'night') stars(ctx, t); sunmoon(ctx, tod, 290, 110);
      [[40, 190, 160, '#8fa3b8'], [190, 150, 190, '#7a8fa5'], [320, 210, 150, '#93a8bd']].forEach(([x, y, w, c]) => { poly(ctx, [[x - w / 2, 440], [x, y], [x + w / 2, 440]], c, 3); poly(ctx, [[x - w * .13, y + w * .22], [x, y], [x + w * .13, y + w * .22], [x + w * .05, y + w * .17], [x - w * .03, y + w * .25]], '#fff', 2.5); });
      hillLayer(ctx, 440, 22, '#4b8f5a', 2, 0.03); ctx.fillStyle = '#6aa86a'; ctx.fillRect(-120, 480, WW + 240, 220);
      [[30, 410], [330, 430], [290, 400]].forEach(([x, y]) => { for (let k = 0; k < 3; k++) poly(ctx, [[x - 26 + k * 3, y + 40 - k * 28], [x, y - 20 - k * 28], [x + 26 - k * 3, y + 40 - k * 28]], '#2f7a4a', 2.5); });
      ctx.beginPath(); ctx.moveTo(150, 470); ctx.lineTo(210, 470); ctx.lineTo(300, 700); ctx.lineTo(60, 700); ctx.closePath(); fillStroke(ctx, '#c9b48a', 3);
    },
    village(ctx, t, tod) {
      sky(ctx, tod, 440); if (tod === 'night') stars(ctx, t); sunmoon(ctx, tod, 290, 110);
      [[-20, 230, 120], [110, 200, 110], [230, 240, 130]].forEach(([x, y, w], i) => { rect(ctx, x, y, w, 470 - y, i % 2 ? '#d6b484' : '#c99d6a', 3.5, 3); rect(ctx, x + w / 2 - 14, 470 - 70, 28, 70, '#6f4520', 3, 3); rect(ctx, x + 14, y + 24, 22, 28, tod === 'day' ? '#4a3a2a' : '#ffd76a', 2.5, 3); rect(ctx, x - 6, y - 8, w + 12, 12, '#b88a58', 3, 2); });
      ctx.fillStyle = '#c9a56a'; ctx.fillRect(-120, 470, WW + 240, 230); for (let i = 0; i < 8; i++) ell(ctx, hash(i + 2) * 420 - 30, 490 + hash(i) * 160, 20, 7, '#b8935a', 2);
      for (let i = 0; i < 9; i++) { limb(ctx, [-20 + i * 46, 500], [-20 + i * 46, 470], 4, '#8a5a2b'); } limb(ctx, [-30, 482], [380, 482], 4, '#8a5a2b');
      BG._palm(ctx, 350, 470, 0.8);
    },
    farm(ctx, t, tod) {
      sky(ctx, tod, 420); if (tod === 'night') stars(ctx, t); sunmoon(ctx, tod, 70, 110);
      hillLayer(ctx, 400, 26, '#5fb86a', 1, 0.018); hillLayer(ctx, 440, 20, '#4cae5e', 4, 0.025);
      rect(ctx, 220, 320, 120, 120, '#b8433b', 3.5, 3); poly(ctx, [[210, 322], [280, 262], [350, 322]], '#8a2f2a', 3.5); rect(ctx, 255, 370, 50, 70, '#f6e8c8', 3, 3);
      ctx.fillStyle = '#4cae5e'; ctx.fillRect(-120, 470, WW + 240, 230); for (let r = 0; r < 6; r++) { ctx.beginPath(); ctx.moveTo(-120 + r * 20, 700); ctx.lineTo(160 + r * 4, 480); ctx.strokeStyle = 'rgba(40,100,50,.5)'; ctx.lineWidth = 6; ctx.stroke(); }
      for (let i = 0; i < 8; i++) { limb(ctx, [-40 + i * 56, 496], [-40 + i * 56, 462], 5, '#c9a56a'); } limb(ctx, [-60, 474], [420, 474], 5, '#c9a56a');
    },
    fortress(ctx, t, tod) {
      sky(ctx, tod, 380); if (tod === 'night') stars(ctx, t); sunmoon(ctx, tod, 290, 100);
      brickWall(ctx, 250, 480, '#b8a58a', 'rgba(60,40,20,.35)');
      for (let i = 0; i < 9; i++) rect(ctx, -90 + i * 56, 218, 36, 36, '#b8a58a', 3, 2);
      ctx.beginPath(); ctx.moveTo(110, 480); ctx.lineTo(110, 340); ctx.arc(180, 340, 70, Math.PI, 0); ctx.lineTo(250, 480); ctx.closePath(); fillStroke(ctx, '#3a2a20', 3.5);
      [40, 320].forEach((x, i) => { limb(ctx, [x, 218], [x, 150], 3, OUT); ctx.beginPath(); ctx.moveTo(x, 152); ctx.lineTo(x + 40, 162 + Math.sin(t * 3 + i) * 3); ctx.lineTo(x, 182); ctx.closePath(); fillStroke(ctx, i ? '#2f7fa8' : '#a62b32', 2.5); });
      ctx.fillStyle = '#a89a80'; ctx.fillRect(-120, 480, WW + 240, 220); for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.06)'; ctx.fillRect(-120 + i * 50, 480, 25, 220); }
    },
    camp(ctx, t, tod) {
      tod = tod === 'day' ? 'dusk' : tod; sky(ctx, tod, 430); if (tod === 'night') stars(ctx, t); sunmoon(ctx, tod, 270, 120);
      hillLayer(ctx, 400, 30, tod === 'night' ? '#6a5a4a' : '#e8c27a', 1, 0.02); hillLayer(ctx, 450, 20, tod === 'night' ? '#5a4a3c' : '#dca95c', 3, 0.03);
      [[70, 440, 1.1], [300, 450, 0.9]].forEach(([x, y, s]) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); poly(ctx, [[-60, 40], [0, -70], [60, 40]], '#c8453a', 3.5); poly(ctx, [[-14, 40], [0, -10], [14, 40]], '#3a2a20', 3); ctx.restore(); });
      ctx.fillStyle = tod === 'night' ? '#5a4a3c' : '#c98d44'; ctx.fillRect(-120, 490, WW + 240, 210);
    },
    library(ctx, t, tod) {
      ctx.fillStyle = '#7a4f2d'; ctx.fillRect(-120, -60, WW + 240, 540);
      for (let s = 0; s < 4; s++) { const y = 20 + s * 110; rect(ctx, -20, y + 92, WW + 40, 12, '#5a3a20', 3, 2); for (let i = 0; i < 16; i++) { const h = 50 + hash(i + s * 7) * 36; rect(ctx, -10 + i * 24, y + 92 - h, 20, h, ['#a62b32', '#2f7fa8', '#3f8f5a', '#e0a82a', '#6b3fa0', '#d9695c'][(i + s) % 6], 2.2, 2); } }
      ctx.fillStyle = '#9b6b3f'; ctx.fillRect(-120, 470, WW + 240, 230); for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.05)'; ctx.fillRect(-120, 470 + i * 24, WW + 240, 24); }
      rect(ctx, 90, 540, 180, 40, '#a62b32', 3, 5);
    },
    street(ctx, t, tod) {
      sky(ctx, tod, 360); if (tod === 'night') stars(ctx, t);
      [[-30, 120, 110, '#d9a76a'], [250, 100, 140, '#c98d58']].forEach(([x, h, w, c], i) => { rect(ctx, x, 470 - h - 250, w, h + 250, c, 3.5, 2); for (let k = 0; k < 3; k++) windowArch(ctx, x + 14 + (i ? 0 : 10), 470 - h - 220 + k * 70, 26, 44, tod === 'day' ? 'dusk' : 'night', t); rect(ctx, x + w / 2 - 20, 470 - 80, 40, 80, '#6f4520', 3, 3); });
      rect(ctx, 110, 300, 140, 170, '#e6cf9f', 3.5, 2); dome(ctx, 180, 300, 40, '#4a8fa0');
      ctx.fillStyle = '#8a7a6a'; ctx.fillRect(-120, 470, WW + 240, 230); for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.06)'; ctx.fillRect(-120 + i * 36, 470, 18, 230); }
      [[100, 470], [260, 470]].forEach(([x, y]) => { limb(ctx, [x, y], [x, y - 140], 5, '#3a3a3a'); ell(ctx, x, y - 150, 10, 13, tod === 'day' ? '#f6e8b0' : '#ffd76a', 2.5); if (tod !== 'day') { const g = ctx.createRadialGradient(x, y - 150, 4, x, y - 150, 70); g.addColorStop(0, 'rgba(255,215,106,.5)'); g.addColorStop(1, 'rgba(255,215,106,0)'); ctx.fillStyle = g; ctx.fillRect(x - 80, y - 230, 160, 160); } });
    },
  });

  /* ===== أدوات إضافية (p.facing='left' يعكس الاتجاه) ===== */
  Object.assign(PROPS, {
    tree(ctx, x, y) { rect(ctx, x - 14, y - 150, 28, 150, '#7a4a28', 3.5, 4); [[0, -170, 62], [-40, -140, 42], [42, -142, 44], [0, -210, 40]].forEach(([dx, dy, r]) => ell(ctx, x + dx, y + dy, r, r * 0.85, '#3f9a52', 3.5)); ell(ctx, x - 14, y - 190, 20, 14, '#58b866', 0); },
    well(ctx, x, y) { rect(ctx, x - 40, y - 56, 80, 56, '#b8a58a', 3.5, 6); ell(ctx, x, y - 56, 40, 12, '#3a3a4a', 3.5); limb(ctx, [x - 36, y - 56], [x - 36, y - 118], 6, '#6f4520'); limb(ctx, [x + 36, y - 56], [x + 36, y - 118], 6, '#6f4520'); limb(ctx, [x - 40, y - 118], [x + 40, y - 118], 6, '#6f4520'); poly(ctx, [[x - 50, y - 118], [x, y - 148], [x + 50, y - 118]], '#a62b32', 3); rect(ctx, x - 7, y - 112, 14, 16, '#8a5a2b', 2.5, 2); },
    campfire(ctx, x, y, t) { limb(ctx, [x - 30, y], [x + 20, y - 14], 9, '#6f4520'); limb(ctx, [x + 30, y], [x - 20, y - 14], 9, '#6f4520'); const T = CT, f = 1 + Math.sin(T * 12) * 0.1; ctx.beginPath(); ctx.moveTo(x - 24, y - 12); ctx.quadraticCurveTo(x - 30, y - 56 * f, x - 4, y - 82 * f); ctx.quadraticCurveTo(x + 4, y - 56 * f, x + 12, y - 70 * f); ctx.quadraticCurveTo(x + 36, y - 46, x + 24, y - 12); ctx.closePath(); fillStroke(ctx, '#ff7a1a', 3); ell(ctx, x, y - 30, 12, 20 * f, '#ffd24a', 0); const g = ctx.createRadialGradient(x, y - 30, 5, x, y - 30, 120); g.addColorStop(0, 'rgba(255,170,60,.35)'); g.addColorStop(1, 'rgba(255,170,60,0)'); ctx.fillStyle = g; ctx.fillRect(x - 130, y - 160, 260, 260); },
    tent(ctx, x, y) { poly(ctx, [[x - 70, y], [x, y - 120], [x + 70, y]], '#c8453a', 3.5); poly(ctx, [[x - 16, y], [x, y - 52], [x + 16, y]], '#3a2a20', 3); limb(ctx, [x, y - 120], [x, y - 140], 3, OUT); },
    camel(ctx, x, y) { ctx.save(); ctx.translate(x, y); [[-46, 0], [-26, 0], [26, 0], [46, 0]].forEach(([lx], i) => { ctx.beginPath(); ctx.moveTo(lx - 5, -64); ctx.lineTo(lx - 3, -4); ctx.lineTo(lx + 5, -4); ctx.lineTo(lx + 5, -64); ctx.closePath(); fillStroke(ctx, i % 2 ? '#c99a5a' : '#d8ab6a', 3); }); ctx.beginPath(); ctx.ellipse(0, -82, 64, 28, 0, 0, 7); fillStroke(ctx, '#d8ab6a', 3.5); ell(ctx, -14, -112, 18, 22, '#d8ab6a', 3.5); ell(ctx, 22, -108, 16, 20, '#d8ab6a', 3.5); ctx.beginPath(); ctx.moveTo(48, -92); ctx.quadraticCurveTo(84, -110, 80, -158); ctx.lineTo(96, -158); ctx.quadraticCurveTo(100, -100, 64, -66); ctx.closePath(); fillStroke(ctx, '#d8ab6a', 3.5); ctx.beginPath(); ctx.ellipse(98, -164, 17, 11, 0.1, 0, 7); fillStroke(ctx, '#d8ab6a', 3.5); ell(ctx, 95, -168, 3, 3, '#2a1810', 0); limb(ctx, [-62, -86], [-76, -50], 5, '#b8884a'); rect(ctx, -20, -112, 56, 10, '#a62b32', 2.5, 3); ctx.restore(); },
    horse(ctx, x, y) { ctx.save(); ctx.translate(x, y); [[-44], [-26], [28], [46]].forEach(([lx], i) => { rect(ctx, lx - 5, -66, 10, 62, i % 2 ? '#7a4a28' : '#8a5a30', 3, 3); rect(ctx, lx - 6, -8, 12, 8, '#2a1810', 2, 2); }); ctx.beginPath(); ctx.ellipse(0, -86, 62, 26, 0, 0, 7); fillStroke(ctx, '#8a5a30', 3.5); ctx.beginPath(); ctx.moveTo(40, -96); ctx.quadraticCurveTo(70, -120, 66, -160); ctx.lineTo(86, -160); ctx.quadraticCurveTo(88, -110, 62, -72); ctx.closePath(); fillStroke(ctx, '#8a5a30', 3.5); ctx.beginPath(); ctx.ellipse(92, -156, 18, 11, 0.5, 0, 7); fillStroke(ctx, '#8a5a30', 3.5); ell(ctx, 82, -162, 3, 3, '#2a1810', 0); poly(ctx, [[72, -164], [78, -182], [84, -164]], '#8a5a30', 2.5); ctx.beginPath(); ctx.moveTo(66, -160); ctx.quadraticCurveTo(50, -140, 56, -100); ctx.lineTo(64, -104); ctx.quadraticCurveTo(60, -140, 74, -156); ctx.closePath(); fillStroke(ctx, '#2a1810', 2.5); ctx.beginPath(); ctx.moveTo(-60, -92); ctx.quadraticCurveTo(-96, -90, -90, -40); ctx.lineTo(-80, -44); ctx.quadraticCurveTo(-82, -84, -58, -84); ctx.closePath(); fillStroke(ctx, '#2a1810', 2.5); rect(ctx, -22, -112, 40, 10, '#a62b32', 2.5, 3); ctx.restore(); },
    basket(ctx, x, y) { ctx.beginPath(); ctx.moveTo(x - 30, y - 34); ctx.lineTo(x + 30, y - 34); ctx.lineTo(x + 22, y); ctx.lineTo(x - 22, y); ctx.closePath(); fillStroke(ctx, '#c9a05a', 3); for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 14, y - 34); ctx.lineTo(x + i * 10, y); ctx.strokeStyle = 'rgba(42,24,16,.4)'; ctx.lineWidth = 1.5; ctx.stroke(); } [[-14, '#d94a3a'], [4, '#f0b429'], [18, '#8fcf4a']].forEach(([dx, c]) => ell(ctx, x + dx, y - 40, 11, 11, c, 2.5)); },
    jar(ctx, x, y) { ctx.beginPath(); ctx.moveTo(x - 10, y - 66); ctx.quadraticCurveTo(x - 38, y - 40, x - 24, y); ctx.lineTo(x + 24, y); ctx.quadraticCurveTo(x + 38, y - 40, x + 10, y - 66); ctx.closePath(); fillStroke(ctx, '#c98d58', 3.5); rect(ctx, x - 14, y - 74, 28, 10, '#a8763e', 3, 3); ctx.beginPath(); ctx.moveTo(x - 28, y - 40); ctx.lineTo(x + 28, y - 40); ctx.strokeStyle = '#a62b32'; ctx.lineWidth = 4; ctx.stroke(); },
    teapot(ctx, x, y) { ell(ctx, x, y - 24, 26, 22, '#f2c14e', 3.5); rect(ctx, x - 10, y - 54, 20, 12, '#f2c14e', 3, 3); ctx.beginPath(); ctx.moveTo(x + 22, y - 28); ctx.quadraticCurveTo(x + 52, y - 40, x + 44, y - 60); ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 24, y - 30); ctx.quadraticCurveTo(x - 50, y - 24, x - 46, y - 8); ctx.strokeStyle = OUT; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3; ctx.stroke(); },
    coins(ctx, x, y) { for (let i = 0; i < 7; i++) ell(ctx, x - 24 + (i % 4) * 16 + (i > 3 ? 8 : 0), y - 8 - (i > 3 ? 10 : 0), 12, 5, i % 2 ? '#f2c14e' : '#e0a82a', 2.5); },
    key(ctx, x, y) { ITEMS.key(ctx, x - 10, y + 12); },
    candle(ctx, x, y) { rect(ctx, x - 8, y - 36, 16, 36, '#f6e8c8', 3, 3); const f = 1 + Math.sin(CT * 10 + x) * 0.15; ctx.beginPath(); ctx.moveTo(x - 5, y - 38); ctx.quadraticCurveTo(x - 7, y - 54 * f, x, y - 62 * f); ctx.quadraticCurveTo(x + 7, y - 54 * f, x + 5, y - 38); ctx.closePath(); fillStroke(ctx, '#ffb02b', 2); const g = ctx.createRadialGradient(x, y - 48, 2, x, y - 48, 70); g.addColorStop(0, 'rgba(255,200,90,.45)'); g.addColorStop(1, 'rgba(255,200,90,0)'); ctx.fillStyle = g; ctx.fillRect(x - 80, y - 130, 160, 160); },
    torch(ctx, x, y) { ITEMS.torch(ctx, x, y - 6, CT); limb(ctx, [x, y], [x, y - 10], 6, '#6f4520'); },
    staff(ctx, x, y) { limb(ctx, [x, y], [x + 4, y - 150], 7, '#8a5a2b'); ell(ctx, x + 4, y - 154, 9, 9, '#8a5a2b', 3); },
    rock(ctx, x, y) { ctx.beginPath(); ctx.moveTo(x - 50, y); ctx.quadraticCurveTo(x - 56, y - 50, x - 20, y - 60); ctx.quadraticCurveTo(x + 20, y - 76, x + 50, y - 30); ctx.quadraticCurveTo(x + 58, y - 8, x + 46, y); ctx.closePath(); fillStroke(ctx, '#8f969e', 3.5); ctx.beginPath(); ctx.moveTo(x - 20, y - 50); ctx.lineTo(x - 6, y - 24); ctx.strokeStyle = 'rgba(42,24,16,.3)'; ctx.lineWidth = 2; ctx.stroke(); },
    door(ctx, x, y) { ctx.beginPath(); ctx.moveTo(x - 36, y); ctx.lineTo(x - 36, y - 110); ctx.arc(x, y - 110, 36, Math.PI, 0); ctx.lineTo(x + 36, y); ctx.closePath(); fillStroke(ctx, '#7a4a28', 3.5); ell(ctx, x + 18, y - 52, 4, 4, '#f2c14e', 2); limb(ctx, [x, y - 146], [x, y], 2, 'rgba(42,24,16,.5)'); },
    bench(ctx, x, y) { rect(ctx, x - 56, y - 44, 112, 12, '#8a5a2b', 3.5, 3); rect(ctx, x - 50, y - 32, 10, 32, '#6f4520', 3, 2); rect(ctx, x + 40, y - 32, 10, 32, '#6f4520', 3, 2); rect(ctx, x - 56, y - 74, 112, 8, '#8a5a2b', 3, 3); },
    balance(ctx, x, y) { limb(ctx, [x, y], [x, y - 120], 6, '#8a5a2b'); limb(ctx, [x - 52, y - 118], [x + 52, y - 118], 5, '#d99a2b'); [[-52], [52]].forEach(([dx]) => { limb(ctx, [x + dx, y - 118], [x + dx, y - 84], 2, OUT); ctx.beginPath(); ctx.ellipse(x + dx, y - 80, 24, 8, 0, 0, Math.PI); fillStroke(ctx, '#f2c14e', 3); }); ell(ctx, x, y - 124, 6, 6, '#f2c14e', 2.5); },
    hourglass(ctx, x, y) { rect(ctx, x - 22, y - 70, 44, 8, '#8a5a2b', 3, 2); rect(ctx, x - 22, y - 8, 44, 8, '#8a5a2b', 3, 2); poly(ctx, [[x - 18, y - 62], [x + 18, y - 62], [x + 2, y - 36], [x + 18, y - 8], [x - 18, y - 8], [x - 2, y - 36]], 'rgba(200,230,255,.55)', 3); poly(ctx, [[x - 10, y - 12], [x + 10, y - 12], [x, y - 28]], '#e0a82a', 1.5); },
    chair(ctx, x, y) { rect(ctx, x - 32, y - 120, 64, 70, '#8a5a2b', 3.5, 4); rect(ctx, x - 36, y - 54, 72, 14, '#a62b32', 3.5, 4); rect(ctx, x - 32, y - 40, 8, 40, '#6f4520', 3, 2); rect(ctx, x + 24, y - 40, 8, 40, '#6f4520', 3, 2); },
    bookshelf(ctx, x, y) { rect(ctx, x - 50, y - 180, 100, 180, '#7a4f2d', 3.5, 3); for (let s = 0; s < 4; s++) { rect(ctx, x - 46, y - 44 - s * 44, 92, 5, '#5a3a20', 2, 1); for (let i = 0; i < 6; i++) rect(ctx, x - 44 + i * 15, y - 80 - s * 44 + (i % 2) * 4, 12, 34 - (i % 2) * 4, ['#a62b32', '#2f7fa8', '#3f8f5a', '#e0a82a', '#6b3fa0', '#d9695c'][(i + s) % 6], 1.8, 1); } },
    crown(ctx, x, y) { ctx.beginPath(); ctx.moveTo(x - 26, y); ctx.lineTo(x - 26, y - 30); ctx.lineTo(x - 13, y - 16); ctx.lineTo(x, y - 38); ctx.lineTo(x + 13, y - 16); ctx.lineTo(x + 26, y - 30); ctx.lineTo(x + 26, y); ctx.closePath(); fillStroke(ctx, '#f2c14e', 3.5); [-14, 0, 14].forEach((dx, i) => ell(ctx, x + dx, y - 8, 3.5, 3.5, ['#d9323d', '#2f8fc4', '#d9323d'][i], 1.5)); },
    mirror(ctx, x, y) { rect(ctx, x - 30, y - 140, 60, 140, '#f2c14e', 3.5, 28); rect(ctx, x - 22, y - 132, 44, 124, '#bfe6f2', 2.5, 22); ctx.beginPath(); ctx.moveTo(x - 10, y - 112); ctx.lineTo(x + 6, y - 126); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.stroke(); },
    flag(ctx, x, y) { limb(ctx, [x, y], [x, y - 150], 5, '#6f4520'); ctx.beginPath(); ctx.moveTo(x, y - 148); ctx.quadraticCurveTo(x + 26, y - 138 + Math.sin(CT * 3) * 4, x + 56, y - 148); ctx.lineTo(x + 56, y - 110); ctx.quadraticCurveTo(x + 26, y - 100 + Math.sin(CT * 3) * 4, x, y - 110); ctx.closePath(); fillStroke(ctx, '#a62b32', 3); ell(ctx, x + 28, y - 128, 7, 7, '#f2c14e', 2); },
  });

  /* ===== طقس وتأثيرات (فوق المشهد) ===== */
  const WEATHER = ['none', 'rain', 'snow', 'fog', 'sandstorm', 'fireflies'];
  function weather(ctx, W, H, kind, T) {
    if (!kind || kind === 'none') return;
    const k = W / 360; ctx.save();
    if (kind === 'rain') {
      ctx.fillStyle = 'rgba(25,40,70,.22)'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = 'rgba(210,230,255,.7)'; ctx.lineWidth = 1.6 * k; ctx.beginPath();
      for (let i = 0; i < 90; i++) { const x = ((hash(i) * W * 1.3 - T * 90 * k) % (W * 1.3) + W * 1.3) % (W * 1.3) - W * 0.15, y = ((hash(i + 90) * H + T * 900 * k * (0.8 + hash(i + 7) * 0.5)) % H); ctx.moveTo(x, y); ctx.lineTo(x - 5 * k, y + 22 * k); } ctx.stroke();
    } else if (kind === 'snow') {
      ctx.fillStyle = 'rgba(220,235,255,.12)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#fff';
      for (let i = 0; i < 80; i++) { const x = (hash(i) * W + Math.sin(T * 1.2 + i) * 14 * k + W) % W, y = (hash(i + 80) * H + T * (40 + hash(i + 3) * 60) * k) % H; ctx.globalAlpha = 0.6 + hash(i + 9) * 0.4; ctx.beginPath(); ctx.arc(x, y, (1.4 + hash(i + 5) * 2.2) * k, 0, 7); ctx.fill(); }
    } else if (kind === 'fog') {
      for (let i = 0; i < 4; i++) { const y = H * (0.25 + i * 0.2) + Math.sin(T * 0.4 + i) * 14 * k, g = ctx.createLinearGradient(0, y - 80 * k, 0, y + 80 * k); g.addColorStop(0, 'rgba(235,240,245,0)'); g.addColorStop(0.5, 'rgba(235,240,245,.38)'); g.addColorStop(1, 'rgba(235,240,245,0)'); ctx.fillStyle = g; ctx.fillRect(((T * 12 * (i + 1)) % 60) * k - 60 * k, y - 80 * k, W + 120 * k, 160 * k); }
    } else if (kind === 'sandstorm') {
      ctx.fillStyle = 'rgba(205,150,70,.34)'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = 'rgba(240,200,130,.55)'; ctx.lineWidth = 2 * k; ctx.beginPath();
      for (let i = 0; i < 70; i++) { const y = hash(i) * H, x = ((hash(i + 70) * W * 1.4 - T * 700 * k) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * 0.2; ctx.moveTo(x, y); ctx.lineTo(x + 40 * k, y + 3 * k); } ctx.stroke();
    } else if (kind === 'fireflies') {
      for (let i = 0; i < 22; i++) { const x = (hash(i) * W + Math.sin(T * 0.8 + i * 2) * 30 * k + W) % W, y = H * 0.35 + (hash(i + 30) * H * 0.55) + Math.cos(T * 0.7 + i) * 22 * k, a = 0.4 + 0.6 * Math.abs(Math.sin(T * 2 + i)); const g = ctx.createRadialGradient(x, y, 0, x, y, 14 * k); g.addColorStop(0, `rgba(255,240,130,${a})`); g.addColorStop(1, 'rgba(255,240,130,0)'); ctx.fillStyle = g; ctx.fillRect(x - 14 * k, y - 14 * k, 28 * k, 28 * k); }
    }
    ctx.restore();
  }


  /* ================= الشخصيات ================= */
  const POSE = {
    idle: { R: [[46, -88], [48, -56]], L: 'mirror' },
    talk: { R: [[50, -100], [68, -118]], L: 'idle', wave: true },
    point: { R: [[56, -118], [96, -134]], L: 'idle', finger: true },
    pointUp: { R: [[54, -130], [56, -186]], L: 'idle', fingerUp: true },
    armsUp: { R: [[54, -130], [58, -178]], L: 'mirror' },
    chest: { R: [[34, -92], [8, -104]], L: 'idle' },
    hold: { R: [[40, -84], [18, -94]], L: 'mirror' },
    walk: { R: [[46, -90], [52, -60]], L: 'mirror', swing: 0.8 },
    run: { R: [[50, -96], [64, -70]], L: 'mirror', swing: 1.6, lean: 0.16 },
    sit: { R: [[46, -88], [40, -60]], L: 'mirror' },
    wave: { R: [[52, -122], [62, -162]], L: 'idle', hello: true },
    think: { R: [[30, -98], [12, -138]], L: 'idle' },
    cry: { R: [[40, -124], [14, -162]], L: 'mirror' },
    give: { R: [[44, -92], [82, -98]], L: 'mirror' },
    hips: { R: [[54, -94], [30, -80]], L: 'mirror' },
    fist: { R: [[52, -110], [58, -146]], L: 'idle', fist: true },
    bow: { R: [[36, -90], [14, -84]], L: 'mirror', lean: 0.42, headDown: true },
    shrug: { R: [[62, -106], [82, -122]], L: 'mirror', wave: true },
    clap: { R: [[32, -106], [10, -114]], L: 'mirror', clap: true },
  };
  const POSE_NAMES = Object.keys(POSE);
  const EXPR_NAMES = ['neutral', 'happy', 'laugh', 'sad', 'cry', 'angry', 'evil', 'surprised', 'scared', 'worried', 'thinking', 'smug', 'shy', 'love', 'sleepy'];
  const SPECIES_FUR = { cat: '#e8a35a', dog: '#b98a5a', lion: '#d9a441', fox: '#e3702d', wolf: '#8b929c', rabbit: '#efe9e0', donkey: '#9a8f86', bear: '#7a5236', mouse: '#b9b2ab' };
  const SPECIES = Object.keys(SPECIES_FUR);
  const HEADS = ['none', 'turban', 'crown', 'ghutra', 'taqiyah', 'hijab', 'cap', 'fez', 'helmet', 'hood', 'bald', 'longhair', 'straw', 'tiara', 'chechia', 'burnousHood', 'mendil'];

  const ITEMS = {
    staff(ctx, x, y) { limb(ctx, [x + 4, y + 56], [x + 8, y - 96], 6, '#8a5a2b'); ell(ctx, x + 8, y - 98, 7, 7, '#8a5a2b', 2.5); },
    sword(ctx, x, y) { ctx.save(); ctx.translate(x, y); ctx.rotate(0.12); rect(ctx, -3.5, -62, 7, 56, '#dfe7ee', 2.5, 2); rect(ctx, -13, -8, 26, 6, '#f2c14e', 2.5, 3); rect(ctx, -3, -2, 6, 16, '#6f4520', 2.5, 2); ctx.restore(); },
    book(ctx, x, y) { rect(ctx, x - 6, y - 22, 28, 20, '#2f7f8f', 2.5, 2); rect(ctx, x - 3, y - 19, 22, 14, '#f6e8c8', 1.5, 1); },
    scroll(ctx, x, y) { ctx.save(); ctx.translate(x, y - 10); ctx.rotate(-0.4); rect(ctx, -20, -6, 40, 12, '#f6e8c8', 2.5, 6); ell(ctx, -20, 0, 4, 6, '#e4cf9f', 2); ell(ctx, 20, 0, 4, 6, '#e4cf9f', 2); ctx.restore(); },
    torch(ctx, x, y, t) { limb(ctx, [x, y + 6], [x + 2, y - 36], 6, '#6f4520'); const f = 1 + Math.sin(t * 14) * 0.12; ctx.beginPath(); ctx.moveTo(x - 9, y - 36); ctx.quadraticCurveTo(x - 12, y - 56 * f, x + 2, y - 74 * f); ctx.quadraticCurveTo(x + 14, y - 56 * f, x + 12, y - 36); ctx.closePath(); fillStroke(ctx, '#ff9a2b', 2.5); ell(ctx, x + 1, y - 44, 4, 8 * f, '#ffe27a', 0); },
    lantern(ctx, x, y) { rect(ctx, x - 9, y - 6, 18, 24, '#f2c14e', 2.5, 4); ell(ctx, x, y + 6, 5, 8, '#fff3b0', 0); ctx.beginPath(); ctx.arc(x, y - 8, 7, Math.PI, 0); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke(); },
    cup(ctx, x, y) { ctx.beginPath(); ctx.moveTo(x - 9, y - 20); ctx.lineTo(x + 9, y - 20); ctx.lineTo(x + 6, y - 2); ctx.lineTo(x - 6, y - 2); ctx.closePath(); fillStroke(ctx, '#f2c14e', 2.5); },
    coin(ctx, x, y) { ell(ctx, x + 4, y - 14, 11, 11, '#f2c14e', 2.5); ell(ctx, x + 4, y - 14, 6, 6, '#e0a82a', 1.5); },
    key(ctx, x, y) { ctx.save(); ctx.translate(x, y - 12); ctx.rotate(-0.6); limb(ctx, [0, 0], [26, 0], 4, '#f2c14e'); ell(ctx, -4, 0, 8, 8, '#f2c14e', 2.5); rect(ctx, 20, 0, 5, 9, '#f2c14e', 2, 1); ctx.restore(); },
    bag(ctx, x, y) { ctx.beginPath(); ctx.moveTo(x - 6, y - 36); ctx.quadraticCurveTo(x - 30, y - 12, x - 22, y + 8); ctx.lineTo(x + 24, y + 8); ctx.quadraticCurveTo(x + 32, y - 12, x + 8, y - 36); ctx.closePath(); fillStroke(ctx, '#a8763e', 3); rect(ctx, x - 10, y - 42, 20, 8, '#7a4a28', 2.5, 3); },
    flower(ctx, x, y) { limb(ctx, [x, y], [x + 2, y - 36], 3.5, '#3f9a52'); for (let i = 0; i < 5; i++) { const a = i * 1.2566; ell(ctx, x + 2 + Math.cos(a) * 8, y - 40 + Math.sin(a) * 8, 6, 6, '#ff6b81', 1.8); } ell(ctx, x + 2, y - 40, 4.5, 4.5, '#ffd166', 1.8); },
  };

  function drawAnimalBack(ctx, sp, fur) {
    const dark = shade(fur, -0.25);
    if (sp === 'lion') { ell(ctx, 0, -160, 48, 50, '#a8631f', 3.5); for (let i = 0; i < 12; i++) { const a = i * 0.5236; ell(ctx, Math.cos(a) * 44, -160 + Math.sin(a) * 46, 9, 9, '#a8631f', 2.5); } ell(ctx, -26, -190, 11, 11, fur, 2.5); ell(ctx, 26, -190, 11, 11, fur, 2.5); }
    else if (sp === 'cat') { poly(ctx, [[-30, -176], [-26, -214], [-8, -190]], fur, 3); poly(ctx, [[30, -176], [26, -214], [8, -190]], fur, 3); poly(ctx, [[-25, -182], [-23, -204], [-14, -190]], '#ffb3c1', 0); poly(ctx, [[25, -182], [23, -204], [14, -190]], '#ffb3c1', 0); }
    else if (sp === 'fox' || sp === 'wolf') { poly(ctx, [[-31, -172], [-22, -218], [-6, -192]], fur, 3); poly(ctx, [[31, -172], [22, -218], [6, -192]], fur, 3); poly(ctx, [[-27, -200], [-22, -218], [-16, -204]], '#2a1810', 0); poly(ctx, [[27, -200], [22, -218], [16, -204]], '#2a1810', 0); }
    else if (sp === 'dog') { ell(ctx, -34, -168, 11, 26, dark, 3, 0.25); ell(ctx, 34, -168, 11, 26, dark, 3, -0.25); }
    else if (sp === 'rabbit') { ell(ctx, -14, -218, 9, 30, fur, 3, -0.08); ell(ctx, 14, -218, 9, 30, fur, 3, 0.08); ell(ctx, -14, -216, 4.5, 22, '#ffb3c1', 0, -0.08); ell(ctx, 14, -216, 4.5, 22, '#ffb3c1', 0, 0.08); }
    else if (sp === 'donkey') { ell(ctx, -20, -212, 9, 26, fur, 3, -0.35); ell(ctx, 20, -212, 9, 26, fur, 3, 0.35); ell(ctx, -20, -210, 4.5, 18, '#d9c7b8', 0, -0.35); ell(ctx, 20, -210, 4.5, 18, '#d9c7b8', 0, 0.35); }
    else if (sp === 'bear') { ell(ctx, -24, -190, 11, 11, fur, 3); ell(ctx, 24, -190, 11, 11, fur, 3); ell(ctx, -24, -190, 5, 5, dark, 0); ell(ctx, 24, -190, 5, 5, dark, 0); }
    else if (sp === 'mouse') { ell(ctx, -26, -186, 15, 15, fur, 3); ell(ctx, 26, -186, 15, 15, fur, 3); ell(ctx, -26, -186, 9, 9, '#ffb3c1', 0); ell(ctx, 26, -186, 9, 9, '#ffb3c1', 0); }
  }
  function drawAnimalFront(ctx, sp, fur) {
    const light = sp === 'fox' || sp === 'cat' || sp === 'dog' ? '#f6e8d0' : shade(fur, 0.35);
    if (sp === 'fox') { ctx.beginPath(); ctx.moveTo(-30, -150); ctx.quadraticCurveTo(0, -158, 30, -150); ctx.quadraticCurveTo(24, -126, 0, -122); ctx.quadraticCurveTo(-24, -126, -30, -150); ctx.fillStyle = '#fff'; ctx.fill(); }
    ell(ctx, 0, sp === 'donkey' ? -142 : -146, sp === 'donkey' ? 17 : 15, sp === 'donkey' ? 14 : 11, light, 2.5);
    ell(ctx, 0, -152, 5.5, 3.8, sp === 'cat' || sp === 'rabbit' || sp === 'mouse' ? '#e8808f' : '#2a1810', 1.5);
    if (sp === 'cat' || sp === 'mouse' || sp === 'rabbit') { ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; [-1, 1].forEach(s => { [-3, 2].forEach(dy => { ctx.beginPath(); ctx.moveTo(s * 10, -146 + dy); ctx.lineTo(s * 32, -150 + dy * 2.2); ctx.stroke(); }); }); }
    if (sp === 'rabbit') { rect(ctx, -3.5, -139, 7, 7, '#fff', 1.5, 1); }
  }
  function drawTail(ctx, sp, fur) {
    if (!sp) return;
    if (sp === 'cat') limb(ctx, [-30, -30], [-62, -62], 9, fur);
    else if (sp === 'fox') { ctx.beginPath(); ctx.ellipse(-52, -38, 26, 12, -0.6, 0, 7); fillStroke(ctx, fur, 3); ctx.beginPath(); ctx.ellipse(-68, -52, 9, 6, -0.6, 0, 7); fillStroke(ctx, '#fff', 2); }
    else if (sp === 'wolf' || sp === 'dog') limb(ctx, [-30, -30], [-58, -52], 10, fur);
    else if (sp === 'lion') { limb(ctx, [-30, -30], [-56, -48], 5, fur); ell(ctx, -60, -52, 8, 8, '#a8631f', 2.5); }
    else if (sp === 'rabbit' || sp === 'mouse') ell(ctx, -40, -32, 7, 7, '#fff', 2.5);
    else if (sp === 'donkey' || sp === 'bear') limb(ctx, [-30, -30], [-48, -22], 6, fur);
  }

  function drawHeadwear(ctx, c, hair, back) {
    const hw = c.headwear || 'none', ac = c.accent || '#c8453a';
    if (back) { // ما يُرسم خلف الوجه
      if (hw === 'hijab' || hw === 'hood') { ctx.beginPath(); ctx.ellipse(0, -164, 41, 46, 0, 0, 7); fillStroke(ctx, ac, 3); ctx.beginPath(); ctx.moveTo(-36, -140); ctx.quadraticCurveTo(-52, -120, -44, -96); ctx.lineTo(44, -96); ctx.quadraticCurveTo(52, -120, 36, -140); ctx.closePath(); fillStroke(ctx, ac, 3); }
      else if (hw === 'burnousHood') { ctx.beginPath(); ctx.ellipse(0, -150, 46, 40, 0, 0, 7); fillStroke(ctx, c.cloak || '#f1ece0', 3); }
      else if (hw === 'longhair') { ctx.beginPath(); ctx.moveTo(-34, -180); ctx.quadraticCurveTo(-48, -130, -40, -96); ctx.lineTo(40, -96); ctx.quadraticCurveTo(48, -130, 34, -180); ctx.closePath(); fillStroke(ctx, hair, 3); }
      return;
    }
    if (hw === 'turban') {
      ell(ctx, 0, -197, 36, 20, '#f4f1ea', 3); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, -194 + i * 5, 35 - i * 2, 15 - i * 2, 0, Math.PI * 0.05, Math.PI * 0.95); ctx.strokeStyle = 'rgba(42,24,16,.55)'; ctx.lineWidth = 2; ctx.stroke(); }
      ell(ctx, 0, -213, 18, 11, '#f4f1ea', 3); ctx.beginPath(); ctx.moveTo(-34, -184); ctx.quadraticCurveTo(-48, -156, -40, -134); ctx.lineTo(-30, -140); ctx.quadraticCurveTo(-36, -158, -26, -182); ctx.closePath(); fillStroke(ctx, '#f4f1ea', 3); ell(ctx, 0, -190, 6, 6, ac, 2);
    } else if (hw === 'crown') {
      ctx.beginPath(); ctx.moveTo(-28, -186); ctx.lineTo(-28, -214); ctx.lineTo(-14, -200); ctx.lineTo(0, -222); ctx.lineTo(14, -200); ctx.lineTo(28, -214); ctx.lineTo(28, -186); ctx.closePath(); fillStroke(ctx, '#f2c14e', 3.5);
      rect(ctx, -30, -192, 60, 12, '#e0a82a', 3, 3); [-16, 0, 16].forEach((x, i) => ell(ctx, x, -186, 3.5, 3.5, ['#d9323d', '#2f8fc4', '#d9323d'][i], 1.5)); ell(ctx, 0, -224, 4, 4, '#f2c14e', 2);
    } else if (hw === 'tiara') {
      ctx.beginPath(); ctx.moveTo(-20, -192); ctx.lineTo(-14, -206); ctx.lineTo(-7, -196); ctx.lineTo(0, -212); ctx.lineTo(7, -196); ctx.lineTo(14, -206); ctx.lineTo(20, -192); ctx.closePath(); fillStroke(ctx, '#f2c14e', 3); ell(ctx, 0, -199, 3, 3, '#d9323d', 1.5);
    } else if (hw === 'ghutra') {
      ctx.beginPath(); ctx.moveTo(-34, -176); ctx.quadraticCurveTo(-38, -212, 0, -214); ctx.quadraticCurveTo(38, -212, 34, -176); ctx.quadraticCurveTo(52, -150, 48, -112); ctx.lineTo(30, -118); ctx.quadraticCurveTo(36, -150, 30, -176); ctx.lineTo(-30, -176); ctx.quadraticCurveTo(-36, -150, -30, -118); ctx.lineTo(-48, -112); ctx.quadraticCurveTo(-52, -150, -34, -176); ctx.closePath(); fillStroke(ctx, '#f6f3ec', 3);
      ctx.beginPath(); ctx.ellipse(0, -194, 32, 9, 0, 0, 7); ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 5; ctx.stroke();
    } else if (hw === 'taqiyah') {
      ctx.beginPath(); ctx.ellipse(0, -192, 28, 16, 0, Math.PI, 0); ctx.closePath(); fillStroke(ctx, '#f6f3ec', 3); for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 10, -192); ctx.lineTo(i * 6, -207); ctx.strokeStyle = 'rgba(42,24,16,.4)'; ctx.lineWidth = 1.5; ctx.stroke(); }
    } else if (hw === 'cap') {
      ctx.beginPath(); ctx.ellipse(0, -190, 30, 18, 0, Math.PI, 0); ctx.closePath(); fillStroke(ctx, ac, 3); rect(ctx, -32, -192, 64, 7, shade(ac, -0.2), 3, 3);
    } else if (hw === 'fez') {
      ctx.beginPath(); ctx.moveTo(-22, -190); ctx.lineTo(-17, -222); ctx.lineTo(17, -222); ctx.lineTo(22, -190); ctx.closePath(); fillStroke(ctx, '#c8322b', 3); limb(ctx, [0, -222], [16, -204], 3, '#1b1b1b'); ell(ctx, 17, -202, 4, 6, '#1b1b1b', 1.5);
    } else if (hw === 'helmet') {
      ctx.beginPath(); ctx.ellipse(0, -194, 33, 24, 0, Math.PI, 0); ctx.closePath(); fillStroke(ctx, '#aeb8c4', 3); rect(ctx, -35, -196, 70, 8, '#8a95a3', 3, 3); rect(ctx, -3.5, -192, 7, 26, '#8a95a3', 2.5, 2); ell(ctx, 0, -218, 5, 7, '#d9323d', 2);
    } else if (hw === 'chechia') {
      ctx.beginPath(); ctx.moveTo(-24, -190); ctx.lineTo(-19, -226); ctx.quadraticCurveTo(0, -232, 19, -226); ctx.lineTo(24, -190); ctx.closePath(); fillStroke(ctx, '#c8322b', 3); rect(ctx, -26, -194, 52, 8, shade('#c8322b', -0.25), 2.5, 2);
      ctx.beginPath(); ctx.moveTo(0, -229); ctx.quadraticCurveTo(26, -226, 28, -200); ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 3; ctx.stroke(); for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(28, -202); ctx.lineTo(28 + i * 2.5, -186); ctx.stroke(); }
    } else if (hw === 'burnousHood') {
      const cl = c.cloak || '#f1ece0'; ctx.beginPath(); ctx.moveTo(-36, -166); ctx.quadraticCurveTo(-34, -204, -2, -204); ctx.quadraticCurveTo(10, -208, 14, -238); ctx.quadraticCurveTo(28, -214, 30, -200); ctx.quadraticCurveTo(38, -184, 36, -166); ctx.quadraticCurveTo(24, -184, 0, -186); ctx.quadraticCurveTo(-24, -184, -36, -166); ctx.closePath(); fillStroke(ctx, cl, 3);
      ctx.beginPath(); ctx.moveTo(-34, -172); ctx.quadraticCurveTo(0, -192, 34, -172); ctx.strokeStyle = c.accent || '#c8453a'; ctx.lineWidth = 3; ctx.stroke();
    } else if (hw === 'mendil') {
      ctx.beginPath(); ctx.ellipse(0, -178, 34, 26, 0, Math.PI, 0); ctx.closePath(); fillStroke(ctx, ac, 3); rect(ctx, -34, -182, 68, 9, shade(ac, -0.25), 2.5, 3); ell(ctx, 30, -176, 11, 8, ac, 2.5, 0.4); poly(ctx, [[30, -174], [46, -160], [38, -150], [26, -168]], shade(ac, 0.15), 2.5); for (let i = -2; i <= 2; i++) ell(ctx, i * 12, -196 + Math.abs(i) * 2, 3, 3, '#f2c14e', 0);
    } else if (hw === 'straw') {
      ctx.beginPath(); ctx.ellipse(0, -190, 50, 10, 0, 0, 7); fillStroke(ctx, '#e6c36a', 3); ctx.beginPath(); ctx.ellipse(0, -194, 26, 20, 0, Math.PI, 0); ctx.closePath(); fillStroke(ctx, '#f0d27c', 3); rect(ctx, -26, -198, 52, 6, '#c8453a', 2, 2);
    } else if (hw === 'longhair') {
      ctx.beginPath(); ctx.ellipse(0, -178, 33, 24, 0, Math.PI, 0); ctx.closePath(); fillStroke(ctx, hair, 3);
    } else if (hw === 'none' || hw === undefined) {
      if (!c.species && c.headwear !== 'bald') { ctx.beginPath(); ctx.ellipse(0, -176, 31, 24, 0, Math.PI, 0); ctx.closePath(); fillStroke(ctx, hair, 3); }
    }
  }

  function drawFace(ctx, c, expr, t, amp, speaking, look, skin, hair) {
    const hw = c.headwear, sp = c.species, gray = c.age === 'old';
    if (sp) drawAnimalBack(ctx, sp, skin);
    if (hw === 'hijab' || hw === 'hood') { ctx.beginPath(); ctx.ellipse(0, -160, 30, 35, 0, 0, 7); fillStroke(ctx, skin, 3); }
    else { if (!sp) { ell(ctx, -30, -160, 6, 9, skin, 2.5); ell(ctx, 30, -160, 6, 9, skin, 2.5); } ell(ctx, 0, -160, 30, 35, skin, 3.5); }
    if (sp) drawAnimalFront(ctx, sp, skin);
    const bd = sp ? 'none' : (c.beard || 'none');
    if (bd !== 'none' && bd !== 'mustache' && c.gender !== 'female') {
      ctx.beginPath(); ctx.moveTo(-29, -156);
      if (bd === 'long') { ctx.quadraticCurveTo(-32, -118, -4, -94); ctx.lineTo(4, -94); ctx.quadraticCurveTo(32, -118, 29, -156); }
      else { ctx.quadraticCurveTo(-30, -126, 0, -122); ctx.quadraticCurveTo(30, -126, 29, -156); }
      ctx.quadraticCurveTo(0, -146, -29, -156); ctx.closePath(); fillStroke(ctx, hair, 3);
    }
    ctx.globalAlpha = expr === 'shy' || expr === 'love' ? 0.6 : 0.28; ell(ctx, -19, -148, 7, 4, '#e8646b', 0); ell(ctx, 19, -148, 7, 4, '#e8646b', 0); ctx.globalAlpha = 1;
    const blink = (t % 3.4) < 0.12, ex = [-11, 11], ey = -166, big = expr === 'surprised' || expr === 'scared' ? 1.25 : expr === 'angry' || expr === 'evil' ? 0.8 : 1;
    const closedArc = expr === 'laugh', half = expr === 'sleepy' || expr === 'smug', down = expr === 'shy' ? 2 : 0;
    ex.forEach(x => {
      if (closedArc) { ctx.beginPath(); ctx.arc(x, ey + 3, 6, Math.PI * 1.1, Math.PI * 1.9); ctx.strokeStyle = OUT; ctx.lineWidth = 2.8; ctx.stroke(); }
      else if (blink || (expr === 'sleepy' && Math.sin(t * 1.5) > 0.3)) { ctx.beginPath(); ctx.moveTo(x - 6, ey); ctx.lineTo(x + 6, ey); ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke(); }
      else if (expr === 'love') { ctx.fillStyle = '#e8304f'; ctx.beginPath(); const s = 1 + Math.sin(t * 6) * 0.1; ctx.moveTo(x, ey + 6 * s); ctx.bezierCurveTo(x - 10, ey - 2, x - 5, ey - 10 * s, x, ey - 3); ctx.bezierCurveTo(x + 5, ey - 10 * s, x + 10, ey - 2, x, ey + 6 * s); ctx.fill(); ctx.stroke(); }
      else {
        ctx.beginPath(); ctx.ellipse(x, ey, 7, 8 * big * (half ? 0.62 : 1), 0, 0, 7); fillStroke(ctx, '#fff', 2.2);
        ell(ctx, x + look * 2.4, ey + 0.5 + down, 3.8, half ? 3 : 4.2, '#2a1810', 0); ell(ctx, x + look * 2.4 + 1.2, ey - 1.2 + down, 1.2, 1.2, '#fff', 0);
        if (half) { ctx.beginPath(); ctx.moveTo(x - 7.5, ey - 1); ctx.lineTo(x + 7.5, ey - 1); ctx.strokeStyle = OUT; ctx.lineWidth = 2.6; ctx.stroke(); }
      }
    });
    if (expr === 'cry') { ctx.fillStyle = '#6ec6ff'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; [-1, 1].forEach((s, i) => { const k = ((t * 1.4 + i * 0.5) % 1); ctx.beginPath(); ctx.ellipse(s * 15, ey + 10 + k * 22, 3, 5, 0, 0, 7); ctx.globalAlpha = 1 - k * 0.6; ctx.fill(); ctx.globalAlpha = 1; }); }
    if (c.glasses) { ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 2; ex.forEach(x => { ctx.beginPath(); ctx.ellipse(x, ey, 10, 10, 0, 0, 7); ctx.stroke(); }); ctx.beginPath(); ctx.moveTo(-1, ey); ctx.lineTo(1, ey); ctx.stroke(); }
    if (c.gender === 'female' && !sp) { ctx.strokeStyle = OUT; ctx.lineWidth = 2; ex.forEach(x => { ctx.beginPath(); ctx.moveTo(x - 7, ey - 4); ctx.lineTo(x - 10, ey - 8); ctx.moveTo(x + 7, ey - 4); ctx.lineTo(x + 10, ey - 8); ctx.stroke(); }); }
    const bcol = gray ? '#bbb' : (sp ? shade(skin, -0.4) : (hw === 'hijab' || c.gender === 'female' ? '#3a2418' : hair));
    const br = { neutral: [0, 0], happy: [-2, -1], laugh: [-3, -2], sad: [3, -4], cry: [3, -5], angry: [-5, 3], evil: [-4, 3], surprised: [-7, -2], scared: [-4, -5], worried: [2, -5], thinking: [-5, 2], smug: [0, 2], shy: [0, -2], love: [-2, -1], sleepy: [4, 2] }[expr] || [0, 0];
    ctx.strokeStyle = bcol; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    [[-1, 0], [1, 1]].forEach(([s, i]) => {
      const inner = br[1], base = ey - 14 + ((expr === 'thinking' || expr === 'smug') && i ? br[0] - 5 : br[0]);
      ctx.beginPath(); ctx.moveTo(s * 18, base); ctx.lineTo(s * 4, base + inner * 1.2); ctx.stroke();
    });
    if (!sp && c.nose === 'big') { ell(ctx, look * 2, -153, 10, 12, shade(skin, -0.06), 2.8); ell(ctx, look * 2 - 3, -157, 3, 4, 'rgba(255,255,255,.35)', 0); ell(ctx, look * 2 - 4, -146, 2, 1.6, '#4a2a18', 0); ell(ctx, look * 2 + 4, -146, 2, 1.6, '#4a2a18', 0); }
    else if (!sp) { ctx.beginPath(); ctx.moveTo(look * 1.5, -162); ctx.quadraticCurveTo(look * 1.5 + 5, -154, look * 1.5 - 1, -153); ctx.strokeStyle = shade(skin, -0.3); ctx.lineWidth = 2.4; ctx.stroke(); }
    if (bd !== 'none' && c.gender !== 'female') { ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(0, -150); ctx.quadraticCurveTo(-12, -156, -17, -148); ctx.quadraticCurveTo(-8, -146, 0, -146); ctx.quadraticCurveTo(8, -146, 17, -148); ctx.quadraticCurveTo(12, -156, 0, -150); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.stroke(); }
    const my = -138; ctx.lineWidth = 2.8; ctx.strokeStyle = OUT; ctx.lineCap = 'round';
    const dark = '#6e1b28';
    if (speaking && amp > 0.06) {
      const ry = 2 + 10 * Math.min(1, amp * 1.2), rx = 6 + 4 * amp; ctx.beginPath(); ctx.ellipse(0, my + ry * .3, rx, ry, 0, 0, 7); ctx.fillStyle = dark; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8646b'; ctx.beginPath(); ctx.ellipse(0, my + ry * 1.1, rx * .55, ry * .4, 0, 0, 7); ctx.fill();
    } else if (expr === 'happy' || expr === 'love' || expr === 'shy') { ctx.beginPath(); ctx.moveTo(-10, my - 2); ctx.quadraticCurveTo(0, my + (expr === 'shy' ? 6 : 10), 10, my - 2); ctx.stroke(); }
    else if (expr === 'laugh') { ctx.beginPath(); ctx.moveTo(-12, my - 3); ctx.quadraticCurveTo(0, my + 18 + Math.sin(t * 12) * 2, 12, my - 3); ctx.closePath(); ctx.fillStyle = dark; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(-9, my - 2, 18, 3); }
    else if (expr === 'sad') { ctx.beginPath(); ctx.moveTo(-8, my + 4); ctx.quadraticCurveTo(0, my - 4, 8, my + 4); ctx.stroke(); }
    else if (expr === 'cry') { ctx.beginPath(); ctx.moveTo(-9, my + 5); ctx.quadraticCurveTo(0, my - 5 + Math.sin(t * 14) * 1.5, 9, my + 5); ctx.stroke(); }
    else if (expr === 'angry') { ctx.beginPath(); ctx.moveTo(-9, my + 2); ctx.lineTo(-3, my); ctx.lineTo(3, my + 2); ctx.lineTo(9, my); ctx.stroke(); }
    else if (expr === 'evil') { ctx.beginPath(); ctx.moveTo(-13, my - 2); ctx.quadraticCurveTo(0, my + 11, 13, my - 2); ctx.closePath(); ctx.fillStyle = dark; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(-9, my - 1, 18, 2.6); }
    else if (expr === 'surprised') { ctx.beginPath(); ctx.ellipse(0, my + 3, 5, 7, 0, 0, 7); ctx.fillStyle = dark; ctx.fill(); ctx.stroke(); }
    else if (expr === 'scared' || expr === 'worried') { ctx.beginPath(); ctx.moveTo(-9, my + 2); for (let i = 1; i <= 6; i++) ctx.lineTo(-9 + i * 3, my + 2 + (i % 2 ? -3 : 2)); ctx.stroke(); }
    else if (expr === 'thinking') { ctx.beginPath(); ctx.moveTo(-3, my + 1); ctx.quadraticCurveTo(5, my - 2, 11, my - 4); ctx.stroke(); }
    else if (expr === 'smug') { ctx.beginPath(); ctx.moveTo(-8, my + 1); ctx.quadraticCurveTo(2, my + 5, 11, my - 4); ctx.stroke(); }
    else if (expr === 'sleepy') { ctx.beginPath(); ctx.ellipse(0, my + 3, 4, 3 + Math.abs(Math.sin(t * 1.5)) * 4, 0, 0, 7); ctx.fillStyle = dark; ctx.fill(); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(-7, my); ctx.quadraticCurveTo(0, my + 3, 7, my); ctx.stroke(); }
    if (gray) { ctx.strokeStyle = 'rgba(42,24,16,.35)'; ctx.lineWidth = 1.5; [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(s * 22, -172); ctx.quadraticCurveTo(s * 25, -168, s * 22, -164); ctx.stroke(); }); }
  }

  function drawActor(ctx, c, a, t, amp, speaking) {
    const sp = c.species && SPECIES_FUR[c.species] ? c.species : '';
    const skin = sp ? (/^#/.test(c.fur || '') ? c.fur : SPECIES_FUR[sp]) : (SKIN[c.skin] || (/^#[0-9a-f]{6}$/i.test(c.skin || '') ? c.skin : SKIN.tan));
    const out = c.outfit || '#3f7f9a', acc = c.accent || '#f2c14e', child = c.age === 'child';
    const hair = c.age === 'old' ? '#e9e9e9' : (/^#/.test(c.hairColor || '') ? c.hairColor : '#2a1a12');
    const bw = { thin: 0.84, normal: 1, fat: 1.55 }[c.build] || 1, pose = POSE[a.pose] || POSE.idle;
    const sit = a.pose === 'sit', walking = !!pose.swing, sw8 = Math.sin(t * (pose.swing > 1 ? 11 : 7));
    const bob = Math.sin(t * 2.4 + (a.seed || 0)) * 1.8 + (walking ? Math.abs(sw8) * -5 * (pose.swing > 1 ? 1.5 : 1) : 0);
    ctx.save(); ctx.translate(a.x, a.y + (sit ? -34 : 0)); const S0 = (a.scale || 1) * (child ? 0.7 : 1); ctx.scale((a.facing === 'left' ? -1 : 1) * S0, S0);
    ctx.globalAlpha *= 0.25; ell(ctx, 0, sit ? 36 : 2, 46 * bw, 8, '#000', 0); ctx.globalAlpha /= 0.25;
    ctx.translate(0, bob);
    const st = walking ? sw8 * 9 : 0; if (!sit) { ell(ctx, -17 + st, -3, 14, 7, '#3a2a20', 3); ell(ctx, 17 - st, -3, 14, 7, '#3a2a20', 3); }
    drawTail(ctx, sp, skin);
    const lean = (pose.lean || 0); if (lean) { ctx.translate(0, -60); ctx.rotate(lean); ctx.translate(0, 60); }
    const sw = 34 * bw, hw = 46 * bw, bel = (bw > 1.2 ? 56 : 44) * bw;
    ctx.beginPath(); ctx.moveTo(-sw, -118); ctx.quadraticCurveTo(0, -134, sw, -118); ctx.bezierCurveTo(sw + 6, -96, bel, -62, hw, -6 + (walking ? sw8 * 2 : 0)); ctx.lineTo(-hw, -6); ctx.bezierCurveTo(-bel, -62, -sw - 6, -96, -sw, -118); ctx.closePath(); fillStroke(ctx, out, 3.5);
    ctx.beginPath(); ctx.moveTo(-sw * .55, -122); ctx.lineTo(0, -98); ctx.lineTo(sw * .55, -122); ctx.strokeStyle = shade(out, -0.35); ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -98); ctx.lineTo(0, -8); ctx.strokeStyle = 'rgba(42,24,16,.25)'; ctx.lineWidth = 2; ctx.stroke();
    const by = bw > 1.2 ? -70 : -80; ctx.beginPath(); ctx.moveTo(-sw - 4 * bw, by); ctx.quadraticCurveTo(0, by + 8, sw + 4 * bw, by); ctx.lineWidth = 7; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = acc; ctx.stroke();
    if (c.garb === 'burnous') { const cl = c.cloak || '#f1ece0'; [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(s * (sw + 4), -122); ctx.quadraticCurveTo(s * (sw + 16), -70, s * (hw + 14), -2); ctx.lineTo(s * 8, -2); ctx.quadraticCurveTo(s * 4, -70, s * 8, -120); ctx.closePath(); fillStroke(ctx, cl, 3.5); ctx.beginPath(); ctx.moveTo(s * 8, -118); ctx.lineTo(s * 8, -4); ctx.strokeStyle = acc; ctx.lineWidth = 4; ctx.stroke(); }); }
    else if (c.garb === 'vest') { const vc = c.cloak || '#2b2b4a'; [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(s * (sw - 2), -122); ctx.lineTo(s * (sw + 2), -62); ctx.lineTo(s * 8, -58); ctx.lineTo(s * 4, -120); ctx.closePath(); fillStroke(ctx, vc, 3); ctx.beginPath(); ctx.moveTo(s * 5, -118); ctx.lineTo(s * 9, -60); ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.5; ctx.stroke(); for (let i = 0; i < 3; i++) ell(ctx, s * 18, -108 + i * 15, 2, 2, '#f2c14e', 0); }); }
    const sh = [[-(sw - 3), -112], [(sw - 3), -112]], sleeve = out, sway = Math.sin(t * 2 + 1) * 2;
    const R = pose.R.map(p => [p[0], p[1]]);
    let L = pose.L === 'mirror' ? pose.R.map(p => [-p[0], p[1]]) : pose.L === 'idle' ? POSE.idle.R.map(p => [-p[0], p[1] + sway]) : pose.L;
    const w = pose.wave && speaking ? Math.sin(t * 6) * 7 * Math.min(1, amp * 2 + .2) : 0;
    if (pose.wave) { R[1][1] += w; R[0][1] += w * .4; if (a.pose === 'shrug') { L[1][1] += w; } }
    if (pose.hello) { const s = Math.sin(t * 8); R[1][0] += s * 12; R[0][0] += s * 3; }
    if (walking) { const s = sw8 * pose.swing; R[1][0] += s * 14; R[0][0] += s * 6; L[1][0] -= s * 14; L[0][0] -= s * 6; }
    if (pose.clap) { const d = Math.abs(Math.sin(t * 9)) * 9; R[1][0] -= d * .3 + 2; L[1][0] += d * .3 + 2; R[1][0] += d * .0; }
    const handCol = skin;
    const arm = (s, e, h, fingerMode, fist) => {
      limb(ctx, s, e, 17, sleeve); limb(ctx, e, h, 15, sleeve);
      ell(ctx, h[0], h[1], fist ? 11 : 9, fist ? 11 : 9, handCol, 2.8);
      if (fingerMode === 'fwd') limb(ctx, [h[0], h[1]], [h[0] + 18, h[1] - 6], 6.5, handCol);
      if (fingerMode === 'up') limb(ctx, [h[0], h[1]], [h[0], h[1] - 20], 6.5, handCol);
    };
    arm(sh[0], L[0], L[1], null, false); arm(sh[1], R[0], R[1], pose.finger ? 'fwd' : pose.fingerUp ? 'up' : null, pose.fist);
    if (a.item && ITEMS[a.item]) ITEMS[a.item](ctx, R[1][0], R[1][1], t);
    // الرأس (الأطفال: رأس أكبر)
    ctx.save(); if (child) { ctx.translate(0, -134); ctx.scale(1.3, 1.3); ctx.translate(0, 134); }
    rect(ctx, -9, -134, 18, 18, shade(skin, -0.08), 2.5, 3);
    ctx.translate(0, pose.headDown ? 8 : 0);
    ctx.rotate(Math.sin(t * 1.3 + (a.seed || 0)) * 0.025 + (a.expr === 'thinking' ? 0.07 : 0) + (a.expr === 'sad' || a.expr === 'cry' ? -0.03 : 0) + (pose.headDown ? 0.18 : 0));
    drawHeadwear(ctx, { ...c, species: sp }, hair, true);
    drawFace(ctx, { ...c, species: sp }, a.expr || 'neutral', t, amp, speaking, 1, skin, hair);
    drawHeadwear(ctx, { ...c, species: sp }, hair, false);
    ctx.restore();
    ctx.restore();
  }


  /* ===== خلفيات وأدوات جزائرية ===== */
  Object.assign(BG, {
    casbah(ctx, t, tod) {
      sky(ctx, tod, 360); if (tod === 'night') stars(ctx, t); sunmoon(ctx, tod, 290, 110);
      ctx.fillStyle = tod === 'night' ? '#16315e' : '#3a8fc4'; ctx.fillRect(-120, 290, WW + 240, 70);
      const hs = [[-70, 215, 96], [16, 255, 74], [84, 200, 104], [176, 245, 80], [250, 205, 96], [334, 250, 80]];
      hs.forEach(([x, y, w], i) => {
        rect(ctx, x, y, w, 520 - y, i % 2 ? '#ece5d4' : '#f8f4ea', 3, 2); rect(ctx, x - 4, y - 6, w + 8, 8, '#d9d0bb', 2.5, 2);
        for (let r = 0; r < 4; r++) for (let c = 0; c < Math.floor(w / 34); c++) if (hash(i * 9 + r * 3 + c) > 0.3) rect(ctx, x + 12 + c * 30, y + 20 + r * 52, 15, 22, '#2b6fb3', 2.2, 7);
      });
      ctx.fillStyle = '#d5c6a6'; ctx.fillRect(-120, 520, WW + 240, 200);
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-120, 530 + i * 24); ctx.lineTo(480, 530 + i * 24); ctx.strokeStyle = 'rgba(80,50,20,.28)'; ctx.lineWidth = 2; ctx.stroke(); }
      [[-30, 1], [300, -1]].forEach(([x, s]) => { ctx.beginPath(); ctx.moveTo(x, 520); ctx.lineTo(x, 330); ctx.arc(x + 45 * s, 330, 45, s > 0 ? Math.PI : 0, s > 0 ? 0 : Math.PI, s < 0); ctx.lineTo(x + 90 * s, 520); ctx.closePath(); fillStroke(ctx, '#2b6fb3', 3.5); rect(ctx, x + (s > 0 ? 20 : -70), 400, 50, 120, '#1d5a96', 2.5, 4); ell(ctx, x + (s > 0 ? 58 : -58), 462, 4, 4, '#f2c14e', 1.5); });
      ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(10, 250); ctx.quadraticCurveTo(180, 285, 350, 240); ctx.stroke();
      ['#c8453a', '#f0d27c', '#3f7f9a', '#fff'].forEach((c, i) => { const x = 60 + i * 70; rect(ctx, x, 262 + Math.sin(x * 0.02) * 6, 18, 30 + Math.sin(t * 2 + i) * 2, c, 2, 2); });
    },
    courtyard(ctx, t, tod) {
      sky(ctx, tod, 70); ctx.fillStyle = '#f3ead4'; ctx.fillRect(-120, 40, WW + 240, 480);
      for (let i = 0; i < 3; i++) { const x = 10 + i * 115; ctx.beginPath(); ctx.moveTo(x, 470); ctx.lineTo(x, 220); ctx.arc(x + 52, 220, 52, Math.PI, 0); ctx.lineTo(x + 104, 470); ctx.closePath(); fillStroke(ctx, '#d6c398', 3); rect(ctx, x - 8, 200, 14, 280, '#efe3c6', 2.5, 3); }
      for (let x = -120; x < 480; x += 20) for (let r = 0; r < 3; r++) { rect(ctx, x, 440 + r * 20, 20, 20, (x / 20 + r) % 2 ? '#1f5f9a' : '#f4efe2', 1.5, 0); ell(ctx, x + 10, 450 + r * 20, 4, 4, (x / 20 + r) % 2 ? '#f4efe2' : '#2e8b57', 0); }
      for (let r = 0; r < 6; r++) for (let c = -7; c < 16; c++) { ctx.fillStyle = (r + c) % 2 ? '#d9b88a' : '#c99a63'; ctx.beginPath(); ctx.moveTo(c * 40 + r * 6, 500 + r * 24); ctx.lineTo(c * 40 + 40 + r * 6, 500 + r * 24); ctx.lineTo(c * 40 + 40 + r * 9, 524 + r * 24); ctx.lineTo(c * 40 + r * 9, 524 + r * 24); ctx.closePath(); ctx.fill(); }
      ell(ctx, 180, 505, 60, 14, '#9ab7c8', 3); rect(ctx, 174, 440, 12, 66, '#d6d0c0', 2.5, 3);
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(180, 440); ctx.quadraticCurveTo(180 + (i - 2.5) * 16, 400 + Math.sin(t * 3 + i) * 3, 180 + (i - 2.5) * 22, 500); ctx.strokeStyle = 'rgba(150,210,255,.85)'; ctx.lineWidth = 2.5; ctx.stroke(); }
    },
    court(ctx, t, tod) {
      ctx.fillStyle = '#e7d6b0'; ctx.fillRect(-120, -60, WW + 240, 580);
      for (let x = -120; x < 480; x += 30) { rect(ctx, x, 400, 30, 120, ((x / 30) % 2) ? '#2f6f5f' : '#2a5d86', 1.5, 0); ell(ctx, x + 15, 460, 6, 6, '#f2c14e', 0); }
      for (let i = 0; i < 3; i++) { const x = 20 + i * 110; ctx.beginPath(); ctx.moveTo(x, 400); ctx.lineTo(x, 190); ctx.arc(x + 50, 190, 50, Math.PI, 0); ctx.lineTo(x + 100, 400); ctx.closePath(); fillStroke(ctx, i === 1 ? '#7a2a30' : '#cdb98a', 3.5); }
      ctx.fillStyle = '#8f2c33'; ctx.fillRect(-120, 520, WW + 240, 200); ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 6; ctx.strokeRect(-100, 540, WW + 200, 120);
      rect(ctx, 110, 330, 140, 80, '#c8453a', 3.5, 10); rect(ctx, 120, 310, 120, 30, '#e0a82a', 3, 8);
      [70, 290].forEach((x, i) => { ctx.beginPath(); ctx.moveTo(x, -60); ctx.lineTo(x, 90); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke(); const g = ctx.createRadialGradient(x, 108, 2, x, 108, 40 + Math.sin(t * 3 + i) * 2); g.addColorStop(0, 'rgba(255,230,140,.8)'); g.addColorStop(1, 'rgba(255,230,140,0)'); ctx.fillStyle = g; ctx.fillRect(x - 50, 60, 100, 100); ell(ctx, x, 104, 11, 15, '#e0a82a', 2.5); });
    },
  });
  Object.assign(PROPS, {
    couscous(ctx, x, y) { ell(ctx, x, y - 8, 46, 12, '#c98d58', 3); ctx.beginPath(); ctx.moveTo(x - 36, y - 14); ctx.quadraticCurveTo(x, y - 62, x + 36, y - 14); ctx.closePath(); fillStroke(ctx, '#f2d98a', 3); for (let i = 0; i < 14; i++) ell(ctx, x - 24 + hash(i) * 48, y - 18 - hash(i + 5) * 22, 2, 2, '#d9b45a', 0); ell(ctx, x - 14, y - 36, 8, 7, '#e8803a', 2); ell(ctx, x + 12, y - 30, 7, 6, '#8fcf4a', 2); },
    tajine(ctx, x, y) { ell(ctx, x, y - 6, 44, 9, '#d97a3a', 3); ctx.beginPath(); ctx.moveTo(x - 34, y - 10); ctx.lineTo(x - 5, y - 62); ctx.lineTo(x + 5, y - 62); ctx.lineTo(x + 34, y - 10); ctx.closePath(); fillStroke(ctx, '#b8582b', 3); ell(ctx, x, y - 66, 7, 7, '#7a3a1a', 2.5); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + (i - 1) * 8, y - 74); ctx.quadraticCurveTo(x + (i - 1) * 8 + Math.sin(CT * 3 + i) * 7, y - 92, x + (i - 1) * 8, y - 108 - (CT * 20 + i * 9) % 12); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; ctx.stroke(); } },
    sheep(ctx, x, y) { [-16, 12].forEach(dx => rect(ctx, x + dx, y - 22, 6, 22, '#3a2a20', 2, 2)); [[-22, -40, 22], [0, -48, 26], [22, -40, 22], [-8, -34, 24], [14, -32, 22]].forEach(([dx, dy, r]) => ell(ctx, x + dx, y + dy, r, r * 0.85, '#f6f1e6', 2.5)); ell(ctx, x - 40, y - 46, 12, 14, '#3a2a20', 2.5); ell(ctx, x - 43, y - 49, 2, 2, '#fff', 0); ell(ctx, x - 30, y - 56, 6, 4, '#3a2a20', 2); },
    donkey(ctx, x, y) { [-26, -14, 18, 30].forEach(dx => rect(ctx, x + dx, y - 40, 7, 40, '#7a6e66', 2.5, 2)); ell(ctx, x, y - 62, 44, 24, '#9a8f86', 3); ctx.beginPath(); ctx.moveTo(x - 32, y - 70); ctx.lineTo(x - 56, y - 104); ctx.lineTo(x - 36, y - 108); ctx.lineTo(x - 18, y - 76); ctx.closePath(); fillStroke(ctx, '#9a8f86', 3); ell(ctx, x - 62, y - 106, 16, 12, '#9a8f86', 3, -0.4); ell(ctx, x - 72, y - 102, 6, 5, '#e8d9c8', 2); poly(ctx, [[-66, -116], [-60, -144], [-52, -116]].map(([a, b]) => [x + a, y + b]), '#9a8f86', 2.5); poly(ctx, [[-50, -118], [-40, -146], [-36, -116]].map(([a, b]) => [x + a, y + b]), '#9a8f86', 2.5); ell(ctx, x - 60, y - 108, 2.4, 2.4, '#2a1810', 0); ctx.beginPath(); ctx.moveTo(x + 42, y - 68); ctx.quadraticCurveTo(x + 62, y - 56 + Math.sin(CT * 3) * 4, x + 56, y - 34); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke(); },
    bendir(ctx, x, y) { ell(ctx, x, y - 34, 34, 34, '#8a5a2b', 3.5); ell(ctx, x, y - 34, 28, 28, '#efdcb0', 2.5); for (let i = 0; i < 8; i++) { const a = i * 0.785; ell(ctx, x + Math.cos(a) * 32, y - 34 + Math.sin(a) * 32, 3, 3, '#f2c14e', 1.5); } ctx.beginPath(); ctx.moveTo(x - 20, y - 20); ctx.quadraticCurveTo(x, y - 44, x + 20, y - 48); ctx.strokeStyle = 'rgba(100,60,20,.5)'; ctx.lineWidth = 3; ctx.stroke(); },
    fountain(ctx, x, y) { ell(ctx, x, y - 6, 54, 13, '#b8c7d1', 3); rect(ctx, x - 8, y - 70, 16, 66, '#d6d0c0', 3, 4); ell(ctx, x, y - 72, 24, 7, '#b8c7d1', 3); for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x, y - 78); ctx.quadraticCurveTo(x + (i - 2) * 14, y - 104 + Math.sin(CT * 4 + i) * 3, x + (i - 2) * 22, y - 14); ctx.strokeStyle = 'rgba(150,210,255,.9)'; ctx.lineWidth = 2.5; ctx.stroke(); } },
    sack(ctx, x, y) { ctx.beginPath(); ctx.moveTo(x - 10, y - 50); ctx.quadraticCurveTo(x - 38, y - 24, x - 30, y); ctx.lineTo(x + 30, y); ctx.quadraticCurveTo(x + 38, y - 24, x + 10, y - 50); ctx.closePath(); fillStroke(ctx, '#d9c9a0', 3.5); ctx.beginPath(); ctx.moveTo(x - 14, y - 44); ctx.lineTo(x + 14, y - 44); ctx.strokeStyle = '#7a4a28'; ctx.lineWidth = 4; ctx.stroke(); ell(ctx, x, y - 24, 8, 3, 'rgba(120,90,40,.4)', 0); },
  });

  /* ================= مسرح القراقوز ================= */
  const LEDGE = 545, WIN_T = 76, PUP_S = 1.4, HIP = 70;
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const HITF = t => Math.max(0, Math.sin(t * 6.5));
  const ACTS = ['none', 'hit', 'jump', 'hop', 'shake', 'spin', 'fall', 'peek'];

  const itemFn = (ctx, name, x, y) => { if (ITEMS[name]) ITEMS[name](ctx, x, y); };
  let WU = WW; const xw = x => WU <= WW + 1 ? 40 + x * 280 : WU / 2 + (x - 0.5) * 620;
  function resolveActors(shot) {
    return (shot.actors || []).map((a, i) => ({ ...a, x: xw(Math.min(1, Math.max(0, a.x ?? 0.5))), y: 0, seed: i * 1.7, facing: a.facing || (a.x > 0.5 ? 'left' : 'right') }));
  }

  function puppetState(a, t, T, amp, speaking, all, shot) {
    let dx = 0, dy = 0, rot = Math.sin(T * 1.6 + a.seed) * 0.03, sx = 1, ry = 0;
    if (speaking) { dy -= Math.abs(Math.sin(T * 9)) * amp * 9; rot += Math.sin(T * 6.5) * 0.05 * amp; }
    const t0 = shot._first ? 1.0 : 0;
    if (shot._enter && shot._enter.includes(a.id)) ry += (1 - ease(clamp01((t - t0 - 0.05 - a.seed * 0.08) / 0.5))) * 300;
    switch (a.act) {
      case 'hit': { const d = (all.find(o => o.id === a.target)?.x ?? a.x + 1) >= a.x ? 1 : -1, h = HITF(t); rot += d * (-0.1 + 0.55 * h); dx += d * 30 * h; break; }
      case 'jump': dy -= 80 * Math.abs(Math.sin(t * 5.5)); break;
      case 'hop': dy -= 22 * Math.abs(Math.sin(t * 8)); break;
      case 'shake': dx += Math.sin(T * 55) * 3.5; rot += Math.sin(T * 47) * 0.03; break;
      case 'spin': sx = Math.cos(t * 9); break;
      case 'fall': ry += 320 * Math.pow(Math.sin(clamp01(t / 1.7) * Math.PI), 0.5); break;
      case 'peek': ry += (1 - ease(clamp01((t - t0) / 1.8))) * 210; break;
    }
    all.forEach(o => { if (o.act === 'hit' && o.target === a.id) { const d = o.x < a.x ? 1 : -1, h = HITF(t + 0.14); rot += d * 0.22 * h; dx += d * 16 * h; } });
    return { dx, dy, rot, sx, ry };
  }

  function puppetCam(shot, actors, t) {
    const type = shot.shot || 'medium', p = clamp01(t / Math.max(0.1, shot._dur || 3)), e = ease(p);
    const target = actors.find(a => a.id === shot.speaker) || actors[0];
    const L = WU > WW + 1; let z = (type === 'wide' ? 1.0 : type === 'close' ? 1.45 : 1.1) * (L ? 1.35 : 1), fx = WU / 2;
    if (actors.length) { const cx = actors.reduce((s, a) => s + a.x, 0) / actors.length; fx = type === 'close' ? target.x : type === 'medium' ? (actors.length > 1 ? cx : target.x) : WU / 2 + (cx - WU / 2) * 0.3; }
    let dx = 0;
    switch (shot.camera) {
      case 'zoomOut': z *= 1.12 - 0.12 * e; break;
      case 'panLeft': z *= 1.08; dx = (1 - 2 * e) * 22; break;
      case 'panRight': z *= 1.08; dx = (-1 + 2 * e) * 22; break;
      case 'shake': z *= 1.05; dx = Math.sin(t * 41) * 2.5 + Math.sin(t * 23) * 1.5; break;
      default: z *= 1 + 0.1 * e;
    }
    fx += dx; fx = Math.min(WU - WU / 2 / z, Math.max(WU / 2 / z, fx));
    return { z, fx };
  }

  function curtains(ctx, open) {
    const g0 = WU > WW + 1 ? 80 : 46, w = g0 + (WU / 2 + 8 - g0) * (1 - open);
    [0, 1].forEach(side => {
      ctx.save(); if (side) { ctx.translate(WU, 0); ctx.scale(-1, 1); }
      const n = Math.max(3, Math.round(w / 16)), gr = ctx.createLinearGradient(0, 0, w, 0);
      for (let i = 0; i <= n * 2; i++) gr.addColorStop(i / (n * 2), i % 2 ? '#c42a35' : '#7a1219');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, LEDGE); ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w, LEDGE); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 2; ctx.stroke();
      if (open > 0.5) { ctx.fillStyle = '#e0b04a'; ctx.fillRect(0, 330, w, 7); ell(ctx, w - 4, 334, 6, 6, '#e0b04a', 2); ctx.beginPath(); ctx.moveTo(w - 4, 338); ctx.lineTo(w - 4, 366); ctx.strokeStyle = '#e0b04a'; ctx.lineWidth = 4; ctx.stroke(); }
      ctx.restore();
    });
  }

  function frame(ctx) {
    // أعمدة خشبية
    [0, WU - 9].forEach(x => { const g = ctx.createLinearGradient(x, 0, x + 9, 0); g.addColorStop(0, '#3a2010'); g.addColorStop(0.5, '#7a4a24'); g.addColorStop(1, '#3a2010'); ctx.fillStyle = g; ctx.fillRect(x, 0, 9, LEDGE); });
    // قماش علوي مزخرف
    ctx.fillStyle = '#8e1620'; ctx.fillRect(0, 12, WU, 44);
    for (let x = 0; x < WU; x += 40) { ctx.beginPath(); ctx.arc(x + 20, 56, 20, 0, Math.PI); ctx.closePath(); fillStroke(ctx, '#a51d28', 2.5); ell(ctx, x + 20, 70, 3, 3, '#e0b04a', 1.5); }
    ctx.fillStyle = '#e0b04a'; ctx.fillRect(0, 44, WU, 5);
    const bg = ctx.createLinearGradient(0, 0, 0, 14); bg.addColorStop(0, '#5a3418'); bg.addColorStop(1, '#2e1a0c'); ctx.fillStyle = bg; ctx.fillRect(0, 0, WU, 14);
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(WU, 14); ctx.strokeStyle = '#e0b04a'; ctx.lineWidth = 2; ctx.stroke();
    // الكاونتر الخشبي
    const cg = ctx.createLinearGradient(0, LEDGE, 0, WH); cg.addColorStop(0, '#9a5e2e'); cg.addColorStop(0.08, '#7a4620'); cg.addColorStop(1, '#4a2a12'); ctx.fillStyle = cg; ctx.fillRect(0, LEDGE, WU, WH - LEDGE);
    ctx.fillStyle = '#c98a4a'; ctx.fillRect(0, LEDGE, WU, 6); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, LEDGE + 6, WU, 3);
    const cols = ['#1f5f9a', '#2e8b57', '#d9a02b', '#c8453a'];
    for (let i = 0; i < Math.ceil(WU / 18); i++) { const x = i * 18; rect(ctx, x, LEDGE + 12, 18, 18, '#f4efe2', 1.2, 0); ctx.save(); ctx.translate(x + 9, LEDGE + 21); ctx.rotate(Math.PI / 4); ctx.fillStyle = cols[i % 4]; ctx.fillRect(-5, -5, 10, 10); ctx.rotate(Math.PI / 4); ctx.fillStyle = cols[(i + 1) % 4]; ctx.fillRect(-4, -4, 8, 8); ctx.restore(); }
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.5; for (let y = LEDGE + 44; y < WH; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WU, y); ctx.stroke(); }
  }

  function stars5(ctx, x, y, r, rot) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = '#ffd400'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.stroke(); }

  // الخلفية: في الأفقي تُكرَّر بالمرآة لتغطي العرض دون فواصل
  function drawBG(ctx, fn, T, tod) {
    if (WU <= WW + 1) { fn(ctx, T, tod); return; }
    const ox = (WU - WW) / 2, n = Math.ceil(ox / WW);
    for (let i = -n; i <= n; i++) {
      const x0 = ox + i * WW; if (x0 + WW < 0 || x0 > WU) continue;
      ctx.save(); ctx.beginPath(); ctx.rect(x0 - (i === -n ? 400 : 0), -400, WW + (i === -n ? 400 : 0) + (i === n ? 400 : 0), 1600); ctx.clip();
      if (Math.abs(i) % 2) { ctx.translate(x0 + WW, 0); ctx.scale(-1, 1); } else ctx.translate(x0, 0);
      fn(ctx, T, tod); ctx.restore();
    }
  }
  // t: زمن محلي، amp: شدة الصوت 0..1
  function draw(ctx, W, H, shot, t, o) {
    const T = o.globalT || t; CT = T; const k = H / WH; WU = W / k; const actors = resolveActors(shot), chars = shot._chars || {}, amp = o.amp || 0, dur = shot._dur || 3;
    const cam = puppetCam(shot, actors, t);
    ctx.save(); ctx.fillStyle = '#1a0f08'; ctx.fillRect(0, 0, W, H);
    // النافذة (داخل الإطار)
    ctx.save(); ctx.beginPath(); ctx.rect(0, WIN_T * k, W, (LEDGE - WIN_T) * k); ctx.clip();
    ctx.save(); ctx.translate(W / 2, LEDGE * k); ctx.scale(cam.z * k, cam.z * k); ctx.translate(-cam.fx, -LEDGE);
    const tod = shot.time || 'day';
    drawBG(ctx, BG[shot.bg] || BG.casbah, T, tod);
    if (tod === 'night') { ctx.fillStyle = 'rgba(10,22,60,.42)'; ctx.fillRect(-400, -200, WU + 800, WH + 300); }
    else if (tod === 'dusk') { ctx.fillStyle = 'rgba(240,120,60,.14)'; ctx.fillRect(-400, -200, WU + 800, WH + 300); }
    (shot.props || []).forEach(p => { if (!PROPS[p.type]) return; const px = xw(p.x ?? 0.5), py = p.y || GROUND; if (p.facing === 'left') { ctx.save(); ctx.translate(px, 0); ctx.scale(-1, 1); PROPS[p.type](ctx, 0, py); ctx.restore(); } else PROPS[p.type](ctx, px, py); });
    actors.forEach(a => {
      const c = chars[a.id] || {}, st = puppetState(a, t, T, amp, shot.speaker === a.id, actors, shot), cf = c.age === 'child' ? 0.7 : 1, s = PUP_S * (a.scale || 1);
      ctx.save(); ctx.translate(a.x + st.dx, LEDGE + HIP * s * cf + st.dy + st.ry); ctx.rotate(st.rot); ctx.scale(s * st.sx, s);
      const aa = { ...a, x: 0, y: 0, pose: a.pose === 'sit' ? 'idle' : a.pose, scale: 1 };
      if (!(typeof Rig !== 'undefined' && Rig.has(c.role) && Rig.draw(ctx, c, aa, POSE, T, amp, shot.speaker === a.id, itemFn))) drawActor(ctx, c, aa, T, amp, shot.speaker === a.id);
      ctx.restore();
      if (a.act === 'hit' || actors.some(b => b.act === 'hit' && b.target === a.id)) {
        const victim = actors.find(b => b.act === 'hit' && b.target === a.id);
        if (victim) { const h = HITF(t + 0.14); if (h > 0.15) for (let i = 0; i < 3; i++) stars5(ctx, a.x + Math.cos(T * 8 + i * 2.1) * 34, LEDGE - 175 * cf * (s / PUP_S) - 20 + Math.sin(T * 8 + i * 2.1) * 12, 7 + 5 * h, T * 4 + i); }
      }
    });
    ctx.restore();
    if (shot.weather && shot.weather !== 'none') weather(ctx, W, H, shot.weather, T);
    // إضاءة المسرح: ضوء أمامي دافئ + تعتيم الأطراف
    ctx.save(); ctx.scale(k, k);
    const fl = ctx.createLinearGradient(0, LEDGE, 0, LEDGE - 170); fl.addColorStop(0, 'rgba(255,190,100,.32)'); fl.addColorStop(1, 'rgba(255,190,100,0)'); ctx.fillStyle = fl; ctx.fillRect(0, LEDGE - 170, WU, 170);
    const vg = ctx.createRadialGradient(WU / 2, 330, 130, WU / 2, 330, Math.max(340, WU * 0.55)); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.38)'); ctx.fillStyle = vg; ctx.fillRect(0, WIN_T, WU, LEDGE - WIN_T);
    ctx.restore();
    ctx.restore();
    // الإطار والستارة
    let open = 1; if (shot._first) open = ease(clamp01((t - 0.15) / 1.0)); if (shot._last) open = Math.min(open, ease(clamp01((dur - t) / 0.9)));
    ctx.save(); ctx.scale(k, k); curtains(ctx, open); frame(ctx); ctx.restore();
    ctx.restore();
  }

  return { draw, _POSE: POSE, itemFn, BG: Object.keys(BG).filter(k => !k.startsWith('_')), PROPS: Object.keys(PROPS), POSE_NAMES, EXPR_NAMES, SKIN, TIMES, HEADS, SPECIES, ITEMS: Object.keys(ITEMS), WEATHER, ACTS, GARBS: ['none', 'burnous', 'vest'] };
})();
