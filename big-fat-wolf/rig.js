// BIG FAT WOLF rig proof: skeletal mesh rig (bones + weighted vertices + rest-space deformers) on PixiJS v8.
import * as PIXI from './pixi.min.mjs';

// ---------- maths helpers ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const E = {
  lin: t => t,
  io: t => t * t * (3 - 2 * t),
  in: t => t * t,
  out: t => 1 - (1 - t) * (1 - t),
  out3: t => 1 - Math.pow(1 - t, 3),
  back: t => { const s = 1.9; const u = t - 1; return 1 + u * u * ((s + 1) * u + s); },        // overshoot then settle
  spring: t => 1 - Math.exp(-5.5 * t) * Math.cos(11 * t),                                      // overshoot, wobble, settle
  antic: t => { const s = 1.6; return t * t * ((s + 1) * t - s); },                            // dips back before going
};
// keyframes: [[time, value, easeIntoThisKey], ...]
export function key(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    const [t1, v1, e] = ks[i];
    if (t <= t1) {
      const [t0, v0] = ks[i - 1];
      const u = (t - t0) / (t1 - t0);
      return v0 + (v1 - v0) * (E[e || 'io'])(u);
    }
  }
  return ks[ks.length - 1][1];
}

// 2D affine [a, b, c, d, tx, ty]: x' = a x + c y + tx, y' = b x + d y + ty
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const tr = (x, y) => [1, 0, 0, 1, x, y];
const rs = (r, sx = 1, sy = 1) => { const c = Math.cos(r), s = Math.sin(r); return [c * sx, s * sx, -s * sy, c * sy, 0, 0]; };
export const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

export class WolfRig {
  constructor(rig, textures) {
    this.rig = rig;
    this.view = new PIXI.Container();
    this.bones = rig.bones.map((b, i) => ({ ...b, i, pi: b.parent ? rig.bones.findIndex(o => o.name === b.parent) : -1 }));
    this.bi = Object.fromEntries(this.bones.map(b => [b.name, b.i]));
    this.layers = {};
    this.pigSlot = new PIXI.Container();
    for (const L of rig.layers) {
      const n = L.verts.length / 2;
      const rest = new Float32Array(L.verts);
      const wIdx = new Int16Array(n * 4).fill(-1), wVal = new Float32Array(n * 4);
      L.weights.forEach((ws, v) => ws.forEach(([b, w], k) => { wIdx[v * 4 + k] = b; wVal[v * 4 + k] = w; }));
      const mesh = new PIXI.MeshSimple({ texture: textures[L.name], vertices: new Float32Array(rest), uvs: new Float32Array(L.uvs), indices: new Uint32Array(L.idx) });
      this.layers[L.name] = { L, n, rest, wIdx, wVal, mesh, tmp: new Float32Array(n * 2) };
      if (L.name === 'upperTeeth') this.view.addChild(this.pigSlot);   // food goes behind the upper teeth, in front of the throat
      this.view.addChild(mesh);
    }
    this.pose = {};
    // v9 WHOLE-ARM POSES (tools/pose_arms.py): layers '<size>arm<S>@<pose>' stand in for '<size>arm<S>' while P.armPose[S] names them
    this.poseOf = {};
    for (const L of rig.layers) if (L.pose) (this.poseOf[L.pose.base] ||= {})[L.pose.name] = L.name;
  }
  // the painted poses per size and side, with the arm angles each stands for (round.js picks the nearest)
  armPoses() { const out = {}; for (const L of this.rig.layers) if (L.pose) { const zm = L.name.match(/^size([0-3EG])/), z = zm ? zm[1] : 'M', sd = L.pose.base.slice(-1);   // v10: M = Lean
    ((out[z] ||= {})[sd] ||= []).push({ name: L.pose.name, ang: L.pose.ang, pk: L.pose.pk || null }); }
    for (const sz in (this.rig.wpGraph || {})) { const z = sz.startsWith('size') ? sz.slice(4) : 'M'; if (out[z]) { out[z].graph = this.rig.wpGraph[sz].graph; out[z].bd = this.rig.wpGraph[sz].breakdowns; } }
    return out; }

