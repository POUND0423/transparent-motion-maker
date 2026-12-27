{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const a in p) a in e && a !== 'list' ? e[a] = p[a] : e.setAttribute(a, p[a]); e.append(...k); return e; };
const press = (b, v) => b.setAttribute('aria-pressed', !!v);
const PAL = ['#e0121b', '#ffd21f', '#17130f', '#ffffff', '#ff7a00', '#ff4f7b', '#1f74d8', '#17a34a', '#7a3fd0', '#6cc7f5'];
const IN = [['auto', '素材內建'], ['pop', '彈出'], ['stamp', '蓋章'], ['fade', '淡入'], ['left', '從左滑入'], ['right', '從右滑入'], ['up', '從下升起'], ['down', '從上落下'], ['spin', '旋轉飛入'], ['none', '直接出現']];
const LOOP = [['none', '不動'], ['nudge', '往前推'], ['bounce', '彈跳'], ['pulse', '脈動'], ['sway', '搖擺'], ['float', '漂浮'], ['jelly', '果凍'], ['shake', '抖動'], ['spin', '旋轉']];
const OUT = [['none', '停在畫面上'], ['wipe', '收筆／淡出'], ['fade', '淡出'], ['shrink', '縮小']];
const SIZES = [['1080×1080 方形', 1080, 1080], ['1080×1920 直式', 1080, 1920], ['1920×1080 橫式', 1920, 1080], ['512×512 貼圖', 512, 512], ['320×270 LINE 動態貼圖', 320, 270]];
const HEAD = [['open', '開口'], ['solid', '實心'], ['hollow', '空心'], ['none', '無']], BRUSH = [['brush', '毛筆飛白'], ['pen', '簽字筆'], ['dash', '虛線'], ['double', '雙線']];

const mk = (id, over = {}) => { const f = FXI[id]; return { fx: id, x: .5, y: .5, s: cat0(f), rot: 0, op: 1, in: 'auto', loop: 'none', lamt: 1, out: 'none', start: 0, speed: 1, seed: 0, ol: 0, olc: '#ffffff', ...JSON.parse(JSON.stringify(f.d)), ...over }; };
const cat0 = f => f.full ? 1 : ({ face: .92, boom: .85, cny: .85 })[f.cat] || .75;
const fresh = () => ({ w: 1080, h: 1080, dur: 3, fps: 30, cam: { type: 'none', amt: .5, at: .35, fx: .5, fy: .5, hold: true, scope: 'all', flip: false, ease: true, keys: [] }, vsnd: 1, audio: [], layers: [mk('f-lol')] });

let S = fresh(), sel = 0, tab = 'style', cat = 'line', now = 0, playing = !calm, bg = 'chk', pick = null, dirty = true, last = 0;
const media = new Map(), getM = id => media.get(id)?.el;
const names = L => L.fx === 'media' ? (media.get(L.mid)?.name || '匯入素材') : FXI[L.fx]?.name + (FXI[L.fx]?.o.includes('txt') && L.txt ? `「${L.txt.replace(/\n/g, '')}」` : '');

// ---- 存草稿、復原 ----
const KEY = 'fxmaker-1', undo = [], redo = []; let snap = JSON.stringify(S), hist;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(pack())); } catch (e) { } window.claude?.hot?.snapshot?.(() => pack()); };
const pack = () => ({ how: $('how-a').checked, S: { ...S, audio: [], layers: S.layers.filter(l => l.fx !== 'media') }, cat, tab });
const okS = s => s && Array.isArray(s.layers) && s.cam && s.w > 0 && s.layers.every(l => FXI[l.fx]);
const commit = (soon) => { dirty = true; clearTimeout(hist); const f = () => { const j = JSON.stringify(S); if (j !== snap) { undo.push(snap); if (undo.length > 80) undo.shift(); redo.length = 0; snap = j; } save(); btns(); }; soon ? hist = setTimeout(f, 350) : f(); };
const btns = () => { $('undo').disabled = !undo.length; $('redo').disabled = !redo.length; };
const back = (a, b) => { clearTimeout(hist); if (JSON.stringify(S) !== snap && a === undo) { a.push(snap); snap = JSON.stringify(S); } if (!a.length) return; b.push(snap); snap = a.pop(); S = JSON.parse(snap); sel = Math.min(sel, S.layers.length - 1); size(); panel(); marks(); save(); btns(); lit(); files(); };

// ---- 舞台 ----
const cv = $('cv'), cx = cv.getContext('2d'); let scale = 1;
function size() { const v = $('view'), pad = innerWidth < 640 ? 20 : 40, k = Math.min((v.clientWidth - pad) / S.w, (v.clientHeight - pad) / S.h); if (!(k > 0)) return; const w = Math.round(S.w * k), h = Math.round(S.h * k); cv.style.width = w + 'px'; cv.style.height = h + 'px'; $('wrap').style.width = w + 'px'; $('wrap').style.height = h + 'px'; const q = Math.min(1, Math.min(devicePixelRatio || 1, 1.5) * k, 900 / Math.max(S.w, S.h)); cv.width = Math.max(1, Math.round(S.w * q)); cv.height = Math.max(1, Math.round(S.h * q)); scale = k; dirty = true; }
const ro = new ResizeObserver(size); ro.observe($('view'));
const boxOf = L => { const u = Math.min(S.w, S.h); if (L.fx === 'media') { const m = getM(L.mid); if (!m) return null; const w = m.videoWidth || m.naturalWidth, h = m.videoHeight || m.naturalHeight, f = L.fit === 'cover' ? Math.max(S.w / w, S.h / h) : Math.min(S.w / w, S.h / h); return [w * f * L.s, h * f * L.s]; } const f = FXI[L.fx]; if (f.full) return null; const b = typeof f.box === 'function' ? f.box(L) : f.box; return [b[0] * L.s * u / 1000, b[1] * L.s * u / 1000]; };
function overlay() {
  const L = S.layers[sel], b = L && !L.hide && boxOf(L), o = $('box'); const hide = !b || (S.cam.type !== 'none' && playing) || pick; o.hidden = !!hide; if (hide) return;
  o.style.width = b[0] * scale + 'px'; o.style.height = b[1] * scale + 'px'; o.style.left = (L.x * S.w - b[0] / 2) * scale + 'px'; o.style.top = (L.y * S.h - b[1] / 2) * scale + 'px'; o.style.transform = `rotate(${L.rot}deg)`;
}
function marks() { const k = $('keys'); k.replaceChildren(); if (pick === 'follow' || (tab === 'cam' && S.cam.type === 'follow' && !playing)) S.cam.keys.forEach(q => { const i = el('i'); i.style.left = q.x * 100 + '%'; i.style.top = q.y * 100 + '%'; i.style.opacity = Math.abs(q.t - now) < .26 ? 1 : .45; k.append(i); }); if ((pick === 'aim' || tab === 'cam') && ['punch', 'push', 'pull', 'beat'].includes(S.cam.type) && !playing) { const i = el('i'); i.style.left = S.cam.fx * 100 + '%'; i.style.top = S.cam.fy * 100 + '%'; k.append(i); } }
const mmss = v => Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0'), secs = v => v >= 60 ? mmss(v) : +(+v).toFixed(2) + ' 秒';
const tip = (s, ms) => { const t = $('tip'); clearTimeout(tip.t); t.hidden = !s; t.textContent = s || ''; if (s && ms) tip.t = setTimeout(() => { t.hidden = true; }, ms); };

