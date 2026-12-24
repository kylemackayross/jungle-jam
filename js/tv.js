// Jungle Jam on the TV: runs the party, hosts it, and draws the screen.
(function () {
  var $ = JJ.$, esc = JJ.esc, pick = JJ.pick;
  var relay = null, code = null, S = null, running = false, skipNow = false, seen = {}, ends = 0, endsTotal = 1;
  var muted = JJ.store.get('jj-muted') === '1', lastStage = '', lastHud = '', qrFor = '', qrSvg = '';
  var STOP = { stop: true };
  var W = null;   // the 3D jungle, when the TV can draw it
  var G = {};     // the running game's private data (never sent to phones)

  /* ---------- Tango's lines ---------- */
  var L = {
    lobby: ['Welcome to the lagoon, party people! Grab your phone, scan the code, and let\'s get this party hopping!', 'Is everybody ready to jam? Scan the code on the screen and jump right in!',
      'It is me, Tango the toucan, the biggest beak in show business! Join on your phone!', 'The water is warm and the music is pumping! Scan the code and grab a lily pad!'],
    join: ['{n} is in the house!', 'Make some noise for {n}!', 'Here comes {n}, looking fantastic tonight!', 'Splish splash, {n} has arrived!',
      '{n} hops aboard! The party just got bigger!'],
    intro: [['Ladies and gentlemen, froggies of all ages... welcome to Jungle Jam! The wildest party in the whole lagoon!'], ['I am your host, Tango the toucan! And tonight, our superstar frogs are... {names}!'],
      ['Win the minigames to grab golden stars. Most stars at the end is crowned king of the jungle! Let\'s jam!']],
    gameFirst: ['First up...', 'Let\'s kick things off with...'],
    gameOpen: ['Next up...', 'Get ready for...', 'Oh, I love this one...', 'Here it comes...', 'Hold on to your lily pads, it is...'],
    gameLast: ['Last game of the night...', 'One more game, and it is a big one...'],
    game: {
      snap: 'Fly Snatch! When the fly lands on the stump, slam your big button! Press too early and you get dizzy!',
      race: 'Paddle Dash! Tap your big button as fast as you can to paddle across the lagoon! Warm up those thumbs!',
      mem: 'Flower Power! Watch the flowers light up, then copy the pattern on your flower keys. One slip and it is splash time!',
      count: 'Critter Count! Count the bugs marching over the log, then pick the right number. No blinking!',
      fizz: 'Fizz Pop! This pineapple is about to blow its top! If it lands on you, tap your big button to throw it on!',
      shell: 'Shell Shuffle! Our ladybird hides under a coconut shell. Keep your eyes on her shell while I mix them up, then tap the colour it lands on!',
      bubble: 'Bubble Trouble! Tap your big button to blow your bubble bigger and bigger. Blow too much and POP! Only bubbles that survive score.',
      glow: 'Glow Clock! The firefly flashes for three seconds, then the lights go out. Keep counting in your head, and tap on the magic number!',
      fruit: 'Fruit Frenzy! When a fruit pops up, tap the key of the same colour. Fastest frog gets the fruit! But never, ever touch the puffer fish!'
    },
    shellShow: ['Round {r}. Here is our ladybird. Watch her shell!', 'Round {r}. She is hiding under this one. Eyes on it!', 'Round {r}. Say hello to the ladybird, then keep your eye on her shell!'],
    shellMix: ['Shuffle shuffle!', 'Round and round she goes!', 'Mix it up!', 'Faster, faster!'],
    shellAsk: ['Where is the ladybird? Tap the colour!', 'Which shell? Pick a colour!'],
    shellRight: ['She was under {col}! Well spotted, {names}!', 'Yes, {col}! Eagle eyes on {names}!'],
    shellNone: ['She was under {col}! Nobody found her. Sneaky ladybird!', 'It was {col}! That shuffle fooled everyone.'],
    bubbleStart: ['Round {r}. Bubbles at the ready. Blow!', 'Round {r}. Big breath in, and blow!', 'Round {r}. Gently does it. Blow!'],
    bubbleBig: ['Biggest bubble: {n}, size {s}!', '{n} blew the biggest bubble, a whopping size {s}!'],
    bubbleTie: ['{names} tie for the biggest bubble, size {s}!'],
    bubbleAllPop: ['Pop pop pop! Every bubble burst!', 'Not one bubble survived! Soapy frogs everywhere.'],
    glowStart: ['Round {r}. Tap your big button when you think {s} seconds have passed. Here we go!', 'Round {r}. Count to {s}! Ready, steady, go!'],
    glowWin: ['{n} was closest, just {d} seconds off!', 'Lovely timing from {n}, only {d} seconds off!'],
    glowSpot: ['{n} nailed it! Bang on {s} seconds!', 'Unbelievable! {n} hit {s} seconds almost exactly!'],
    glowNone: ['Nobody tapped! Was everybody asleep?'],
    fruitGot: ['{n} grabs it!', 'Yum! Nice one, {n}.', 'Slurp! That is {n}\'s.', 'Got it, {n}!'],
    fruitMiss: ['Too slow! It got away.', 'Splash! Back into the water.'],
    fruitStung: ['Ouch! {names} touched the puffer!', 'Prickly! {names} got spiked!'],
    fruitSafe: ['Good! Nobody touched the puffer.', 'Phew, hands off the puffer. Well done!'],
    snapWin: ['{n} snaps it up! Delicious.', 'Slurp! {n} got that one.', 'What a tongue on {n}!', '{n}! Lightning lips!', 'Gulp! Nice catch, {n}.'],
    snapNone: ['The fly got away! Too slow, froggies.', 'Nobody? That fly is laughing at you.'],
    raceWin: ['{n} crosses the line first! What a paddler!', 'And {n} takes it by a lily pad!', '{n} wins the dash! Those thumbs are on fire!'],
    memWatch: ['Round {r}. Watch the flowers!', 'Eyes on the flowers. {len} this time!', 'Here comes round {r}. Concentrate!'],
    memSplash: ['Splash! {names} fell in!', 'Oh no, {names} took a dip!', 'Ker-splosh! Bye bye, {names}.'],
    memAll: ['Everybody got it! Show-offs.', 'Perfect! Every frog remembered.'],
    countWatch: ['Here come the critters! Count carefully!', 'Bug parade! Get counting!'],
    countRight: ['It was {num}! Well counted, {names}!', '{num} it is! Sharp eyes, {names}.'],
    countNone: ['It was {num}! The bugs fooled everyone!', 'The answer was {num}. Those sneaky critters!'],
    fizzStart: ['Round {r}. The pineapple is fizzing!', 'Here it comes, hot fruit!'],
    fizzPop: ['POP! {n} is covered in pineapple juice!', 'Kaboom! Sticky {n}!', 'Splat! {n} needs a bath.'],
    allTie: ['It is a dead heat! Everybody shares {game}!', 'Nobody could split you lot! {game} is a tie, stars all round!', 'A {n}-way tie! The jungle cannot choose!'],
    winGame: ['{names} wins {game}! Absolutely massive!', 'Unstoppable! {game} goes to {names}!', 'What a performance! {names} takes {game}!', 'The {game} champion is... {names}! Ribbit-tastic!'],
    tieGame: ['A tie at the top! {names} share {game}!'],
    scores: ['{n} is out in front with {s} stars! Can anybody catch them?', 'Top of the tree right now... {n}, with {s} stars! The pressure is on!'],
    scoresTie: ['It is neck and neck! {names} are tied on {s} stars!'],
    roll: ['Drum roll please...', 'Who will wear the crown...'],
    final: ['And your king of the jungle is... {n}!', 'Your jungle champion is... {n}! Take a bow, superstar!'],
    finalTie: ['Unbelievable... it is a tie! {names} share the jungle crown!'],
    bye: ['That is all from the lagoon! I am Tango, and you have been incredible! Keep it wild!', 'What a night! Thanks for jamming, superstars. Same pond, next time!']
  };
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
  function chance(p) { return Math.random() < p; }

  /* ---------- sound ---------- */
  var ac = null, clapCache = {};
  function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
  function tone(f, dur, type, vol, when, slide) {
    var a = audio(); if (!a || muted) return;
    var t = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, freq, q, when) {
    var a = audio(); if (!a || muted) return;
    var n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = q || .8; g.gain.value = vol || .3;
    s.connect(f); f.connect(g); g.connect(a.destination); s.start(a.currentTime + (when || 0));
  }
  var NOTES = [523, 659, 784, 1047];
  var sfx = {
    join: function () { [523, 659, 784].forEach(function (f, i) { tone(f, 0.18, 'triangle', 0.2, i * 0.08); }); },
    lock: function () { tone(880, 0.08, 'square', 0.06); },
    tick: function () { tone(1200, 0.05, 'square', 0.05); },
    go: function () { tone(1568, 0.5, 'triangle', 0.25); tone(2093, 0.4, 'triangle', 0.15, 0.06); },
    snap: function () { tone(300, 0.16, 'sine', 0.3, 0, 1400); noise(0.12, 0.25, 3000, 1, 0.1); },
    boing: function () { tone(180, 0.45, 'sine', 0.3, 0, 520); tone(520, 0.3, 'sine', 0.2, 0.2, 200); },
    finish: function (k) { tone(1319 - (k - 1) * 120, 0.5, 'triangle', 0.22); },
    note: function (i, v) { tone(NOTES[i], 0.42, 'triangle', v || 0.26); tone(NOTES[i] * 2, 0.3, 'sine', (v || 0.26) * .3); },
    good: function () { tone(784, 0.1, 'triangle', 0.2); tone(1175, 0.25, 'triangle', 0.2, 0.08); },
    wrong: function () { tone(196, 0.25, 'square', 0.13); tone(147, 0.45, 'square', 0.13, 0.2); },
    splash: function () { noise(0.6, 0.5, 700, .6); tone(500, 0.3, 'sine', 0.15, 0, 120); },
    toss: function () { tone(400, 0.3, 'sine', 0.12, 0, 900); noise(0.25, 0.12, 2500, .7); },
    fizz: function () { noise(0.3, 0.05, 6000, 2); },
    pop: function () { noise(0.5, 0.7, 900, .5); tone(90, 0.5, 'sine', 0.5, 0, 40); [1200, 1500, 1800].forEach(function (f, i) { tone(f, 0.08, 'square', 0.05, 0.1 + i * 0.05); }); },
    whoosh: function () { tone(300, 0.5, 'sawtooth', 0.06, 0, 1200); },
    swish: function () { noise(0.22, 0.09, 1800, 1.2); tone(500, 0.18, 'sine', 0.04, 0, 900); },
    blow: function (n) { tone(240 + Math.min(40, n) * 22, 0.09, 'sine', 0.06); },
    bub: function () { noise(0.14, 0.45, 2600, 1); tone(1100, 0.08, 'sine', 0.2, 0, 300); },
    plop: function () { tone(220, 0.18, 'sine', 0.3, 0, 660); noise(0.25, 0.25, 900, .8); },
    blip: function (k) { tone(880 + k * 220, 0.14, 'triangle', 0.22); },
    fanfare: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, i === 5 ? 0.7 : 0.16, 'triangle', 0.22, i * 0.13); }); },
    star: function () { [1319, 1568, 2093].forEach(function (f, i) { tone(f, 0.18, 'triangle', 0.14, i * 0.06); }); },
    chirp: function () { var b = 2200 + Math.random() * 1600, n = 2 + Math.floor(Math.random() * 3); for (var i = 0; i < n; i++) tone(b, 0.09, 'sine', 0.025, i * 0.13, b * (1.2 + Math.random() * .4)); },
    applause: function (secs) {
      var a = audio(); if (!a || muted) return;
      secs = secs || 2.5;
      var key = 'ap' + secs, buf = clapCache[key];
      if (!buf) {
        var n = Math.floor(a.sampleRate * secs); buf = a.createBuffer(1, n, a.sampleRate); var d = buf.getChannelData(0), len = Math.floor(a.sampleRate * .05);
        for (var c = 0, claps = Math.floor(secs * 70); c < claps; c++) { var st = Math.floor(Math.random() * (n - len)), amp = .3 + Math.random() * .7; for (var k = 0; k < len; k++) d[st + k] += (Math.random() * 2 - 1) * amp * Math.exp(-k / (a.sampleRate * .006)); }
        for (var i = 0; i < n; i++) { var f = i / n; d[i] *= Math.min(1, f * 6) * Math.min(1, (1 - f) * 2.2) * .22; }
        clapCache[key] = buf;
      }
      var src = a.createBufferSource(); src.buffer = buf;
      var bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = .6;
      src.connect(bp); bp.connect(a.destination); src.start();
    }
  };
  /* ---------- music ---------- */
  var music = JJ.makeMusic ? JJ.makeMusic(audio) : null, musicOn = JJ.store.get('jj-music') !== '0', rolling = false;
  function moodFor() {
    if (!S || rolling) return null;
    if (S.phase === 'lobby') return 'lobby';
    if (S.phase === 'final') return 'final';
    if (S.phase === 'play' && S.game) return S.game.key === 'glow' ? 'still' : S.game.key === 'fizz' ? 'tense' : 'play';
    return 'show';
  }
  function soundSet() { if (music) music.enable(!muted && musicOn); }
  JJ.music = music;
  // birds in the trees, now and then
  (function amb() { setTimeout(function () { if (S && !muted && JJ.active) sfx.chirp(); amb(); }, 2500 + Math.random() * 5000); })();

  /* ---------- Tango's voice: a big, booming hype host ---------- */
  var voice = null;
  var MALE = /\b(male|daniel|david|george|guy|ryan|arthur|fred|james|thomas|mark|aaron|oliver|william|brian|eric|tom|andrew|christopher|davis|roger|steffan|connor|liam|tony|jason|alfie|elliot|ethan|noah)\b/i;
  var FEM = /female|zira|hazel|susan|samantha|karen|moira|tessa|serena|libby|sonia|maisie|natasha|aria|jenny|michelle|kate|fiona|victoria|allison|ava|emma|olivia/i;
  var HYPE = ['guy', 'davis', 'christopher', 'andrew', 'brian', 'roger', 'eric', 'tony', 'jason', 'steffan'];   // deep, punchy announcer voices, best first
  function natural(v) { return v && /natural|neural|online|premium|enhanced/i.test(v.name); }
  function pickVoice() {
    var vs = window.speechSynthesis ? speechSynthesis.getVoices() : [], en = vs.filter(function (v) { return /^en/i.test(v.lang); });
    function rank(v) {
      var s = 0, n = v.name.toLowerCase();
      if (natural(v)) s += 50; if (/google/.test(n)) s += 10;
      if (MALE.test(n) && !/female/.test(n)) s += 30; if (FEM.test(n)) s -= 40;
      HYPE.forEach(function (h, i) { if (new RegExp('\\b' + h + '\\b').test(n)) s += 20 - i; });
      return s;
    }
    voice = en.sort(function (a, b) { return rank(b) - rank(a); })[0] || null;
  }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  // Some TV browsers can't speak. Then Tango squawks along in toucan-speak while his words show in the bubble.
  var canTTS = !!(window.speechSynthesis && window.SpeechSynthesisUtterance), ttsFails = 0, bootAt = Date.now(), sayGen = 0, curU = null;
  // after two silent lines in a row Tango squawks instead, but every sixth line tries the real voice again
  function ttsReady() { return canTTS && (ttsFails < 2 || sayGen % 6 === 0) && (voice || Date.now() - bootAt < 5000 || speechSynthesis.getVoices().length > 0); }
  function babble(text, rate) {
    var t = 0, cps = 14 * rate, re = /([A-Za-z0-9'’]+)([^A-Za-z0-9'’]*)/g, m, base = 330 + Math.random() * 40;
    while ((m = re.exec(text)) && t < 12) {
      var sy = Math.max(1, Math.min(4, (m[1].match(/[aeiouy]+/gi) || ['a']).length)), dur = Math.max(.13, m[1].length / cps), sd = dur / sy, loud = /!/.test(m[2]);
      for (var k = 0; k < sy; k++) { var f = base * (loud ? 1.25 : 1) * (.85 + Math.random() * .35); tone(f, sd * .8, 'square', .03, t + k * sd, f * (1.1 + Math.random() * .3)); }
      t += dur + .035 + (/[.!?…]/.test(m[2]) ? .4 : /[,;:—–-]/.test(m[2]) ? .2 : 0);
    }
  }
  // Tango's delivery: lines that end in "!" come out bigger and faster, and "..." gets a dramatic pause
  function chunks(text) { return (text.match(/[^.!?…]+(?:[.!?…]+|$)/g) || [text]).map(function (x) { return x.trim(); }).filter(Boolean); }
  function say(text) {
    $('bubble').textContent = text; $('bubble').hidden = false;
    var gen = ++sayGen;
    if (music) music.duck(true);
    return new Promise(function (res) {
      var est = Math.min(9000, 900 + text.length * 60), done = false, minEnd = Date.now() + Math.min(5500, 700 + text.length * 40), sk;
      function fin() {
        if (done) return;
        var w = minEnd - Date.now();
        if (w > 60 && !skipNow) { if (W) W.hush(); setTimeout(fin, w); minEnd = 0; return; }
        done = true; if (W) W.hush(); clearInterval(sk); if (music && gen === sayGen) music.duck(false); res();
      }
      sk = setInterval(function () { if (skipNow && (!S || S.phase !== 'play')) { skipNow = false; minEnd = 0; try { speechSynthesis.cancel(); } catch (e) {} fin(); } }, 100);
      if (W) W.speak(text, 1.06);
      if (muted) { setTimeout(fin, est); return; }
      if (!ttsReady()) { babble(text, 1.06); setTimeout(fin, est); return; }
      try {
        speechSynthesis.cancel();
        var parts = chunks(text), k = 0, started = false;
        var next = function () {
          if (done || gen !== sayGen) return;
          if (k >= parts.length) { fin(); return; }
          var p = parts[k++], hype = /!$/.test(p), ask = /\?$/.test(p), dots = /(\.\.\.|…)$/.test(p);
          var u = curU = new SpeechSynthesisUtterance(p);   // kept in a variable: Chrome can drop the end event of an utterance nothing refers to
          if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-US';
          u.rate = hype ? 1.12 : ask ? 1.06 : dots ? .95 : 1.02;
          u.pitch = (natural(voice) ? .9 : .78) + (hype ? .1 : ask ? .07 : 0);
          u.onstart = function () { started = true; ttsFails = 0; if (W) W.speak(p, u.rate); };
          u.onboundary = function (e) { if (W && e.name !== 'sentence') W.boundary(e.charIndex); };
          u.onend = function () { if (W) W.hush(); setTimeout(next, dots ? 420 : 40); };
          u.onerror = function (e) { if (e && e.error && !/interrupted|canceled/.test(e.error)) ttsFails++; fin(); };
          speechSynthesis.speak(u);
        };
        next();
        // a browser that says it can talk but never starts counts as a failure too
        setTimeout(function () { if (!started && !done && gen === sayGen) ttsFails++; }, 3500);
        setTimeout(fin, est + 6000);
      } catch (e) { setTimeout(fin, est); }
    });
  }
  async function talk(lines, o) {
    if (typeof lines === 'string') lines = [lines];
    for (var i = 0; i < lines.length; i++) { await say(fill(Array.isArray(lines[i]) ? lines[i][0] : lines[i], o || {})); if (!running && S.phase !== 'lobby' && S.phase !== 'final') return; }
  }

  /* ---------- waiting ---------- */
  function until(cond, ms, timer) {
    ends = Date.now() + ms; endsTotal = timer ? ms : 0;
    var lastSec = null;
    return new Promise(function (res) {
      var iv = setInterval(function () {
        var left = ends - Date.now();
        if (timer) { var s = Math.ceil(left / 1000); if (s <= 3 && s > 0 && s !== lastSec) { lastSec = s; sfx.tick(); } }
        var canSkip = S.phase !== 'play';
        if (cond() || left <= 0 || (skipNow && canSkip) || !running) { if (canSkip) skipNow = false; clearInterval(iv); endsTotal = 0; res(); }
      }, 50);
    });
  }
  function sleep(ms) { return until(function () { return false; }, ms, false); }
  async function chk(p) { await p; if (!running) throw STOP; }

  /* ---------- state ---------- */
  function fresh() { return { v: 0, phase: 'lobby', len: 'quick', captain: null, players: {}, game: null, g: null, results: null, place: null, winner: null }; }
  var pubT = 0;
  function pub(delay) {
    render();
    if (pubT) return;
    pubT = setTimeout(function () {
      pubT = 0; S.v = (S.v || 0) + 1; S.remain = endsTotal ? Math.max(0, ends - Date.now()) : 0; S.total = endsTotal;
      if (relay) relay.pub('s', S, true);
      JJ.store.set('jj-tv', JSON.stringify({ t: Date.now(), code: code, S: S }));
    }, delay || 40);
  }
  function nm(id) { return S.players[id] ? S.players[id].n : 'Someone'; }
  function names(ids) { var n = ids.map(nm); return n.length < 2 ? (n[0] || 'nobody') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; }
  function pcol(id) { return S.players[id] ? JJ.PCOL[S.players[id].ci % 8] : '#888'; }
  function ids() { return Object.keys(S.players).sort(function (a, b) { return S.players[a].at - S.players[b].at; }); }
  function active() { return ids().filter(function (id) { return !S.players[id].away; }); }
  function standings() { return ids().sort(function (a, b) { return S.players[b].stars - S.players[a].stars || S.players[a].at - S.players[b].at; }); }
  function fixCaptain() { if (S.captain && S.players[S.captain]) return; S.captain = ids()[0] || null; }
  function ev(name, data) { if (W) try { W.event(name, data); } catch (e) { console.error(e); } flat(name, data); }

  /* ---------- messages from phones ---------- */
  function onMsg(path, o) {
    var i = path.indexOf('/'); if (i < 0) return;
    var kind = path.slice(0, i), id = path.slice(i + 1); if (!id) return;
    if (kind === 'p') {
      if (!o) { if (S.players[id] && !running) { delete S.players[id]; fixCaptain(); pub(); } return; }
      var n = JJ.cleanName(o.n); if (!n) return;
      seen[id] = Date.now();
      var P = S.players[id];
      if (!P) {
        var all = ids(); if (all.length >= 8) return;
        var used = all.map(function (k) { return S.players[k].ci; }), ci = 0; while (used.indexOf(ci) >= 0) ci++;
        S.players[id] = { n: n, ci: ci, stars: 0, at: o.at || Date.now() };
        fixCaptain(); sfx.join(); if (!running) say(fill(pick(L.join), { n: n })); pub(); ev('join', id);
      } else { var ch = false; if (P.n !== n) { P.n = n; ch = true; } if (P.away) { P.away = false; ch = true; } if (ch) pub(); }
      return;
    }
    if (kind === 'a' && o && S.players[id]) {
      seen[id] = Date.now();
      if (S.players[id].away) { S.players[id].away = false; pub(); }
      act(id, o);
    }
  }
  function playing(kind) { return S.phase === 'play' && S.g && S.g.kind === kind; }
  function act(id, o) {
    var g = S.g;
    switch (o.k) {
      case 'start': if (id === S.captain && S.phase === 'lobby') startShow(); break;
      case 'len': if (id === S.captain && S.phase === 'lobby') { S.len = JJ.nextLen(S.len); pub(); } break;
      case 'skip': if (id === S.captain && running && S.phase !== 'play') skipNow = true; break;
      case 'again': if (id === S.captain && S.phase === 'final') toLobby(); break;
      case 'snap':
        if (playing('snap') && o.f === g.fly && G.ids.indexOf(id) >= 0 && g.early.indexOf(id) < 0) {
          if (g.st === 'wait') { g.early.push(id); sfx.boing(); ev('dizzy', id); pub(); }
          else if (g.st === 'go' && G.rt[id] == null) { G.rt[id] = Date.now() - G.goAt; pub(); }
        } break;
      case 'taps':
        if (playing('race') && g.st === 'go' && o.id === g.id && G.ids.indexOf(id) >= 0 && g.fin.indexOf(id) < 0) {
          var cap = Math.floor((Date.now() - G.goAt) / 1000 * 13) + 3, n = Math.min(o.n | 0, cap);
          if (n > (G.taps[id] || 0)) {
            G.taps[id] = n; g.prog[id] = Math.min(1, Math.round(n / G.goal * 1000) / 1000);
            if (n >= G.goal) { g.fin.push(id); sfx.finish(g.fin.length); ev('finish', id); pub(); } else pub(180);
          }
        } break;
      case 'mem':
        if (playing('mem') && g.st === 'input' && o.r === g.r && G.alive.indexOf(id) >= 0 && G.done[id] == null) {
          var k = G.prog[id] || 0; if ((o.i | 0) !== k) break;
          if ((o.c | 0) === G.seq[k]) {
            G.prog[id] = k + 1; ev('key', { id: id, c: o.c | 0 });
            if (k + 1 === G.seq.length) { G.done[id] = true; g.ok.push(id); sfx.good(); ev('hop', id); pub(); }
          } else { G.done[id] = false; g.out.push(id); sfx.splash(); ev('splash', id); pub(); }
        } break;
      case 'ans':
        if (playing('count') && g.st === 'ask' && o.q === g.id && G.ids.indexOf(id) >= 0 && !G.ans[id] && o.c >= 0 && o.c < 4) {
          G.ans[id] = { c: o.c | 0, t: Date.now() }; g.answered.push(id); sfx.lock(); ev('hop', id); pub();
        } break;
      case 'pass':
        if (playing('fizz') && g.st === 'go' && g.holder === id && o.r === g.r && Date.now() - G.lastPass > 600) {
          var others = G.ids.filter(function (x) { return x !== id && S.players[x] && !S.players[x].away; });
          if (!others.length) break;
          var pool = others.length > 1 ? others.filter(function (x) { return x !== G.prev; }) : others, to = pick(pool);
          G.prev = id; g.holder = to; g.passes++; G.lastPass = Date.now(); sfx.toss(); ev('pass', { from: id, to: to }); pub();
        } break;
      case 'shell':
        if (playing('shell') && g.st === 'ask' && o.q === g.id && G.ids.indexOf(id) >= 0 && !G.ans[id] && o.c >= 0 && o.c < 4) {
          G.ans[id] = { c: o.c | 0, t: Date.now() }; g.answered.push(id); sfx.lock(); ev('hop', id); pub();
        } break;
      case 'blow':
        if (playing('bubble') && g.st === 'go' && o.id === g.id && G.ids.indexOf(id) >= 0 && g.popped.indexOf(id) < 0) {
          var capB = Math.floor((Date.now() - G.goAt) / 1000 * 12) + 3, nb = Math.min(o.n | 0, capB);
          if (nb > (G.n[id] || 0)) {
            G.n[id] = nb;
            if (nb >= G.lim[id]) { g.size[id] = G.lim[id]; g.popped.push(id); sfx.bub(); ev('bubblePop', id); pub(); }
            else { g.size[id] = nb; sfx.blow(nb); pub(120); }
          }
        } break;
      case 'tap':
        // Glow Clock: taps stay secret (no sound, nothing on screen) until the reveal
        if (playing('glow') && (g.st === 'count' || g.st === 'dark') && o.id === g.id && G.ids.indexOf(id) >= 0 && G.tap[id] == null) G.tap[id] = Date.now() - G.t0;
        break;
      case 'grab':
        if (playing('fruit') && o.id === g.id && G.ids.indexOf(id) >= 0 && !G.lock[id]) {
          var fc = o.c | 0;
          if (g.st === 'wait') { G.lock[id] = 1; g.out.push(id); sfx.boing(); ev('dizzy', id); pub(); }
          else if (g.st === 'up') {
            if (g.c < 0) { G.lock[id] = 1; g.stung.push(id); g.pts[id] = (g.pts[id] || 0) - 1; sfx.wrong(); ev('sting', id); pub(); }
            else if (fc === g.c) { if (!g.winner) { g.winner = id; g.pts[id] = (g.pts[id] || 0) + 1; pub(); } }
            else { G.lock[id] = 1; g.out.push(id); sfx.wrong(); ev('dizzy', id); pub(); }
          }
        } break;
    }
  }
  function checkAway() {
    var ch = false, now = Date.now();
    Object.keys(S.players).forEach(function (id) { var away = now - (seen[id] || 0) > 20000; if (!!S.players[id].away !== away) { S.players[id].away = away; ch = true; } });
    if (ch) pub();
  }

  /* ---------- ranking and stars ---------- */
  function cmp(a, b) { for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; }
  function rankGroups(list, score) {
    var arr = list.map(function (id) { return { id: id, s: score(id) }; }).sort(function (a, b) { return cmp(b.s, a.s); }), groups = [];
    arr.forEach(function (x, i) { if (i && cmp(x.s, arr[i - 1].s) === 0) groups[groups.length - 1].push(x.id); else groups.push([x.id]); });
    return groups;
  }
  var STARS = [4, 3, 2];
  function award(groups) {
    var res = {}, place = 0;
    groups.forEach(function (grp) { var st = STARS[place] || 1; grp.forEach(function (id) { res[id] = st; if (S.players[id]) S.players[id].stars += st; }); place += grp.length; });
    return res;
  }

  /* ---------- the show ---------- */
  function makePlan() {
    var keys = JJ.shuffle(JJ.ALL.filter(function (k) { return k !== 'fizz' || active().length >= 2; }));
    return keys.slice(0, JJ.lenInfo(S.len).n);
  }
  async function startShow() {
    if (running) return;
    if (!active().length) { JJ.toast('Wait for at least one player to join.'); return; }
    running = true; skipNow = false;
    Object.keys(S.players).forEach(function (id) { S.players[id].stars = 0; });
    try {
      S.phase = 'intro'; S.game = null; S.g = null; S.winner = null; pub(); sfx.fanfare(); sfx.applause(3);
      await chk(talk(L.intro, { names: names(active()) }));
      var plan = makePlan();
      for (var i = 0; i < plan.length; i++) {
        await runGame(plan[i], i + 1, plan.length);
        if (i < plan.length - 1) await scoresPhase();
      }
      await finale();
    } catch (e) { if (e !== STOP) console.error(e); }
    running = false;
  }
  async function runGame(key, i, of) {
    var info = JJ.GAMES[key];
    S.game = { key: key, name: info.name, icon: info.icon, how: info.how, i: i, of: of }; S.g = null; S.results = null; S.place = null;
    S.phase = 'title'; pub(); sfx.whoosh();
    await chk(talk(pick(i === 1 ? L.gameFirst : i === of ? L.gameLast : L.gameOpen) + ' ' + L.game[key]));
    await chk(sleep(1800));
    G = { ids: active() };
    S.phase = 'play'; pub();
    var groups = await GAMES[key]();
    S.g = null; S.results = award(groups); S.place = groups; S.phase = 'results'; pub(); sfx.star(); sfx.applause(2.5);
    ev('results', { win: groups[0] || [], lose: groups.length > 1 ? groups[groups.length - 1] : [] });
    var w = groups[0] || [];
    if (w.length) await chk(talk(pick(w.length > 1 && w.length === G.ids.length ? L.allTie : w.length > 1 ? L.tieGame : L.winGame), { names: names(w), game: info.name, n: w.length }));
    await chk(sleep(3500));
  }
  async function scoresPhase() {
    S.phase = 'scores'; pub();
    var r = standings(), top = S.players[r[0]].stars, lead = r.filter(function (id) { return S.players[id].stars === top; });
    await chk(talk(lead.length > 1 ? pick(L.scoresTie) : pick(L.scores), { n: nm(lead[0]), names: names(lead), s: top }));
    await chk(sleep(2500));
  }
  async function finale() {
    var r = standings(), best = S.players[r[0]].stars, wins = r.filter(function (id) { return S.players[id].stars === best; });
    rolling = true; render(); if (music && !muted) music.roll(2.8);
    say(pick(L.roll)); await sleep(2850); rolling = false;
    S.phase = 'final'; S.winner = wins; S.game = null; pub(); sfx.fanfare(); sfx.applause(5); ev('final', wins);
    await talk(wins.length > 1 ? pick(L.finalTie) : pick(L.final), { n: nm(wins[0]), names: names(wins) });
    await sleep(1200);
    await talk(pick(L.bye));
  }
  function toLobby() {
    running = false; skipNow = false; try { speechSynthesis.cancel(); } catch (e) {}
    Object.keys(S.players).forEach(function (id) { S.players[id].stars = 0; });
    S.phase = 'lobby'; S.game = null; S.g = null; S.results = null; S.place = null; S.winner = null; ends = 0; endsTotal = 0; pub();
    say(pick(L.lobby));
  }

  /* ---------- the minigames ---------- */
  var GAMES = {
    // Fly Snatch: fastest reaction when the fly lands
    snap: async function () {
      var FLIES = 5, caught = {}, sum = {};
      for (var f = 1; f <= FLIES; f++) {
        G.rt = {}; S.g = { kind: 'snap', fly: f, of: FLIES, st: 'wait', early: [], winner: null, caught: caught }; pub(); ev('flyWait');
        await chk(sleep(2200 + Math.random() * 3800));
        S.g.st = 'go'; G.goAt = Date.now(); pub(); ev('flyGo');
        var g = S.g;
        await chk(until(function () { return G.ids.every(function (id) { return G.rt[id] != null || g.early.indexOf(id) >= 0 || S.players[id].away; }); }, 3000, false));
        var c = Object.keys(G.rt).sort(function (a, b) { return G.rt[a] - G.rt[b]; }), w = c[0] || null;
        g.st = 'done'; g.winner = w; g.ms = w ? G.rt[w] : null;
        if (w) { caught[w] = (caught[w] || 0) + 1; sum[w] = (sum[w] || 0) + G.rt[w]; sfx.snap(); ev('tongue', w); }
        else ev('flyAway');
        pub();
        if (w) say(fill(pick(L.snapWin), { n: nm(w) })); else say(pick(L.snapNone));
        await chk(sleep(2400));
      }
      return rankGroups(G.ids, function (id) { return [caught[id] || 0, -(sum[id] || 0)]; });
    },
    // Paddle Dash: mash the big button
    race: async function () {
      G.taps = {}; G.goal = 60;
      S.g = { kind: 'race', id: JJ.rnd(), st: 'count', n: 3, prog: {}, fin: [] };
      G.ids.forEach(function (id) { S.g.prog[id] = 0; });
      pub(); ev('raceReady', G.ids);
      for (var n = 3; n >= 1; n--) { S.g.n = n; pub(); sfx.tick(); await chk(sleep(950)); }
      S.g.st = 'go'; S.g.n = 0; G.goAt = Date.now(); pub(); sfx.go(); say('Paddle, paddle, paddle!');
      var g = S.g;
      await chk(until(function () { return G.ids.every(function (id) { return g.fin.indexOf(id) >= 0 || S.players[id].away; }); }, 30000, true));
      g.st = 'done'; pub();
      if (g.fin.length) await chk(talk(pick(L.raceWin), { n: nm(g.fin[0]) }));
      var order = {}; g.fin.forEach(function (id, i) { order[id] = i; });
      return rankGroups(G.ids, function (id) { return order[id] != null ? [1, -order[id]] : [0, G.taps[id] || 0]; });
    },
    // Flower Power: repeat the pattern
    mem: async function () {
      G.alive = G.ids.slice(); G.seq = []; var outAt = {}, solo = G.ids.length === 1;
      for (var r = 1; r <= 8 && G.alive.length; r++) {
        while (G.seq.length < r + 2) G.seq.push(Math.floor(Math.random() * 4));
        G.prog = {}; G.done = {};
        S.g = { kind: 'mem', r: r, len: G.seq.length, st: 'show', ok: [], out: [], alive: G.alive.slice() }; pub();
        await chk(say(fill(pick(L.memWatch), { r: r, len: G.seq.length })));
        await chk(sleep(500));
        var gap = Math.max(380, 700 - r * 40);
        for (var k = 0; k < G.seq.length; k++) { ev('flower', G.seq[k]); sfx.note(G.seq[k]); await chk(sleep(gap)); await chk(sleep(160)); }
        S.g.st = 'input'; pub(); sfx.go();
        var g = S.g;
        await chk(until(function () { return G.alive.every(function (id) { return G.done[id] != null || S.players[id].away; }); }, 6000 + G.seq.length * 900, true));
        var failed = G.alive.filter(function (id) { return G.done[id] !== true; });
        failed.forEach(function (id) { outAt[id] = r; if (g.out.indexOf(id) < 0) { g.out.push(id); ev('splash', id); } });
        G.alive = G.alive.filter(function (id) { return G.done[id] === true; });
        g.st = 'done'; g.alive = G.alive.slice(); pub();
        if (failed.length) await chk(talk(pick(L.memSplash), { names: names(failed) }));
        else await chk(talk(pick(L.memAll)));
        if (!solo && G.alive.length <= 1) break;
        await chk(sleep(900));
      }
      return rankGroups(G.ids, function (id) { return [outAt[id] || 99]; });
    },
    // Critter Count: count the bug parade
    count: async function () {
      var pts = {}, TYPES = ['butterflies', 'ladybirds', 'caterpillars'], ROUNDS = 3;
      for (var q = 1; q <= ROUNDS; q++) {
        var counts = {}, list = [], dur = 7000 + q * 800;
        TYPES.forEach(function (t) { counts[t] = 2 + Math.floor(Math.random() * (4 + q * 2)); for (var k = 0; k < counts[t]; k++) list.push({ t: t, lane: Math.random() }); });
        // evenly spaced (with a little jitter) so no two critters overlap and every one can be counted
        list = JJ.shuffle(list); var slot = (dur - 2600) / list.length;
        list.forEach(function (c, i) { c.at = Math.round(i * slot + Math.random() * slot * .35); });
        S.g = { kind: 'count', q: q, of: ROUNDS, st: 'watch', id: JJ.rnd(), answered: [] }; pub();
        say(pick(L.countWatch)); ev('parade', { list: list, dur: dur });
        await chk(sleep(dur + 600));
        var crit = pick(TYPES), right = counts[crit], opts = [right];
        while (opts.length < 4) { var x = right + Math.floor(Math.random() * 7) - 3; if (x > 0 && opts.indexOf(x) < 0) opts.push(x); }
        opts = JJ.shuffle(opts); G.ans = {};
        S.g = { kind: 'count', q: q, of: ROUNDS, st: 'ask', id: S.g.id, crit: crit, opts: opts, answered: [] }; pub();
        await chk(say('How many ' + crit + ' did you see?'));
        var g = S.g;
        await chk(until(function () { return G.ids.every(function (id) { return G.ans[id] || S.players[id].away; }); }, 12000, true));
        var ri = opts.indexOf(right), good = G.ids.filter(function (id) { return G.ans[id] && G.ans[id].c === ri; }).sort(function (a, b) { return G.ans[a].t - G.ans[b].t; });
        good.forEach(function (id, k) { pts[id] = (pts[id] || 0) + (k === 0 ? 3 : 2); });
        g.st = 'reveal'; g.right = ri; g.good = good; g.truth = counts; g.picks = {}; Object.keys(G.ans).forEach(function (id) { g.picks[id] = G.ans[id].c; }); pub();
        ev('results', { win: good, lose: G.ids.filter(function (id) { return good.indexOf(id) < 0; }) });
        if (good.length) { sfx.good(); await chk(talk(pick(L.countRight), { num: right, names: names(good) })); } else { sfx.wrong(); await chk(talk(pick(L.countNone), { num: right })); }
        await chk(sleep(1500));
      }
      return rankGroups(G.ids, function (id) { return [pts[id] || 0]; });
    },
    // Fizz Pop: don't be holding the pineapple
    fizz: async function () {
      var pts = {}, ROUNDS = 3;
      for (var r = 1; r <= ROUNDS; r++) {
        var live = G.ids.filter(function (id) { return !S.players[id].away; }); if (live.length < 2) live = G.ids.slice();
        G.lastPass = Date.now(); G.prev = null;
        S.g = { kind: 'fizz', r: r, of: ROUNDS, st: 'ready', holder: pick(live), passes: 0 }; pub();
        await chk(say(fill(pick(L.fizzStart), { r: r })));
        S.g.st = 'go'; G.lastPass = Date.now(); pub(); ev('fizzStart', S.g.holder);
        var fuse = 9000 + Math.random() * 11000, t0 = Date.now(), lastFz = 0;
        await chk(until(function () { if (Date.now() - lastFz > 700) { lastFz = Date.now(); sfx.fizz(); } return Date.now() - t0 > fuse; }, fuse + 1000, false));
        var g = S.g; g.st = 'pop'; g.popped = g.holder; pub(); sfx.pop(); ev('pop', g.holder);
        G.ids.forEach(function (id) { if (id !== g.holder) pts[id] = (pts[id] || 0) + 1; });
        await chk(talk(pick(L.fizzPop), { n: nm(g.holder) }));
        await chk(sleep(1200));
      }
      return rankGroups(G.ids, function (id) { return [pts[id] || 0]; });
    },
    // Shell Shuffle: follow the shell with the ladybird under it
    shell: async function () {
      var pts = {}, ROUNDS = 3;
      for (var q = 1; q <= ROUNDS; q++) {
        var bug = Math.floor(Math.random() * 4), at = [0, 1, 2, 3]; // at[shell] = the slot it sits on
        S.g = { kind: 'shell', q: q, of: ROUNDS, st: 'show', id: JJ.rnd(), answered: [] }; pub();
        ev('shellShow', { bug: bug });
        await chk(say(fill(pick(L.shellShow), { r: q })));
        await chk(sleep(900));
        S.g.st = 'shuffle'; pub(); say(pick(L.shellMix));
        var swaps = 3 + q * 3, ms = Math.max(380, 780 - q * 130), prev = '';
        for (var k = 0; k < swaps; k++) {
          var a, b, key;
          do { a = Math.floor(Math.random() * 4); b = (a + 1 + Math.floor(Math.random() * 3)) % 4; key = Math.min(a, b) + '-' + Math.max(a, b); } while (key === prev);
          prev = key;
          at = at.map(function (sl) { return sl === a ? b : sl === b ? a : sl; });
          ev('shellSwap', { a: a, b: b, ms: ms }); sfx.swish();
          await chk(sleep(ms + 90));
        }
        var right = at[bug]; G.ans = {};
        S.g.st = 'ask'; pub(); sfx.go(); say(pick(L.shellAsk));
        var g = S.g;
        await chk(until(function () { return G.ids.every(function (id) { return G.ans[id] || S.players[id].away; }); }, 10000, true));
        var good = G.ids.filter(function (id) { return G.ans[id] && G.ans[id].c === right; }).sort(function (x, y) { return G.ans[x].t - G.ans[y].t; });
        good.forEach(function (id, i) { pts[id] = (pts[id] || 0) + (i === 0 ? 3 : 2); });
        g.st = 'reveal'; g.right = right; g.picks = {}; Object.keys(G.ans).forEach(function (id) { g.picks[id] = G.ans[id].c; }); pub();
        ev('shellReveal', { slot: right });
        ev('results', { win: good, lose: G.ids.filter(function (id) { return good.indexOf(id) < 0; }) });
        var col = JJ.KNAME[right].toLowerCase();
        if (good.length) { sfx.good(); await chk(talk(pick(L.shellRight), { col: col, names: names(good) })); } else { sfx.wrong(); await chk(talk(pick(L.shellNone), { col: col })); }
        await chk(sleep(1400));
      }
      return rankGroups(G.ids, function (id) { return [pts[id] || 0]; });
    },
    // Bubble Trouble: push your luck. Every bubble has a secret popping size.
    bubble: async function () {
      var pts = {}, ROUNDS = 3;
      for (var r = 1; r <= ROUNDS; r++) {
        G.lim = {}; G.n = {};
        G.ids.forEach(function (id) { G.lim[id] = 8 + Math.floor(Math.random() * 23); });
        S.g = { kind: 'bubble', r: r, of: ROUNDS, id: JJ.rnd(), st: 'ready', size: {}, popped: [], pts: pts };
        G.ids.forEach(function (id) { S.g.size[id] = 0; });
        pub(); ev('bubbleReady', G.ids);
        await chk(say(fill(pick(L.bubbleStart), { r: r })));
        var g = S.g; g.st = 'go'; G.goAt = Date.now(); pub(); sfx.go();
        await chk(until(function () { return G.ids.every(function (id) { return g.popped.indexOf(id) >= 0 || S.players[id].away; }); }, 8000, true));
        g.st = 'done';
        var safe = G.ids.filter(function (id) { return g.popped.indexOf(id) < 0 && g.size[id] > 0; });
        safe.forEach(function (id) { pts[id] = (pts[id] || 0) + g.size[id]; });
        pub(); ev('bubbleDone', { safe: safe });
        if (safe.length) {
          var best = Math.max.apply(null, safe.map(function (id) { return g.size[id]; })), top = safe.filter(function (id) { return g.size[id] === best; });
          sfx.good(); await chk(talk(pick(top.length > 1 ? L.bubbleTie : L.bubbleBig), { n: nm(top[0]), names: names(top), s: best }));
        } else { sfx.wrong(); await chk(talk(pick(L.bubbleAllPop))); }
        await chk(sleep(1400));
      }
      return rankGroups(G.ids, function (id) { return [pts[id] || 0]; });
    },
    // Glow Clock: count in your head after the firefly goes dark
    glow: async function () {
      var pts = {}, ROUNDS = 3, RANGE = [[6, 8], [9, 11], [12, 15]];
      for (var r = 1; r <= ROUNDS; r++) {
        var rg = RANGE[r - 1], target = rg[0] + Math.floor(Math.random() * (rg[1] - rg[0] + 1));
        G.tap = {};
        S.g = { kind: 'glow', r: r, of: ROUNDS, id: JJ.rnd(), st: 'ready', target: target, sec: 0 }; pub(); ev('glowReady');
        await chk(say(fill(pick(L.glowStart), { r: r, s: target })));
        await chk(sleep(500));
        var g = S.g; g.st = 'count'; g.sec = 0; G.t0 = Date.now(); pub(); ev('glowBlink', 0); sfx.blip(0);
        for (var k = 1; k <= 3; k++) {
          await chk(until(function () { return Date.now() - G.t0 >= k * 1000; }, 1500, false));
          g.sec = k; pub(); ev('glowBlink', k); sfx.blip(k);
        }
        await chk(until(function () { return Date.now() - G.t0 >= 3600; }, 700, false));
        g.st = 'dark'; pub(); ev('glowDark');
        await chk(until(function () { return G.ids.every(function (id) { return G.tap[id] != null || S.players[id].away; }); }, target * 1000 + 6000 - (Date.now() - G.t0), false));
        var res = {}, err = {};
        G.ids.forEach(function (id) { if (G.tap[id] != null) { res[id] = G.tap[id]; err[id] = Math.abs(G.tap[id] - target * 1000); } });
        var order = Object.keys(err).sort(function (x, y) { return err[x] - err[y]; });
        order.forEach(function (id, i) { pts[id] = (pts[id] || 0) + Math.max(1, 3 - i); });
        g.st = 'reveal'; g.res = res; g.order = order; pub(); ev('glowReveal', { res: res, order: order });
        ev('results', { win: order.slice(0, 1), lose: G.ids.filter(function (id) { return res[id] == null; }) });
        if (order.length) { var w = order[0], d = err[w] / 1000; sfx.good(); await chk(talk(pick(d < .15 ? L.glowSpot : L.glowWin), { n: nm(w), d: d.toFixed(1), s: target })); }
        else { sfx.wrong(); await chk(talk(pick(L.glowNone))); }
        await chk(sleep(1800));
      }
      return rankGroups(G.ids, function (id) { return [pts[id] || 0]; });
    },
    // Fruit Frenzy: tap the matching colour first; hands off the puffer fish
    fruit: async function () {
      var pts = {}, N = 12, lastC = 0;
      for (var k = 1; k <= N; k++) {
        G.lock = {};
        var c = k > 2 && lastC >= 0 && Math.random() < .2 ? -1 : Math.floor(Math.random() * 4); lastC = c; // never two puffers in a row
        S.g = { kind: 'fruit', n: k, of: N, id: JJ.rnd(), st: 'wait', c: null, winner: null, out: [], stung: [], pts: pts }; pub(); ev('fruitWait');
        var g = S.g;
        await chk(sleep(1100 + Math.random() * 1800));
        g.st = 'up'; g.c = c; pub(); ev('fruitUp', { c: c }); sfx.plop();
        await chk(until(function () { return g.winner || G.ids.every(function (id) { return G.lock[id] || S.players[id].away; }); }, c < 0 ? 2300 : 3000, false));
        g.st = 'done'; pub();
        if (g.winner) { sfx.snap(); ev('fruitCatch', g.winner); say(fill(pick(L.fruitGot), { n: nm(g.winner) })); }
        else { ev('fruitGone'); if (c < 0) say(g.stung.length ? fill(pick(L.fruitStung), { names: names(g.stung) }) : pick(L.fruitSafe)); else say(pick(L.fruitMiss)); }
        await chk(sleep(1500));
      }
      return rankGroups(G.ids, function (id) { return [pts[id] || 0]; });
    }
  };

  /* ---------- drawing the TV ---------- */
  function joinUrl() { return location.origin + location.pathname.replace(/index\.html$/, '') + '#' + code; }
  function qr() {
    if (qrFor === code) return qrSvg;
    try { var g = qrcode(0, 'M'); g.addData(joinUrl()); g.make(); qrSvg = g.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); qrFor = code; } catch (e) { qrSvg = ''; }
    return qrSvg;
  }
  function chip(id, extra) { var P = S.players[id]; return '<span class="chip" style="--c:' + pcol(id) + '">' + esc(P ? P.n : '?') + (extra != null ? ' <b>' + extra + '</b>' : '') + '</span>'; }
  function render() {
    if (!S) return;
    $('tvCode').textContent = code;
    $('mute').textContent = muted ? '🔇 Sound: off' : '🔊 Sound: on'; $('mute').classList.toggle('off', muted);
    $('musicBtn').textContent = musicOn ? '🎵 Music: on' : '🎵 Music: off'; $('musicBtn').classList.toggle('dim', !musicOn); $('musicBtn').hidden = muted;
    if (music) music.mood(moodFor());
    renderStage(); renderHud(); renderChips();
    if (W) try { W.update(S); } catch (e) { console.error(e); }
  }
  function renderStage() {
    var h = '', n = Object.keys(S.players).length, cls = '';
    if (S.phase === 'lobby') {
      var cap = S.captain && S.players[S.captain];
      h = '<div class="joinbox"><div class="qr">' + qr() + '</div><div><p class="sub" style="margin:0">Join on your phone: scan the code, or go to</p>' +
        '<p class="url">' + esc(location.host + location.pathname.replace(/index\.html$/, '')) + '</p>' +
        '<p class="sub" style="margin:0">and enter room code</p><div class="codebig">' + esc(code) + '</div></div></div>' +
        '<p class="sub" style="margin-top:1.2vw">' + (n ? (cap ? esc(cap.n) + ' is the captain and can start the party from their phone.' : '') : 'Waiting for frogs to hop in…') + '</p>' +
        '<div class="tvbtns"><button class="btn y" type="button" data-tv="start"' + (n ? '' : ' disabled') + '>Start the party</button>' +
        '<button class="btn ghost" type="button" data-tv="len">Length: ' + JJ.lenInfo(S.len).tv + '</button>' +
        '<button class="btn ghost" type="button" data-tv="new">New room</button></div>';
    } else if (S.phase === 'intro') {
      h = '<h2 class="big">Jungle Jam!</h2><p class="sub">Hosted by Tango the toucan, starring ' + esc(names(ids())) + '</p>'; cls = 'slim';
    } else if (S.phase === 'title' && S.game) {
      var info = JJ.GAMES[S.game.key];
      h = '<p class="sub" style="margin:0">Game ' + S.game.i + ' of ' + S.game.of + '</p><h2 class="big"><span class="gicon">' + S.game.icon + '</span> ' + esc(S.game.name) + '</h2><p class="how">' + esc(S.game.how) + '</p>' +
        '<p class="ctl">' + (info.ctl === 'big' ? '<span class="mini-big"></span> Use your big button' : JJ.KCOL.map(function (c) { return '<span class="mini-key" style="background:' + c + '"></span>'; }).join('') + ' Use your flower keys') + '</p>';
    } else if (S.phase === 'results' && S.place) {
      h = '<p class="sub" style="margin:0">' + esc(S.game ? S.game.name : '') + ' results</p><div class="rank">' + S.place.map(function (grp, i) {
        return grp.map(function (id) { return '<div class="r"><span class="pos">' + (i + 1) + '</span>' + chip(id) + '<span class="plus">+' + (S.results[id] || 0) + ' ★</span></div>'; }).join('');
      }).join('') + '</div>';
    } else if (S.phase === 'scores') {
      h = '<h2 class="big" style="font-size:3vw">Star table</h2>' + table();
    } else if (S.phase === 'final') {
      h = '<p class="sub" style="margin:0">King of the jungle</p><h2 class="big">' + esc(names(S.winner || [])) + '!</h2>' + table() +
        '<div class="tvbtns"><button class="btn y" type="button" data-tv="again">Play again</button><button class="btn ghost" type="button" data-tv="new">New room</button></div>';
    }
    if (h !== lastStage) { lastStage = h; $('stage').innerHTML = h; $('stage').hidden = !h; $('stage').className = 'card ' + cls; }
  }
  function table() {
    var r = standings(), max = Math.max(1, Math.max.apply(null, r.map(function (id) { return S.players[id].stars; })));
    return '<div class="rank">' + r.map(function (id, i) {
      var P = S.players[id], w = Math.max(10, Math.round(P.stars / max * 100));
      return '<div class="r"><span class="pos">' + (i + 1) + '</span><div class="bar" style="width:' + w + '%;background:' + pcol(id) + '">' + esc(P.n) + ' · ' + P.stars + ' ★</div></div>';
    }).join('') + '</div>';
  }
  function renderHud() {
    var h = '', g = S.g;
    if (S.phase === 'play' && g && S.game) {
      var top = '<div class="hgame">' + S.game.icon + ' ' + esc(S.game.name) + '</div>', msg = '', extra = '';
      if (g.kind === 'snap') {
        top += '<div class="hsub">Fly ' + g.fly + ' of ' + g.of + '</div>';
        msg = g.st === 'wait' ? 'Wait for it… snap when it lands!' : g.st === 'go' ? '<span class="hot">SNAP!</span>' : g.winner ? esc(nm(g.winner)) + ' got it in ' + (g.ms / 1000).toFixed(2) + 's!' : 'It got away!';
        extra = G.ids.map(function (id) { return chip(id, '👅 ' + ((g.caught || {})[id] || 0)); }).join('');
      } else if (g.kind === 'race') {
        msg = g.st === 'count' ? 'Get ready to paddle…' : g.st === 'go' ? '<span class="hot">PADDLE!</span> Tap your big button!' : 'Finished!';
        extra = '<div class="lanes">' + Object.keys(g.prog).map(function (id) { var f = g.fin.indexOf(id); return '<div class="lane"><span class="ln" style="color:' + pcol(id) + '">' + esc(nm(id)) + '</span><i style="width:' + Math.round(g.prog[id] * 100) + '%;background:' + pcol(id) + '"></i>' + (f >= 0 ? '<b>' + JJ.ord(f + 1) + '</b>' : '') + '</div>'; }).join('') + '</div>';
      } else if (g.kind === 'mem') {
        top += '<div class="hsub">Round ' + g.r + ' · ' + g.len + ' flowers</div>';
        msg = g.st === 'show' ? 'Watch the flowers…' : g.st === 'input' ? '<span class="hot">Your turn!</span> Repeat the pattern' : 'Round over';
        extra = '<div class="flowers">' + JJ.KCOL.map(function (c, i) { return '<span class="fl" id="fl' + i + '" style="--c:' + c + '"></span>'; }).join('') + '</div>' +
          (g.alive || []).concat(g.out || []).filter(function (id, i, a) { return a.indexOf(id) === i; }).map(function (id) { return chip(id, g.out.indexOf(id) >= 0 ? '💦' : g.ok.indexOf(id) >= 0 ? '✔' : ''); }).join('');
      } else if (g.kind === 'count') {
        top += '<div class="hsub">Parade ' + g.q + ' of ' + g.of + '</div>';
        if (g.st === 'watch') msg = 'Count the critters! 🦋 🐞 🐛';
        else {
          msg = 'How many <span class="hot">' + esc(g.crit) + '</span>?';
          extra = '<div class="opts">' + g.opts.map(function (o, i) {
            var who = g.st === 'reveal' ? Object.keys(g.picks || {}).filter(function (id) { return g.picks[id] === i; }).map(function (id) { return '<i style="background:' + pcol(id) + '"></i>'; }).join('') : '';
            return '<div class="opt' + (g.st === 'reveal' && i === g.right ? ' right' : '') + (g.st === 'reveal' && i !== g.right ? ' dim' : '') + '" style="--c:' + JJ.KCOL[i] + '">' + o + '<span class="who">' + who + '</span></div>';
          }).join('') + '</div>' + (g.st === 'ask' ? '<p class="hsub">' + g.answered.length + ' of ' + G.ids.length + ' answered</p>' : '');
        }
      } else if (g.kind === 'fizz') {
        top += '<div class="hsub">Round ' + g.r + ' of ' + g.of + '</div>';
        msg = g.st === 'ready' ? 'The pineapple is fizzing…' : g.st === 'go' ? '<span style="color:' + pcol(g.holder) + '">' + esc(nm(g.holder)) + '</span> has it! Throw it on!' : '<span class="hot">POP!</span> ' + esc(nm(g.popped)) + ' got juiced!';
      } else if (g.kind === 'shell') {
        top += '<div class="hsub">Round ' + g.q + ' of ' + g.of + '</div>';
        msg = g.st === 'show' ? 'Watch the ladybird 🐞' : g.st === 'shuffle' ? 'Follow her shell…' : g.st === 'ask' ? 'Where is she? <span class="hot">Tap a colour!</span>' : 'She was under <span style="color:' + JJ.KCOL[g.right] + '">' + JJ.KNAME[g.right].toLowerCase() + '</span>!';
        if (g.st === 'ask' || g.st === 'reveal') extra = '<div class="opts">' + JJ.KCOL.map(function (c, i) {
          var rv = g.st === 'reveal', who = rv ? Object.keys(g.picks || {}).filter(function (id) { return g.picks[id] === i; }).map(function (id) { return '<i style="background:' + pcol(id) + '"></i>'; }).join('') : '';
          return '<div class="opt' + (rv && i === g.right ? ' right' : '') + (rv && i !== g.right ? ' dim' : '') + '" style="--c:' + c + '">' + (rv && i === g.right ? '🐞' : '🥥') + '<span class="who">' + who + '</span></div>';
        }).join('') + '</div>' + (g.st === 'ask' ? '<p class="hsub">' + g.answered.length + ' of ' + G.ids.length + ' answered</p>' : '');
      } else if (g.kind === 'bubble') {
        top += '<div class="hsub">Round ' + g.r + ' of ' + g.of + '</div>';
        msg = g.st === 'ready' ? 'Get ready to blow…' : g.st === 'go' ? '<span class="hot">BLOW!</span> Stop before it pops!' : 'Bubbles banked!';
        extra = G.ids.map(function (id) { var p = g.popped.indexOf(id) >= 0; return chip(id, p ? '💥' : (g.st === 'done' && g.size[id] ? '+' : '') + (g.size[id] || 0)); }).join('') +
          '<div class="lanes">' + G.ids.map(function (id) { return '<div class="lane"><span class="ln">' + esc(nm(id)) + '</span><i style="width:' + Math.min(100, Math.round((g.size[id] || 0) / 30 * 100)) + '%;background:' + (g.popped.indexOf(id) >= 0 ? '#888' : pcol(id)) + '"></i></div>'; }).join('') + '</div>';
      } else if (g.kind === 'glow') {
        top += '<div class="hsub">Round ' + g.r + ' of ' + g.of + '</div>';
        msg = g.st === 'ready' ? 'Count to <span class="hot">' + g.target + '</span> seconds' : g.st === 'count' ? 'Count along… tap at <span class="hot">' + g.target + '</span>!' : g.st === 'dark' ? 'Lights out! Keep counting… tap at <span class="hot">' + g.target + '</span>!' : 'The target was <span class="hot">' + g.target + '</span> seconds';
        if (g.st === 'reveal') extra = (g.order || []).map(function (id) { return chip(id, (g.res[id] / 1000).toFixed(1) + 's'); }).join('') + G.ids.filter(function (id) { return (g.order || []).indexOf(id) < 0; }).map(function (id) { return chip(id, '—'); }).join('');
      } else if (g.kind === 'fruit') {
        top += '<div class="hsub">Fruit ' + g.n + ' of ' + g.of + '</div>';
        msg = g.st === 'wait' ? 'Watch the water…' : g.st === 'up' ? (g.c < 0 ? '<span class="hot">🐡 Puffer fish! Hands off!</span>' : '<span class="fpill' + (JJ.KDARK[g.c] ? ' dk' : '') + '" style="--c:' + JJ.KCOL[g.c] + '">' + JJ.FRUIT[g.c] + '!</span>') : g.winner ? esc(nm(g.winner)) + ' grabbed it!' : g.c < 0 ? 'The puffer swam off' : 'Too slow!';
        extra = G.ids.map(function (id) { return chip(id, (g.pts[id] || 0) + (g.out.indexOf(id) >= 0 ? ' 💫' : '') + (g.stung.indexOf(id) >= 0 ? ' 🐡' : '')); }).join('');
      }
      h = '<div class="htop">' + top + '</div><div class="hmsg">' + msg + '</div>' + (extra ? '<div class="hx">' + extra + '</div>' : '') + '<div class="hbar"><i id="hbar"></i></div>';
    }
    if (h !== lastHud) { lastHud = h; $('hud').innerHTML = h; $('hud').hidden = !h; }
    var big = '';
    if (S.phase === 'play' && g && g.kind === 'race' && g.st === 'count') big = String(g.n);
    if (S.phase === 'play' && g && g.kind === 'glow' && g.st === 'count') big = g.sec ? String(g.sec) : 'Go!';
    $('shellsFlat').hidden = !!W || !(S.phase === 'play' && g && g.kind === 'shell');
    $('bigText').textContent = big; $('bigText').hidden = !big;
  }
  function renderChips() {
    var h = ids().map(function (id) {
      var P = S.players[id];
      return '<div class="pchip' + (P.away ? ' away' : '') + '" style="--c:' + pcol(id) + '">' + JJ.frogSvg(pcol(id)) + '<span class="pn">' + esc(P.n) + (id === S.captain && (S.phase === 'lobby' || S.phase === 'final') ? ' 👑' : '') + '</span><span class="ps">' + P.stars + ' ★</span></div>';
    }).join('');
    if ($('chips').innerHTML !== h) $('chips').innerHTML = h;
  }
  setInterval(function () { var b = document.getElementById('hbar'); if (b) b.style.width = (endsTotal ? Math.max(0, (ends - Date.now()) / endsTotal * 100) : 0) + '%'; }, 100);

  /* ---------- the flat version's effects (used when there is no 3D) ---------- */
  var FS = {};
  function flat(name, d) {
    if (name === 'flower' || name === 'key') {
      var i = name === 'flower' ? d : d.c, el = document.getElementById('fl' + i); if (!el) return;
      el.classList.remove('lit'); void el.offsetWidth; el.classList.add('lit');
    }
    if (W) return;
    if (name === 'shellShow') {
      var sf = $('shellsFlat'); FS.at = [0, 1, 2, 3]; FS.bug = d.bug;
      sf.innerHTML = JJ.KCOL.map(function (c, i) { return '<span class="slot" style="left:' + i * 16 + 'vw;--c:' + c + '"></span>'; }).join('') + '<span class="lb" id="fsBug" style="left:' + d.bug * 16 + 'vw">🐞</span>' +
        [0, 1, 2, 3].map(function (i) { return '<span class="sh" id="fs' + i + '" style="left:' + i * 16 + 'vw">🥥</span>'; }).join('');
      var bsh = $('fs' + d.bug); setTimeout(function () { bsh.classList.add('up'); }, 300); setTimeout(function () { bsh.classList.remove('up'); }, 2300);
    }
    if (name === 'shellSwap' && FS.at) {
      FS.at.forEach(function (sl, i) {
        if (sl !== d.a && sl !== d.b) return;
        var to = sl === d.a ? d.b : d.a, el = $('fs' + i); FS.at[i] = to;
        if (el) { el.style.transition = 'left ' + d.ms + 'ms ease-in-out'; el.style.left = to * 16 + 'vw'; }
      });
      var lb = $('fsBug'); if (lb) { lb.style.transition = 'left ' + d.ms + 'ms ease-in-out'; lb.style.left = FS.at[FS.bug] * 16 + 'vw'; }
    }
    if (name === 'shellReveal' && FS.at) FS.at.forEach(function (sl, i) { var el = $('fs' + i); if (el) el.classList.add('up'); });
    if (name === 'parade') {
      var box = $('parade'), E = { butterflies: '🦋', ladybirds: '🐞', caterpillars: '🐛' };
      box.innerHTML = ''; box.hidden = false;
      d.list.forEach(function (c) { setTimeout(function () { var s = document.createElement('span'); s.textContent = E[c.t]; s.style.top = (20 + c.lane * 55) + '%'; box.appendChild(s); setTimeout(function () { s.remove(); }, 2700); }, c.at); });
      setTimeout(function () { box.hidden = true; }, d.dur + 400);
    }
  }

  /* ---------- controls ---------- */
  var armNew = 0;
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tv]'); if (!b || !S) return;
    audio();
    var a = b.dataset.tv;
    if (a === 'start') startShow();
    else if (a === 'len') { S.len = JJ.nextLen(S.len); pub(); }
    else if (a === 'again') toLobby();
    else if (a === 'new') {
      if (Date.now() - armNew > 3000) { armNew = Date.now(); JJ.toast('Press New room again to close this room and make a new one.'); return; }
      newRoom();
    }
  });
  $('mute').addEventListener('click', function () { muted = !muted; JJ.store.set('jj-muted', muted ? '1' : '0'); if (muted) try { speechSynthesis.cancel(); } catch (e) {} audio(); soundSet(); render(); });
  $('musicBtn').addEventListener('click', function () { musicOn = !musicOn; JJ.store.set('jj-music', musicOn ? '1' : '0'); audio(); soundSet(); render(); });
  document.addEventListener('keydown', function (e) {
    if (!S || $('tv').hidden) return;
    if ((e.key === 'ArrowRight' || e.key === 'n' || e.key === 'MediaTrackNext') && running) skipNow = true;
    if (e.key === 'm') $('mute').click();
  });

  function connect() { if (relay) relay.close(); relay = Relay(code, onMsg, function (on) { if (on) pub(); }); }
  function newRoom() {
    running = false; skipNow = false;
    if (relay) relay.pub('s', null, true);
    code = newRoomCode(); S = fresh(); seen = {}; lastStage = '';
    connect(); pub(); say(pick(L.lobby));
  }
  JJ.startTV = function () {
    document.body.className = 'tvmode'; $('home').hidden = true; $('tv').hidden = false;
    JJ.active = true; JJ.wake(); audio();
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    var saved = null; try { saved = JSON.parse(JJ.store.get('jj-tv') || 'null'); } catch (e) {}
    if (saved && saved.code && saved.S && Date.now() - saved.t < 6 * 3600e3) {
      code = saved.code; S = saved.S;
      S.phase = 'lobby'; S.game = null; S.g = null; S.results = null; S.place = null; S.winner = null;
      Object.keys(S.players).forEach(function (id) { S.players[id].stars = 0; seen[id] = Date.now(); });
    } else { code = newRoomCode(); S = fresh(); }
    connect(); soundSet(); pub(); say(pick(L.lobby));
    if (muted) JJ.toast('Sound is off on this TV. Press 🔇 Sound at the top right (or the M key) to hear Tango and the music.');
    setInterval(checkAway, 2000);
    load3D();
  };
  function load3D() {
    if (JJ.store.get('jj-3d') === '0' || /[?&]flat\b/.test(location.search)) return;
    function js(src, ok) { var el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = function () { console.warn('3D did not load'); }; document.head.appendChild(el); }
    js('vendor/three.min.js', function () {
      js('js/world.js?v=2', function () {
        try { W = JJ.makeWorld && JJ.makeWorld($('world'), { bubble: $('bubble') }); } catch (e) { console.error(e); W = null; }
        if (W) { document.body.classList.add('three'); JJ.world = W; lastStage = ''; lastHud = ''; render(); }
      });
    });
  }
})();
