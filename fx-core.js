// 共用工具：緩動、亂數、手繪線條、文字、外形
const TAU = Math.PI * 2, INK = '#17130f', RED = '#e0121b', YEL = '#ffd21f';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const P = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  out: x => 1 - (1 - x) ** 3, in: x => x ** 3, io: x => x < .5 ? 4 * x ** 3 : 1 - ((-2 * x + 2) ** 3) / 2,
  back: x => x <= 0 ? 0 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2,
  el: x => x <= 0 ? 0 : x >= 1 ? 1 : 2 ** (-9 * x) * Math.sin((x * 9 - .75) * TAU / 3) + 1
};
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
// 週期貼合總長度，讓循環接得起來
const cyc = (t, per, D) => { const p = D / Math.max(1, Math.round(D / per)); return ((t % p) + p) % p / p; };
const wob = (t, per, D) => Math.sin(cyc(t, per, D) * TAU);

const FONTS = {
  black: ['粗黑體', '900 {s}px "Noto Sans TC","Noto Sans CJK TC",sans-serif'],
  comic: ['漫畫體', '400 {s}px "Dela Gothic One","Noto Sans TC","Noto Sans CJK TC",sans-serif'],
  round: ['粉圓體', '400 {s}px "Huninn","Noto Sans TC",sans-serif'],
  hand: ['手寫體', '400 {s}px "Iansui","LXGW WenKai TC",cursive'],
  kai: ['楷書', '700 {s}px "LXGW WenKai TC","Noto Serif TC",serif'],
  brush: ['毛筆', '400 {s}px "Yuji Boku","LXGW WenKai TC","Noto Serif TC",serif'],
  serif: ['粗明體', '900 {s}px "Noto Serif TC","Noto Serif CJK TC",serif']
};
const fontCss = (f, s) => (FONTS[f] || FONTS.black)[1].replace('{s}', s);

function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function ell(c, x, y, rx, ry = rx, a = 0) { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), a, 0, TAU); }
function poly(c, p, close = true) { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (close) c.closePath(); }
function paint(c, fill, stroke, w) { if (stroke && w > 0) { c.strokeStyle = stroke; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); } if (fill) { c.fillStyle = fill; c.fill(); } }
// 先畫外框再填色，外框寬度算在外側
const op = (c, fill, stroke, w) => paint(c, fill, stroke, w * 2);
function at(c, x, y, r, s, f, sy) { c.save(); c.translate(x, y); if (r) c.rotate(r); c.scale(s || 1e-4, (sy ?? s) || 1e-4); f(); c.restore(); }