// 影片素材的時間
const vt = (L, v, t) => { const d = v.duration || 1; return ((Math.max(0, t - L.start) * L.speed) % d + d) % d; };
const vids = (sc = S) => sc.layers.filter(l => l.fx === 'media' && getM(l.mid)?.tagName === 'VIDEO').map(l => [l, getM(l.mid)]);
const prep = async (t, sc = S, skip) => { for (const [L, v] of vids(sc)) { v.pause(); if (skip?.has(L.mid)) continue; const q = Math.min(vt(L, v, t), Math.max(0, v.duration - .02)); if (Math.abs(v.currentTime - q) > .004) await new Promise(r => { let d = 0; const f = () => { if (!d) { d = 1; v.removeEventListener('seeked', f); r(); } }; v.addEventListener('seeked', f); v.currentTime = q; setTimeout(f, 1500); }); } };
const sounds = new Map(); let ears = false;
const hush = () => { for (const s of sounds.values()) s.el.pause(); for (const [, v] of vids()) v.pause(); };
const setEars = v => { ears = v; $('ears').textContent = v ? '聲音開' : '聲音關'; press($('ears'), v); };
function hearing() { for (const A of S.audio) { const s = sounds.get(A.aid); if (!s) continue; const L = s.dur - A.off, p = now - A.start, on = playing && ears && p >= 0 && L > 0 && (A.loop || p < L); if (!on) { if (!s.el.paused) s.el.pause(); continue; } const q = A.off + p % L; s.el.volume = clamp(A.vol * (A.fade ? clamp((S.dur - now) / Math.min(2, S.dur / 3)) : 1)); if (Math.abs(s.el.currentTime - q) > .3) s.el.currentTime = q; if (s.el.paused) s.el.play().catch(() => { }); } }
function sync() { hearing(); for (const [L, v] of vids()) { v.muted = !ears || !L.main || !(S.vsnd > 0); v.volume = clamp(S.vsnd); const q = vt(L, v, now); if (playing) { v.playbackRate = clamp(L.speed, .25, 4); if (v.paused) v.play().catch(() => { }); if (Math.abs(v.currentTime - q) > .3) v.currentTime = q; } else { if (!v.paused) v.pause(); if (Math.abs(v.currentTime - q) > .03 && !v.seeking) v.currentTime = q; } } }

let busy = false, thumbT = 0;
function loop(ts) {
  requestAnimationFrame(loop); if (busy) return; const dt = Math.min(.1, (ts - last) / 1000 || 0); last = ts;
  if (playing) { now += dt; if (now >= S.dur) now %= S.dur; dirty = true; }
  if (vids().length || S.audio.length) { sync(); dirty = true; }
  if (dirty) { renderScene(cx, S, now, cv.width, cv.height, getM, !!pick); $('scrub').value = now / S.dur; $('clock').textContent = (S.dur >= 60 ? mmss(now) + '／' + mmss(S.dur) : now.toFixed(2) + '／' + +S.dur.toFixed(2) + ' 秒'); overlay(); dirty = false; }
  if (ts - thumbT > 85 && (!calm || thumbs.some(t => !t.done))) { thumbT = ts; drawThumbs(ts / 1000); }
}
const setPlay = v => { playing = v; $('play').textContent = v ? '暫停' : '播放'; dirty = true; marks(); };

// ---- 素材庫 ----
let thumbs = [];
const seen = new IntersectionObserver(es => es.forEach(e => { const t = thumbs.find(q => q.cv === e.target); if (t) t.vis = e.isIntersecting; }), { root: null });
function gallery() {
  seen.disconnect(); $('cats').replaceChildren(...CATS.map(c => { const b = el('button', { id: 'cat-' + c.id, role: 'tab', textContent: c.name, onclick() { cat = c.id; gallery(); save(); } }); b.setAttribute('aria-selected', c.id === cat); return b; }));
  const list = cat === 'cam' ? CAMS.map(([id, name]) => ({ id, name, cam: 1 })) : FX.filter(f => f.cat === cat);
  thumbs = list.map(f => {
    const q = el('canvas', { width: 144, height: 144 }), sc = f.cam ? { w: 144, h: 144, dur: 2.4, fps: 12, cam: { type: f.id, amt: .6, at: .35, fx: .5, fy: .62, hold: true, scope: 'all', keys: [], ease: true }, layers: [{ ...mk0, fx: 'demo' }] } : { w: 144, h: 144, dur: 2.6, fps: 12, cam: { type: 'none' }, layers: [mk(f.id, { s: Math.max(cat0(f), f.cat === 'face' ? .98 : .86) })] };
    const b = el('button', { title: f.name, onclick: () => f.cam ? setCam(f.id) : choose(f.id) }, q, el('span', { textContent: f.name })); b.id = 'fx-' + f.id; seen.observe(q); return { cv: q, c: q.getContext('2d'), sc, b, f, vis: true };
  });
  $('how').hidden = cat === 'cam'; $('grid').replaceChildren(...thumbs.map(t => t.b)); $('grid').scrollTop = 0; lit();
}
const mk0 = { x: .5, y: .5, s: 1, rot: 0, op: 1, in: 'auto', loop: 'none', out: 'none', start: 0, speed: 1 };
const lit = () => { $('nocam').hidden = S.cam.type === 'none'; $('nocam').textContent = '關閉鏡頭：' + camName(S.cam.type); litT(); };
$('nocam').onclick = () => setCam('none');
const litT = () => thumbs.forEach(t => press(t.b, t.f.cam ? S.cam.type === t.f.id : S.layers[sel]?.fx === t.f.id));
function drawThumbs(t) { for (const q of thumbs) if (q.vis && !(calm && q.done)) { q.c.save(); renderScene(q.c, q.sc, calm ? 1.4 : t % 3.2 > 2.59 ? 2.59 : t % 3.2, 144, 144, () => null); q.c.restore(); q.done = calm; } }
function choose(id) {
  const own = S.layers.filter(l => l.fx !== 'media' && l.fx !== 'demo'), solo = $('how-r').checked, old = own.length === 1 ? own[0] : null;
  if (solo) { let n = mk(id); if (own.length > 1) tip('只留下這一個，按「復原」可找回剛才的圖層', 3000); if (old) { if (!FXI[id].full && !FXI[old.fx].full) Object.assign(n, { x: old.x, y: old.y, rot: old.rot, s: old.s }); n.start = old.start; if (FXI[id].cat === FXI[old.fx].cat) for (const k of ['w', 'brush', 'head', 'loop', 'lamt', 'out', 'in', 'char', 'font', 'boil', 'speed', 'op', 'ol', 'olc', 'fps']) if (k in old && (k in n)) n[k] = old[k]; if (n.char && n.char === old.char) { n.c1 = old.c1; n.c2 = old.c2; n.c3 = old.c3; n.c4 = old.c4; } else if (['line', 'mark'].includes(FXI[id].cat) && FXI[id].cat === FXI[old.fx].cat && !id.startsWith('m-hl')) { n.c1 = old.fx.startsWith('m-hl') ? RED : old.c1; } if (id.startsWith('m-hl') !== old.fx.startsWith('m-hl')) n.op = FXI[id].d.op || 1; } only(n); }
  else { S.layers.push(mk(id)); sel = S.layers.length - 1; }
  if (tab === 'cam' || tab === 'lay') tab = 'style'; restart(S.layers[sel].start); commit(); panel(); lit(); fonts();
}
// 只留這一個素材；自己匯入的圖片、影片保留
const only = n => { S.layers = [...S.layers.filter(l => l.fx === 'media').slice(0, 1), n]; sel = S.layers.length - 1; };
const restart = t => { now = Math.max(0, (t || 0) - .05); if (!playing) now = Math.min(S.dur - .01, (t || 0) + 1.4); };
function setCam(id) { S.cam.type = id; if (id === 'follow' && !S.layers.some(l => l.fx === 'media' || l.fx === 'demo')) addDemo(); tab = 'cam'; now = 0; commit(); panel(); lit(); }
const addDemo = () => { S.layers.unshift({ ...mk0, fx: 'demo' }); sel++; };
let fontT; const fonts = () => { clearTimeout(fontT); fontT = setTimeout(() => { const j = [...S.layers, ...thumbs.flatMap(t => t.sc.layers)].filter(l => l.fx !== 'media').map(l => [l.font || 'black', (l.txt || '') + (l.txt2 || '') + '福0123456789%Zz']); j.push(['comic', 'Zz0123456789']); Promise.all(j.map(([f, s]) => document.fonts.load(fontCss(f, 40), s).catch(() => { }))).then(() => { dirty = true; thumbs.forEach(t => t.done = false); }); }, 60); };

