'use strict';
// Character clips are video (tools/pack_video.py: colour left, alpha right). Each character keeps a small decoder that runs a few frames
// ahead of the playhead; a shader joins colour and alpha. Until a wanted frame arrives the last one drawn is held (every clip starts on
// the standing pose, so the join is invisible).
const VID = (() => {
  let info = {}; const data = {}, tracks = {}, AHEAD = 10;
  const ok = typeof VideoDecoder === 'function';
  async function init() { info = await fetch('a/v.json').then(r => r.json()); }
  async function load(clip) {
    if (!ok || data[clip]) return;
    for (let t = 0; t < 5; t++) try { const r = await fetch(`a/v/${clip}.h264`); if (!r.ok) throw 0; const b = new Uint8Array(await r.arrayBuffer()); const at = [0]; info[clip].sizes.forEach(n => at.push(at[at.length - 1] + n)); data[clip] = { b, at }; return; } catch (e) { await new Promise(y => setTimeout(y, 200)); }
  }
  function compositor() {
    const c = document.createElement('canvas'), gl = c.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true });
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2((p.x+1.)/2.,(1.-p.y)/2.);gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D t;void main(){vec3 c=texture2D(t,vec2(v.x*.5,v.y)).rgb;float a=clamp((texture2D(t,vec2(.5+v.x*.5,v.y)).r-.03)/.94,0.,1.);gl_FragColor=vec4(c*a,a);}'));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return { c, set(bmp, w, h) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
  }
  const drop = tr => { tr.buf.forEach(b => b.close()); tr.buf.clear(); if (tr.dec && tr.dec.state !== 'closed') tr.dec.close(); tr.dec = null; tr.gen++; };
  function start(tr, clip, u) {                                   // a fresh decoder from the last key frame at or before picture u
    drop(tr); const I = info[clip], gen = tr.gen; let k = 0; for (const x of I.keys) if (x <= u) k = x;
    tr.clip = clip; tr.fed = k; tr.out = k; tr.flushed = false;
    tr.dec = new VideoDecoder({
      output: f => { const n = tr.out++; if (gen !== tr.gen || n < tr.want) return f.close(); createImageBitmap(f).then(b => { f.close(); if (gen !== tr.gen || n < tr.want) return b.close(); tr.buf.set(n, b); tr.wake && tr.wake(); }); },
      error: e => { console.warn('video', clip, e.message); tr.dead = gen; tr.wake && tr.wake(); },
    });
    tr.dec.configure({ codec: I.codec, codedWidth: I.w * 2, codedHeight: I.h, optimizeForLatency: true });
  }
  function feed(tr, u) {
    const I = info[tr.clip], D = data[tr.clip], n = I.sizes.length;
    if (tr.dec.state !== 'configured') return;
    while (tr.fed < n && tr.fed <= u + AHEAD) { const i = tr.fed++; tr.dec.decode(new EncodedVideoChunk({ type: I.keys.includes(i) ? 'key' : 'delta', timestamp: i * 41667, data: D.b.subarray(D.at[i], D.at[i + 1]) })); }
    if (tr.fed === n && !tr.flushed) { tr.flushed = true; tr.dec.flush().catch(() => {}); }
  }
  // draws clip entry i for one character; false if nothing from video can be shown yet (the caller draws the standing picture)
  function draw(g, who, clip, i) {
    const I = info[clip];
    const tr = tracks[who] || (tracks[who] = { buf: new Map(), gen: 0, comp: null, shown: null });
    if (!ok || !I || !data[clip]) return false;
    const u = I.map[i];
    if (tr.clip !== clip || !tr.dec || u < tr.want) { tr.want = u; start(tr, clip, u); }
    else if (u > tr.fed + 24 && I.keys.some(k => k > tr.fed && k <= u)) { tr.want = u; start(tr, clip, u); }   // a jump past a key frame
    tr.want = u; tr.buf.forEach((b, n) => { if (n < u) { b.close(); tr.buf.delete(n); } });
    feed(tr, u);
    const bmp = tr.buf.get(u);
    if (bmp) { (tr.comp || (tr.comp = compositor())).set(bmp, I.w, I.h); tr.shown = { clip, u, x: I.x, y: I.y }; }
    if (!tr.shown) return false;
    g.drawImage(tr.comp.c, tr.shown.x, tr.shown.y); return true;
  }
  const still = who => { if (tracks[who]) tracks[who].shown = null; };          // back on the standing picture
  // for frame-by-frame recording and tests: resolves once every character's wanted frame has been decoded
  async function settle() {
    for (const tr of Object.values(tracks)) {
      for (let t = 0; t < 300 && tr.dec && tr.dead !== tr.gen && !(tr.buf.has(tr.want) || (tr.shown && tr.shown.clip === tr.clip && tr.shown.u === tr.want)); t++)
        await new Promise(y => { tr.wake = y; setTimeout(y, 10); });
    }
  }
  return { init, load, draw, still, settle, ok };
})();
