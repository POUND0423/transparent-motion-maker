// 編碼：APNG、GIF、WebM（VP9 透明）、MP4、ZIP
const CRC = (() => { const T = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; } return (...bs) => { let c = 0xffffffff; for (const b of bs) for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }; })();
const enc = s => new TextEncoder().encode(s);
const pngOf = async cv => new Uint8Array(await (cv.convertToBlob ? await cv.convertToBlob({ type: 'image/png' }) : await new Promise((r, j) => cv.toBlob(b => b ? r(b) : j(new Error('瀏覽器無法輸出這個尺寸')), 'image/png'))).arrayBuffer());
// 用訊息讓出主執行緒：分頁切到背景時也不會變慢
const rest = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });

function apng(frames, delays, plays) { // frames: PNG bytes
  const out = [], u32 = n => new Uint8Array([n >>> 24, n >>> 16, n >>> 8, n]), chunk = (ty, d) => { const t = enc(ty); out.push(u32(d.length), t, d, u32(CRC(t, d))); };
  const parse = b => { const v = new DataView(b.buffer, b.byteOffset), r = { idat: [] }; let p = 8; while (p < b.length) { const l = v.getUint32(p), ty = String.fromCharCode(...b.subarray(p + 4, p + 8)), d = b.subarray(p + 8, p + 8 + l); if (ty === 'IHDR') r.ihdr = d; if (ty === 'IDAT') r.idat.push(d); p += 12 + l; } return r; };
  const F = frames.map(parse), W = new DataView(F[0].ihdr.buffer, F[0].ihdr.byteOffset); let seq = 0;
  if (F.some(f => f.ihdr.join() !== F[0].ihdr.join())) throw new Error('影格格式不一致，請改用 PNG 序列');
  out.push(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])); chunk('IHDR', F[0].ihdr);
  const ac = new Uint8Array(8), av = new DataView(ac.buffer); av.setUint32(0, F.length); av.setUint32(4, plays); chunk('acTL', ac);
  F.forEach((f, i) => {
    const d = new Uint8Array(26), v = new DataView(d.buffer); v.setUint32(0, seq++); v.setUint32(4, W.getUint32(0)); v.setUint32(8, W.getUint32(4)); v.setUint16(20, Math.round(delays[i] * 1000)); v.setUint16(22, 1000); d[24] = 1; d[25] = 0; chunk('fcTL', d);
    for (const q of f.idat) if (!i) chunk('IDAT', q); else { const e = new Uint8Array(q.length + 4); e.set(u32(seq++)); e.set(q, 4); chunk('fdAT', e); }
  });
  chunk('IEND', new Uint8Array()); return new Blob(out, { type: 'image/png' });
}
function zip(files) { // [{name,data:Uint8Array}] 不壓縮
  const out = [], cd = []; let off = 0; const n = new Date(), dt = (n.getFullYear() - 1980) << 9 | (n.getMonth() + 1) << 5 | n.getDate(), tm = n.getHours() << 11 | n.getMinutes() << 5 | n.getSeconds() >> 1;
  for (const f of files) {
    const nm = enc(f.name), crc = CRC(f.data), h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(10, tm, true); h.setUint16(12, dt, true); h.setUint32(14, crc, true); h.setUint32(18, f.data.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, nm.length, true);
    out.push(h.buffer, nm, f.data);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x800, true); c.setUint16(12, tm, true); c.setUint16(14, dt, true); c.setUint32(16, crc, true); c.setUint32(20, f.data.length, true); c.setUint32(24, f.data.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    cd.push(c.buffer, nm); off += 30 + nm.length + f.data.length;
  }
  const size = cd.reduce((a, b) => a + (b.byteLength ?? b.length), 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...out, ...cd, e.buffer], { type: 'application/zip' });
}
const LIB = { aac: 'https://cdn.jsdelivr.net/npm/@mediabunny/aac-encoder@1.66.5/dist/bundles/mediabunny-aac-encoder.min.mjs', bunny: 'https://cdn.jsdelivr.net/npm/mediabunny@1.66.5/dist/bundles/mediabunny.min.mjs', gif: 'https://cdn.jsdelivr.net/npm/gifenc@1.0.3/dist/gifenc.esm.js' };
const libs = {}; const lib = k => libs[k] ||= import(LIB[k]).catch(e => { delete libs[k]; throw new Error('編碼元件載入失敗，請檢查網路後再試，或改用 APNG'); });