// ---- 調整面板 ----
const ROW = (label, out, ...k) => el('div', { className: 'f' }, el('label', { htmlFor: k[0].id || '' }, label, ...(out ? [out] : [])), ...k);
const live = () => { dirty = true; commit(1); };
const slide = (o, k, label, a, b, st, fmt = v => v, cb) => { const u = el('output', { textContent: fmt(o[k]) }), i = el('input', { type: 'range', id: 'p-' + k, min: a, max: b, step: st }); i.value = o[k]; i.oninput = () => { o[k] = +i.value; u.textContent = fmt(o[k]); cb?.(); live(); }; return ROW(label, u, i); };
const pct = v => Math.round(v * 100) + '%';
const drop = (o, k, label, list, cb) => { const s = el('select', { id: 'p-' + k }, ...list.map(([v, n]) => el('option', { value: v, textContent: n }))); s.value = o[k]; s.onchange = () => { o[k] = s.value; cb?.(); commit(); }; return ROW(label, null, s); };
const seg = (o, k, label, list, cb) => { const d = el('div', { className: 'seg' }, ...list.map(([v, n]) => { const b = el('button', { textContent: n, id: `p-${k}-${v}`, onclick() { o[k] = v; [...d.children].forEach(q => press(q, q === b)); cb?.(); commit(); } }); press(b, o[k] === v); return b; })); return el('div', { className: 'f' }, el('span', { textContent: label }), d); };
const tick = (o, k, label, cb) => { const i = el('input', { type: 'checkbox', id: 'p-' + k, checked: !!o[k], onchange() { o[k] = i.checked; cb?.(); commit(); } }); return el('label', { className: 'tg' }, i, label); };
const note = s => el('p', { className: 'note', textContent: s });
const btn = (s, f, id) => el('button', { textContent: s, onclick: f, ...(id ? { id } : {}) });
const words = (L, k, label) => { const i = el('textarea', { id: 'p-' + k, rows: 2, value: L[k] || '' }); i.oninput = () => { L[k] = i.value; live(); fonts(); }; return ROW(label, null, i); };