  // ---- forward kinematics ----
  solve(P) {
    const M = [];
    for (const b of this.bones) {
      const p = P[b.name] || {};
      const [px, py] = b.pivot;
      let m = mul(tr(px + (p.tx || 0), py + (p.ty || 0)), mul(rs((p.rot || 0) * Math.PI / 180, p.sx || 1, p.sy || 1), tr(-px, -py)));
      M[b.i] = b.pi >= 0 ? mul(M[b.pi], m) : m;
    }
    this.M = M;
    return M;
  }

  // rest-space deformers: belly swell, cheek puff, throat lump, eye widen, brow raise
  // v14: the painted-size frame (see the size section of the pose method)
  paintedSize(P, sz, vis, ja, D) {
    const hasG = this.bases.some(b => b[1] === 'sizeG');
    let showA = 'size2', bd = 1e9;
    if (P.granny && hasG) showA = 'sizeG';
    else for (const [v, n] of this.bases) if (n !== 'sizeG' && Math.abs(v - sz) < bd - 1e-6) { bd = Math.abs(v - sz); showA = n; }
    for (const n of ['torso', 'torsoFill', 'armL', 'armR', 'tail', 'armRpat', 'armM1', 'armM2']) vis(n, false);
    const shut = ja < this.rig.openAngle * 0.15;
    // v14: the pose set of a size = its painted right-arm poses (<size>armR@<pose>); the whole-wolf BODY patches are no longer drawn:
    // their arm holes left seams (light arcs where the patch edge met the base, a dark line across the upper arm), so a pose is now
    // the size's arm-free painting + the two painted arms of that pose (the arms carry everything of the painting that changed)
    if (!this.wposeOf) { this.wposeOf = {}; for (const L of this.rig.layers) { const m = L.name.match(/^(size\w)armR@(\w+)$/); if (m) (this.wposeOf[m[1]] ||= []).push(m[2]); } }
    const want = P.wpose && P.wpose[0] !== 'rest' && (this.wposeOf[showA] || []).includes(P.wpose[0]) ? P.wpose[0] : 'rest';
    for (const [, n] of this.bases) {
      const on = n === showA; vis(n, on); vis(n + 'C', on && shut);
      for (const sd of ['L', 'R']) vis(n + 'arm' + sd, on && want === 'rest');
      for (const p of this.wposeOf[n] || []) { if (this.layers[n + '@' + p]) vis(n + '@' + p, on && p === want && !!globalThis.__bodypatch); for (const sd of ['L', 'R']) vis(n + 'arm' + sd + '@' + p, on && p === want); }
    }
    // the v9/v10 cut-out arm poses of Lean and Enormous (layers with a .pose but no whole-wolf body) never show
    for (const base in this.poseOf) for (const pn in this.poseOf[base]) { const ln = this.poseOf[base][pn]; if (!(this.wposeOf[base.replace(/arm[LR]$/, '')] || []).includes(pn)) vis(ln, false); }
    // the grow as ONE PIECE: between two sizes the belly is swelled to the width it would have at this point of the grow, measured
    // against the painting on show, so the swap half way lands on the same silhouette (and a settled size is exactly its painting)
    if (!P.granny) { if (!this.bellyW) { this.bellyW = {}; for (const L of this.rig.layers) if (L.bellyW && L.name !== 'sizeG') this.bellyW[L.sizeBase] = L.bellyW; }
      const n0 = Math.floor(sz), f = sz - n0, w0 = this.bellyW[n0], w1 = this.bellyW[Math.min(4, n0 + 1)], ws = this.bellyW[Math.round(sz)];
      if (f > 1e-3 && w0 && w1 && ws) { const g = lerp(w0, w1, f) / ws, d = D.find(x => x.k === 0 && x.cx === 735 && x.cy === 790);
        if (d) d.s *= g; else D.push({ k: 0, cx: 735, cy: 790, rx: 190, ry: 225, s: g, r1: 1.65, only: ['body'] }); } }
    this.sizeShown = showA; P.morph = {};
  }