// 開啟匯入的影片：依序解碼，比逐格跳轉快很多；解不開就退回跳轉
async function openClips(B, clips, times) {
  const out = []; if (!B) return out;
  for (const k of clips) try {
    const tr = await new B.Input({ source: new B.BlobSource(k.file), formats: B.ALL_FORMATS }).getPrimaryVideoTrack(); if (!tr || !await tr.canDecode()) continue;
    const t0 = await tr.getFirstTimestamp(), at = function* () { for (const t of times) { const q = (Math.max(0, t - (k.L.start || 0)) * (k.L.speed || 1)) % k.dur; yield Math.max(t0, q); } };
    out.push({ mid: k.mid, it: new B.CanvasSink(tr, { poolSize: 2, alpha: true }).canvasesAtTimestamps(at()) });
  } catch (e) { console.warn('改用逐格跳轉', e); }
  return out;
}
// 聲音：影片原音＋加入的音檔，分段混音，長影片也不會塞滿記憶體
const RATE = 48000;
async function openSound(B, list) {
  const out = []; for (const s of list) { if (!(s.gain > 0)) continue; let o = null;
    try { const tr = await new B.Input({ source: new B.BlobSource(s.file), formats: B.ALL_FORMATS }).getPrimaryAudioTrack(); if (!tr) { if (s.video) continue; } else if (await tr.canDecode()) o = { ...s, sink: new B.AudioBufferSink(tr), len: await tr.computeDuration() }; } catch (e) { }
    if (!o) try { const pcm = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await s.file.arrayBuffer()); o = { ...s, pcm, len: pcm.duration }; } catch (e) { if (s.video) continue; throw new Error(`「${s.name}」的聲音讀不出來，請換成 MP3、WAV 或 M4A`); }
    out.push(o); } return out;
}
async function piece(s, from, len) {
  if (s.pcm) return [s.pcm, from]; let buf = null;
  for await (const w of s.sink.buffers(from, from + len)) { const b = w.buffer; buf ||= new AudioBuffer({ numberOfChannels: Math.min(2, b.numberOfChannels), length: Math.max(1, Math.ceil(len * b.sampleRate)), sampleRate: b.sampleRate }); let at = Math.round((w.timestamp - from) * b.sampleRate), sk = at < 0 ? -at : 0; at = Math.max(0, at); for (let c = 0; c < buf.numberOfChannels; c++) { const d = b.getChannelData(c).subarray(sk, sk + buf.length - at); if (d.length) buf.copyToChannel(d, c, at); } }
  return buf && [buf, 0];
}
async function mixPart(src, a, b, dur) {
  const cx = new OfflineAudioContext(2, Math.max(1, Math.round((b - a) * RATE)), RATE);
  for (const s of src) { const L = s.len - (s.off || 0); if (L <= .01) continue; let t = Math.max(a, s.start || 0);
    const g = cx.createGain(), v = x => s.gain * (s.fade ? clamp((dur - x) / Math.min(2, dur / 3)) : 1); g.connect(cx.destination); const f0 = dur - Math.min(2, dur / 3); g.gain.setValueAtTime(v(a), 0); if (s.fade && b > f0) { if (f0 > a) g.gain.setValueAtTime(s.gain, f0 - a); g.gain.linearRampToValueAtTime(v(b), b - a); }
    while (t < b - 1e-4) { const pos = t - (s.start || 0); if (!s.loop && pos >= L) break; const w = pos % L, n = Math.min(b - t, L - w); if (n < 1e-3) { t += 1e-3; continue; } const p = await piece(s, (s.off || 0) + w, n); if (p) { const q = cx.createBufferSource(); q.buffer = p[0]; q.connect(g); q.start(t - a, p[1], n); } t += n; } }
  return cx.startRendering();
}
// 大檔案直接寫成片段，不佔用一整塊記憶體
function partTarget(B) {
  const parts = []; let end = 0;
  const w = new WritableStream({ write({ data, position: p }) { if (p >= end) { parts.push({ p, b: new Blob([data]) }); end = p + data.length; return; } let d = new Blob([data]); for (const x of parts) { const s = Math.max(p, x.p), e = Math.min(p + d.size, x.p + x.b.size); if (s < e) x.b = new Blob([x.b.slice(0, s - x.p), d.slice(s - p, e - p), x.b.slice(e - x.p)]); } } });
  return { target: new B.StreamTarget(w), blob: type => new Blob(parts.map(x => x.b), { type }) };
}