const PANES = {
  style(L) {
    if (!L) return [note('還沒有素材。從素材庫點一個，或匯入圖片、影片。')];
    if (L.fx === 'demo') return [note('這是示範畫面，匯入自己的圖片或影片後會自動換掉。'), btn('移除示範畫面', () => del(sel), 'p-rmdemo')];
    const f = FXI[L.fx], o = f?.o || [], r = [];
    if (L.fx === 'media') r.push(seg(L, 'fit', '填滿方式', [['cover', '填滿畫面'], ['contain', '完整顯示']]));
    if (o.includes('txt')) r.push(words(L, 'txt', '文字')); if (o.includes('txt2')) r.push(words(L, 'txt2', '按下後的文字'));
    if (o.includes('font')) r.push(drop(L, 'font', '字體', Object.entries(FONTS).map(([k, v]) => [k, v[0]]), fonts));
    if (o.includes('char')) r.push(seg(L, 'char', '角色', Object.entries(CHARS).map(([k, v]) => [k, v[0]]), () => { L.c1 = CHARS[L.char][1]; L.c2 = CHARS[L.char][2]; panel(); }));
    if (f) {
      const cols = f.col.map((n, i) => { const k = 'c' + (i + 1), q = el('input', { type: 'color', id: 'p-' + k, value: L[k] || '#ffffff' }); q.oninput = () => { L[k] = q.value; live(); }; return el('label', {}, q, n); });
      r.push(el('div', { className: 'f' }, el('span', { textContent: '顏色' }), el('div', { className: 'cols' }, ...cols), el('div', { className: 'pal' }, ...PAL.map(p => { const b = el('button', { title: '主色 ' + p, ariaLabel: '主色 ' + p, onclick() { L.c1 = p; commit(); panel(); } }); b.style.background = p; return b; }))));
    }
    if (o.includes('brush')) r.push(seg(L, 'brush', '筆觸', BRUSH)); if (o.includes('head')) r.push(seg(L, 'head', '箭頭', HEAD));
    if (o.includes('w')) r.push(slide(L, 'w', '粗細', .3, 2.5, .05, pct));
    if (o.includes('asp')) r.push(slide(L, 'asp', '寬高比', .3, 5, .05, v => (+v).toFixed(2)));
    if (o.includes('n')) r.push(f.cat === 'manga' ? slide(L, 'n', '密度', 8, 220, 1) : L.fx === 'i-bar' ? slide(L, 'n', '停在', 1, 100, 1, v => v + '%') : slide(L, 'n', '數量', 1, ['c-conf', 'c-plum'].includes(L.fx) ? 200 : L.fx === 'i-star5' ? 5 : 40, 1));
    if (o.includes('hole')) r.push(slide(L, 'hole', '中間留空', .05, 1.4, .01, pct)); if (o.includes('fps')) r.push(slide(L, 'fps', '換線速度', 2, 24, 1, v => '每秒 ' + v + ' 次'));
    if (o.includes('boil')) r.push(slide(L, 'boil', '手繪抖動', 0, 3, .1, pct));
    if (!f?.full) r.push(slide(L, 'ol', '貼紙白邊', 0, 40, 1, v => v ? v : '無'), el('div', { className: 'cols' }, el('label', {}, Object.assign(el('input', { type: 'color', id: 'p-olc', value: L.olc || '#ffffff' }), { oninput(e) { L.olc = e.target.value; live(); } }), '邊的顏色')));
    r.push(slide(L, 'op', '不透明度', .05, 1, .01, pct)); return r;
  },
  move(L) {
    if (!L || L.fx === 'demo') return [note('先選一個素材。')]; const full = FXI[L.fx]?.full, r = [];
    r.push(drop(L, 'in', '進場', IN, () => { now = Math.max(0, L.start - .05); }), seg(L, 'loop', '持續動作', LOOP), slide(L, 'lamt', '動作幅度', .2, 3, .1, pct), seg(L, 'out', '結尾', OUT));
    r.push(slide(L, 'speed', '速度', .25, 3, .05, v => (+v).toFixed(2) + ' 倍'), slide(L, 'start', '幾秒後出現', 0, Math.max(.5, S.dur - .5), .05, v => (+v).toFixed(2) + ' 秒'));
    if (!full) r.push(slide(L, 's', '大小', .05, 2.5, .01, pct), slide(L, 'rot', '角度', -180, 180, 1, v => v + '°'), tick(L, 'flip', '左右翻轉'));
    r.push(btn('放到正中央', () => { L.x = L.y = .5; commit(); }, 'p-center')); return r;
  },
  cam() {
    const m = S.cam, r = [drop(m, 'type', '鏡頭運動', CAMS, () => { if (m.type === 'follow' && !S.layers.some(l => l.fx === 'media' || l.fx === 'demo')) addDemo(); now = 0; panel(); lit(); })], has = S.layers.some(l => l.fx === 'media'), demo = S.layers.some(l => l.fx === 'demo');
    if (!has) r.push(note(demo ? '目前是示範畫面。匯入你的圖片或影片，鏡頭就會套在上面。' : '鏡頭會套在整個畫面上，背景仍是透明的。想讓鏡頭帶著人物或場景走，先匯入圖片或影片。'), el('div', { className: 'seg' }, btn('匯入圖片／影片', () => $('file').click(), 'p-imp'), demo ? btn('移除示範畫面', () => del(S.layers.findIndex(l => l.fx === 'demo')), 'p-rmdemo') : btn('放入示範畫面', () => { addDemo(); commit(); panel(); }, 'p-demo')));
    if (m.type === 'none') return r;
    if (m.type !== 'pan') r.push(slide(m, 'amt', m.type === 'follow' ? '放大程度' : '強度', .05, 1.5, .01, pct)); else r.push(slide(m, 'amt', '移動距離', .1, 1.5, .01, pct));
    if (['punch', 'drop'].includes(m.type) || (m.type === 'shake' && !m.hold)) r.push(slide(m, 'at', '發生在', 0, .95, .01, v => (v * S.dur).toFixed(2) + ' 秒'));
    if (m.type === 'shake') r.push(tick(m, 'hold', '從頭到尾一直震', panel)); if (['pan', 'whip'].includes(m.type)) r.push(tick(m, 'flip', '反方向'));
    if (['punch', 'push', 'pull', 'beat'].includes(m.type)) r.push(btn('在畫面上點選要對準的位置', () => startPick('aim'), 'p-aim'));
    if (m.type === 'follow') {
      r.push(el('div', { className: 'f' }, el('span', { textContent: '人物位置' }), el('div', { className: 'seg' }, btn(m.keys.length ? '繼續標記' : '標記人物', () => startPick('follow'), 'p-mark'), btn('自動追蹤', track, 'p-track'), Object.assign(btn('清除標記', () => { m.keys = []; commit(); panel(); marks(); }, 'p-clr'), { disabled: !m.keys.length }))));
      r.push(note(m.keys.length ? `已有 ${m.keys.length} 個標記點，鏡頭會依序跟過去。` : demo ? '示範畫面的小羊會自動跟隨。自己的影片：先標記第一格的人物，再按自動追蹤。' : '先在第一格點人物，再按自動追蹤；或每隔半秒點一次，手動標出路線。'), tick(m, 'ease', '開頭由遠推近'));
    }
    r.push(seg(m, 'scope', '鏡頭影響', [['all', '全部圖層'], ['media', '只有匯入的畫面']])); return r;
  },
  snd() {
    const r = [btn('加入音檔', () => $('afile').click(), 'p-addsnd')], M = mainL() && media.get(mainL().mid); if (M && M.dur) r.push(slide(S, 'vsnd', '影片原本的聲音', 0, 1.5, .05, v => v ? pct(v) : '靜音'));
    if (!S.audio.length) r.push(note('可以加入 MP3、WAV、M4A 等音檔當配樂或旁白，能加好幾個。聲音只有 MP4 和 WebM 會帶到，GIF 和 APNG 沒有聲音。'));
    S.audio.forEach((A, i) => { const s = sounds.get(A.aid); if (!s) return; const id = (o, k) => { for (const e of o.querySelectorAll('[id]')) e.id += '-' + i; return o; };
      r.push(el('div', { className: 'snd' }, el('div', { className: 'two' }, el('b', { textContent: s.name }), btn('移除', () => { s.el.pause(); S.audio.splice(i, 1); commit(); panel(); }, 'p-rmsnd-' + i)), id(slide(A, 'vol', '音量', 0, 1.5, .05, v => v ? pct(v) : '靜音')), id(slide(A, 'start', '從影片第幾秒開始', 0, Math.max(1, S.dur), .1, secs)), id(slide(A, 'off', '略過音檔開頭', 0, Math.max(1, Math.floor(s.dur - .5)), .1, secs)), id(tick(A, 'loop', '播完再重複')), id(tick(A, 'fade', '結尾慢慢變小聲')), ...(M && M.dur ? [] : [btn(`影片長度改成跟音檔一樣（${secs(s.dur)}）`, () => { S.dur = Math.max(.5, Math.floor((s.dur - A.off + A.start) * 100) / 100); now = 0; commit(); panel(); }, 'p-fit-' + i)]))); });
    return r;
  },
  lay() {
    const r = [el('div', { className: 'f' }, el('span', { textContent: '圖層（上面的在前）' }), ...S.layers.map((L, i) => { const a = btn(names(L), () => { sel = i; tab = 'style'; panel(); lit(); dirty = true; }, 'l-' + i); press(a, i === sel); const mv = (d, s) => { const b = btn(s, () => { const j = i + d; [S.layers[i], S.layers[j]] = [S.layers[j], S.layers[i]]; if (sel === i) sel = j; else if (sel === j) sel = i; commit(); panel(); }); b.disabled = !S.layers[i + d]; b.ariaLabel = d > 0 ? '往前一層' : '往後一層'; return b; }; const h = btn(L.hide ? '顯' : '隱', () => { L.hide = !L.hide; commit(); panel(); }); h.ariaLabel = L.hide ? '顯示圖層' : '隱藏圖層'; return el('div', { className: 'lay' }, a, mv(1, '↑'), mv(-1, '↓'), h); }).reverse())];
    r.push(el('div', { className: 'seg' }, btn('複製', () => { const L = S.layers[sel]; if (!L) return; S.layers.splice(sel + 1, 0, { ...JSON.parse(JSON.stringify(L)), x: L.x + .05, y: L.y + .05 }); sel++; commit(); panel(); }, 'p-dup'), btn('刪除', () => del(sel), 'p-del'), btn('全部清空', () => { S.layers = []; S.cam.type = 'none'; S.cam.keys = []; sel = -1; commit(); panel(); lit(); }, 'p-wipe')));
    const cur = SIZES.findIndex(q => q[1] === S.w && q[2] === S.h), o = { sz: cur }; r.push(drop(o, 'sz', '畫面大小', [...SIZES.map((q, i) => [i, q[0]]), [-1, '自訂']], () => { const q = SIZES[o.sz]; if (q) { S.w = q[1]; S.h = q[2]; if (q[1] === 320) { S.dur = Math.min(4, Math.max(1, Math.round(S.dur))); S.fps = Math.floor(20 / S.dur); } else if (S.fps < 12) S.fps = 30; } size(); panel(); }));
    const num = (k, l) => { const i = el('input', { type: 'number', id: 'p-' + k, min: 64, max: 3840, value: S[k] }); i.onchange = () => { S[k] = Math.round(clamp(+i.value || 1080, 64, 3840)); size(); commit(); panel(); }; return ROW(l, null, i); }; r.push(el('div', { className: 'two' }, num('w', '寬'), num('h', '高')));
    const line = S.w === 320 && S.h === 270; r.push(slide(S, 'dur', '長度', line ? 1 : .5, line ? 4 : longest(), line ? 1 : mainL() ? .1 : .5, secs, () => { now %= S.dur; if (line) S.fps = Math.min(S.fps, Math.floor(20 / S.dur)); })); if (!line) { const i = el('input', { type: 'number', id: 'p-durn', min: .2, step: 'any', value: +S.dur.toFixed(2) }); i.onchange = () => { S.dur = Math.max(.2, +i.value || 3); now %= S.dur; commit(); panel(); }; r.push(ROW('直接輸入秒數（沒有上限）', null, i)); } r.push(line ? note(`LINE 動態貼圖：5 到 20 格、1 到 4 整數秒、每張小於 1 MB。目前 ${S.dur} 秒 × 每秒 ${S.fps} 格 = ${S.dur * S.fps} 格。`) : seg(S, 'fps', '每秒格數', [[12, '12'], [15, '15'], [24, '24'], [30, '30'], [60, '60']])); return r;
  }
};
const TABS = [['style', '外觀'], ['move', '動作'], ['cam', '鏡頭'], ['lay', '圖層畫布'], ['snd', '聲音']];
function panel() { $('tabs').replaceChildren(...TABS.map(([k, n]) => { const b = el('button', { id: 'tab-' + k, role: 'tab', textContent: n, onclick() { tab = k; panel(); } }); b.setAttribute('aria-selected', k === tab); return b; })); const y = panel.t === tab ? $('body').scrollTop : 0, a = document.activeElement?.id; $('body').replaceChildren(...PANES[tab](S.layers[sel])); $('body').scrollTop = y; if (a && $('body').contains($(a))) $(a).focus({ preventScroll: true }); panel.t = tab; marks(); dirty = true; }
function del(i) { if (i < 0 || !S.layers[i]) return; S.layers.splice(i, 1); if (sel >= i) sel = Math.max(S.layers.length ? 0 : -1, sel - 1); commit(); panel(); lit(); }