  deformers(P) {
    const D = [];
    const sc = (cx, cy, rx, ry, s, r1, only) => { if (Math.abs(s - 1) > 1e-4) D.push({ k: 0, cx, cy, rx, ry, s, r1, only }); };
    const push = (cx, cy, r, dx, dy, only) => { if (dx || dy) D.push({ k: 1, cx, cy, r, dx, dy, only }); };
    const face = ['body', 'cheekClosed', 'upperOpen', 'jawClosed', 'jawOpen', 'throat', 'upperTeeth', 'fang', 'lidL', 'lidR'];
    const jowl = ['body', 'cheekClosed', 'upperOpen', 'jawClosed', 'jawOpen', 'throat', 'upperTeeth'];
    sc(735, 790, 190, 225, P.belly ?? 1, 1.65, ['body', 'armRpat', 'armM1', 'armM2']);
    if (P.rub) push(825, 610, 95, P.rub.dx, P.rub.dy, ['body']);
    // cheeks: the jowl under the smile swells down and out so the face silhouette changes, plus the cheek behind the mouth corner
    const ch = (P.cheek ?? 1) - 1, chA = (P.cheekA ?? P.cheek ?? 1) - 1, chB = (P.cheekB ?? P.cheek ?? 1) - 1;
    sc(640, 272, 70, 58, 1 + chA * 0.9, 1.9, jowl);
    sc(760, 306, 78, 40, 1 + chB * 1.15, 1.9, jowl);
    push(770, 316, 80, chB * 16, chB * 30, jowl);
    // deep breath: the chest and upper belly swell (and the shoulders lift with them)
    if (P.inhale) sc(650, 560, 250, 190, 1 + P.inhale * 0.11, 1.6, ['body', 'armL', 'armR']);
    if (P.blowPuff) sc(700, 250, 150, 95, P.blowPuff, 1.6, ['blow']);
    // painted chewing faces: the full cheek inflates and settles while each drawing is up
    if (P.chewPuff) { sc(880, 255, 85, 95, P.chewPuff, 1.7, ['chewR']); sc(625, 275, 95, 85, P.chewPuff, 1.7, ['chewL']); }
    // chewing: the whole lower face works side to side and down with each bite
    if (P.chewShift) push(715, 300, 125, P.chewShift.dx, P.chewShift.dy, ['body', 'cheekClosed', 'jawClosed', 'jawOpen', 'throat']);
    // neckerchief knot bounces
    if (P.knot) push(668, 415, 80, P.knot.dx || 0, P.knot.dy || 0, ['body']);
    // throat lump: rides down the FRONT of the neck, pushing the outline (and the neckerchief) outward
    if (P.lump) { const u = P.lump.u; const lx = lerp(748, 712, u), ly = lerp(338, 455, u);
      sc(lx, ly, 50, 46, 1 + P.lump.a * 0.55, 1.9, ['body', 'cheekClosed', 'jawClosed']);
      push(lx - 16, ly, 84, P.lump.a * 52, P.lump.a * 8, ['body', 'cheekClosed', 'jawClosed']); }
    // chin tuft hangs with gravity when the head tips up (otherwise its painted bottom edge reads as a flat cut)
    const hUp = Math.max(0, -((P.head?.rot || 0) + (P.neck?.rot || 0))) * Math.PI / 180;
    if (hUp > 0.01) push(800, 318, 62, -Math.sin(hUp) * 52, Math.sin(hUp) * 14, ['body', 'jawClosed', 'cheekClosed']);
    sc(624, 178, 40, 26, P.eyeW ?? 1, 1.7, face);
    sc(704, 166, 26, 20, P.eyeW ?? 1, 1.7, face);
    push(615, 122, 48, 0, -(P.brow || 0), face);
    push(692, 116, 32, 0, -(P.brow || 0) * 0.9, face);
    return D;
  }