/* encode({S, fmt, first, media, prep, tick, stop, bg}) → {blob, ext, frames}
   prep(t)：影片素材跳到該時間；tick(0..1)：進度；stop()：是否取消 */
async function encode({ S, fmt, first, media, prep, tick, stop, bg, clips = [], sound = [] }) {
  const even = fmt === 'mp4' || fmt === 'webm', W = even ? S.w & ~1 : S.w, H = even ? S.h & ~1 : S.h, line = S.w <= 320 && S.h <= 270 && (S.w >= 270 || S.h === 270);
  const N = Math.max(1, Math.round(S.dur * S.fps)), dl = 1 / S.fps, cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H }); const c = cv.getContext('2d', { willReadFrequently: fmt !== 'mp4' });
  const when = i => first && i === 0 ? Math.min(S.dur * .62, 3) : i / S.fps, times = function* () { for (let i = 0; i < N; i++) yield when(i); };
  const dec = fmt !== 'png' && clips.length ? await openClips(await lib('bunny').catch(() => null), clips, { [Symbol.iterator]: times }) : [], got = new Map(), skip = new Set(dec.map(d => d.mid)), get = id => got.get(id) || media(id);
  const frame = async i => { if (stop()) { for (const d of dec) d.it.return?.(); throw new Error('已取消'); } const t = when(i); await Promise.all([prep(t, skip), ...dec.map(async d => { const r = await d.it.next(); if (r.value) got.set(d.mid, r.value.canvas); })]); renderScene(c, S, t, W, H, get); };
  const step = async i => { tick((i + 1) / N); if (i % 2) await rest(); };
  if (fmt === 'png') { await prep(S.now); renderScene(c, S, S.now, W, H, media); return { blob: new Blob([await pngOf(cv)], { type: 'image/png' }), ext: 'png', frames: 1 }; }
  if (fmt === 'apng') {
    const fr = [], de = []; let last = null;
    for (let i = 0; i < N; i++) { await frame(i); const b = await pngOf(cv); const same = !line && last && last.length === b.length && CRC(last) === CRC(b); if (same) de[de.length - 1] += dl; else { fr.push(b); de.push(dl); last = b; } await step(i); }
    return { blob: apng(fr, de, line ? Math.max(1, Math.floor(4 / S.dur)) : 0), ext: 'png', frames: fr.length };
  }
  if (fmt === 'zip') {
    const f = []; for (let i = 0; i < N; i++) { await frame(i); f.push({ name: `frame_${String(i + 1).padStart(4, '0')}.png`, data: await pngOf(cv) }); await step(i); }
    f.push({ name: '轉成MOV的指令.txt', data: enc(`這包是 ${S.fps} fps、${W}x${H} 的透明 PNG 序列。\r\n\r\nPremiere / After Effects / DaVinci Resolve：匯入第一張並勾選「影像序列」。\r\n\r\n想要透明 MOV（ProRes 4444），在這個資料夾用 ffmpeg 執行：\r\nffmpeg -framerate ${S.fps} -i frame_%04d.png -c:v prores_ks -profile:v 4444 -pix_fmt yuva444p10le output.mov\r\n`) });
    return { blob: zip(f), ext: 'zip', frames: N };
  }
  if (fmt === 'gif') {
    const { GIFEncoder, quantize, applyPalette } = await lib('gif'), g = GIFEncoder();
    for (let i = 0; i < N; i++) {
      await frame(i); const d = c.getImageData(0, 0, W, H).data, n = W * H, idx = []; for (let p = 0; p < n; p++) if (d[p * 4 + 3] > 127) idx.push(p);
      const px = new Uint8Array(idx.length * 4 || 4); idx.forEach((p, j) => { px[j * 4] = d[p * 4]; px[j * 4 + 1] = d[p * 4 + 1]; px[j * 4 + 2] = d[p * 4 + 2]; px[j * 4 + 3] = 255; });
      const pal = quantize(px, 255), q = applyPalette(px, pal); while (pal.length < 256) pal.push([255, 255, 255]);
      const map = new Uint8Array(n).fill(255); idx.forEach((p, j) => map[p] = q[j]);
      const cs = x => Math.round(x * dl * 100); g.writeFrame(map, W, H, { palette: pal, transparent: true, transparentIndex: 255, delay: (cs(i + 1) - cs(i)) * 10, dispose: 2, repeat: 0 }); await step(i); await rest();
    }
    g.finish(); return { blob: new Blob([g.bytes()], { type: 'image/gif' }), ext: 'gif', frames: N };
  }
  // 影片
  if (typeof VideoEncoder === 'undefined') throw new Error('這個瀏覽器不支援影片編碼，請用電腦版 Chrome 或 Edge，或改用 APNG');
  const B = await lib('bunny'), webm = fmt === 'webm', bitrate = Math.round(clamp(W * H * S.fps * .13 * (S.dur > 600 ? .7 : 1), 2e6, 16e6));
  let codec = null; for (const k of webm ? ['vp9'] : ['avc', 'hevc', 'vp9', 'av1']) if (await B.canEncodeVideo(k, { width: W, height: H, bitrate })) { codec = k; break; }
  if (!codec) throw new Error('這個瀏覽器不能製作影片，請改用電腦版 Chrome 或 Edge，或選 GIF、APNG');
  const big = bitrate * S.dur / 8 > 3e8, part = big ? partTarget(B) : null, target = part ? part.target : new B.BufferTarget();
  const out = new B.Output({ format: webm ? new B.WebMOutputFormat() : new B.Mp4OutputFormat({ fastStart: big ? false : 'in-memory' }), target });
  const src = new B.VideoSampleSource({ codec, bitrate, keyFrameInterval: 2, alpha: webm ? 'keep' : 'discard' }); out.addVideoTrack(src, { frameRate: S.fps });
  const snd = sound.length ? await openSound(B, sound) : []; let aud = null, ap = 0, ac = null;
  if (snd.length && !webm && !await B.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: RATE, bitrate: 160000 })) try { (await lib('aac')).registerAacEncoder(); } catch (x) { console.warn('備用 AAC 編碼器無法使用', x); }
  if (snd.length) { for (const k of webm ? ['opus'] : ['aac', 'opus', 'mp3']) if (await B.canEncodeAudio(k, { numberOfChannels: 2, sampleRate: RATE, bitrate: 160000 })) { ac = k; break; } if (!ac) throw new Error('這個瀏覽器不能製作有聲音的影片，請改用電腦版 Chrome 或 Edge'); aud = new B.AudioBufferSource({ codec: ac, bitrate: 160000 }); out.addAudioTrack(aud); }
  const hear = async to => { while (aud && ap < S.dur - 1e-3 && ap < to) { const b = Math.min(S.dur, ap + 10); await aud.add(await mixPart(snd, ap, b, S.dur)); ap = b; } };
  await out.start();
  const mk = (w, h) => { const q = document.createElement('canvas'); q.width = w; q.height = h; return q.getContext('2d', { willReadFrequently: true }); };
  const m = webm && mk(W, H), sm = webm && mk(W, H);
  for (let i = 0; i < N; i++) {
    await hear(i / S.fps + 1); await frame(i); let data;
    if (!webm) { c.globalCompositeOperation = 'destination-over'; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = bg; c.fillRect(0, 0, W, H); const s = new B.VideoSample(cv, { timestamp: i / S.fps, duration: dl }); await src.add(s); s.close(); await step(i); continue; }
    m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, W, H);
    { // 邊緣顏色往外延伸兩個像素，避免壓縮後出現白邊或黑邊
      m.drawImage(cv, 0, 0); m.globalCompositeOperation = 'destination-over'; for (let k = 0; k < 5; k++) m.drawImage(m.canvas, 0, 0);
      sm.clearRect(0, 0, W, H); sm.drawImage(m.canvas, 0, 0); for (let k = 0; k < 8; k++) m.drawImage(sm.canvas, Math.round(Math.cos(k * TAU / 8) * 2), Math.round(Math.sin(k * TAU / 8) * 2)); m.fillStyle = '#ffffff'; m.fillRect(0, 0, W, H); // 不支援透明的播放器會看到白底
      data = m.getImageData(0, 0, W, H).data; const a = c.getImageData(0, 0, W, H).data; for (let p = 3; p < a.length; p += 4) data[p] = a[p];
    }
    const s = new B.VideoSample(new Uint8Array(data.buffer), { format: 'RGBA', codedWidth: W, codedHeight: H, timestamp: i / S.fps, duration: dl }); await src.add(s); s.close(); await step(i);
  }
  await hear(S.dur); const ty = webm ? 'video/webm' : 'video/mp4'; await out.finalize(); return { blob: part ? part.blob(ty) : new Blob([target.buffer], { type: ty }), ext: webm ? 'webm' : 'mp4', frames: N, audio: ac };
}