// ---- 標記與追蹤 ----
function startPick(k) { pick = k; setPlay(false); if (k === 'follow' && !S.cam.keys.length) now = 0; tip(k === 'aim' ? '點一下鏡頭要對準的位置' : `點 ${now.toFixed(1)} 秒時的人物位置，按 Esc 或「播放」結束`); dirty = true; marks(); }
function endPick() { if (!pick) return; pick = null; tip(); panel(); marks(); dirty = true; }
let halt = false;
async function track() {
  const m = S.cam, src = S.layers.filter(l => l.fx === 'media' || l.fx === 'demo'); if (!src.length) return tip('先匯入一段影片', 3000);
  if (!m.keys.length) { startPick('follow'); return tip('先點第一格的人物，再按一次「自動追蹤」'); }
  endPick(); setPlay(false); busy = true; tip('追蹤中…'); const W = 200, H = Math.round(200 * S.h / S.w), q = document.createElement('canvas'); q.width = W; q.height = H; const g = q.getContext('2d', { willReadFrequently: true }), R = Math.round(Math.min(W, H) * .09), one = { ...S, layers: src };
  const gray = async t => { await prep(t); renderScene(g, one, t, W, H, getM, true); const d = g.getImageData(0, 0, W, H).data, o = new Float32Array(W * H * 3); for (let i = 0; i < W * H; i++) { o[i * 3] = d[i * 4]; o[i * 3 + 1] = d[i * 4 + 1]; o[i * 3 + 2] = d[i * 4 + 2]; } return o; };
  const px = (a, x, y, c) => a[(clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1)) * 3 + c];
  try {
    const k0 = m.keys[0]; let x = Math.round(k0.x * W), y = Math.round(k0.y * H), T = null; const keys = [{ t: k0.t, x: k0.x, y: k0.y }], st = clamp(S.dur / 1200, .1, 1), grab = (a, k) => { const n = new Float32Array((2 * R + 1) ** 2 * 3); let i = 0; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) for (let c = 0; c < 3; c++, i++) n[i] = T ? lerp(T[i], px(a, x + u, y + v, c), k) : px(a, x + u, y + v, c); T = n; };
    grab(await gray(k0.t), 1); const SR = Math.round(W * .09);
    halt = false; for (let t = k0.t + st; t < S.dur && !halt; t += st) {
      const a = await gray(Math.min(t, S.dur - .01)); let best = 1e18, bx = x, by = y;
      for (let dy = -SR; dy <= SR; dy += 1) for (let dx = -SR; dx <= SR; dx += 1) { let s = (dx * dx + dy * dy) * 2; for (let v = -R; v <= R && s < best; v += 2) for (let u = -R; u <= R; u += 2) { const i = ((v + R) * (2 * R + 1) + u + R) * 3; for (let c = 0; c < 3; c++) s += Math.abs(T[i + c] - px(a, x + dx + u, y + dy + v, c)); } if (s < best) { best = s; bx = x + dx; by = y + dy; } }
      x = clamp(bx, 0, W - 1); y = clamp(by, 0, H - 1); grab(a, .12); keys.push({ t: +t.toFixed(3), x: x / W, y: y / H }); tip(`追蹤中 ${Math.round(t / S.dur * 100)}%，按 Esc 停止`); await new Promise(r => setTimeout(r));
    }
    const sm = keys.map((k, i) => { const w = keys.slice(Math.max(0, i - 2), i + 3); return { t: k.t, x: w.reduce((p, c) => p + c.x, 0) / w.length, y: w.reduce((p, c) => p + c.y, 0) / w.length }; });
    m.keys = sm; commit(); tip('追蹤完成，播放看看。跟丟的話，清除後改用手動標記', 4500);
  } catch (e) { tip('追蹤失敗：' + e.message, 4000); }
  busy = false; now = 0; setPlay(true); panel();
}

// ---- 舞台操作 ----
const at0 = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
let drag = null;
$('view').addEventListener('pointerdown', e => {
  if (e.target === $('hand')) { const L = S.layers[sel], r = cv.getBoundingClientRect(), ox = r.left + L.x * r.width, oy = r.top + L.y * r.height; drag = { m: 'size', L, ox, oy, d: Math.hypot(e.clientX - ox, e.clientY - oy), a: Math.atan2(e.clientY - oy, e.clientX - ox), s: L.s, rot: L.rot }; $('view').setPointerCapture(e.pointerId); return; }
  const [x, y] = at0(e);
  if (pick) { if (x < 0 || y < 0 || x > 1 || y > 1) return; if (pick === 'aim') { S.cam.fx = x; S.cam.fy = y; commit(); endPick(); now = 0; setPlay(true); } else { const k = S.cam.keys.filter(q => Math.abs(q.t - now) > .12); k.push({ t: +now.toFixed(3), x, y }); S.cam.keys = k.sort((a, b) => a.t - b.t); commit(); const nx = now + .5; if (nx < S.dur) { now = nx; tip(`點 ${now.toFixed(1)} 秒時的人物位置，或直接按「自動追蹤」`); panel(); } else endPick(); dirty = true; marks(); } return; }
  let hit = -1; for (let i = S.layers.length - 1; i >= 0; i--) { const L = S.layers[i], b = !L.hide && boxOf(L); if (!b) continue; const dx = (x - L.x) * S.w, dy = (y - L.y) * S.h, a = -L.rot * Math.PI / 180, u = dx * Math.cos(a) - dy * Math.sin(a), v = dx * Math.sin(a) + dy * Math.cos(a); if (Math.abs(u) < b[0] / 2 && Math.abs(v) < b[1] / 2) { hit = i; break; } }
  const cur = S.layers[sel]; if (hit < 0) { if (cur && FXI[cur.fx]?.full && cur.fx !== 'demo') hit = sel; else return; }
  if (hit !== sel) { sel = hit; panel(); lit(); } const L = S.layers[sel]; drag = { m: 'move', L, x, y, lx: L.x, ly: L.y }; $('view').setPointerCapture(e.pointerId); dirty = true;
});
$('view').addEventListener('pointermove', e => { if (!drag) return; const L = drag.L; if (drag.m === 'move') { const [x, y] = at0(e); let a = drag.lx + x - drag.x, b = drag.ly + y - drag.y; if (Math.abs(a - .5) < .012) a = .5; if (Math.abs(b - .5) < .012) b = .5; L.x = clamp(a, -.3, 1.3); L.y = clamp(b, -.3, 1.3); } else { L.s = clamp(drag.s * Math.hypot(e.clientX - drag.ox, e.clientY - drag.oy) / (drag.d || 1), .05, 4); let r = drag.rot + (Math.atan2(e.clientY - drag.oy, e.clientX - drag.ox) - drag.a) * 180 / Math.PI; r = ((r + 540) % 360) - 180; for (const q of [-180, -90, 0, 90, 180]) if (Math.abs(r - q) < 4) r = q; L.rot = Math.round(r); } dirty = true; overlay(); });
for (const k of ['pointerup', 'pointercancel']) $('view').addEventListener(k, () => { if (drag) { drag = null; commit(); if (tab === 'move') panel(); } });
addEventListener('keydown', e => {
  if (e.key === 'Escape') { halt = true; endPick(); } if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range' || $('dlg').open) return; const L = S.layers[sel], z = e.ctrlKey || e.metaKey;
  if (z && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? back(redo, undo) : back(undo, redo); } else if (z && e.key.toLowerCase() === 'y') { e.preventDefault(); back(redo, undo); }
  else if (e.key === 'Delete' || e.key === 'Backspace') del(sel); else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('play').click(); }
  else if (L && e.key.startsWith('Arrow') && e.target.type !== 'range') { e.preventDefault(); const d = e.shiftKey ? .05 : .005; L.x += { ArrowLeft: -d, ArrowRight: d }[e.key] || 0; L.y += { ArrowUp: -d, ArrowDown: d }[e.key] || 0; live(); }
});
$('play').onclick = () => { if (pick) { endPick(); now = 0; setPlay(true); } else setPlay(!playing); };
$('scrub').oninput = e => { setPlay(false); now = Math.min(S.dur - .001, e.target.value * S.dur); dirty = true; marks(); if (pick === 'follow') tip(`點 ${now.toFixed(1)} 秒時的人物位置`); };
$('undo').onclick = () => back(undo, redo); $('redo').onclick = () => back(redo, undo);
const BGS = [['chk', '透明格', ''], ['#ffffff', '白', '#ffffff'], ['#17130f', '黑', '#17130f'], ['#00b140', '綠幕', '#00b140']];
BGS.forEach(([k, n, c]) => { const b = el('button', { title: n, ariaLabel: '預覽底色：' + n, id: 'bg-' + n, onclick() { bg = k; [...$('bgs').children].forEach(q => press(q, q === b)); $('wrap').className = k === 'chk' ? 'chk' : ''; $('wrap').style.background = c; } }); if (k === 'chk') { b.style.background = 'repeating-conic-gradient(#bbb 0 25%,#fff 0 50%) 0 0/12px 12px'; } else b.style.background = c; press(b, k === bg); $('bgs').append(b); });
$('rand').onclick = () => { const r = a => a[Math.floor(Math.random() * a.length)], f = r(FX.filter(q => !q.full)), n = mk(f.id, { x: .5, y: .5, s: cat0(f), loop: r(LOOP)[0], in: r(['auto', 'auto', 'pop', 'stamp', 'spin', 'up']) }); if (n.loop === 'spin' && f.cat !== 'solid') n.loop = 'sway'; if (['line', 'solid', 'mark'].includes(f.cat)) { n.c1 = r(PAL.filter(c => c !== '#ffffff')); if (n.brush) n.brush = r(BRUSH)[0]; if (n.head) n.head = r(HEAD.slice(0, 3))[0]; n.ol = r([0, 0, 14]); } if (n.char) { n.char = r(Object.keys(CHARS)); n.c1 = CHARS[n.char][1]; n.c2 = CHARS[n.char][2]; } if ($('how-r').checked) only(n); else { S.layers.push(n); sel = S.layers.length - 1; } tab = 'style'; now = 0; commit(); if (cat !== f.cat) { cat = f.cat; gallery(); } panel(); lit(); fonts(); };

