// More moves (item 7, Nov 30 2026): hit, block, jump + heavy landing, knockdown + get up, boost dash, sidestep, rolling dodge.
// Each move is a short list of key poses written right here (no Blender needed), in the same angle rules as the stances and pose.js:
// degrees from each joint's rest, right-side rule (the left side mirrors itself).
//   thigh -X = forward, shin +X = bend the knee, upper arm -X = raise forward, +Z = out to the side, forearm -X = bend the elbow,
//   chest / waist / hips +X = lean forward.
// Two things make them work on every body shape:
//   1. the keys are turned into a normal clip (30 poses a second, eased), so the mixer, stances, Photo mode and the bots treat them like Walk or Punch;
//   2. ground() runs every frame while one plays: it finds the lowest point of the whole mech and lifts or lowers the hips so that point
//      sits on the floor (plus the "air" a key asks for). So a short-legged mech lying on its back does not sink into the floor.
// index.html calls MF_MOVES.init / ready / ground and reads MF_MOVES.has / returns / cues.
(function () {
  let C, T;
  const FPS = 30, rad = d => d * Math.PI / 180, sgn = n => n.endsWith('.L') ? -1 : 1;
  const EASE = { io: u => u * u * (3 - 2 * u), in: u => u * u, out: u => 1 - (1 - u) * (1 - u), lin: u => u };

  // a pose from short lists: every pair is [left, right]
  function P(s = {}) {
    const p = {}, th = s.th || [-4, -4], sh = s.sh || [6, 6], ua = s.ua || [6, 6], fa = s.fa || [-15, -15], out = s.out || [0, 0], lo = s.lout || [0, 0];
    ['L', 'R'].forEach((S, i) => {
      p['thigh.' + S] = [th[i], 0, lo[i]]; p['shin.' + S] = [sh[i], 0, 0];
      p['foot.' + S] = [s.ft ? s.ft[i] : -(th[i] + sh[i]) * .8, 0, 0];
      p['upper_arm.' + S] = [ua[i], 0, out[i]]; p['forearm.' + S] = [fa[i], 0, 0];
    });
    for (const n of ['pelvis', 'waist', 'chest', 'head']) if (s[n]) p[n] = [s[n][0], s[n][1] || 0, s[n][2] || 0];
    return p;
  }
  const IDLE = P();
  const TUCK = { waist: [30], chest: [50], head: [42], th: [-112, -112], sh: [132, 132], ua: [-50, -50], fa: [-110, -110] };
  const FLAT = { pelvis: [-90], ua: [0, 0], fa: [-8, -8], out: [50, 50], th: [-2, -2], sh: [4, 4], ft: [0, 0] };

  // key = [time in seconds, pose, { air: height off the floor, fwd: slide forward, side: slide to the mech's left, ease }]
  const LIST = [
    { name: 'hit', label: 'Hit', keys: [
      [0, IDLE],
      [.10, P({ th: [-12, 12], sh: [24, 6], ua: [-30, -22], fa: [-40, -30], out: [28, 22], waist: [-10], chest: [-20, -12], head: [-18] }), { fwd: -.35, ease: 'out' }],
      [.40, P({ th: [-16, 16], sh: [32, 8], ua: [-12, -6], fa: [-48, -40], out: [20, 16], waist: [-6], chest: [-10, -8], head: [-6] }), { fwd: -.6 }],
      [.85, P({ th: [-14, 6], sh: [30, 16], ua: [10, 10], fa: [-30, -30], out: [10, 10], waist: [6], chest: [14], head: [8] }), { fwd: -.3 }],
      [1.35, IDLE]] },
    { name: 'block', label: 'Block', hold: true, keys: [      // arms come up and stay up until another move is pressed
      [0, IDLE],
      [.22, P({ th: [-20, 13], sh: [32, 8], lout: [6, 6], ua: [-70, -70], fa: [-112, -112], out: [-24, -24], waist: [4], chest: [12], head: [10] }), { ease: 'out' }],
      [.40, P({ th: [-22, 14], sh: [36, 8], lout: [6, 6], ua: [-68, -68], fa: [-114, -114], out: [-24, -24], waist: [4], chest: [14], head: [10] })]] },
    { name: 'jump', label: 'Jump', keys: [
      [0, IDLE],
      [.35, P({ th: [-48, -48], sh: [88, 88], ua: [38, 38], fa: [-25, -25], out: [10, 10], chest: [24], head: [-12] })],
      [.50, P({ th: [2, 2], sh: [4, 4], ua: [-85, -85], fa: [-20, -20], out: [36, 36], chest: [-4] }), { air: .5, ease: 'in' }],
      [.85, P({ th: [-38, -20], sh: [62, 40], ua: [-95, -95], fa: [-40, -40], out: [35, 35], chest: [6] }), { air: 2.4, ease: 'out' }],
      [1.15, P({ th: [-14, -14], sh: [20, 20], ua: [-40, -40], fa: [-30, -30], out: [40, 40], chest: [4] }), { air: .3, ease: 'in' }],
      [1.22, P({ th: [-54, -54], sh: [102, 102], lout: [4, 4], ua: [-8, -8], fa: [-45, -45], out: [34, 34], chest: [30], head: [-18] }), { ease: 'out' }],
      [1.55, P({ th: [-50, -50], sh: [94, 94], lout: [4, 4], ua: [-4, -4], fa: [-40, -40], out: [30, 30], chest: [26], head: [-14] })],
      [2.15, IDLE]] },
    { name: 'knockdown', label: 'Knockdown', keys: [
      [0, IDLE],
      [.12, P({ th: [-10, 10], sh: [14, 20], ua: [-50, -50], fa: [-30, -30], out: [30, 30], waist: [-10], chest: [-22], head: [-20] }), { fwd: -.3, ease: 'out' }],
      [.50, P({ pelvis: [-50], th: [-40, -30], sh: [30, 24], ua: [-70, -70], fa: [-20, -20], out: [40, 40], chest: [-6], head: [14] }), { fwd: -.9, ease: 'in' }],
      [.72, P({ pelvis: [-90], th: [-28, -18], sh: [30, 20], ua: [-10, -10], fa: [-10, -10], out: [55, 55], head: [-6] }), { fwd: -1.2, ease: 'in' }],
      [.95, P(FLAT), { fwd: -1.2, ease: 'out' }],
      [1.60, P(FLAT), { fwd: -1.2 }],
      [2.15, P({ pelvis: [-48], waist: [14], chest: [30], head: [10], ua: [40, 40], fa: [-20, -20], out: [20, 20], th: [-70, -70], sh: [100, 100], ft: [18, 18] }), { fwd: -.9 }],
      [2.75, P({ pelvis: [8], th: [-70, -70], sh: [118, 118], chest: [26], head: [-12], ua: [-20, -20], fa: [-50, -50], out: [20, 20] }), { fwd: -.4 }],
      [3.40, IDLE]] },
    { name: 'dash', label: 'Dash', cues: [[.16, 'boost']], keys: [      // boost dash: lean in, arms swept back, skim the floor, short hop out
      [0, IDLE],
      [.14, P({ th: [-30, -30], sh: [56, 56], chest: [20], ua: [20, 20], fa: [-40, -40], head: [-10] })],
      [.28, P({ pelvis: [26], chest: [14], head: [-34], ua: [62, 62], fa: [-8, -8], out: [14, 14], th: [-52, 10], sh: [70, 30] }), { air: .35, fwd: .9, ease: 'out' }],
      [.70, P({ pelvis: [30], chest: [16], head: [-38], ua: [66, 66], fa: [-6, -6], out: [16, 16], th: [-48, 16], sh: [64, 36] }), { air: .45, fwd: 1.1 }],
      [.86, P({ pelvis: [8], chest: [8], head: [-10], ua: [10, 10], fa: [-50, -50], out: [24, 24], th: [-40, -30], sh: [70, 60] }), { air: .8, fwd: .8, ease: 'out' }],
      [1.02, P({ th: [-44, -40], sh: [80, 74], chest: [20], head: [-12], ua: [-6, -6], fa: [-40, -40], out: [26, 26] }), { fwd: .5, ease: 'in' }],
      [1.45, IDLE]] },
    { name: 'sidestep', label: 'Sidestep', cues: [[.12, 'boost']], keys: [      // quick burst to the mech's right, plant, step back
      [0, IDLE],
      [.10, P({ th: [-20, -26], sh: [40, 50], chest: [8] })],
      [.24, P({ th: [-6, -10], sh: [12, 30], lout: [2, 30], chest: [6], ua: [0, 0], fa: [-30, -30], out: [30, 14] }), { air: .18, side: -1.0, ease: 'out' }],
      [.40, P({ th: [-26, -30], sh: [50, 56], lout: [4, 10], chest: [10], ua: [4, 4], fa: [-35, -35], out: [18, 18] }), { side: -1.7, ease: 'in' }],
      [.62, P({ th: [-24, -28], sh: [46, 52], lout: [4, 10], chest: [8], ua: [4, 4], fa: [-35, -35], out: [18, 18] }), { side: -1.7 }],
      [.80, P({ th: [-10, -6], sh: [30, 12], lout: [30, 2], chest: [6], ua: [0, 0], fa: [-30, -30], out: [14, 30] }), { air: .18, side: -.8, ease: 'out' }],
      [1.00, P({ th: [-22, -22], sh: [42, 42], chest: [8] }), { ease: 'in' }],
      [1.30, IDLE]] },
    { name: 'roll', label: 'Roll', keys: [      // rolling dodge: tuck, one full forward roll, come up in a crouch
      [0, IDLE],
      [.22, P({ pelvis: [45], chest: [36], head: [32], th: [-80, -80], sh: [118, 118], ua: [-80, -80], fa: [-35, -35], out: [8, 8] }), { fwd: .2, ease: 'in' }],
      [.45, P({ ...TUCK, pelvis: [135] }), { fwd: .5, ease: 'lin' }],
      [.68, P({ ...TUCK, pelvis: [225] }), { fwd: .8, ease: 'lin' }],
      [.92, P({ pelvis: [320], chest: [36], head: [20], th: [-95, -95], sh: [128, 128], ua: [-60, -60], fa: [-70, -70] }), { fwd: .9, ease: 'lin' }],
      [1.12, P({ pelvis: [360], chest: [28], head: [-12], th: [-64, -64], sh: [110, 110], ua: [-20, -20], fa: [-50, -50], out: [20, 20] }), { fwd: .7, ease: 'out' }],
      [1.60, { ...IDLE, pelvis: [360, 0, 0] }]] },
  ];
  const BY = Object.fromEntries(LIST.map(m => [m.name, m]));

  // ---------- keys -> a clip ----------
  function clipOf(mv) {
    const ks = mv.keys, end = ks[ks.length - 1][0], n = Math.round(end * FPS), times = [], names = Object.keys(C.bones);
    const vals = Object.fromEntries(names.map(b => [b, []])), pos = [], sp = C.bones.pelvis.userData.stdPos, e = new T.Euler(), q = new T.Quaternion();
    const off = k => ({ air: 0, fwd: 0, side: 0, ...(k[2] || {}) });
    for (let i = 0; i <= n; i++) {
      const t = i / n * end; times.push(t);
      let s = 0; while (s < ks.length - 2 && t > ks[s + 1][0]) s++;
      const a = ks[s], b = ks[s + 1], u = EASE[(b[2] && b[2].ease) || 'io'](Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])))), oa = off(a), ob = off(b);
      for (const nm of names) {      // angles are mixed as plain degrees (not shortest-way), so the roll can go all the way round
        const A = a[1][nm] || [0, 0, 0], B = b[1][nm] || [0, 0, 0], d = j => rad(A[j] + (B[j] - A[j]) * u);
        e.set(d(0), d(1) * sgn(nm), d(2) * sgn(nm), 'XYZ'); q.copy(C.bones[nm].userData.restLocal).multiply(new T.Quaternion().setFromEuler(e));
        vals[nm].push(q.x, q.y, q.z, q.w);
      }
      const m = k => oa[k] + (ob[k] - oa[k]) * u;
      pos.push(sp.x + m('side'), sp.y + m('air'), sp.z + m('fwd'));      // ground() turns "air" into a real height every frame
    }
    const tracks = names.map(nm => new T.QuaternionKeyframeTrack(C.bones[nm].name + '.quaternion', times, vals[nm]));
    tracks.push(new T.VectorKeyframeTrack(C.bones.pelvis.name + '.position', times, pos));
    return new T.AnimationClip(mv.name, end, tracks);
  }

  // ---------- keep the lowest point of the mech on the floor ----------
  const _v = [], vec = i => _v[i] || (_v[i] = new T.Vector3());
  function lowest() {      // lowest point of the body: every joint and tip, minus half that part's thickness
    const f = C.frame(); let low = 1e9, i = 0;
    for (const [n, b] of Object.entries(C.bones)) {
      const fb = f[n]; if (!fb) continue;
      const len = Math.hypot(fb.tail[0] - fb.head[0], fb.tail[1] - fb.head[1], fb.tail[2] - fb.head[2]), foot = n.startsWith('foot');
      const rH = foot ? fb.head[2] : fb.size[1] / 2, rT = foot ? fb.tail[2] : fb.size[1] / 2;      // feet: the ankle and toe heights of the standing frame
      low = Math.min(low, b.getWorldPosition(vec(i++)).y - rH, b.localToWorld(vec(i++).set(0, len, 0)).y - rT);
    }
    return Math.min(low, lowestHeld());
  }
  // weapons, shoulder weapons and the backpack count too, so a roll goes OVER the shoulder cannons instead of pushing them through the floor
  const boxes = new WeakMap(); let calls = 0;
  function lowestHeld() {
    let low = 1e9; const v = vec(99), fresh = calls++ % 90 === 0;
    for (const [spot, h] of Object.entries(C.held)) { if (!/^(weapon|mount|back)/.test(spot)) continue;
      let bx = boxes.get(h);
      if (!bx || fresh) { bx = new T.Box3(); h.updateMatrixWorld(true); const inv = h.matrixWorld.clone().invert(), m4 = new T.Matrix4();
        h.traverse(m => { if (!m.isMesh) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); bx.union(m.geometry.boundingBox.clone().applyMatrix4(m4.multiplyMatrices(inv, m.matrixWorld))); });
        boxes.set(h, bx); }
      if (bx.isEmpty()) continue;
      for (let i = 0; i < 8; i++) low = Math.min(low, v.set(i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : bx.min.y, i & 4 ? bx.max.z : bx.min.z).applyMatrix4(h.matrixWorld).y);
    }
    return low;
  }
  let airNow = 0;
  function ground() {      // index.html calls this after keepShape() while one of these moves is playing
    const pv = C.bones.pelvis, base = pv.userData.basePos, sp = pv.userData.stdPos; if (!base) return;
    const k = base.y / sp.y;      // bigger mech = bigger hop and slide
    const air = (pv.position.y - base.y) * k;
    pv.position.x = base.x + (pv.position.x - base.x) * k; pv.position.z = base.z + (pv.position.z - base.z) * k;
    pv.updateMatrixWorld(true);
    airNow = air; settle();
  }
  function settle() {      // called again after the weapon stances have moved the arms
    const pv = C.bones.pelvis; pv.position.y += airNow - lowest(); pv.updateMatrixWorld(true);
  }

  window.MF_MOVES = {
    LIST, lowest: () => lowest(),
    has: n => !!BY[n],
    returns: n => !!BY[n] && !BY[n].hold,      // plays once, then back to Idle (Block holds instead)
    cues: n => (BY[n] && BY[n].cues) || [],
    init(ctx) { C = ctx; T = ctx.THREE; },
    ready() {      // the frame is loaded: make the clips and their buttons
      for (const mv of LIST) { C.moves[mv.name] = C.mixer.clipAction(clipOf(mv)); C.PLAY_ONCE.add(mv.name); C.addMoveButton(mv.name, mv.label); }
    },
    ground, settle,
  };
})();
