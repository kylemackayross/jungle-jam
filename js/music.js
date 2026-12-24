// Jungle Jam's music: original tropical grooves, played live with Web Audio. There are no audio files.
// Each mood is a little song: a chord loop, drum patterns, a bass line, marimba arpeggios and (sometimes) a steel-pan tune.
(function () {
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  // chords as semitones above the song's key
  var I = [0, 4, 7], ii = [2, 5, 9], IV = [5, 9, 12], V = [7, 11, 14], vi = [9, 12, 16], im = [0, 3, 7], bII = [1, 5, 8], bVI = [8, 12, 15];

  // Patterns have 16 steps per bar. Drums: x = hit, o = soft hit. Bass: R root, F fifth, O octave, T third.
  // Arpeggio: 0-2 are chord notes, 3-5 the same an octave up. Tunes are [step, semitone above the key, length in steps].
  var SONGS = {
    // waiting for frogs: a laid-back lagoon groove, with a tune every other time round
    lobby: {
      bpm: 98, swing: .2, key: 65, vol: .8, pad: .022, chords: [I, vi, ii, V],
      drums: { kick: 'x.......x.x.....', congaHi: '..o..x....o..x..', congaLo: '......x.......x.', shaker: 'oxoxoxoxoxoxoxox', block: 'x..x..x...x.x...' },
      bass: 'R.....R...F.R...', arp: '0..1..2.3..2..1.', arpVel: .5, leadEvery: 2,
      lead: [[[0, 7, 3], [3, 9, 3], [6, 7, 2], [10, 4, 2], [12, 0, 4]], [[2, 9, 2], [4, 12, 3], [7, 9, 3], [10, 7, 2], [12, 5, 4]],
        [[0, 5, 3], [3, 7, 3], [6, 9, 4], [12, 7, 4]], [[0, 4, 2], [2, 7, 2], [4, 11, 4], [8, 9, 2], [10, 7, 6]]]
    },
    // Tango on the mic: intros, results and the star table
    show: {
      bpm: 116, swing: .1, key: 60, vol: .85, pad: .016, chords: [I, IV, vi, V],
      drums: { kick: 'x...x...x...x...', clap: '....x.......x...', congaHi: '..x...x...x..x.x', congaLo: '.....x.......x..', shaker: 'xoxoxoxoxoxoxoxo' },
      bass: 'R..R..F.R..O..F.', arp: '0.1.2.1.0.1.2.1.', arpVel: .35,
      lead: [[[0, 7, 2], [2, 9, 2], [4, 7, 2], [6, 4, 2], [8, 7, 4], [14, 9, 2]], [[0, 9, 2], [2, 12, 2], [4, 9, 2], [6, 5, 2], [8, 9, 6]],
        [[0, 12, 2], [2, 11, 2], [4, 9, 2], [6, 7, 2], [8, 4, 4], [12, 7, 4]], [[0, 2, 2], [2, 4, 2], [4, 7, 4], [10, 11, 2], [12, 14, 4]],
        [[0, 7, 2], [2, 9, 2], [4, 7, 2], [6, 4, 2], [8, 7, 4], [14, 9, 2]], [[0, 9, 2], [2, 12, 2], [4, 9, 2], [6, 5, 2], [8, 9, 6]],
        [[0, 12, 3], [3, 14, 3], [6, 16, 2], [8, 14, 2], [10, 12, 2], [12, 11, 4]], [[0, 7, 2], [4, 11, 2], [8, 12, 8]]]
    },
    // during most minigames: driving but quieter, and no tune, so the game stays easy to follow
    play: {
      bpm: 128, swing: 0, key: 62, vol: .55, chords: [vi, IV, I, V],
      drums: { kick: 'x...x...x...x...', clap: '....x.......x...', congaHi: '..x...x...x...x.', block: '...x.....x..x...', shaker: 'xoxoxoxoxoxoxoxo' },
      bass: 'R.R.R.R.R.R.F.O.', arp: '0.1.2.3.2.1.2.1.', arpVel: .3
    },
    // Fizz Pop: the pineapple is about to blow
    tense: {
      bpm: 140, swing: 0, key: 57, vol: .6, chords: [im, im, bII, bVI],
      drums: { kick: 'x.......x.......', tom: 'x..x..x...x..x..', tick: 'x.x.x.x.x.x.x.x.' },
      bass: 'R..R..R...R..R..', arp: '0...1...0...2...', arpVel: .3
    },
    // the crown: everything at once
    final: {
      bpm: 120, swing: .08, key: 62, vol: .8, pad: .018, chords: [I, V, vi, IV],
      drums: { kick: 'x...x...x...x...', clap: '....x.......x...', congaHi: '..x..x....x..x..', congaLo: 'x.....x.........', shaker: 'xoxoxoxoxoxoxoxo' },
      bass: 'R..R..R.F..F..O.', arp: '0.1.2.3.2.1.2.1.', arpVel: .35,
      lead: [[[0, 12, 4], [4, 14, 2], [6, 12, 2], [8, 9, 4], [12, 7, 4]], [[0, 4, 2], [2, 7, 2], [4, 11, 4], [8, 9, 2], [10, 7, 2], [12, 4, 4]],
        [[0, 2, 2], [2, 4, 2], [4, 7, 4], [8, 9, 4], [12, 14, 4]], [[0, 12, 6], [6, 11, 2], [8, 9, 4], [12, 7, 4]]]
    }
  };
  // Glow Clock has no beat at all (a beat would make counting the seconds too easy): just drifting chords and the odd glimmer
  var STILL = [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [-3, 0, 4, 7]], GLIM = [0, 2, 4, 7, 9, 12, 14, 16];

  JJ.makeMusic = function (getAC) {
    var a = null, out, duck, fx, comp, verbIn, noiseBuf, dst;
    var on = false, cur = null, want = null, nextT = 0, step = 0, bar = 0, stillT = 0, glimT = 0, iv = 0;

    function setup() {
      if (a) return true;
      a = getAC(); if (!a) return false;
      comp = a.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .25; comp.connect(a.destination);
      duck = a.createGain(); duck.connect(comp);
      out = a.createGain(); out.gain.value = 0; out.connect(duck);
      fx = a.createGain(); fx.gain.value = .9; fx.connect(comp);   // drum rolls, which play while the music is stopped
      // a little room around the marimba and steel pan
      var verb = a.createConvolver(), len = Math.floor(a.sampleRate * 1.6), ir = a.createBuffer(2, len, a.sampleRate);
      for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      verb.buffer = ir; verbIn = a.createGain(); verbIn.gain.value = .25; verbIn.connect(verb); verb.connect(out);
      noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); var nd = noiseBuf.getChannelData(0); for (var j = 0; j < nd.length; j++) nd[j] = Math.random() * 2 - 1;
      dst = out;
      iv = setInterval(tick, 40);
      return true;
    }

    /* ---------- instruments ---------- */
    function env(t, peak, att, dec, pan, wet) {
      var g = a.createGain(), node = g;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + att + dec);
      if (pan && a.createStereoPanner) { var p = a.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
      node.connect(dst); if (wet) node.connect(verbIn);
      return g;
    }
    function osc(type, f, t, end, to) { var o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); o.stop(end); return o; }
    function hit(t, vol, dur, freq, type, pan) {
      var s = a.createBufferSource(), f = a.createBiquadFilter(); s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; if (type === 'bandpass') f.Q.value = 1.2;
      s.connect(f); f.connect(env(t, vol, .001, dur, pan)); s.start(t, Math.random() * .5, dur + .05);
    }
    var INS = {
      marimba: function (t, m, v, pan) {
        var f = mtof(m);
        osc('sine', f, t, t + .75, env(t, .22 * v, .004, .6, pan, true));
        osc('sine', f * 4, t, t + .2, env(t, .06 * v, .002, .12, pan));
      },
      steel: function (t, m, v, len) {
        var f = mtof(m), d = Math.max(.3, len), o = osc('sine', f * .985, t, t + d + .6, env(t, .15 * v, .006, d + .35, .15, true));
        o.frequency.exponentialRampToValueAtTime(f, t + .04);
        osc('sine', f * 2, t, t + d + .4, env(t, .05 * v, .006, d * .6 + .1, .15));
        osc('sine', f * 3.01, t, t + .4, env(t, .025 * v, .004, .25, .15));
      },
      bass: function (t, m, v, len) {
        var f = mtof(m), g = env(t, .3 * v, .008, Math.max(.2, len)), lp = a.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 650; lp.connect(g);
        osc('triangle', f, t, t + len + .4, lp); osc('sine', f, t, t + len + .4, g);
      },
      pad: function (t, notes, len, v) {
        var g = a.createGain(), lp = a.createBiquadFilter(), att = Math.min(.8, len * .3);
        lp.type = 'lowpass'; lp.frequency.value = 850; lp.connect(g); g.connect(dst); g.connect(verbIn);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + att); g.gain.setValueAtTime(v, t + len * .75); g.gain.exponentialRampToValueAtTime(0.0001, t + len + .5);
        notes.forEach(function (m) { osc('sawtooth', mtof(m) * 1.003, t, t + len + .6, lp); osc('triangle', mtof(m) * .997, t, t + len + .6, lp); });
      }
    };
    var DR = {
      kick: function (t, v) { var o = osc('sine', 140, t, t + .4, env(t, .4 * v, .002, .32)); o.frequency.exponentialRampToValueAtTime(42, t + .13); },
      congaHi: function (t, v) { conga(t, v, 340, .3); },
      congaLo: function (t, v) { conga(t, v, 225, -.25); },
      tom: function (t, v) { var o = osc('sine', 150, t, t + .35, env(t, .32 * v, .002, .28, -.15)); o.frequency.exponentialRampToValueAtTime(85, t + .2); },
      shaker: function (t, v) { hit(t, .05 * v, .045, 7000, 'highpass', .35); },
      tick: function (t, v) { hit(t, .06 * v, .02, 9000, 'highpass', -.3); },
      clap: function (t, v) { for (var k = 0; k < 3; k++) hit(t + k * .011, .12 * v, .03, 1400, 'bandpass'); hit(t + .033, .1 * v, .16, 1400, 'bandpass'); },
      block: function (t, v) { osc('triangle', 1650, t, t + .1, env(t, .1 * v, .001, .06, -.35)); },
      snare: function (t, v) { hit(t, .16 * v, .08, 2200, 'bandpass'); hit(t, .05 * v, .06, 6000, 'highpass'); },
      crash: function (t, v) { hit(t, .16 * v, 1.5, 5500, 'highpass'); }
    };
    function conga(t, v, f, pan) { var o = osc('sine', f, t, t + .25, env(t, .24 * v, .002, .19, pan)); o.frequency.exponentialRampToValueAtTime(f * .82, t + .08); hit(t, .04 * v, .02, 2500, 'bandpass', pan); }

    /* ---------- the sequencer ---------- */
    function playStep(sg, s, b, t, sd) {
      var ch = sg.chords[b % sg.chords.length], key = sg.key, D = sg.drums;
      for (var k in D) { var c = D[k][s]; if (c === 'x' || c === 'o') DR[k](t, c === 'x' ? 1 : .55); }
      var bc = sg.bass[s];
      if (bc && bc !== '.') INS.bass(t, key - 24 + ch[0] - (ch[0] >= 7 ? 12 : 0) + (bc === 'F' ? 7 : bc === 'O' ? 12 : bc === 'T' ? ch[1] - ch[0] : 0), 1, sd * 2.5);
      var ar = sg.arp[s];
      if (ar && ar !== '.') { var n = +ar; INS.marimba(t, key - 12 + ch[n % 3] + (n >= 3 ? 12 : 0), sg.arpVel * (s % 4 === 0 ? 1 : .75), ((s % 8) / 7 - .5) * .6); }
      if (s === 0 && sg.pad) INS.pad(t, ch.map(function (x) { return key - 12 + x; }), sd * 16, sg.pad);
      var every = sg.leadEvery || 1;
      if (sg.lead && Math.floor(b / sg.lead.length) % every === every - 1)
        sg.lead[b % sg.lead.length].forEach(function (nt) { if (nt[0] === s) INS.steel(t, key + nt[1], 1, nt[2] * sd); });
    }
    function level(m) { return m === 'still' ? 1.2 : SONGS[m] ? SONGS[m].vol * 1.1 : 0; }
    function fade(v, secs) { var t = a.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(v, t + secs); }
    function switchTo(m, t) {
      cur = m; step = 0; bar = 0; nextT = t;
      if (!m) { fade(0, .6); return; }
      fade(level(m), .3);
      if (SONGS[m]) DR.crash(t, .6);
      if (m === 'still') { stillT = 0; glimT = a.currentTime + 1.2; }
    }
    function tick() {
      if (!on || !cur) return;
      var now = a.currentTime;
      if (want !== cur && (want === 'still' || cur === 'still' || !want)) { switchTo(want, now + .05); if (!cur) return; }
      if (cur === 'still') {
        if (now >= stillT) { var len = 4 + Math.random() * 3.5; INS.pad(now + .05, STILL[Math.floor(Math.random() * STILL.length)].map(function (x) { return 57 + x; }), len, .03); stillT = now + len * (.7 + Math.random() * .3); }
        if (now >= glimT) { INS.marimba(now + .05, 69 + GLIM[Math.floor(Math.random() * GLIM.length)], .4, Math.random() - .5); glimT = now + 1.1 + Math.random() * 2.9; }
        return;
      }
      var sg = SONGS[cur]; if (!sg) return;
      if (nextT < now) nextT = now + .05;   // after a stall (a hidden tab), skip ahead rather than play a pile of late notes
      while (nextT < now + .2) {
        if (step % 16 === 0 && want !== cur) {   // change songs on the next downbeat
          switchTo(want, nextT); if (!SONGS[cur]) return; sg = SONGS[cur];
        }
        var sd = 60 / sg.bpm / 4;
        playStep(sg, step % 16, bar, nextT + (step % 2 ? sg.swing * sd : 0), sd);
        nextT += sd; step++; if (step % 16 === 0) bar++;
      }
    }

    return {
      // which song to play: lobby, show, play, tense, still, final, or null for none
      mood: function (m) {
        if (m === want) return; want = m;
        if (on && !cur && m) switchTo(m, a.currentTime + .08);
      },
      enable: function (yes) {
        if (yes && !setup()) return;
        if (!a) return;
        on = !!yes;
        if (on && want && !cur) switchTo(want, a.currentTime + .08);
        if (!on && cur) switchTo(null);
      },
      // quieter while Tango talks
      duck: function (yes) { if (!a) return; var t = a.currentTime; duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(yes ? .35 : 1, t, yes ? .05 : .35); },
      // a snare roll that builds up and ends on a crash
      roll: function (secs) {
        if (!on || !setup()) return;
        var t0 = a.currentTime + .05, t = 0; dst = fx;
        while (t < secs) { var p = t / secs; DR.snare(t0 + t, .3 + .7 * p); t += Math.max(.034, .085 - .06 * p); }
        DR.crash(t0 + secs, 1.2); DR.kick(t0 + secs, 1);
        dst = out;
      },
      get on() { return on; }, get mood_() { return cur; }
    };
  };
})();