// ---- 匯入 ----
$('imp').onclick = () => $('file').click();
$('file').onchange = async e => { const l = [...e.target.files]; e.target.value = ''; await takeAll(l); };
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); takeAll([...e.dataTransfer.files]); });
$('snd').onclick = () => $('afile').click(); $('ears').onclick = () => { setEars(!ears); dirty = true; };
$('afile').onchange = async e => { const l = [...e.target.files]; e.target.value = ''; await addSound(l); };
async function addSound(list) {
  let n = 0; for (const f of list) { const a = new Audio(); a.preload = 'auto'; tip('讀取音檔…'); try { await new Promise((r, j) => { a.onloadedmetadata = r; a.onerror = () => j(new Error(f.name + ' 打不開，請換成 MP3、WAV 或 M4A')); a.src = URL.createObjectURL(f); setTimeout(() => j(new Error(f.name + ' 讀取逾時')), 15000); }); let d = a.duration; if (!isFinite(d)) { a.currentTime = 1e7; await new Promise(r => { a.ondurationchange = r; setTimeout(r, 1500); }); d = a.duration; a.currentTime = 0; } const id = 'a' + Date.now() + '-' + sounds.size; sounds.set(id, { el: a, name: f.name, dur: isFinite(d) ? d : 60, file: f }); S.audio.push({ aid: id, vol: S.audio.length || (mainL() && media.get(mainL().mid)?.dur) ? .6 : 1, start: 0, off: 0, loop: true, fade: true }); n++; } catch (e) { tip(e.message, 5000); } }
  if (!n) return; setEars(true); tab = 'snd'; now = 0; commit(); panel(); if (!playing) setPlay(true); tip('已加入音檔。匯出請選 MP4 才有聲音', 4000);
}
// 匯入的檔案排成一列，一次只放一個到畫面上
const mainL = () => S.layers.find(l => l.fx === 'media' && l.main), longest = () => { const m = mainL(), d = m && media.get(m.mid)?.dur; return Math.max(60, d || 0, S.dur); };
const fitTo = (sc, M) => { sc.w = M.w; sc.h = M.h; if (sc.fps < 24) sc.fps = 30; if (M.dur) sc.dur = Math.max(.2, Math.floor(M.dur * 100) / 100); return sc; };
function useFile(id) {
  const M = media.get(id); if (!M) return; let L = mainL(); if (L && media.get(L.mid)) media.get(L.mid).keys = S.cam.keys;
  if (!L) { S.layers = []; S.cam.scope = 'media'; L = { ...mk0, fx: 'media', main: true, fit: 'cover', in: 'none', lamt: 1, ol: 0, olc: '#ffffff' }; S.layers.push(L); }
  for (const [k, m] of media) if (k !== id && m.el.pause) m.el.pause();
  L.mid = id; S.cam.keys = M.keys || []; fitTo(S, M); sel = S.layers.indexOf(L); now = 0; endPick(); size(); commit(); panel(); lit(); files();
}
function files() {
  $('exp').textContent = mainL() ? '匯出影片' : '匯出透明檔';
  const b = $('files'), L = mainL(), cur = L?.mid; b.hidden = !media.size; b.replaceChildren(...[...media].filter(([, m]) => !m.extra).map(([id, m], i) => {
    const c = el('canvas', { width: 96, height: 60 }), g = c.getContext('2d'), k = Math.max(96 / m.w, 60 / m.h); try { g.drawImage(m.el, 48 - m.w * k / 2, 30 - m.h * k / 2, m.w * k, m.h * k); } catch (e) { }
    const t = el('button', { id: 'file-' + i, title: m.name, onclick: () => useFile(id) }, c, el('span', { textContent: `${i + 1}. ${m.name}` })); press(t, id === cur);
    const x = el('button', { className: 'x', textContent: '×', ariaLabel: '移除 ' + m.name, onclick() { const ids = [...media.keys()], at = ids.indexOf(id); m.el.pause?.(); media.delete(id); if (id === cur) { const n = ids[at + 1] || ids[at - 1]; if (n && media.has(n)) useFile(n); else { S.layers = S.layers.filter(l => l.mid !== id); sel = S.layers.length - 1; commit(); panel(); } } files(); size(); } });
    return el('div', { className: 'fi' }, t, x);
  })); if (!b.children.length) b.hidden = true;
}
async function load(f) {
  const vid = f.type.startsWith('video'); if (!vid && !f.type.startsWith('image')) throw new Error(f.name + ' 不是圖片或影片'); const url = URL.createObjectURL(f);
  const m = vid ? Object.assign(document.createElement('video'), { muted: true, playsInline: true, loop: true, preload: 'auto' }) : new Image();
  try { await new Promise((r, j) => { m[vid ? 'onloadeddata' : 'onload'] = r; m.onerror = () => j(new Error(f.name + ' 瀏覽器打不開，請先轉成 MP4、WebM、JPG 或 PNG')); m.src = url; setTimeout(() => j(new Error(f.name + ' 讀取逾時')), 20000); }); } catch (e) { URL.revokeObjectURL(url); throw e; }
  const w = m.videoWidth || m.naturalWidth, h = m.videoHeight || m.naturalHeight, k = Math.min(1, 1920 / Math.max(w, h)), M = { el: m, name: f.name, file: f, w: Math.max(64, Math.round(w * k / 2) * 2), h: Math.max(64, Math.round(h * k / 2) * 2), dur: vid && isFinite(m.duration) ? m.duration : 0, solid: true };
  if (!vid) { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.drawImage(m, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { M.solid = false; break; } }
  const id = 'm' + Date.now() + '-' + media.size; media.set(id, M); return id;
}
async function takeAll(list) {
  const au = list.filter(f => f.type.startsWith('audio')); if (au.length) await addSound(au); list = list.filter(f => !f.type.startsWith('audio')); if (!list.length) return; const ids = [], bad = []; for (const [i, f] of list.entries()) { tip(`讀取中 ${i + 1}／${list.length}…`); try { ids.push(await load(f)); } catch (e) { bad.push(e.message); } }
  if (!ids.length) return tip(bad[0], 5000); S.layers = S.layers.filter(l => l.fx !== 'demo');
  if ($('how-a').checked && mainL()) { for (const id of ids) { media.get(id).extra = true; S.layers.push({ ...mk0, fx: 'media', mid: id, fit: 'contain', in: 'none', lamt: 1, ol: 0, olc: '#ffffff', s: .5 }); } sel = S.layers.length - 1; commit(); panel(); lit(); files(); tip('已疊加，拖曳可移動', 3500); }
  else { const first = !mainL(); useFile(ids[0]); if (first) { cat = 'cam'; tab = 'cam'; gallery(); panel(); } const n = [...media.values()].filter(m => !m.extra).length; tip(bad.length ? bad[0] : n > 1 ? `共 ${n} 個檔案，一次只顯示一個。點下方縮圖切換` : '已匯入，選一個鏡頭運動試試', 4500); }
}

// ---- 匯出 ----
const FMT = [['gif', 'GIF（會動、透明）', '最通用，打開就會動。邊緣較硬，螢光筆會變實色'], ['apng', 'APNG（會動、透明、最清楚）', '副檔名是 .png。很多看圖軟體只顯示第一格，用 Chrome 或 Edge 打開才會動。LINE 貼圖用這個'], ['webm', 'WebM（只在瀏覽器裡透明）', '給網頁用。多數播放器和部分剪輯軟體不支援它的透明，會變成白底。要剪片請選 PNG 序列'], ['mp4', 'MP4 影片（不透明）', '匯入的影片或照片選這個，什麼播放器都能看。單獨的素材可選綠幕底色，再到剪輯軟體去背'], ['zip', 'PNG 序列（ZIP）', 'Premiere、After Effects、達文西都能讀，內附轉透明 MOV 的指令'], ['png', '單張 PNG（不會動）', '目前這一格的透明圖']], MOVES = ['gif', 'apng', 'webm', 'mp4'];
let mbg = '#ffffff'; const MBG = [['#ffffff', '白'], ['#00b140', '綠幕'], ['#17130f', '黑'], ['#ffd21f', '黃']];
$('mbg').replaceChildren(...MBG.map(([k, n]) => { const b = el('button', { textContent: n, id: 'mbg-' + n, onclick() { mbg = k; [...$('mbg').children].forEach(q => press(q, q === b)); } }); press(b, k === mbg); return b; }));
let fmt = 'gif', out = null, cancel = false, working = false, url = null, dl = null, dlAsked = null;
const getDl = () => dlAsked ||= (window.claude?.use ? window.claude.use('downloads').then(d => dl = d).catch(() => null) : Promise.resolve(null)); getDl();
// 公開連結的訪客不能用下載功能：改成在預覽上另存，並收起只能下載的 ZIP
const guest = async () => { if (!window.claude?.use) return false; await Promise.race([getDl(), new Promise(q => setTimeout(q, 2500))]); return !dl; };
const lock = async () => { const g = await guest(); $('fmt-zip').closest('label').hidden = g; if (g && fmt === 'zip') { fmt = 'gif'; $('fmt-gif').checked = true; } lock.on = g; sum(); };
$('fmts').replaceChildren(...FMT.map(([k, n, d]) => el('label', {}, el('input', { type: 'radio', name: 'fmt', id: 'fmt-' + k, value: k, checked: k === fmt, onchange() { fmt = k; sum(); } }), el('b', { textContent: n }), el('small', { textContent: d }))));
const mb = b => b > 1e6 ? (b / 1048576).toFixed(1) + ' MB' : Math.ceil(b / 1024) + ' KB';
$('each').onchange = $('pack').onchange = () => sum();
const feed = sc => ({ prep: (t, skip) => prep(t, sc, skip), clips: vids(sc).map(([L, v]) => ({ mid: L.mid, L, dur: v.duration, file: media.get(L.mid).file })), sound: ['mp4', 'webm'].includes(fmt) ? [...sc.layers.filter(l => l.main && l.speed === 1 && media.get(l.mid)?.dur && !l.hide).map(l => ({ file: media.get(l.mid).file, name: media.get(l.mid).name, gain: S.vsnd, start: l.start || 0, off: 0, video: true })), ...S.audio.map(A => ({ ...A, gain: A.vol, file: sounds.get(A.aid)?.file, name: sounds.get(A.aid)?.name })).filter(a => a.file)] : [] });
const many = () => mainL() ? [...media].filter(([, m]) => !m.extra) : [];
function sum() { const n = Math.round(S.dur * S.fps), c = CATS.find(q => q.id === cat); $('first').closest('label').hidden = !MOVES.includes(fmt); $('firstn').hidden = !['webm', 'mp4'].includes(fmt); $('bgrow').hidden = fmt !== 'mp4' || !!$('bgrow').dataset.m; const pk = !lock.on && !mainL() && cat !== 'cam' && ['apng', 'webm', 'gif'].includes(fmt); $('pack').closest('label').hidden = !pk; $('packt').textContent = `改成把「${c.name}」整類 ${FX.filter(f => f.cat === cat).length} 個素材，用預設樣式各做一個檔，打包成 ZIP`; const nf = many().length; $('each').closest('label').hidden = nf < 2 || fmt === 'png'; $('eacht').textContent = `匯入的 ${nf} 個檔案一個一個匯出，各做一個檔（套用同樣的鏡頭和素材）`; $('sum').textContent = $('each').checked && nf > 1 && fmt !== 'png' ? `共 ${nf} 個檔，會依序製作` : `${S.w}×${S.h}，` + (fmt === 'png' ? `第 ${now.toFixed(2)} 秒` : `${secs(S.dur)}，共 ${n} 格`) + (n > 900 && ['gif', 'apng', 'zip'].includes(fmt) ? '。影片這麼長，這個格式會很大也很慢，建議選 MP4' : '') + (S.audio.length && ['gif', 'apng', 'zip', 'png'].includes(fmt) ? '。這個格式沒有聲音，要聲音請選 MP4' : ''); }
const show = n => { if (n === 1) { $('list').replaceChildren(); $('dsave').textContent = '儲存檔案'; } for (const i of [1, 2, 3]) $('d' + i).hidden = i !== n; $('dgo').hidden = n !== 1; $('dback').hidden = n === 1; $('dback').textContent = n === 2 ? '取消' : '改格式'; $('dsave').hidden = n !== 3 || !out; $('dh').textContent = ['', '匯出', '製作中', '完成'][n]; };
$('exp').onclick = () => { endPick(); if (!S.layers.length) return tip('先放一個素材再匯出', 3000); out = null; const M = mainL() && media.get(mainL().mid); $('first').checked = !M; $('pack').checked = false; $('each').checked = many().length > 1; fmt = M ? (M.solid ? 'mp4' : 'gif') : fmt; if (S.audio.length) fmt = 'mp4'; $('fmt-' + fmt).checked = true; $('fmts').prepend($(M && M.solid ? 'fmt-mp4' : 'fmt-gif').closest('label')); $('bgrow').dataset.m = M && M.solid ? 1 : ''; sum(); show(1); $('dlg').showModal(); lock(); };
$('dback').onclick = () => { if (working) cancel = true; else { out = null; show(1); } }; $('dx').onclick = () => { cancel = true; $('dlg').close(); }; $('dlg').addEventListener('close', () => { cancel = true; });
const prog = (k, s) => { const w = (performance.now() - prog.t) / 1000; if (w > 4 && k > .01 && k < 1) { const m = w / k * (1 - k); s += m > 90 ? `，大約還要 ${Math.ceil(m / 60)} 分鐘` : `，大約還要 ${Math.max(5, Math.ceil(m / 5) * 5)} 秒`; } $('bar').firstElementChild.style.width = k * 100 + '%'; $('prog').textContent = s; };
const heard = o => !/mp4|webm/.test(o.ext || '') ? '' : o.audio ? '，有聲音' + (o.ext === 'mp4' && o.audio !== 'aac' ? '（Opus 格式，少數軟體可能讀不到）' : '') : '，沒有聲音';
const base0 = n => n.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 40) || '檔案';
const dataUrl = b => new Promise(q => { const f = new FileReader(); f.onload = () => q(f.result); f.readAsDataURL(b); });
async function eachFile(base, clean) {
  const list = many(), done = [], cur = mainL(), g = await guest(); media.get(cur.mid).keys = S.cam.keys; $('res').hidden = true;
  const row = async (o, M) => { const v = /webm|mp4/.test(o.ext), src = g && o.blob.size < 4e7 ? await dataUrl(o.blob) : URL.createObjectURL(o.blob), pv = o.ext === 'zip' ? el('span', { textContent: 'ZIP' }) : v ? el('video', { src, muted: true, loop: true, autoplay: true, playsInline: true, controls: g }) : el('img', { src, alt: o.name }), b = el('button', { textContent: '儲存', className: 'go', onclick: () => saveOne(o, b, src) }); return el('div', { className: 'row' }, el('div', { className: 'pv chk' }, pv), el('span', { textContent: `${o.name}，${mb(o.blob.size)}${heard(o)}` }), ...(g ? [] : [b])); };
  for (const [i, [id, M]] of list.entries()) {
    const sc = fitTo({ ...S, cam: { ...S.cam, keys: M.keys || [] }, layers: S.layers.map(l => l === cur ? { ...l, mid: id } : l), now: 0 }, M);
    const o = await encode({ ...base, S: sc, ...feed(sc), tick: k => prog((i + k) / list.length, `第 ${i + 1} 個，共 ${list.length} 個：${M.name}`) });
    let name = `${base0(M.name)}${S.cam.type === 'none' ? '' : '_' + clean(camName(S.cam.type))}.${o.ext}`; if (done.some(q => q.name === name)) name = name.replace(/(\.\w+)$/, `_${i + 1}$1`); o.name = name; done.push(o); $('list').append(await row(o, M)); $('list').hidden = false;
  }
  out = null; show(3); $('done').textContent = g ? `${done.length} 個檔都做好了。電腦請在預覽上按右鍵另存，手機請長按。` : `${done.length} 個檔都做好了，按各自的「儲存」，或一次打包。`;
  if (!g && done.reduce((a, o) => a + o.blob.size, 0) < 1.2e9) { $('dsave').hidden = false; $('dsave').textContent = '全部打包成 ZIP'; $('dsave').disabled = true; out = { blob: zip(await Promise.all(done.map(async o => ({ name: o.name, data: new Uint8Array(await o.blob.arrayBuffer()) })))), name: `${clean(camName(S.cam.type))}_${done.length}個檔.zip`, ext: 'zip' }; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(out.blob); $('dsave').disabled = false; }
}
async function saveOne(o, b, src) { if (!dl) { const a = el('a', { href: src, download: o.name }); document.body.append(a); a.click(); a.remove(); return; } try { await dl.save({ filename: o.name, data: o.blob }); b.textContent = '已存'; } catch (e) { $('done').textContent = e.code === 'declined' ? '你取消了儲存，要再存請再按一次。' : e.code === 'rate_limited' ? '上一個儲存視窗還開著，等一下再按。' : '沒有存成功（' + (e.code || e.message) + '）'; } }
$('dgo').onclick = async () => {
  if (working) return; hush(); prog.t = performance.now(); working = busy = true; cancel = false; show(2); prog(0, '準備中…'); const pk = $('pack').checked && !$('pack').closest('label').hidden, base = { fmt, first: $('first').checked && MOVES.includes(fmt), media: getM, stop: () => cancel, bg: mbg }, clean = s => s.replace(/[^\p{L}\p{N}_-]+/gu, '').slice(0, 24) || '素材';
  try {
    await document.fonts.ready;
    $('list').replaceChildren(); $('dsave').textContent = '儲存檔案';
    if ($('each').checked && !$('each').closest('label').hidden) { await eachFile(base, clean); working = busy = false; return; }
    if (pk) { const list = FX.filter(f => f.cat === cat), files = []; let err = 0; for (let i = 0; i < list.length; i++) { const f = list[i], s = { ...S, cam: { type: 'none' }, layers: [mk(f.id, { s: f.cat === 'face' ? .98 : .88 })] }; const r = await encode({ ...base, S: s, prep: async () => { }, tick: k => prog((i + k) / list.length, `${i + 1}／${list.length}　${f.name}`) }); files.push({ name: `${String(i + 1).padStart(2, '0')}_${clean(f.name)}.${r.ext}`, data: new Uint8Array(await r.blob.arrayBuffer()) }); } out = { blob: zip(files), name: `${clean(CATS.find(q => q.id === cat).name)}_${S.w}x${S.h}.zip`, n: files.length, pk }; }
    else { const r = await encode({ ...base, S: { ...S, now }, ...feed(S), tick: k => prog(k, `第 ${Math.round(k * Math.max(1, S.dur * S.fps))} 格，共 ${Math.round(S.dur * S.fps)} 格`) }); const L = S.layers[sel] || S.layers[0]; out = { ...r, name: `${mainL() ? base0(media.get(mainL().mid).name) + (S.cam.type === 'none' ? '' : '_' + clean(camName(S.cam.type))) : clean(L.fx === 'media' ? '素材' : FXI[L.fx].name)}_${S.w}x${S.h}.${r.ext}` }; }
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(out.blob); const v = /webm|mp4/.test(out.ext || ''), im = /png|gif/.test(out.ext || ''); $('res').hidden = !v && !im; $('res').replaceChildren(...(v ? [el('video', { src: url, autoplay: true, loop: true, muted: true, playsInline: true, controls: true })] : im ? [el('img', { src: url, alt: '匯出結果' })] : []));
    const line = S.w === 320 && S.h === 270 && fmt === 'apng' && !pk; $('done').textContent = `${out.name}，${mb(out.blob.size)}${heard(out)}` + (pk ? `，共 ${out.n} 個檔` : '') + (line ? (out.blob.size > 1048576 ? '。超過 LINE 的 1 MB 上限，請減少細線或秒數。' : `。${out.frames} 格、${S.dur} 秒，在 LINE 動態貼圖的限制內。`) : ''); show(3); if (await guest()) { $('dsave').hidden = true; const u = out.blob.size > 4e7 ? url : await new Promise(q => { const f = new FileReader(); f.onload = () => q(f.result); f.readAsDataURL(out.blob); }), m = $('res').firstElementChild; if (m && out) { m.src = u; $('done').textContent += im ? '　電腦請在圖上按右鍵，選「另存圖片」；手機請長按圖片儲存。' : '　請在影片上按右鍵，選「另存影片」。'; } }
  } catch (e) { out = null; show(3); $('dh').textContent = cancel ? '已取消' : '沒有做成'; $('res').hidden = true; $('done').textContent = cancel ? '已停止製作。' : e.message; }
  working = busy = false;
};
$('dsave').onclick = async () => { if (!out) return; if (!dl) { const a = el('a', { href: url, download: out.name }); document.body.append(a); a.click(); a.remove(); return; } try { await dl.save({ filename: out.name, data: out.blob }); $('done').textContent = '已交給瀏覽器儲存：' + out.name; } catch (e) { $('done').textContent = { declined: '你取消了儲存，要再存請再按一次。', rate_limited: '剛剛的儲存視窗還開著，等一下再按。', too_large: '檔案太大，請縮小畫面或縮短秒數。', host_unavailable: '這個 App 不能存檔，請改用瀏覽器或電腦開啟。' }[e.code] || '這裡不能儲存（' + (e.code || e.message) + '），請用電腦瀏覽器開啟再試。'; } };

// ---- 開始 ----
const boot = d => { let q = d?.S ? d : null; if (!q) try { q = JSON.parse(localStorage.getItem(KEY)); } catch (e) { } if (q && okS(q.S) && q.S.layers.length) { S = q.S; S.cam = { ...fresh().cam, ...S.cam }; S.audio = []; S.vsnd ??= 1; delete S.now; cat = CATS.some(c => c.id === q.cat) ? q.cat : 'line'; tab = PANES[q.tab] ? q.tab : 'style'; sel = Math.min(sel, S.layers.length - 1); } else cat = 'face'; if (q?.how) $('how-a').checked = true; $('how').onchange = save; snap = JSON.stringify(S); setPlay(playing); if (calm) now = 1.4; size(); gallery(); panel(); btns(); fonts(); requestAnimationFrame(loop); };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
}
