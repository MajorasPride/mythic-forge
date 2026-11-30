// Sounds (item 9, Nov 30 2026): stomps, servo whirs, a whoosh on fast hands, a thud when the body hits the floor, a boost hiss.
// No sound files: every sound is made in code by ZzFX (zzfx.js, MIT). Each one is built once and replayed.
// Nothing is tied to a move by hand (except the boost hiss): the sounds listen to what the mech is DOING each frame,
//   foot comes down on the floor  -> stomp (left foot in the left ear, right in the right)
//   chest / hips / head hit the floor -> thud
//   a hand moves fast             -> whoosh
//   joints turning                -> servo whir, louder and higher the faster they turn
// so Walk, Run, Punch, the new moves and his own saved moves all get sound without extra work.
// index.html calls MF_SOUND.init / frame. The setting is kept on the phone ('mf-sound').
(function () {
  let C, on = true, bank = null, servo = null, last = null, t = 0, cueT = -1, cueMove = '', v = null;
  const prevQ = {}, hands = { L: null, R: null };
  const Z = () => window.ZZFX;
  //            volume, random, freq, attack, sustain, release, shape, curve, slide, dSlide, jump, jumpT, repeat, noise, mod, crush, delay, susVol, decay, tremolo, filter
  const RECIPE = {
    stomp:  [1.5, .05, 64, .004, .03, .30, 0, 1.3, -5, 0, 0, 0, 0, 1.4, 0, 0, .03, .7, .04, 0, -700],
    thud:   [1.7, .05, 46, .004, .06, .50, 0, 1.2, -3, 0, 0, 0, 0, 2.2, 0, 0, .05, .7, .06, 0, -500],
    whoosh: [.55, .05, 260, .07, .03, .16, 4, 1.0, 9, 0, 0, 0, 0, 0, 0, 0, 0, .8, 0, 0, 900],
    boost:  [.75, .05, 120, .04, .34, .32, 4, 1.0, 2, 0, 0, 0, .05, 0, 0, 0, 0, .9, .05, .25, 500],
    servo:  [.5, 0, 96, .01, 1.0, .01, 2, .7, 0, 0, 0, 0, 0, .15, 38, 0, 0, 1, 0, 0, -1400],
  };
  function build() { if (bank || !Z()) return; bank = {}; for (const [k, r] of Object.entries(RECIPE)) bank[k] = Z().buildSamples(...r); }
  function hit(name, vol = 1, pan = 0) {
    if (!on || !Z()) return;
    MF_SOUND.count[name] = (MF_SOUND.count[name] || 0) + 1;
    if (!awake()) return;      // the phone has not allowed sound yet (no tap so far): skip it, do not queue it up
    build();
    try { Z().playSamples([bank[name]], Math.min(1.5, vol), .92 + Math.random() * .16, Math.max(-1, Math.min(1, pan))); } catch (e) {}
  }
  function whir(level) {      // one looping servo sound; only its loudness and pitch change
    if (!Z()) return;
    if (!servo) { if (!on || level <= 0 || !awake()) return; build(); try { servo = Z().playSamples([bank.servo], 0, 1, 0, true); } catch (e) { return; } }
    const now = Z().audioContext.currentTime;
    servo.gainNode.gain.setTargetAtTime(on ? Z().volume * .5 * level : 0, now, .06);
    servo.playbackRate.setTargetAtTime(.8 + level * .7, now, .08);
  }
  const awake = () => Z() && Z().audioContext.state === 'running';
  function wake() { const a = Z() && Z().audioContext; if (a && a.state === 'suspended') a.resume(); }

  function frame(dt, frozen) {
    if (!C || !C.bones.pelvis) return;
    if (!on || frozen || dt <= 0 || dt > .2) { last = null; whir(0); return; }
    const B = C.bones, f = C.frame(), k = f['foot.L'].head[2] / .63, now = {}, move = C.moveNow();
    v = v || new C.THREE.Vector3();
    t += dt;
    // heights above the floor
    for (const s of ['L', 'R']) { const b = B['foot.' + s], fb = f['foot.' + s], len = Math.hypot(fb.tail[1] - fb.head[1], fb.tail[2] - fb.head[2]);
      now['foot' + s] = Math.min(b.getWorldPosition(v).y - fb.head[2], b.localToWorld(v.set(0, len, 0)).y - fb.tail[2]);
      B['hand.' + s].getWorldPosition(v); now['speed' + s] = hands[s] && last ? v.distanceTo(hands[s]) / dt / k : 0; (hands[s] || (hands[s] = v.clone())).copy(v); }
    now.body = Math.min(...['pelvis', 'chest', 'head'].map(n => B[n].getWorldPosition(v).y - f[n].size[1] / 2));
    let turn = 0;
    for (const [n, b] of Object.entries(B)) { if (last && prevQ[n]) turn += prevQ[n].angleTo(b.quaternion); (prevQ[n] || (prevQ[n] = b.quaternion.clone())).copy(b.quaternion); }
    if (last) {
      for (const s of ['L', 'R']) {
        const h = now['foot' + s], was = last['foot' + s], st = last['up' + s] || (was > .12 * k);
        now['up' + s] = st;
        if (st && h < .04 * k) { now['up' + s] = false; hit('stomp', Math.min(1.4, .5 + (was - h) / dt / (6 * k)), s === 'L' ? -.5 : .5); }      // faster foot = louder
        const sp = now['speed' + s], fast = sp > 9;
        if (fast && !last['fast' + s] && t - (last.whooshT || -9) > .3) { hit('whoosh', Math.min(1.3, sp / 12), s === 'L' ? -.4 : .4); now.whooshT = t; }
        now['fast' + s] = fast;
      }
      const upB = last.upB || last.body > .5 * k; now.upB = upB;
      if (upB && now.body < .12 * k) { now.upB = false; hit('thud', 1.2); }
      now.whooshT = now.whooshT || last.whooshT;
    }
    // the boost hiss: the only sound a move asks for by name (moves.js cues)
    const act = C.moves[move], at = act ? act.time : 0;
    if (move !== cueMove || at < cueT) cueT = -1;
    for (const [ct, name] of MF_MOVES.cues(move)) if (cueT < ct && at >= ct) hit(name, 1);
    cueT = at; cueMove = move;
    whir(Math.min(1, Math.max(0, (turn / dt - .6) / 9)));      // radians a second over all joints; idle breathing stays silent
    now.move = move; last = now;
  }

  function label() { const b = document.getElementById('soundBtn'); if (!b) return; b.textContent = on ? '🔊' : '🔇'; b.setAttribute('aria-pressed', on); b.title = on ? 'Sound is on' : 'Sound is off'; }
  window.MF_SOUND = {
    count: {}, RECIPE, get on() { return on; }, hit, frame,
    samples: () => { build(); return bank; },
    init(ctx) {
      C = ctx;
      try { const s = localStorage.getItem('mf-sound'); if (s !== null) on = s === '1'; } catch (e) {}
      const b = document.getElementById('soundBtn');
      if (b) b.onclick = () => { on = !on; try { localStorage.setItem('mf-sound', on ? '1' : '0'); } catch (e) {} label(); wake(); if (on) hit('stomp', .8); else whir(0); };
      label();
      addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);      // phones only allow sound after a tap
    },
  };
})();