  // v14: painted sizes on (every size has its base layer, or the ?painted preview)
  painted() { if (!this.bases) this.bases = this.rig.layers.filter(L => L.sizeBase !== undefined).map(L => [L.sizeBase, L.name]);
    return this.bases.filter(b => b[1] !== 'sizeG').length >= 5 || !!globalThis.__painted; }
  update(P) {
    // v14: no bone ever bends a painted arm (QB: "the old bone-rig arm never appears anywhere")
    if (this.painted()) for (const k in P) if (/^(a[0-3EGM][LR](@\w+)?|arm[LR])[123]$/.test(k)) delete P[k];
    let M = this.solve(P);
    const D = this.deformers(P);
    const ja = P.jaw?.rot || 0;
    const vis = (n, on) => { const l = this.layers[n]; if (l) l.mesh.visible = on; };   // v11: dist leaves out layers no round shows
    vis('jawOpen', ja > this.rig.openAngle * 0.38); vis('upperOpen', ja > this.rig.openAngle * 0.38);
    vis('jawClosed', ja <= this.rig.openAngle * 0.38); vis('cheekClosed', ja <= this.rig.openAngle * 0.38);
    vis('lidL', (P.lidL ?? 0) > 0.03);
    vis('lidR', (P.lidR ?? 0) > 0.03);
    vis('tongue', !!P.tongue && P.tongue.out > 0.01);
    vis('throat', ja > this.rig.openAngle * 0.3); vis('upperTeeth', ja > this.rig.openAngle * 0.3);
    const arm = P.armDraw || (P.patArm ? 'pat' : 'out');
    vis('armR', arm === 'out'); vis('armM1', arm === 'M1'); vis('armM2', arm === 'M2'); vis('armRpat', arm === 'pat');
    // chewing: a painted chewing face replaces the face (with its own shut eyes and fang)
    const cd = P.chewDraw || null;
    vis('faceN', !cd); vis('chewR', cd === 'R'); vis('chewL', cd === 'L'); vis('blow', cd === 'B'); vis('fang', !cd);
    if (cd) for (const n of ['cheekClosed', 'jawClosed', 'fang', 'lidL', 'lidR', 'tongue']) vis(n, false);
    // ---- size: sz 0 Lean .. 1 Peckish .. 2 Plump .. 3 Stuffed .. 4 Enormous ----
    // each segment bends one painting toward the next and swaps half way, where the outlines match
    const sz = clamp(P.sz ?? 0, 0, 4);
    // v14 PAINTED SIZES (QB: "roll the painted-poses method out to every size and to Granny ... the old bone-rig arm never appears"):
    // when every size has its own base layer (tools/size_base.py), ONE painted size shows at a time: the nearest to sz (Granny's
    // own painting while P.granny), with its rest arms or one of its whole-wolf poses. No size morph and no bone-bent arm: a grow
    // swaps paintings half way and round.js swells the belly into the swap (P.belly)
    if (this.painted()) this.paintedSize(P, sz, vis, ja, D); else {
    const segs = [[0, 2, 'm', 'size2'], [2, 4, 'size2', 'sizeE']];   // Peckish and Stuffed are the halfway bends
    let seg = segs[0]; for (const g of segs) if (sz >= g[0]) seg = g;
    const u = (sz - seg[0]) / (seg[1] - seg[0]);
    const showA = u < 0.5 ? seg[2] : seg[3];
    const MASTER = ['torso', 'torsoFill', 'armL', 'armR', 'tail'];   // v10: torsoFill = the arm-free shoulders under the torso (tools/lean_fill.py)
    P.morph = P.morph || {};
    const isM = showA === 'm';
    if (isM) { vis('torso', true); vis('torsoFill', true); vis('armL', true); vis('tail', true); }
    for (const n of MASTER) if (this.layers[n]) { if (!isM) vis(n, false); else if (u > 0) P.morph[n] = { N: u }; }
    if (!isM) for (const n of ['armRpat', 'armM1', 'armM2']) vis(n, false);
    // the fat chin patch (sizeXC) only while the jaw is shut: open, the jaw covers that spot and the patch would stick out
    const shut = ja < this.rig.openAngle * 0.15;
    // the fat sizes' arms are their own layers (8 Dec): shown with their painting, same halfway bend, so a size swap shows no seam
    for (const n of ['size2', 'sizeE']) { const on = n === showA; vis(n, on); vis(n + 'C', on && shut); vis(n + 'armL', on); vis(n + 'armR', on); }
    if (!isM) P.morph[showA] = P.morph[showA + 'C'] = P.morph[showA + 'armL'] = P.morph[showA + 'armR'] = u < 0.5 ? { N: u } : { P: 1 - u };
    this.sizeShown = showA;
    // v9 painted arm poses: only on a settled size (a pose drawing has no shape morph, so it waits out a grow/shrink bend)
    // v9b: also through the Plump <-> Enormous bend (Stuffed) and the upper half of Peckish: the pose's shoulder bone follows the
    // base arm's shoulder as that arm morphs, so the painted arm stays on the body (before, every in-between size fell back to
    // the open-palm arm, and a belly rub there showed the pads: QB 8 Dec)
    // v11 WHOLE-WOLF POSES (tools/pose_bodies.py): at a settled size that has them, P.wpose = [shown, target, amount] shows ONE painting
    // (its body '<size>@<pose>' + its two arms) and bends its arms toward the halfway pose with the target (morph 'q_<target>');
    // round.js swaps shown/target at the halfway point. 'rest' is the size painting itself (the size layer + its rest arms).
    if (!this.wposeOf) { this.wposeOf = {}; for (const L of this.rig.layers) if (L.bodyPose) (this.wposeOf[L.bodyPose.size] ||= []).push(L.bodyPose.name); }
    let wpSize = null;
    for (const sz_ in this.wposeOf) {
      const on = sz_ === showA && u === 0 && !!P.wpose, [sh, tg, am] = on ? P.wpose : ['rest', null, 0];
      for (const p of this.wposeOf[sz_]) vis(sz_ + '@' + p, on && p === sh);
      if (!on) continue;
      wpSize = sz_;
      for (const sd of ['L', 'R']) { vis(sz_ + 'arm' + sd, sh === 'rest'); for (const p of this.wposeOf[sz_]) vis(sz_ + 'arm' + sd + '@' + p, p === sh);
        const n = sz_ + 'arm' + sd + (sh === 'rest' ? '' : '@' + sh);
        if (tg && am > 0) P.morph[n] = { ...(P.morph[n] || {}), ['q_' + tg]: am }; }
    }
    let moved = false;
    for (const base in this.poseOf) {
      if (wpSize && base.startsWith(wpSize)) continue;   // v11: that size's arms are the whole-wolf poses above
      const on = this.layers[base].mesh.visible, want = on ? (P.armPose || {})[(base.startsWith('size2') ? '2' : base.startsWith('sizeE') ? 'E' : 'M') + base.slice(-1)] : null;   // v10: Lean too (its base arm is only visible at Lean)
      let any = false;
      for (const pn in this.poseOf[base]) { const show = want === pn; vis(this.poseOf[base][pn], show); any = any || show; }
      if (any) { vis(base, false);
        const BL = this.layers[base].L || this.rig.layers.find(x => x.name === base), mo = P.morph[base];
        const bone = 'a' + (base.startsWith('size2') ? '2' : base.startsWith('sizeE') ? 'E' : 'M') + base.slice(-1) + '@' + want + '1';
        const bb = this.bones.find(b => b.name === bone);
        if (BL && BL.morph && mo && bb) {
          if (!BL._sv) { const [px, py] = bb.pivot; let bi = 0, bd = 1e9; for (let v = 0; v < BL.verts.length / 2; v++) { const d = (BL.verts[2 * v] - px) ** 2 + (BL.verts[2 * v + 1] - py) ** 2; if (d < bd) { bd = d; bi = v; } } BL._sv = bi; }
          let dx = 0, dy = 0; for (const k in mo) if (BL.morph[k]) { dx += BL.morph[k][2 * BL._sv] * mo[k]; dy += BL.morph[k][2 * BL._sv + 1] * mo[k]; }
          if (dx || dy) { const q = (P[bone] ||= {}); q.tx = dx; q.ty = dy; moved = true; } } }
    }
    if (moved) M = this.solve(P);
    }

    for (const name in this.layers) {
      const S = this.layers[name];
      const { L, n, rest, wIdx, wVal, mesh } = S;
      if (!mesh.visible) continue;
      const out = mesh.vertices;
      const dn = (name === 'faceN' || name === 'torso' || name === 'torsoFill' || name === 'bodyHead' || name.startsWith('size')) ? 'body' : name;          // the face is part of the body painting: same deformers
      // the chewing drawings are the same part of the body painting: same deformers as the face, plus their own
      const myD = (name === 'chewR' || name === 'chewL' || name === 'blow') ? D.filter(d => !d.only || d.only.includes('body') || d.only.includes(name)) : D.filter(d => !d.only || d.only.includes(dn) || d.only.includes(name));
      // shape morph: bend this drawing toward another drawing's shape (P.morph[layer][target] = 0..1)
      const mo = L.morph && P.morph && P.morph[name];
      const mk = mo ? Object.keys(mo).filter(k => L.morph[k] && mo[k]) : [];
      const lid = L.lid ? clamp(P[name] ?? 0) : null;
      const tongue = name === 'tongue' ? P.tongue : null;
      for (let v = 0; v < n; v++) {
        let x = rest[2 * v], y = rest[2 * v + 1];
        for (const k of mk) { x += L.morph[k][2 * v] * mo[k]; y += L.morph[k][2 * v + 1] * mo[k]; }
        if (lid !== null) y = L.lid.top + (y - L.lid.top) * lid;
        if (tongue) [x, y] = this.tongueXY(x, y, tongue);
        for (const d of myD) {
          if (d.k === 0) {
            const ex = (x - d.cx) / d.rx, ey = (y - d.cy) / d.ry, r = Math.hypot(ex, ey);
            const f = r < 1 ? 1 : 1 - sstep(1, d.r1, r);
            if (f > 0) { x += (x - d.cx) * (d.s - 1) * f; y += (y - d.cy) * (d.s - 1) * f; }
          } else {
            const r = Math.hypot(x - d.cx, y - d.cy) / d.r;
            if (r < 1) { const f = 1 - sstep(0, 1, r); x += d.dx * f; y += d.dy * f; }
          }
        }
        let ox = 0, oy = 0;
        for (let k = 0; k < 4; k++) {
          const b = wIdx[v * 4 + k]; if (b < 0) break;
          const w = wVal[v * 4 + k], m = M[b];
          ox += w * (m[0] * x + m[2] * y + m[4]); oy += w * (m[1] * x + m[3] * y + m[5]);
        }
        out[2 * v] = ox; out[2 * v + 1] = oy;
      }
    }
    this.placePaws(P);
  }

