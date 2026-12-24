// The phone: a big button and four flower keys. Also runs the home screen.
(function () {
  var $ = JJ.$, esc = JJ.esc;
  var relay = null, code = null, me = null, name = '', S = null, recvAt = 0, online = false, lastHtml = '', lastCap = '';
  var params = new URLSearchParams(location.search);
  // per-game bits the phone remembers
  var taps = { id: null, n: 0, sent: 0 }, mem = { r: 0, i: 0 }, countPick = {}, fizzArm = 0, lastHolder = null, snapSent = {};
  var shellPick = {}, blow = { id: null, n: 0, sent: 0 }, glowSent = {}, fruitSent = {};

  function myId() {
    var id = JJ.store.get('jj-id'); if (!id) { id = 'p' + JJ.rnd(); JJ.store.set('jj-id', id); }
    if (params.get('as')) id += '-' + params.get('as').replace(/[^a-z0-9]/gi, '').slice(0, 6); // ?as=2 = a second test player
    return id;
  }
  function send(o) { if (relay) relay.pub('a/' + me, o, false); }
  function hello() { if (relay) relay.pub('p/' + me, { n: name, at: Number(JJ.store.get('jj-at')) || Date.now() }, true); }

  JJ.startPad = function (c, n) {
    code = c; name = n; me = myId();
    JJ.store.set('jj-name', n); JJ.store.set('jj-room', c);
    if (JJ.store.get('jj-atroom') !== c) { JJ.store.set('jj-at', String(Date.now())); JJ.store.set('jj-atroom', c); }
    document.body.className = 'padmode'; $('home').hidden = true; $('pad').hidden = false;
    JJ.active = true; JJ.wake();
    if (location.hash.slice(1) !== c) history.replaceState(null, '', location.pathname + location.search + '#' + c);
    $('pRoom').textContent = 'Room ' + c;
    relay = Relay(c, onMsg, function (on) { online = on; if (on) hello(); render(); });
    setInterval(function () { send({ k: 'hi' }); }, 5000);
    setInterval(tick, 120);
    render();
  };

  function onMsg(path, o) {
    if (path !== 's') return;
    if (!o) { S = null; render(); return; }
    if (S && o.v < S.v && S.v - o.v < 30) return; // an older update arriving late
    var prev = S; S = o; recvAt = Date.now();
    var P = S.players && S.players[me], g = S.g, pg = prev && prev.g;
    if (!P && online && S.phase === 'lobby') hello();
    if (g && g.kind === 'fizz') {
      if (g.holder === me && lastHolder !== me && g.st === 'go') { fizzArm = Date.now() + 450; JJ.vibrate([60, 40, 60]); }
      if (g.st === 'pop' && (!pg || pg.st !== 'pop')) JJ.vibrate(g.popped === me ? 400 : 20);
      lastHolder = g.holder;
    } else lastHolder = null;
    if (g && g.kind === 'snap' && g.st === 'go' && (!pg || pg.st !== 'go')) JJ.vibrate(40);
    if (g && g.kind === 'mem' && g.st === 'input' && mem.r !== g.r) { mem.r = g.r; mem.i = 0; }
    if (g && g.kind === 'race' && taps.id !== g.id) { taps = { id: g.id, n: 0, sent: 0 }; }
    if (g && g.kind === 'bubble' && blow.id !== g.id) { blow = { id: g.id, n: 0, sent: 0 }; }
    if (g && g.kind === 'bubble' && g.popped.indexOf(me) >= 0 && (!pg || !pg.popped || pg.popped.indexOf(me) < 0)) JJ.vibrate(300);
    if (g && g.kind === 'fruit' && g.st === 'up' && (!pg || pg.id !== g.id || pg.st !== 'up')) JJ.vibrate(30);
    if (g && g.kind === 'shell' && g.st === 'ask' && (!pg || pg.st !== 'ask')) JJ.vibrate(40);
    if (S.phase === 'results' && (!prev || prev.phase !== 'results')) JJ.vibrate(S.place && S.place[0] && S.place[0].indexOf(me) >= 0 ? [40, 30, 40, 30, 80] : 20);
    render();
  }

  function msg(title, text, extra) { return '<div class="msg"><h2>' + esc(title) + '</h2>' + (text ? '<p>' + esc(text) + '</p>' : '') + (extra || '') + '</div>'; }
  function nm(id) { return S.players[id] ? S.players[id].n : 'Someone'; }
  function standings() { return Object.keys(S.players).sort(function (a, b) { return S.players[b].stars - S.players[a].stars || S.players[a].at - S.players[b].at; }); }
  function place() { var r = standings(); return 'You’re ' + JJ.ord(r.indexOf(me) + 1) + ' of ' + r.length; }
  function en(id) { return esc(nm(id)); }

  // the controller: big round button on top, four flower keys underneath
  function pad(o) {
    var big = '<button type="button" class="bigbtn ' + (o.bigCls || '') + '" data-a="big"' + (o.big ? '' : ' disabled') + '>' + esc(o.bigLabel || '') + (o.bigSub ? '<small>' + esc(o.bigSub) + '</small>' : '') + '</button>';
    var keys = JJ.KCOL.map(function (c, i) {
      var k = (o.keys || [])[i] || {}, cls = 'key' + (JJ.KDARK[i] ? ' dk' : '') + (o.pick != null && o.pick !== i ? ' dim' : '') + (o.pick === i ? ' pick' : '');
      return '<button type="button" class="' + cls + '" style="--c:' + c + '" data-a="key" data-c="' + i + '"' + (o.keysOn ? '' : ' disabled') + '><span>' + esc(k.t != null ? k.t : '') + '</span></button>';
    }).join('');
    return '<div class="ctrl">' + big + '<p class="note">' + (o.note || '') + '</p><div class="keys">' + keys + '</div>' + (o.foot || '') + '</div>';
  }
  function dots(n, k) { var h = ''; for (var i = 0; i < n; i++) h += '<i' + (i < k ? ' class="on"' : '') + '></i>'; return '<div class="dots">' + h + '</div>'; }

  function render() {
    var P = S && S.players && S.players[me];
    $('pDot').innerHTML = P ? JJ.frogSvg(JJ.PCOL[P.ci % 8]) : '';
    $('pName').textContent = P ? P.n : name;
    $('pScore').textContent = P ? P.stars + ' ★' : '';
    var h = '', cap = '', isCap = !!(S && S.captain === me), g = S && S.g;
    if (!S) h = msg('Finding the TV…', online ? 'Make sure Jungle Jam is open on the TV with room code ' + code + '.' : 'Connecting…');
    else if (!P) h = Object.keys(S.players).length >= 8 ? msg('The lagoon is full', '8 frogs max. Enjoy watching!') : msg('Hopping in…', 'Hang on a second.');
    else switch (S.phase) {
      case 'lobby':
        h = msg('You’re in!', isCap ? 'You’re the captain. Start the party once everyone has joined.' : 'Look at the TV. The captain will start the party soon.', '<div class="bigfrog">' + JJ.frogSvg(JJ.PCOL[P.ci % 8]) + '</div><p class="huge" style="color:' + JJ.PCOL[P.ci % 8] + '">' + esc(P.n) + '</p>');
        if (isCap) cap = '<button class="btn y" type="button" data-a="start">Start the party</button><button class="btn ghost" type="button" data-a="len">' + JJ.lenInfo(S.len).pad + '</button>';
        break;
      case 'intro': h = msg('Get ready!', 'The party is starting. Eyes on the TV!'); break;
      case 'title': {
        var info = S.game && JJ.GAMES[S.game.key];
        h = msg((S.game ? S.game.icon + ' ' + S.game.name : ''), info ? info.how : '', info && info.ctl === 'big' ? '<p class="hint">Use the big button</p>' : '<p class="hint">Use the four flower keys</p>');
        break;
      }
      case 'play': h = playView(P, g); break;
      case 'results': {
        var got = S.results ? S.results[me] : 0, pos = -1;
        (S.place || []).forEach(function (grp, i) { if (grp.indexOf(me) >= 0) pos = i; });
        h = msg(pos === 0 ? 'You won ' + (S.game ? S.game.name : '') + '!' : got ? 'Nice try!' : 'Results', got ? '+' + got + ' stars' : '', '<p class="huge">' + (pos === 0 ? '🏆' : (pos >= 0 ? JJ.ord(pos + 1) : '')) + '</p><p>' + P.stars + ' stars in total</p>');
        break;
      }
      case 'scores': h = msg(place(), 'You have ' + P.stars + ' stars', '<p class="huge">' + P.stars + ' ★</p>'); break;
      case 'final': {
        var w = (S.winner || []).indexOf(me) >= 0;
        h = msg(w ? 'You won!' : 'Party over', w ? 'King of the jungle!' : place() + ' with ' + P.stars + ' stars', '<p class="huge">' + (w ? '👑' : P.stars + ' ★') + '</p>');
        if (isCap) cap = '<button class="btn y" type="button" data-a="again">Play again</button>';
        break;
      }
    }
    if (isCap && S && ['intro', 'title', 'results', 'scores'].indexOf(S.phase) >= 0) cap = '<p class="capnote">You’re the captain</p><button class="btn ghost" type="button" data-a="skip">Skip ahead</button>';
    if (h !== lastHtml) { lastHtml = h; $('padMain').innerHTML = h; }
    if (cap !== lastCap) { lastCap = cap; $('padCap').innerHTML = cap; }
    tick();
  }

  function playView(P, g) {
    if (!g) return msg('Get ready…', 'Eyes on the TV!');
    if (g.kind === 'snap') {
      var early = g.early.indexOf(me) >= 0, won = g.winner === me;
      return pad({ big: g.st !== 'done' && !early && !snapSent[g.fly], bigCls: early ? 'dizzy' : g.st === 'go' ? 'go' : 'wait', bigLabel: early ? 'Dizzy!' : snapSent[g.fly] && g.st !== 'done' ? 'Snapped!' : g.st === 'go' ? 'SNAP!' : 'Snap',
        note: early ? 'Too early! Wait for the next fly.' : g.st === 'done' ? (won ? 'You caught it! 👅' : g.winner ? en(g.winner) + ' caught it' : 'It got away!') : 'Fly ' + g.fly + ' of ' + g.of + '. Snap when it lands on the stump!' });
    }
    if (g.kind === 'race') {
      var fin = g.fin.indexOf(me);
      if (fin >= 0) return pad({ big: false, bigCls: 'go', bigLabel: JJ.ord(fin + 1) + '!', note: 'You crossed the line! 🏁' });
      if (g.st === 'count') return pad({ big: false, bigCls: 'wait', bigLabel: String(g.n), note: 'Get your thumbs ready…' });
      if (g.st === 'go') return pad({ big: true, bigCls: 'go mash', bigLabel: 'PADDLE!', bigSub: '', note: 'Tap tap tap! <b id="tapn"></b>', foot: '<div class="prog"><i id="tapbar"></i></div>' });
      return pad({ big: false, bigLabel: 'Done', note: 'Race over!' });
    }
    if (g.kind === 'mem') {
      var out = g.out.indexOf(me) >= 0, ok = g.ok.indexOf(me) >= 0, alive = (g.alive || []).indexOf(me) >= 0 || ok;
      if (out) return pad({ big: false, bigCls: 'dizzy', bigLabel: 'Splash!', note: 'You fell in! Watch the others.' });
      if (!alive && g.st !== 'show') return pad({ big: false, bigLabel: 'Out', note: 'Watch the others go!' });
      if (g.st === 'show') return pad({ big: false, bigCls: 'wait', bigLabel: '👀', note: 'Watch the flowers on the TV!', keysOn: false });
      if (g.st === 'input' && !ok) return pad({ big: false, bigCls: 'wait', bigLabel: (mem.i) + ' / ' + g.len, note: 'Your turn! Tap the flowers in order.' + dots(g.len, mem.i), keysOn: mem.i < g.len });
      return pad({ big: false, bigCls: 'go', bigLabel: '✔', note: ok ? 'Got it! Waiting for the others…' : 'Round over' });
    }
    if (g.kind === 'count') {
      if (g.st === 'watch') return pad({ big: false, bigCls: 'wait', bigLabel: '🐞', note: 'Count the critters on the TV!' });
      var mine = countPick[g.id], keys = (g.opts || []).map(function (o) { return { t: o }; });
      if (g.st === 'ask') return pad({ big: false, bigCls: 'wait', bigLabel: '?', note: mine == null ? 'How many <b>' + esc(g.crit) + '</b>?' : 'Locked in! Look at the TV.', keys: keys, keysOn: mine == null, pick: mine });
      var right = mine === g.right;
      return pad({ big: false, bigCls: right ? 'go' : 'dizzy', bigLabel: right ? 'Yes!' : 'No', note: 'It was ' + g.opts[g.right] + ' ' + esc(g.crit) + '.', keys: keys, pick: g.right });
    }
    if (g.kind === 'fizz') {
      if (g.st === 'pop') return pad({ big: false, bigCls: g.popped === me ? 'dizzy' : 'go', bigLabel: g.popped === me ? 'POP!' : 'Safe!', note: g.popped === me ? 'Pineapple juice everywhere! 🍍' : en(g.popped) + ' got juiced!' });
      if (g.holder === me && g.st === 'go') return pad({ big: true, bigCls: 'hot', bigLabel: 'THROW!', note: 'It’s on you! Throw it on, quick!' });
      return pad({ big: false, bigCls: 'wait', bigLabel: '🍍', note: g.st === 'go' ? en(g.holder) + ' has the pineapple…' : 'Here comes the pineapple…' });
    }
    if (g.kind === 'shell') {
      if (g.st === 'show' || g.st === 'shuffle') return pad({ big: false, bigCls: 'wait', bigLabel: '👀', note: g.st === 'show' ? 'Spot the ladybird on the TV!' : 'Follow her shell on the TV!' });
      var sp = shellPick[g.id];
      if (g.st === 'ask') return pad({ big: false, bigCls: 'wait', bigLabel: '?', note: sp == null ? 'Which shell is she under? Tap its colour.' : 'Locked in! Look at the TV.', keysOn: sp == null, pick: sp });
      var got = sp === g.right;
      return pad({ big: false, bigCls: got ? 'go' : 'dizzy', bigLabel: got ? 'Yes!' : sp == null ? 'Too slow' : 'No', note: 'She was under ' + JJ.KNAME[g.right].toLowerCase() + '.', pick: g.right });
    }
    if (g.kind === 'bubble') {
      var popped = g.popped.indexOf(me) >= 0, mine = blow.id === g.id ? blow.n : 0;
      if (popped) return pad({ big: false, bigCls: 'dizzy', bigLabel: 'POP!', note: 'Your bubble burst at size ' + (g.size[me] || 0) + '. Soapy frog!' });
      if (g.st === 'ready') return pad({ big: false, bigCls: 'wait', bigLabel: 'Ready', note: 'Get ready to blow…' });
      if (g.st === 'go') return pad({ big: true, bigCls: 'go blow', bigLabel: 'BLOW!', note: 'Size <b id="blown">' + mine + '</b>. Stop before it pops!' });
      return pad({ big: false, bigCls: g.size[me] ? 'go' : 'wait', bigLabel: String(g.size[me] || 0), note: g.size[me] ? 'You banked a size ' + g.size[me] + ' bubble!' : 'No bubble this time.' });
    }
    if (g.kind === 'glow') {
      var sent = glowSent[g.id];
      if (g.st === 'ready') return pad({ big: false, bigCls: 'wait', bigLabel: g.target + 's', note: 'Tap when you think ' + g.target + ' seconds have passed.' });
      if (g.st === 'count' || g.st === 'dark') return pad({ big: !sent, bigCls: sent ? 'wait' : 'go', bigLabel: sent ? 'Tapped!' : 'TAP', note: sent ? 'Locked in. Wait for the others…' : 'Count to ' + g.target + ' in your head, then tap!' });
      var my = g.res && g.res[me];
      return pad({ big: false, bigCls: my != null && g.order[0] === me ? 'go' : 'wait', bigLabel: my != null ? (my / 1000).toFixed(1) + 's' : '—', note: my != null ? 'You were ' + Math.abs(my / 1000 - g.target).toFixed(1) + 's off the target of ' + g.target + 's.' : 'You didn’t tap in time!' });
    }
    if (g.kind === 'fruit') {
      var fk = JJ.FRUIT.map(function (t) { return { t: t }; }), score = ' · You have ' + (g.pts[me] || 0);
      if (g.st === 'done') return pad({ big: false, bigCls: g.winner === me ? 'go' : 'wait', bigLabel: g.winner === me ? 'Yum!' : '🍇', note: (g.winner === me ? 'You grabbed it!' : g.winner ? en(g.winner) + ' grabbed it' : g.c < 0 ? 'The puffer swam away' : 'Nobody got it') + score, keys: fk });
      if (g.stung.indexOf(me) >= 0) return pad({ big: false, bigCls: 'dizzy', bigLabel: 'Ouch!', note: 'Puffer fish! You lose a fruit.' + score, keys: fk });
      if (g.out.indexOf(me) >= 0) return pad({ big: false, bigCls: 'dizzy', bigLabel: 'Oops', note: (g.st === 'wait' ? 'Too early! Wait for the fruit.' : 'Wrong colour!') + score, keys: fk });
      return pad({ big: false, bigCls: 'wait', bigLabel: g.st === 'up' ? '!' : '…', note: (g.st === 'wait' ? 'Watch the water on the TV…' : 'GRAB IT! Tap its colour!') + score, keys: fk, keysOn: !fruitSent[g.id] });
    }
    return msg('Eyes on the TV', '');
  }

  function tick() {
    if (!S || !S.g) return;
    var g = S.g;
    if (g.kind === 'race' && g.st === 'go' && taps.id === g.id) {
      if (taps.n !== taps.sent) { taps.sent = taps.n; send({ k: 'taps', id: g.id, n: taps.n }); }
      var tn = document.getElementById('tapn'); if (tn) tn.textContent = taps.n;
      var tb = document.getElementById('tapbar'); if (tb) tb.style.width = Math.min(100, taps.n / 60 * 100) + '%';
    }
    if (g.kind === 'bubble' && g.st === 'go' && blow.id === g.id && blow.n !== blow.sent && g.popped.indexOf(me) < 0) { blow.sent = blow.n; send({ k: 'blow', id: g.id, n: blow.n }); }
  }

  // taps need to be quick, so the big button answers on pointerdown
  $('pad').addEventListener('pointerdown', function (e) {
    var b = e.target.closest('[data-a="big"]'); if (!b || b.disabled || !S || !S.g) return;
    e.preventDefault(); JJ.wake();
    var g = S.g;
    if (g.kind === 'race' && g.st === 'go' && taps.id === g.id) {
      taps.n++; JJ.vibrate(8);
      var tn = document.getElementById('tapn'); if (tn) tn.textContent = taps.n;
      var tb = document.getElementById('tapbar'); if (tb) tb.style.width = Math.min(100, taps.n / 60 * 100) + '%';
      b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    } else if (g.kind === 'snap' && g.st !== 'done' && !snapSent[g.fly]) {
      snapSent[g.fly] = true; send({ k: 'snap', f: g.fly }); JJ.vibrate(50); render();
    } else if (g.kind === 'fizz' && g.st === 'go' && g.holder === me && Date.now() > fizzArm) {
      send({ k: 'pass', r: g.r }); fizzArm = Date.now() + 800; JJ.vibrate(60); b.disabled = true;
    } else if (g.kind === 'bubble' && g.st === 'go' && blow.id === g.id && g.popped.indexOf(me) < 0) {
      blow.n++; JJ.vibrate(8);
      var bn = document.getElementById('blown'); if (bn) bn.textContent = blow.n;
      b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    } else if (g.kind === 'glow' && (g.st === 'count' || g.st === 'dark') && !glowSent[g.id]) {
      glowSent[g.id] = true; send({ k: 'tap', id: g.id }); JJ.vibrate(40); render();
    }
  });
  // Fruit Frenzy is a reaction game, so its keys answer on pointerdown too
  $('pad').addEventListener('pointerdown', function (e) {
    var k = e.target.closest('[data-a="key"]'); if (!k || k.disabled || !S || !S.g) return;
    var g = S.g;
    if (g.kind === 'fruit' && (g.st === 'wait' || g.st === 'up') && !fruitSent[g.id]) {
      e.preventDefault(); fruitSent[g.id] = true; send({ k: 'grab', id: g.id, c: +k.dataset.c }); JJ.vibrate(30);
      k.classList.remove('flash'); void k.offsetWidth; k.classList.add('flash'); lastHtml = ''; render();
    }
  });
  $('pad').addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b || !S) return;
    var a = b.dataset.a, g = S.g; JJ.wake();
    if (a === 'key' && g) {
      var c = +b.dataset.c;
      if (g.kind === 'mem' && g.st === 'input' && mem.r === g.r && mem.i < g.len && g.out.indexOf(me) < 0) {
        send({ k: 'mem', r: g.r, i: mem.i, c: c }); mem.i++; JJ.vibrate(25);
        b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash');
        lastHtml = ''; render();
      } else if (g.kind === 'count' && g.st === 'ask' && countPick[g.id] == null) {
        countPick[g.id] = c; send({ k: 'ans', q: g.id, c: c }); JJ.vibrate(30); render();
      } else if (g.kind === 'shell' && g.st === 'ask' && shellPick[g.id] == null) {
        shellPick[g.id] = c; send({ k: 'shell', q: g.id, c: c }); JJ.vibrate(30); render();
      }
    } else if (a === 'start' || a === 'len' || a === 'skip' || a === 'again') { send({ k: a }); JJ.vibrate(20); }
  });

  /* ---------- home screen ---------- */
  $('homeFrog').innerHTML = JJ.frogSvg(JJ.PCOL[0]);
  var savedName = JJ.store.get('jj-name'); if (savedName) $('jname').value = savedName;
  $('jcode').addEventListener('input', function (e) { var v = cleanCode(e.target.value); if (e.target.value !== v) e.target.value = v; });
  $('joinForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var n = JJ.cleanName($('jname').value), c = cleanCode($('jcode').value);
    if (!n) { JJ.toast('Type your name first.'); $('jname').focus(); return; }
    if (c.length !== 4) { JJ.toast('The room code is the 4 letters on the TV.'); $('jcode').focus(); return; }
    JJ.startPad(c, n);
  });
  $('beTv').addEventListener('click', function () { JJ.startTV(); });
  var hc = cleanCode(location.hash.slice(1));
  if (hc.length === 4) {
    $('jcode').value = hc;
    if (savedName && JJ.store.get('jj-room') === hc && !params.get('as')) JJ.startPad(hc, savedName);
    else (savedName ? $('jcode') : $('jname')).focus();
  }
  if (typeof mqtt === 'undefined') JJ.toast('Couldn’t load the game. Check your connection and reload.');
})();
