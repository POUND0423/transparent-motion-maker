// 手繪箭頭、圖示箭頭、指示標記、漫畫線
{
  const spring = (n, x0, x1, r, sq = 1) => u => [lerp(x0, x1, u) - Math.sin(u * n * TAU) * r * sq, 40 - Math.cos(u * n * TAU) * r + r * .4];
  const fade = u => Math.sin(Math.PI * u);
  const loopy = u => { const k = Math.exp(-(((u - .5) * 5) ** 2)); return [lerp(-440, 440, u) - Math.sin((u - .5) * TAU * 1.6) * 190 * k, 60 - 130 * Math.sin(u * Math.PI * 1.15) - Math.cos((u - .5) * TAU * 1.6) * -150 * k]; };
  const LINES = [
    ['arc', '弧形上揚', ['M-390 380C-350 60 -110 -230 340 -330']],
    ['straight', '手繪直線', ['M-420 25C-150 -12 150 14 420 0']],
    ['wave', '波浪', ['M-450 40C-380 -160 -250 -150 -170 10S30 150 110 0S300 -120 430 10']],
    ['loop', '繞一圈', ['M-430 260C-420 -60 -150 -130 -40 40C40 180 -120 250 -170 120C-230 -60 60 -250 420 -200']],
    ['curl', '上繞圈', ['M-60 440C-300 320 -330 60 -160 -40C10 -130 200 -40 130 80C60 190 -110 90 -70 -90C-40 -230 90 -330 290 -390']],
    ['twist', '捲捲尾巴', [loopy]],
    ['uturn', '迴轉', ['M-240 390C-340 -60 -180 -390 20 -380C230 -370 270 -60 240 300']],
    ['round', '圓弧回頭', ['M-150 330C-480 200 -420 -330 0 -350C420 -350 470 160 180 300']],
    ['orbit', '環繞', ['M-170 -230C-520 -190 -500 250 0 260C500 250 500 -230 60 -250']],
    ['zig', '閃電上衝', ['M-430 330L-190 30L-150 200L80 -90L125 70L410 -320']],
    ['turnr', '直角右轉', ['M-280 420C-300 200 -295 -60 -300 -250C-120 -262 160 -262 390 -255']],
    ['turnd', '直角下轉', ['M-390 -280C-200 -292 -20 -290 160 -300C165 -80 160 140 170 340']],
    ['ess', 'S 形', ['M-360 -330C100 -440 260 -160 -30 -20C-320 110 -200 380 380 290']],
    ['spring', '彈簧', [u => u < .82 ? [lerp(-420, 180, u / .82) - Math.sin(u / .82 * 3 * TAU) * 130, 20 - Math.cos(u / .82 * 3 * TAU) * 170 + 40] : [lerp(180, 440, (u - .82) / .18), lerp(-110, -150, (u - .82) / .18)]]],
    ['cycle', '雙向循環', ['M-400 -60C-330 -420 280 -430 390 -70', 'M400 60C330 420 -280 430 -390 70']],
    ['fork', '一分三', ['M-430 10C-280 -5 -140 5 20 0', 'M20 0C140 -40 260 -170 390 -230', 'M20 0C160 5 280 0 430 0', 'M20 0C140 40 260 170 390 230'], [0, 1, 1, 1], 1],
    ['focus4', '四方集中', ['M-420 -400C-300 -290 -220 -210 -130 -120', 'M420 -400C300 -290 220 -210 130 -120', 'M-420 400C-300 290 -220 210 -130 120', 'M420 400C300 290 220 210 130 120']],
    ['feather', '箭羽', ['M-430 0C-150 -8 200 8 420 0', 'M-430 -80L-340 0L-430 80', 'M-360 -80L-270 0L-360 80', 'M-290 -80L-200 0L-290 80'], [1, 0, 0, 0]],
    ['wide', '粗框箭頭', ['M-400 -70C-200 -78 0 -72 150 -74L145 -210C260 -140 350 -70 430 0C340 80 250 150 150 215L152 75C-20 72 -200 80 -400 70'], [0]],
    ['tangle', '亂線團', [u => { const a = u * TAU * 6.5, r = 380 * (1 - u * .72); return [Math.cos(a) * r * (1 + .1 * Math.sin(a * .7)) + 60 * u, Math.sin(a) * r * .72 + 150 * u - 30]; }], [0]],
    ['scrib', '塗鴉線', [u => [lerp(-430, 430, u) + Math.sin(u * 7 * TAU) * 60, Math.cos(u * 7 * TAU) * (330 - 230 * u) + 60 * u]], [0]],
    ['three', '強調三線', ['M-380 90L250 -300', 'M-320 210L360 -190', 'M-250 330L400 -60'], [0, 0, 0], 1]
  ];
  for (const [id, name, ds, heads, seq] of LINES) add('line', id, name, { o: ['w', 'brush', 'head', 'boil'], d: { brush: 'brush', head: 'open', boil: 1 }, box: [1000, 960] }, (c, t, L, D, e) => {
    const n = ds.length, pr = E.io(P(t, 0, .75)) * (seq ? n : 1);
    // 空心箭頭要挖洞，所以線先畫、箭頭後畫
    const tips = [];
    ds.forEach((d, i) => {
      const cv = curve(d, id + i), q = id === 'fork' ? (i ? clamp((pr - 1.4) / 2.6) : clamp(pr / 1.4)) : seq ? clamp(pr - i) : pr; if (q <= 0) return;
      const o = { color: L.c1, w: 27 * L.w, brush: L.brush, seed: boilSeed(t, L) + i, amp: 3.2 * L.boil, side: i % 2 ? -1 : 1 };
      const hd = (heads ? heads[i] : 1) && L.head !== 'none';
      strokeCurve(c, cv, e.tail, hd && L.head !== 'open' ? Math.max(e.tail, q - 40 / cv.len) : q, o);
      if (hd) { const a = wiggle(cv.get(q), q, o.seed, o.amp), b = cv.get(q - 60 / cv.len); tips.push([a[0], a[1], Math.atan2(a[1] - b[1], a[0] - b[0]), clamp(q * 5) * (1 - P(e.tail, .85, 1))]); }
    });
    for (const h of tips) arrowHead(c, h[0], h[1], h[2], 150 * Math.sqrt(L.w) * h[3], L.head, L.c1, 27 * L.w);
  });

  // ---- 圖示箭頭 ----
  const tri = (c, x, y, a, s, col) => at(c, x, y, a, 1, () => { poly(c, [[s * .62, 0], [-s * .38, -s * .56], [-s * .38, s * .56]]); c.fillStyle = col; c.fill(); });
  const thick = (id, d, w, hs, ox = 0, oy = 0) => (c, t, L, D, e) => {
    const cv = curve(d, id), q = E.out(P(t, 0, .55)), nud = Math.max(0, wob(t, .8, D)) * 26 * P(t, .5, .7), a = cv.get(q), b = cv.get(q - .03), an = Math.atan2(a[1] - b[1], a[0] - b[0]);
    c.translate(ox + Math.cos(an) * nud, oy + Math.sin(an) * nud);
    strokeCurve(c, cv, e.tail, q, { color: L.c1, w: w * L.w, cap: 'butt' }); tri(c, a[0] + Math.cos(an) * hs * .36, a[1] + Math.sin(an) * hs * .36, an, hs * Math.sqrt(L.w) * clamp(q * 4) * (1 - P(e.tail, .8, 1)), L.c1);
  };
  const S = (id, name, o, f) => add('solid', id, name, o, f);
  S('s-right', '實心箭頭', { o: ['w'], box: [1000, 460] }, thick('s1', 'M-440 0H150', 130, 400, -62));
  S('s-turn', '右轉箭頭', { o: ['w'], box: [900, 900] }, thick('s2', 'M-280 420V-60Q-280 -210 -130 -210H110', 130, 420, -100));
  S('s-trend', '上升趨勢', { o: ['w'], box: [900, 900] }, thick('s3', 'M-400 360L-140 40L50 190L240 -130', 115, 360, -10, 20));
  S('s-swoosh', '立體飛箭', { o: ['w'], box: [1000, 1000], col: ['顏色', '亮面'], d: { c2: '#ff9a8a' } }, (c, t, L, D, e) => {
    const cv = curve('M-260 -40C-480 180 -300 420 -20 330C190 260 250 40 270 -150', 'sw'), q = E.out(P(t, 0, .6)); if (q <= 0) return;
    c.translate(-50, 70); const w = 190 * L.w, a = cv.get(q), b = cv.get(q - .03), an = Math.atan2(a[1] - b[1], a[0] - b[0]), hs = 430 * Math.sqrt(L.w) * clamp(q * 3) * (1 - P(e.tail, .8, 1));
    const g = c.createLinearGradient(-300, 380, 300, -300); g.addColorStop(0, shade(L.c1, -.45)); g.addColorStop(.5, L.c1); g.addColorStop(1, shade(L.c1, .12));
    strokeCurve(c, cv, e.tail, q, { color: g, w, brush: 'swoosh' });
    at(c, a[0] + Math.cos(an) * hs * .3, a[1] + Math.sin(an) * hs * .3, an, 1, () => { poly(c, [[hs * .6, 0], [-hs * .4, -hs * .55], [-hs * .4, hs * .55]]); c.fillStyle = L.c1; c.fill(); poly(c, [[hs * .6, 0], [-hs * .4, hs * .55], [-hs * .4, hs * .12]]); c.fillStyle = shade(L.c1, -.35); c.fill(); poly(c, [[hs * .5, -hs * .03], [-hs * .36, -hs * .48], [-hs * .36, -hs * .36]]); c.fillStyle = L.c2; c.globalAlpha *= .8; c.fill(); });
  });
  const row = (n, sp, f) => { for (let i = 0; i < n; i++) f(i, (i - (n - 1) / 2) * sp); };
  const flow = (t, D, i, n) => .3 + .7 * Math.max(0, Math.cos((cyc(t, 1, D) - i / n) * TAU)) ** 1.5;
  S('s-tri', '連續三角', { o: ['w', 'n'], d: { n: 4 }, box: [1000, 300] }, (c, t, L, D) => row(L.n, 960 / L.n, (i, x) => { const s = E.back(P(t, i * .08, i * .08 + .3)); c.save(); c.globalAlpha *= flow(t, D, i, L.n); tri(c, x - 10, 0, 0, 960 / L.n * s * Math.min(1.25, L.w), L.c1); c.restore(); }));
  S('s-chev', '連續箭矢', { o: ['w', 'n'], d: { n: 4 }, box: [1000, 340] }, (c, t, L, D) => row(L.n, 800 / L.n, (i, x) => { const s = E.back(P(t, i * .08, i * .08 + .3)), r = 110 * s; c.save(); c.globalAlpha *= flow(t, D, i, L.n); poly(c, [[x - r * .6, -r], [x + r * .6, 0], [x - r * .6, r]], false); paint(c, null, L.c1, 62 * L.w); c.restore(); }));
  S('s-bars', '速度條箭頭', { o: ['w'], box: [1000, 420] }, (c, t, L, D) => { const q = E.back(P(t, .15, .5)), nx = wob(t, .7, D) * 14; c.fillStyle = L.c1; for (let i = 0; i < 5; i++) { c.save(); c.globalAlpha *= flow(-t, D, i, 5) * P(t, .3 + i * .05, .4 + i * .05); c.fillRect(-250 - i * 52 + nx, -75 * L.w, 14 + (4 - i) * 5, 150 * L.w); c.restore(); } at(c, nx, 0, 0, q, () => { c.fillRect(-190, -75 * L.w, 340, 150 * L.w); tri(c, 270, 0, 0, 400, L.c1); }); });
  S('s-sq', '虛線方塊', { o: ['w'], box: [1000, 460] }, (c, t, L, D) => { const s = 74 * L.w, f = cyc(t, .5, D); c.fillStyle = L.c1; const pts = []; for (let i = 0; i < 7; i++) pts.push([-430 + (i + f) * 120, 0, i === 0 ? f : i === 6 ? 1 - f : 1]); pts.forEach(([x, y, a], i) => { if (x > 330) return; c.save(); c.globalAlpha *= a * P(t, i * .05, i * .05 + .1); c.fillRect(x - s / 2, y - s / 2, s, s); c.restore(); }); const k = E.back(P(t, .3, .6)); at(c, 400, 0, 0, k, () => { for (const m of [-1, 1]) for (let j = 0; j < 3; j++) at(c, -j * 85, m * j * 88, m * -.8, 1, () => c.fillRect(-s / 2, -s / 2, s, s)); }); });
  S('s-dots', '漸進圓點', { o: ['w'], box: [1000, 420] }, (c, t, L, D) => { const w = 60 * L.w, nx = wob(t, .9, D) * 16; c.strokeStyle = c.fillStyle = L.c1; for (let i = 0; i < 4; i++) { ell(c, -440 + i * 105, 0, (18 + i * 6) * L.w * E.back(P(t, i * .06, i * .06 + .2)) * (.75 + .25 * flow(t, D, i, 4))); c.fill(); } const q = E.out(P(t, .22, .5)); if (q > 0) { poly(c, [[10 + nx, 0], [lerp(10, 410, q) + nx, 0]], false); paint(c, null, L.c1, w); } const k = E.back(P(t, .4, .65)); if (k > 0) { const r = 170 * k; poly(c, [[410 - r + nx, -r], [410 + nx, 0], [410 - r + nx, r]], false); paint(c, null, L.c1, w); } });
  S('s-both', '左右雙向', { o: ['w'], box: [1000, 360] }, (c, t, L, D) => { const q = E.back(P(t, 0, .45)), x = (300 + wob(t, .8, D) * 24) * q; c.fillStyle = L.c1; c.fillRect(-x, -55 * L.w, x * 2, 110 * L.w); tri(c, x + 60, 0, 0, 310 * q, L.c1); tri(c, -x - 60, 0, Math.PI, 310 * q, L.c1); });
  const arcArrow = (c, r, a0, a1, w, hs, col) => { c.beginPath(); c.arc(0, 0, r, a0, a1); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.stroke(); tri(c, Math.cos(a1) * r, Math.sin(a1) * r, a1 + TAU / 4 + .12, hs, col); };
  S('s-ref1', '重新整理', { o: ['w'] }, (c, t, L, D) => { const s = E.back(P(t, 0, .4)); at(c, 0, 0, E.io(cyc(t, 1.5, D)) * TAU, s, () => arcArrow(c, 330, -1.2, 3.9, 95 * L.w, 290 * Math.sqrt(L.w), L.c1)); });
  S('s-ref2', '雙箭循環', { o: ['w'], col: ['顏色', '第二色'], d: { c2: RED } }, (c, t, L, D) => { const s = E.back(P(t, 0, .4)); at(c, 0, 0, E.io(cyc(t, 1.5, D)) * TAU, s, () => { arcArrow(c, 330, -2.9, -.5, 95 * L.w, 280 * Math.sqrt(L.w), L.c1); arcArrow(c, 330, .24, 2.64, 95 * L.w, 280 * Math.sqrt(L.w), L.c2); }); });
  S('s-ref3', '三色循環', { o: ['w'], col: ['一', '二', '三'], d: { c1: '#e8351e', c2: '#ffb800', c3: '#2f9e44' } }, (c, t, L, D) => { const r = cyc(t, 3, D) * TAU;[L.c1, L.c2, L.c3].forEach((col, i) => { const s = E.back(P(t, i * .12, i * .12 + .35)); at(c, 0, 0, r + i * TAU / 3, s, () => arcArrow(c, 320, -1.75, -.25, 115 * L.w, 300 * Math.sqrt(L.w), col)); }); });
  S('s-load', '讀取圓點', { o: ['w', 'n'], d: { n: 12 } }, (c, t, L, D) => { const h = cyc(t, 1, D); for (let i = 0; i < L.n; i++) { const a = i / L.n * TAU - TAU / 4, k = ((h - i / L.n) % 1 + 1) % 1; c.save(); c.globalAlpha *= .2 + .8 * (1 - k); ell(c, Math.cos(a) * 340, Math.sin(a) * 340, 46 * L.w * (1.15 - .5 * k) * P(t, 0, .2)); c.fillStyle = L.c1; c.fill(); c.restore(); } });
  const disc = (c, t, L, f) => { const s = E.back(P(t, 0, .4)); at(c, 0, 0, 0, s, () => { ell(c, 0, 0, 440); c.fillStyle = L.c1; c.fill(); ell(c, 0, 0, 378); c.strokeStyle = L.c2; c.lineWidth = 24; c.stroke(); f(); }); };
  S('s-down', '下載圓鈕', { col: ['底色', '圖示'] }, (c, t, L, D) => disc(c, t, L, () => { c.save(); ell(c, 0, 0, 340); c.clip(); const k = (cyc(t, 1.4, D) + .5) % 1, yy = k < .5 ? lerp(-560, 0, E.back(Math.min(1, k * 2.6))) : lerp(0, 560, E.in(clamp((k - .62) / .38))); at(c, 0, yy, 0, 1, () => { c.fillStyle = L.c2; c.fillRect(-62, -210, 124, 220); tri(c, 0, 70, TAU / 4, 330, L.c2); }); c.restore(); }));
  S('s-go', '前往圓鈕', { col: ['底色', '圖示'] }, (c, t, L, D) => disc(c, t, L, () => { const x = wob(t, .8, D) * 34; c.fillStyle = L.c2; c.fillRect(-230 + x, -55, 260, 110); tri(c, 90 + x, 0, 0, 320, L.c2); }));
}
{
  // ---- 指示標記 ----
  const M = (id, name, o, f) => add('mark', id, name, o, f);
  const rad = L => { const a = L.asp || 1; return a >= 1 ? [450, 450 / a] : [450 * a, 450]; };
  const spin = (turns, grow, a0) => L => { const [rx, ry] = rad(L); return u => { const a = a0 + u * TAU * turns, k = 1 - grow * (1 - u); return [Math.cos(a) * rx * k, Math.sin(a) * ry * (1 + grow * .5 * (1 - u))]; }; };
  const hand = (id, name, fn, dur, d = {}, extra = []) => M(id, name, { o: ['w', 'brush', 'asp', 'boil', ...extra], d: { brush: 'pen', boil: 1, asp: 1.35, ...d }, box: L => { const [x, y] = rad(L); return [x * 2 + 80, y * 2 + 80]; } }, (c, t, L, D, e) => strokeCurve(c, curve(fn(L), id + L.asp.toFixed(2)), e.tail, E.io(P(t, 0, dur)), { color: L.c1, w: 30 * L.w, brush: L.brush, seed: boilSeed(t, L), amp: 3.5 * L.boil }));
  hand('m-circle', '紅圈', spin(1.08, .1, -2), .65);
  hand('m-circle2', '圈兩圈', spin(2.1, .1, -2.4), .9, { asp: 1.7 });
  hand('m-ring', '正圓圈', spin(1.02, .03, -1.4), .6, { asp: 1 });
  hand('m-box', '手繪方框', L => { const [x, y] = rad(L), p = [[-x, -y + 10], [x - 10, -y], [x, y - 10], [-x + 10, y], [-x + 6, -y - 30]]; const l = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), s = l.reduce((a, b) => a + b); return u => { let d = u * s, i = 0; while (i < 3 && d > l[i]) d -= l[i++]; const k = clamp(d / l[i]); return [lerp(p[i][0], p[i + 1][0], k), lerp(p[i][1], p[i + 1][1], k)]; }; }, .8, { asp: 1.6 });
  const wide = [1000, 260];
  M('m-hl', '螢光筆', { o: ['w', 'boil'], col: ['顏色'], d: { c1: '#ffe600', boil: 0, op: .62 }, box: wide }, (c, t, L, D, e) => { const q = E.io(P(t, 0, .5)), a = lerp(-480, 480, e.tail), b = lerp(-480, 480, q), h = 95 * L.w, s = boilSeed(t, L); if (b - a < 4) return; const p = []; for (let i = 0; i <= 12; i++) p.push([lerp(a, b, i / 12), -h + (hash(i + s) - .5) * 12]); for (let i = 0; i <= 4; i++) p.push([b + (hash(i + 30 + s) - .2) * 24, lerp(-h, h, i / 4)]); for (let i = 12; i >= 0; i--) p.push([lerp(a, b, i / 12), h + (hash(i + 50 + s) - .5) * 12]); for (let i = 4; i >= 0; i--) p.push([a - (hash(i + 70 + s) - .2) * 24, lerp(-h, h, i / 4)]); poly(c, p); c.fillStyle = L.c1; c.fill(); });
  M('m-hl2', '來回塗亮', { o: ['w'], d: { c1: '#8dff3a', op: .62 }, box: [1000, 420] }, (c, t, L, D, e) => strokeCurve(c, curve('M-420 -110L400 -150L-400 0L420 -30L-420 130L430 110', 'hl2'), e.tail, E.io(P(t, 0, .9)), { color: L.c1, w: 105 * L.w }));
  const ul = (id, name, ds, w = 30) => M(id, name, { o: ['w', 'brush', 'boil'], d: { brush: 'pen', boil: 1 }, box: wide }, (c, t, L, D, e) => ds.forEach((d, i) => strokeCurve(c, curve(d, id + i), e.tail, E.io(P(t, i * .3, i * .3 + .45)), { color: L.c1, w: w * L.w, brush: L.brush, seed: boilSeed(t, L) + i, amp: 2.5 * L.boil })));
  ul('m-ul', '底線', ['M-460 10C-200 -25 150 -25 460 5']);
  ul('m-ul2', '雙底線', ['M-460 -30C-200 -55 150 -50 460 -30', 'M-400 45C-150 25 150 25 380 45']);
  ul('m-uw', '波浪底線', [u => [lerp(-460, 460, u), Math.sin(u * 7 * TAU) * 42]]);
  ul('m-strike', '刪除線', ['M-460 40L460 -45', 'M-440 -40L450 50']);
  const dash = (id, name, shape, d) => M(id, name, { o: ['w', 'asp', 'n'], d: { asp: 1.5, n: 26, ...d }, box: L => { const [x, y] = rad(L); return [x * 2 + 60, y * 2 + 60]; } }, (c, t, L, D, e) => { const [x, y] = rad(L), k = E.back(P(t, 0, .4)); at(c, 0, 0, 0, lerp(1.25, 1, k), () => { c.save(); c.globalAlpha *= P(t, 0, .2); shape(c, x, y); const len = id === 'm-dash' ? 4 * (x + y) - 480 + TAU * 60 : Math.PI * (3 * (x + y) - Math.sqrt((3 * x + y) * (x + 3 * y))), seg = len / L.n; c.setLineDash([seg * .6, seg * .4]); c.lineDashOffset = -cyc(t, .5, D) * seg; c.strokeStyle = L.c1; c.lineWidth = 24 * L.w; c.lineCap = 'butt'; c.stroke(); c.setLineDash([]); c.restore(); }); });
  dash('m-dash', '虛線框', (c, x, y) => rr(c, -x, -y, x * 2, y * 2, 60));
  dash('m-dashc', '虛線圓', (c, x, y) => ell(c, 0, 0, x, y), { asp: 1, n: 22 });
  M('m-corner', '對焦框', { o: ['w', 'asp'], d: { asp: 1.5 }, box: L => rad(L).map(v => v * 2 + 60) }, (c, t, L, D) => { const [x, y] = rad(L), k = E.back(P(t, 0, .45)), s = lerp(1.5, 1, k) + wob(t, 1, D) * .025, l = Math.min(x, y) * .42; c.save(); c.globalAlpha *= P(t, 0, .15); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { poly(c, [[a * x * s, b * (y * s - l)], [a * x * s, b * y * s], [a * (x * s - l), b * y * s]], false); paint(c, null, L.c1, 32 * L.w); } c.restore(); });
  M('m-pulse', '脈衝定位', { o: ['w'] }, (c, t, L, D) => { for (let i = 0; i < 3; i++) { const k = (cyc(t, 1.5, D) + i / 3) % 1; c.save(); c.globalAlpha *= (1 - k) * P(t, i * .15, i * .15 + .2); ell(c, 0, 0, 90 + 360 * k); paint(c, null, L.c1, 34 * L.w * (1 - k * .5)); c.restore(); } ell(c, 0, 0, 88 * E.back(P(t, 0, .3))); c.fillStyle = L.c1; c.fill(); });
  M('m-scope', '準星鎖定', { o: ['w'] }, (c, t, L, D) => { const k = E.back(P(t, 0, .5)), w = 26 * L.w; at(c, 0, 0, (1 - k) * 2, lerp(1.7, 1, k), () => { c.save(); c.globalAlpha *= P(t, 0, .15); ell(c, 0, 0, 300); paint(c, null, L.c1, w); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; poly(c, [[Math.cos(a) * 200, Math.sin(a) * 200], [Math.cos(a) * 430, Math.sin(a) * 430]], false); paint(c, null, L.c1, w); } ell(c, 0, 0, 30 * (1 + .3 * wob(t, .6, D))); c.fillStyle = L.c1; c.fill(); c.restore(); }); });
  const st = (id, name, ds, w = 46) => M(id, name, { o: ['w', 'brush', 'boil'], d: { brush: 'brush', boil: 1 } }, (c, t, L, D, e) => ds.forEach((d, i) => strokeCurve(c, curve(d, id + i), e.tail, E.io(P(t, i * .22, i * .22 + .35)), { color: L.c1, w: w * L.w, brush: L.brush, seed: boilSeed(t, L) + i, amp: 3 * L.boil })));
  st('m-x', '手繪叉叉', ['M-330 -340C-120 -130 130 120 350 340', 'M340 -350C130 -120 -120 130 -340 350']);
  st('m-v', '手繪勾勾', ['M-380 20C-280 120 -190 230 -130 340C20 20 190 -200 400 -360']);
  st('m-star', '一筆星星', ['M-270 380L10 -400L280 380L-400 -110L400 -120L-270 380'], 34);
  M('m-ex', '注意線', { o: ['w', 'n'], d: { n: 7 }, box: [1000, 560] }, (c, t, L, D) => { const b = cyc(t, .5, D) < .5 ? 0 : 18; for (let i = 0; i < L.n; i++) { const a = -Math.PI + (i + .5) / L.n * Math.PI, q = E.out(P(t, i * .03, i * .03 + .25)), l = 150 + 90 * hash(i + 3); c.beginPath(); const p = (r, o) => [Math.cos(a + o) * r, 230 + Math.sin(a + o) * r * .95]; const r0 = 270 + b, r1 = r0 + l * q; poly(c, [p(r0, 0), p(r1, -.035 * L.w), p(r1, .035 * L.w)]); c.fillStyle = L.c1; if (q > 0) c.fill(); } });

  // ---- 漫畫線（滿版） ----
  const G = (id, name, o, f) => add('manga', id, name, { full: true, ...o, d: { c1: INK, n: 90, fps: 10, ...(o.d || {}) }, o: ['w', 'n', 'hole', 'fps', ...(o.o || [])] }, f);
  const fr = (t, L) => Math.floor(t * L.fps + .001) % 6;
  G('g-focus', '集中線', { d: { hole: .5 } }, (c, t, L, D, e) => { const R = Math.hypot(e.W, e.H) * 1.05, s = fr(t, L) * 97, k = e.W / e.H, hx = L.hole * Math.min(1.5, Math.max(1, k)) * e.u * .62, hy = L.hole * Math.min(1.5, Math.max(1, 1 / k)) * e.u * .62, q = lerp(2.4, 1, E.out(P(t, 0, .25))); c.fillStyle = L.c1; for (let i = 0; i < L.n; i++) { const a = (i + hash(i + s) * .9) / L.n * TAU, w = (.004 + .016 * hash(i * 3 + s)) * L.w * 90 / L.n * 1.6, r = (1 + .55 * hash(i * 7 + s) ** 2) * q; poly(c, [[Math.cos(a) * hx * r, Math.sin(a) * hy * r], [Math.cos(a - w) * R, Math.sin(a - w) * R], [Math.cos(a + w) * R, Math.sin(a + w) * R]]); c.fill(); } });
  G('g-beta', '爆發黑閃', { d: { hole: .75, n: 60 } }, (c, t, L, D, e) => { const R = Math.hypot(e.W, e.H) * 1.05, s = fr(t, L) * 31, h = L.hole * e.u * .55 * E.back(P(t, 0, .3)); c.beginPath(); c.arc(0, 0, R, 0, TAU); for (let i = 0; i <= L.n * 2; i++) { const a = -i / L.n / 2 * TAU, r = i % 2 ? h * (.72 + .2 * hash(i % (L.n * 2) + s)) : h * (1.25 + .6 * hash(i % (L.n * 2) + s)); i ? c.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r * 1.15, Math.sin(a) * r); } c.closePath(); c.fillStyle = L.c1; c.fill(); });
  const speed = v => (c, t, L, D, e) => { const W = v ? e.H : e.W, H = v ? e.W : e.H, cx = v ? e.cy : e.cx, cy = v ? e.cx : e.cy; if (v) c.transform(0, 1, 1, 0, 0, 0); c.translate(-cx, -cy); c.fillStyle = L.c1; for (let i = 0; i < L.n; i++) { const y0 = hash(i * 5 + 1), d = Math.abs(y0 - .5) * 2; if (d < L.hole * .9 * hash(i + 9) + L.hole * .35) continue; const len = W * (.35 + .8 * hash(i * 3)), sp = 1 + Math.round(hash(i * 11) * 2), x = W + len * .2 - ((cyc(t, .6, D) * sp + hash(i * 2)) % 1) * (W + len * 1.2), h = e.u * .0045 * L.w * (.4 + 1.8 * hash(i * 13)); c.beginPath(); c.moveTo(x, y0 * H); c.lineTo(x + len * .25, y0 * H - h); c.lineTo(x + len, y0 * H); c.lineTo(x + len * .25, y0 * H + h); c.fill(); } };
  G('g-speed', '橫向速度線', { d: { hole: .3, n: 120 } }, speed(0));
  G('g-speedv', '縱向速度線', { d: { hole: .3, n: 120 } }, speed(1));
  G('g-ray', '放射光束', { col: ['顏色', '第二色'], d: { c1: '#ffc400', c2: '#ff7a00', n: 16, hole: .55 } }, (c, t, L, D, e) => { const R = Math.hypot(e.W, e.H) * 1.05, r0 = L.hole * e.u * .45, a0 = cyc(t, 2, D) * TAU / L.n, q = E.out(P(t, 0, .4)); for (let i = 0; i < L.n; i++) for (const [m, col] of [[0, L.c1], [.5, L.c2]]) { const a = a0 + (i + m) / L.n * TAU, w = TAU / L.n * .25 * Math.min(1, L.w); poly(c, [[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a - w) * R * q, Math.sin(a - w) * R * q], [Math.cos(a + w) * R * q, Math.sin(a + w) * R * q]]); c.fillStyle = col; c.fill(); } });
  G('g-dot', '網點漸層', { d: { n: 34, hole: .5 } }, (c, t, L, D, e) => { const s = Math.max(e.W, e.H) / L.n, R = Math.hypot(e.W, e.H) / 2, q = E.out(P(t, 0, .5)), br = 1 + .06 * wob(t, 1.5, D); c.fillStyle = L.c1; c.beginPath(); let j = 0; for (let y = -e.cy; y < e.H - e.cy + s; y += s * .5, j++) for (let x = -e.cx + (j % 2) * s / 2; x < e.W - e.cx + s; x += s) { const r = clamp((Math.hypot(x, y) / R * br - L.hole * .8) * 1.3) * s * .42 * L.w * q; if (r > .4) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } } c.fill(); });
  G('g-gloom', '陰沉直線', { d: { c1: '#22265c', n: 46, hole: .45 } }, (c, t, L, D, e) => { c.translate(-e.cx, -e.cy); for (let i = 0; i < L.n; i++) { const x = (i + .5 + (hash(i) - .5) * .7) / L.n * e.W, l = e.H * (.25 + .5 * hash(i * 3)) * (1.25 - L.hole) * E.out(P(t, hash(i * 7) * .3, .7)) * (1 + .05 * wob(t + hash(i) * 2, 1, D)), g = c.createLinearGradient(0, 0, 0, l || 1); g.addColorStop(0, L.c1); g.addColorStop(1, L.c1 + '00'); c.fillStyle = g; c.fillRect(x, 0, e.u * .006 * L.w * (.6 + hash(i * 5)), l); } });
  G('g-star', '衝擊星線', { col: ['顏色', '第二色'], d: { c1: INK, c2: '#ffffff', n: 54, hole: .55 } }, (c, t, L, D, e) => { const s = fr(t, L) * 13, h = L.hole * e.u * .6, R = Math.hypot(e.W, e.H); for (let i = 0; i < L.n; i++) { const a = (i + hash(i + s) * .8) / L.n * TAU, r = h * (.9 + .4 * hash(i * 3 + s)), k = E.out(P(t, 0, .3)), l = e.u * (.12 + .4 * hash(i * 5 + s)) * k, w = .012 * L.w * (1 + hash(i)); for (const [col, q] of [[L.c2, 1.9], [L.c1, 1]]) { poly(c, [[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a - w * q) * (r + l * .5), Math.sin(a - w * q) * (r + l * .5)], [Math.cos(a) * (r + l), Math.sin(a) * (r + l)], [Math.cos(a + w * q) * (r + l * .5), Math.sin(a + w * q) * (r + l * .5)]]); c.fillStyle = col; c.fill(); } } });
}