  // tongue art lies in the open jaw (root ~ (622,322), tip ~ (746,350)); bring the tip out past the lips and curl it
  tongueXY(x, y, T) {
    const rx = 622, ry = 322, txp = 746, typ = 350;
    const ax = txp - rx, ay = typ - ry, len = Math.hypot(ax, ay);
    const ux = ax / len, uy = ay / len;
    const s = ((x - rx) * ux + (y - ry) * uy) / len;      // 0 root .. 1 tip
    const q = (x - rx) * -uy + (y - ry) * ux;              // across
    const along = s * len;
    // curl: bend progressively toward the tip
    const k = (T.curl || 0) * Math.max(0, s);
    const lx = along * Math.cos(k), ly = along * Math.sin(k);
    const nx = -Math.sin(k), ny = Math.cos(k);
    let X = lx + nx * q * 0.85, Y = ly + ny * q * 0.85;
    // aim and place: tip at the front of the lips, pushed out by T.out
    const a = (T.dir || -8) * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
    const fx = T.x ?? 836, fy = T.y ?? 232;
    const ox = fx - len + T.out * 22, oy = fy;   // v21e: a shorter reach (34 laid the tongue across the snout)
    return [ox + X * c - Y * sn, oy + X * sn + Y * c];
  }

  // v7 KEY PAWS (Dave: "paws that change shape"; "the belly rub shows the pads"): a drawn paw (back of paw, fist, grab, cup...) rides
  // the wrist bone; while one shows, its arm painting is swapped for the same painting with the pads-out paw cut off (<arm>_np.webp)
  setPaws(paws, np, wr) {
    this.paws = paws; this.np = np; this.wr = wr; this.pawS = {};
    for (const sd of ['L', 'R']) { const sp = new PIXI.Sprite(); sp.anchor.set(0.5, 0.92); sp.visible = false; this.view.addChild(sp); this.pawS[sd] = sp; }
  }
  placePaws(P) {
    if (!this.paws) return;
    const arms = { L: ['armL', 'size2armL', 'sizeEarmL'], R: ['armR', 'size2armR', 'sizeEarmR'] };
    for (const sd of ['L', 'R']) {
      const sp = this.pawS[sd], key = P['paw' + sd], ln = arms[sd].find(n => this.layers[n].mesh.visible);
      for (const n of arms[sd]) { const m = this.layers[n].mesh, want = key && n === ln ? this.np[n] : this.layers[n].tex0 || m.texture; if (!this.layers[n].tex0) this.layers[n].tex0 = m.texture; if (m.texture !== want) m.texture = want; }
      if (!key || !ln || !this.paws[key]) { sp.visible = false; continue; }
      const w = this.wr[ln], M = this.M[this.bi[w.bone]], tex = this.paws[key];
      if (sp.texture !== tex) sp.texture = tex;
      // rest placement: at the wrist, the paw's wrist-to-fingers axis along the forearm; the left paw is the right one mirrored
      const a = (w.ang + 90) * Math.PI / 180 + (P['pawRot' + sd] || 0) * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
      const k = (w.k || 1) * (P['pawS' + sd] || 1) * 210 / tex.width, mx = sd === 'L' ? -1 : 1;
      const R = [c * k * mx, sn * k * mx, -sn * k, c * k, w.wrist[0] + w.off * Math.cos(w.ang * Math.PI / 180), w.wrist[1] + w.off * Math.sin(w.ang * Math.PI / 180)];
      const T = mul(M, R);
      sp.setFromMatrix(new PIXI.Matrix(T[0], T[1], T[2], T[3], T[4], T[5])); sp.visible = true;
    }
  }