// 取樣曲線
const curveCache = {};
function curve(def, key = def) {
  if (curveCache[key]) return curveCache[key];
  const N = 160, p = [];
  if (typeof def === 'string') {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', def);
    const len = el.getTotalLength();
    for (let i = 0; i <= N; i++) { const q = el.getPointAtLength(len * i / N); p.push([q.x, q.y]); }
  } else for (let i = 0; i <= N; i++) p.push(def(i / N));
  const L = [0]; for (let i = 1; i <= N; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const len = L[N];
  const get = u => { const d = clamp(u) * len; let a = 0, b = N; while (b - a > 1) { const m = a + b >> 1; L[m] <= d ? a = m : b = m; } const k = (d - L[a]) / (L[b] - L[a] || 1); return [lerp(p[a][0], p[b][0], k), lerp(p[a][1], p[b][1], k)]; };
  return curveCache[key] = { len, get };
}
// 手繪抖動：每秒換 8 次線
const boilSeed = (t, L) => L.boil > 0 ? Math.floor(t * 8) % 4 + (L.seed || 0) * 7 : (L.seed || 0) * 7;
function wiggle(q, u, seed, amp) { return [q[0] + amp * (Math.sin(u * 9 + seed * 2.1) + .6 * Math.sin(u * 23 + seed * 4.7)), q[1] + amp * (Math.cos(u * 8 + seed * 3.3) + .6 * Math.sin(u * 19 + seed * 1.9))]; }
function strokeCurve(c, cv, a, b, o) {
  if (b - a < .002) return;
  const n = Math.max(6, Math.ceil(110 * (b - a))), pt = [];
  for (let i = 0; i <= n; i++) { const u = lerp(a, b, i / n); pt.push(wiggle(cv.get(u), u, o.seed || 0, o.amp || 0)); }
  const nor = i => { const p = pt[Math.max(0, i - 1)], q = pt[Math.min(n, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; };
  c.strokeStyle = c.fillStyle = o.color; c.lineCap = o.cap || 'round'; c.lineJoin = o.cap === 'butt' ? 'miter' : 'round'; c.lineWidth = o.w;
  if (o.brush === 'brush' || o.brush === 'swoosh') {
    const h = i => { const u = i / n; return o.brush === 'swoosh' ? o.w * (.06 + .94 * u ** .8) * .5 : o.w * .72 * (.14 + .86 * Math.sin(Math.PI * (.06 + .8 * u)) ** .8); };
    const A = [], B = []; pt.forEach((q, i) => { const v = nor(i), k = h(i); A.push([q[0] + v[0] * k, q[1] + v[1] * k]); B.unshift([q[0] - v[0] * k, q[1] - v[1] * k]); });
    poly(c, A.concat(B)); c.fill();
    if (o.brush === 'brush') { // 飛白細線
      const m = Math.floor(n * .55), C = []; for (let i = 0; i <= m; i++) { const u = i / m, v = nor(i), k = o.w * 1.25 * (1 - u) * (o.side || 1); C.push([pt[i][0] + v[0] * k, pt[i][1] + v[1] * k]); }
      for (let i = 1; i < C.length; i++) { c.lineWidth = o.w * .26 * Math.sin(Math.PI * i / C.length) + 1; c.beginPath(); c.moveTo(...C[i - 1]); c.lineTo(...C[i]); c.stroke(); }
    }
  } else if (o.brush === 'double') {
    for (const s of [-1, 1]) { c.lineWidth = o.w * .42; poly(c, pt.map((q, i) => { const v = nor(i); return [q[0] + v[0] * o.w * .75 * s, q[1] + v[1] * o.w * .75 * s]; }), false); c.stroke(); }
  } else {
    if (o.brush === 'dash') { c.setLineDash([o.w * 2.4, o.w * 2.1]); c.lineDashOffset = o.off || 0; }
    poly(c, pt, false); c.stroke(); c.setLineDash([]);
  }
}
function arrowHead(c, x, y, a, s, type, color, w) {
  if (type === 'none' || s < 1) return;
  at(c, x, y, a, 1, () => {
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = color; c.lineWidth = w;
    if (type === 'open') { c.beginPath(); c.moveTo(-s * .82, -s * .62); c.quadraticCurveTo(-s * .3, -s * .16, 0, 0); c.quadraticCurveTo(-s * .4, s * .12, -s * .9, s * .5); c.stroke(); }
    else {
      c.beginPath(); c.moveTo(s * .55, 0); c.quadraticCurveTo(-s * .1, -s * .28, -s * .5, -s * .62); c.quadraticCurveTo(-s * .36, 0, -s * .5, s * .62); c.quadraticCurveTo(-s * .1, s * .28, s * .55, 0); c.closePath();
      if (type === 'solid') { c.lineWidth = w * .5; c.stroke(); c.fill(); } else { c.save(); c.globalCompositeOperation = 'destination-out'; c.fill(); c.restore(); c.stroke(); }
    }
  });
}
function text(c, s, x, y, size, o = {}) {
  const lines = String(s).split('\n'); c.font = fontCss(o.font, 100);
  const mw = Math.max(1, ...lines.map(l => c.measureText(l).width)), lh = o.lh || 1.12;
  let k = size / 100; if (o.maxW) k = Math.min(k, o.maxW / mw); if (o.maxH) k = Math.min(k, o.maxH / (lines.length * 100 * lh));
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(k, k); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.miterLimit = 2;
  lines.forEach((l, i) => {
    const yy = (i - (lines.length - 1) / 2) * 100 * lh + 36;
    for (const [col, w] of o.strokes || []) if (col && w > 0) { c.strokeStyle = col; c.lineWidth = w / k; c.strokeText(l, 0, yy); }
    c.fillStyle = o.fill || INK; c.fillText(l, 0, yy);
  });
  c.restore(); return { w: mw * k, h: lines.length * 100 * lh * k };
}
function gold(c, x0, x1, ph = 0, y0 = 0, y1 = 0) {
  const g = c.createLinearGradient(x0, y0, x1, y1), b = lerp(-.25, 1.25, ph);
  const base = [[0, '#c98712'], [.3, '#ffdf7a'], [.55, '#e0a024'], [.8, '#ffe9a0'], [1, '#c98712']];
  base.forEach(([p, col]) => { if (Math.abs(p - b) > .1) g.addColorStop(p, col); });
  if (b > .08 && b < .92) { g.addColorStop(b - .08, '#ffdf7a'); g.addColorStop(b, '#fffdf0'); g.addColorStop(b + .08, '#ffdf7a'); }
  return g;
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => Math.round(clamp(k < 0 ? v * (1 + k) : v + (255 - v) * k, 0, 255)); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
function heartPath(c, s) { c.beginPath(); c.moveTo(0, s * .92); c.bezierCurveTo(-s * 1.5, -s * .05, -s * .85, -s * 1.15, 0, -s * .4); c.bezierCurveTo(s * .85, -s * 1.15, s * 1.5, -s * .05, 0, s * .92); c.closePath(); }
function starPath(c, r, n = 5, k = .45, rot = -Math.PI / 2) { const p = []; for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r * k : r; p.push([Math.cos(a) * q, Math.sin(a) * q]); } poly(c, p); }
function sparkle(c, r) { c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 - TAU / 4, b = a + TAU / 4; if (!i) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.quadraticCurveTo(0, 0, Math.cos(b) * r, Math.sin(b) * r); } c.closePath(); }
function dropPath(c, r) { c.beginPath(); c.moveTo(0, -r * 1.7); c.bezierCurveTo(r * .5, -r * .8, r, -r * .2, r, r * .25); c.arc(0, r * .25, r, 0, Math.PI); c.bezierCurveTo(-r, -r * .2, -r * .5, -r * .8, 0, -r * 1.7); c.closePath(); }
// 迸發短線
function ticks(c, k, r0, r1, n, col, w, a0 = 0, a1 = TAU, ry = 1) { if (k <= 0 || k >= 1) return; c.strokeStyle = col; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / (a1 - a0 >= TAU ? n : n - 1)), p = E.out(k), q = lerp(r0, r1, p), l = (r1 - r0) * .5 * (1 - k); c.lineWidth = w * (1 - k * .6); c.beginPath(); c.moveTo(Math.cos(a) * q, Math.sin(a) * q * ry); c.lineTo(Math.cos(a) * (q + l), Math.sin(a) * (q + l) * ry); c.stroke(); } }

const CATS = [
  { id: 'line', name: '手繪箭頭' }, { id: 'solid', name: '圖示箭頭' }, { id: 'mark', name: '指示標記' }, { id: 'manga', name: '漫畫線' },
  { id: 'boom', name: '爆炸框' }, { id: 'emo', name: '情緒符號' }, { id: 'face', name: '表情包' }, { id: 'cny', name: '2027 羊年' },
  { id: 'icon', name: '動態圖示' }, { id: 'cam', name: '鏡頭運動' }
];
const FX = [], FXI = {};
// d=預設值  o=可調欄位  col=顏色欄名稱  box=外形大小  full=滿版
function add(cat, id, name, o, draw) { const f = { cat, id, name, draw, box: [1000, 1000], o: [], col: ['顏色'], ...o }; f.d = { c1: RED, c2: '#ffffff', c3: INK, w: 1, ...(o.d || {}) }; FX.push(f); FXI[id] = f; }
