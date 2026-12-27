// 場景算圖：圖層 + 鏡頭
const CAMS = [
  ['none', '無鏡頭'], ['punch', '突然放大'], ['shake', '震動'], ['push', '緩慢推進'], ['pull', '緩慢拉遠'], ['follow', '跟隨人物'],
  ['hand', '手持晃動'], ['beat', '心跳縮放'], ['pan', '左右橫移'], ['whip', '甩鏡入場'], ['roll', '旋轉衝入'], ['drop', '重擊下震']
];
const camName = id => (CAMS.find(c => c[0] === id) || CAMS[0])[1];
function followAt(keys, t) { const k = keys; if (!k || !k.length) return null; if (t <= k[0].t) return k[0]; for (let i = 1; i < k.length; i++) if (t <= k[i].t) { const u = E.io((t - k[i - 1].t) / (k[i].t - k[i - 1].t || 1)) * .35 + .65 * (t - k[i - 1].t) / (k[i].t - k[i - 1].t || 1); return { x: lerp(k[i - 1].x, k[i].x, u), y: lerp(k[i - 1].y, k[i].y, u) }; } return k[k.length - 1]; }
// 回傳：畫面中心對準的位置(0..1)、倍率、旋轉、位移
function camAt(S, t) {
  const m = S.cam, D = S.dur, a = m.amt, T = m.at * D, n = (s, f) => Math.sin(t * f * TAU + s) * .6 + Math.sin(t * f * 2.3 * TAU + s * 2.7) * .4, r = { fx: .5, fy: .5, z: 1, r: 0, dx: 0, dy: 0 };
  const aim = (z, k = 1) => { r.z = z; r.fx = lerp(.5, m.fx, k * (1 - 1 / z) * (z > 1 ? 1 : 0)); r.fy = lerp(.5, m.fy, k * (1 - 1 / z) * (z > 1 ? 1 : 0)); };
  switch (m.type) {
    case 'punch': { const q = E.back(P(t, T, T + .16)); aim(1 + a * 1.4 * Math.max(0, q)); const s = clamp(1 - (t - T) / .45) * (t >= T); r.dx = n(1, 11) * .02 * a * s; r.dy = n(4, 12) * .02 * a * s; break; }
    case 'shake': { const s = m.hold ? 1 : clamp(1 - (t - T) / Math.max(.3, D * .5)) * (t >= T); r.z = 1 + .1 * a; r.dx = n(1, 9) * .035 * a * s; r.dy = n(5, 10) * .035 * a * s; r.r = n(9, 7) * .025 * a * s; break; }
    case 'push': aim(1 + a * .9 * (t / D)); break;
    case 'pull': aim(1 + a * .9 * (1 - t / D)); break;
    case 'follow': { const q = m.keys && m.keys.length ? followAt(m.keys, t) : S.layers.some(l => l.fx === 'demo') ? { x: demoWalk(t, D), y: .64 } : { x: m.fx, y: m.fy }; const z = 1 + .35 + a * 1.1; r.z = lerp(1, z, m.ease ? E.io(P(t, 0, .6)) : 1); const h = .5 / r.z; r.fx = clamp(q.x, h, 1 - h); r.fy = clamp(q.y, h, 1 - h); break; }
    case 'hand': r.z = 1 + .12 * a; r.dx = n(2, .55) * .03 * a; r.dy = n(6, .7) * .026 * a; r.r = n(3, .4) * .02 * a; break;
    case 'beat': { const b = cyc(t, .85, D); aim(1 + .02 + a * .28 * (Math.exp(-b * 9) + .55 * (b > .22) * Math.exp(-(b - .22) * 10))); break; }
    case 'pan': r.z = 1 + .3 * a; r.fx = lerp(.5 - (1 - 1 / r.z) / 2, .5 + (1 - 1 / r.z) / 2, m.flip ? 1 - E.io(t / D) : E.io(t / D)); break;
    case 'whip': { const q = P(t, 0, .38), e = E.back(q); r.dx = (1 - e) * 1.25 * (m.flip ? -1 : 1); r.r = (1 - E.out(q)) * .12 * a; r.z = 1 + .12 * a; r.blur = (1 - q) * .1 * a; break; }
    case 'roll': { const q = E.out(P(t, 0, .6)); r.z = lerp(3.2, 1.02, q); r.r = (1 - q) * -2.4 * a; break; }
    case 'drop': { const s = Math.max(0, t - T); r.z = 1 + .08 * a + (t >= T ? .22 * a * Math.exp(-s * 7) : 0); r.dy = t >= T ? Math.cos(s * 42) * .05 * a * Math.exp(-s * 6) : 0; break; }
  }
  return r;
}
const _buf = {};
function buf(k, w, h) { k += w + 'x' + h; let b = _buf[k]; if (!b) { b = _buf[k] = document.createElement('canvas').getContext('2d'); } if (b.canvas.width !== w || b.canvas.height !== h) { b.canvas.width = w; b.canvas.height = h; } else { b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, w, h); } return b; }
// 單一圖層。media(id) 取得匯入圖片／影片
function drawLayer(c, L, S, t, W, H, media) {
  const f = FXI[L.fx]; let lt = t - (L.start || 0); if (lt < 0 || L.hide) return; lt *= L.speed || 1;
  const D = Math.max(.2, (S.dur - (L.start || 0)) * (L.speed || 1)), u = Math.min(W, H), left = (D - lt) / (L.speed || 1);
  const outK = L.out === 'none' ? 0 : 1 - clamp(left / Math.min(.45, S.dur * .25)); const wipe = L.out === 'wipe' && f && (f.o.includes('brush') || L.fx === 'm-hl' || L.fx === 'm-hl2' || L.fx === 's-swoosh');
  let al = L.op ?? 1; if ((L.out === 'fade' || (L.out === 'wipe' && !wipe)) && outK) al *= 1 - outK;
  const ip = P(lt, 0, .45); if (L.in === 'fade') al *= P(lt, 0, .4);
  if (al <= 0) return;
  const outline = L.ol > 0 && !(f && f.full), layerBuf = al < 1 || outline;
  const k = layerBuf ? buf('L', W, H) : c; k.save(); if (layerBuf) k.setTransform(c.getTransform());
  let sx = 1, sy = 1, dx = 0, dy = 0, ro = (L.rot || 0) * Math.PI / 180;
  if (L.in === 'pop') { sx = sy = E.el(P(lt, 0, .7)); } if (L.in === 'left') dx -= (1 - E.back(ip)) * W * .9; if (L.in === 'right') dx += (1 - E.back(ip)) * W * .9; if (L.in === 'up') dy += (1 - E.back(ip)) * H * .9; if (L.in === 'down') dy -= (1 - E.back(ip)) * H * .9;
  if (L.in === 'spin') { ro -= (1 - E.out(ip)) * 5; sx = sy = E.back(ip); } if (L.in === 'stamp') { sx = sy = lerp(2.6, 1, E.out(P(lt, 0, .22))); al *= P(lt, 0, .1); }
  const a = L.lamt ?? 1, per = v => wob(lt, v, D);
  switch (L.loop) { case 'bounce': { const h = Math.abs(Math.sin(cyc(lt, 1.2, D) * TAU)); dy -= h * .07 * u * a; sy *= 1 - (1 - h) ** 4 * .07 * a; sx *= 1 + (1 - h) ** 4 * .06 * a; break; } case 'sway': ro += per(1.3) * .12 * a; break; case 'pulse': sx *= 1 + per(.9) * .07 * a; sy *= 1 + per(.9) * .07 * a; break; case 'spin': ro += cyc(lt, 2, D) * TAU; break; case 'shake': dx += (hash(Math.floor(lt * 20)) - .5) * .035 * u * a; dy += (hash(Math.floor(lt * 20) + 50) - .5) * .035 * u * a; break; case 'float': dy += per(2) * .03 * u * a; ro += per(3) * .03 * a; break; case 'jelly': sx *= 1 + per(.6) * .07 * a; sy *= 1 - per(.6) * .07 * a; break; case 'nudge': dx += Math.max(0, per(.8)) * .05 * u * a * Math.cos(ro); dy += Math.max(0, per(.8)) * .05 * u * a * Math.sin(ro); break; }
  if (L.out === 'shrink') { sx *= 1 - E.in(outK); sy *= 1 - E.in(outK); }
  if (L.fx === 'media') {
    const m = media && media(L.mid); if (m) { const w = m.videoWidth || m.naturalWidth || m.width, h = m.videoHeight || m.naturalHeight || m.height, fit = L.fit === 'cover' ? Math.max(W / w, H / h) : Math.min(W / w, H / h); k.translate(L.x * W + dx, L.y * H + dy); k.rotate(ro); k.scale(fit * L.s * sx * (L.flip ? -1 : 1), fit * L.s * sy); k.drawImage(m, -w / 2, -h / 2); }
  } else if (f) {
    const tt = L.in !== 'auto' ? lt + 1.6 : lt, env = { W, H, u, tail: wipe ? E.io(outK) : 0, cx: L.x * W, cy: L.y * H };
    if (f.full) { k.translate(L.x * W, L.y * H); if (dx || dy || sx !== 1 || ro) { k.translate(dx, dy); if (L.fx !== 'demo') k.rotate(ro); k.scale(sx || 1e-4, sy || 1e-4); } }
    else { k.translate(L.x * W + dx, L.y * H + dy); k.rotate(ro); const s = u * L.s / 1000; k.scale(s * sx * (L.flip && !f.o.includes('flip') ? -1 : 1) || 1e-5, s * sy || 1e-5); }
    // 挖洞（空心箭頭）不能挖到底下圖層
    if (!layerBuf && L.head === 'hollow' && f.o.includes('head')) { const b = buf('L', W, H); b.save(); b.setTransform(k.getTransform()); f.draw(b, tt, L, D, env); b.restore(); k.restore(); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(b.canvas, 0, 0); c.restore(); return; }
    f.draw(k, tt, L, D, env);
  }
  k.restore();
  if (layerBuf) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = al;
    if (outline) { const b = buf('O', W, H); b.drawImage(k.canvas, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = L.olc || '#ffffff'; b.fillRect(0, 0, W, H); const r = L.ol / 1000 * u, o = buf('S', W, H); for (let i = 0; i < 20; i++) o.drawImage(b.canvas, Math.cos(i / 20 * TAU) * r, Math.sin(i / 20 * TAU) * r); o.drawImage(k.canvas, 0, 0); c.drawImage(o.canvas, 0, 0); }
    else c.drawImage(k.canvas, 0, 0);
    c.restore();
  }
}
function renderScene(c, S, t, W, H, media, noCam) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
  const m = !noCam && S.cam.type !== 'none' ? camAt(S, t) : null;
  const pass = (g, off = 0) => { for (const L of S.layers) { g.save(); if (m && (S.cam.scope === 'all' || L.fx === 'media' || L.fx === 'demo')) { g.translate(W / 2 + (m.dx + off) * W, H / 2 + m.dy * H); g.rotate(m.r); g.scale(m.z, m.z); g.translate(-m.fx * W, -m.fy * H); } drawLayer(g, L, S, t, W, H, media); g.restore(); } };
  pass(c);
}