  headToWorld(x, y) { return apply(this.M[this.bi.head], x, y); }
}

export async function loadWolf(base) {
  // v17 (front-end budget): the build ships the rig gzipped as rig.bin (2.5 MB -> 1.1 MB) and the browser unpacks it; a server that already
  // decoded it (Content-Encoding) hands back plain JSON, so check the gzip magic first; no rig.bin (page/, unbuilt) -> rig.json
  const loadRig = async () => {
    const r = await fetch(base + 'rig.bin').catch(() => null);
    if (r && r.ok && typeof DecompressionStream !== 'undefined') { const u = new Uint8Array(await r.arrayBuffer());
      if (u[0] === 0x1f && u[1] === 0x8b) return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
      if (u[0] === 0x7b) return JSON.parse(new TextDecoder().decode(u)); }
    return (await fetch(base + 'rig.json')).json(); };
  const rig = await loadRig();
  // v9d: the built rig.json packs its number arrays as base64 Int16 ("i16:" / "u16:<step>:<data>", value = int * step) to stay under the
  // 12 MB front-end budget (tools/build_dist.py); page/assets/rig.json keeps plain arrays, and both load the same
  const unpack = a => { if (typeof a !== 'string' || !/^[iu]16:/.test(a)) return a; const sg = a[0] === 'i', [, st, b64] = a.split(':'), bin = atob(b64), n = bin.length >> 1, o = new Array(n), k = +st;
    for (let i = 0; i < n; i++) { let v = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8); if (sg && v > 32767) v -= 65536; o[i] = v * k; } return o; };
  const unW = a => { if (typeof a !== 'string' || !a.startsWith('w16:')) return a; const bin = atob(a.slice(4)), g = i => bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8), n = bin.length >> 1, o = [];
    for (let i = 0; i < n;) { const c = g(i++), ws = []; for (let k = 0; k < c; k++) { ws.push([g(i), g(i + 1) / 10000]); i += 2; } o.push(ws); } return o; };
  for (const L of rig.layers) { L.weights = unW(L.weights); L.verts = unpack(L.verts); L.uvs = L.uvs ? unpack(L.uvs) : L.verts.map((v, i) => i % 2 ? (v - L.y0) / L.h : (v - L.x0) / L.w);   /* v17: the build may drop UVs that are just the rest verts over the layer box */ L.idx = unpack(L.idx); if (L.morph) for (const k in L.morph) L.morph[k] = unpack(L.morph[k]); }
  const textures = {};
  await Promise.all(rig.layers.map(async L => { textures[L.name] = await PIXI.Assets.load(base + L.img); }));
  const pigTex = await PIXI.Assets.load(base + rig.pig.img);
  return { rig, textures, pigTex };
}
export { PIXI };
