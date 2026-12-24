// Shared helpers for the TV and the phones.
(function () {
  var JJ = window.JJ = {};
  JJ.$ = function (id) { return document.getElementById(id); };
  JJ.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  JJ.rnd = function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); };
  JJ.pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  JJ.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  JJ.store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  // frog colours, one per player
  JJ.PCOL = ['#5ee05b', '#ff8a1f', '#ff4fa3', '#2fa8ff', '#a66bff', '#ff4545', '#1fd6c4', '#ffd21f'];
  JJ.PNAME = ['Lime', 'Mango', 'Pink', 'Blue', 'Grape', 'Cherry', 'Teal', 'Banana'];
  // the four flower keys on the phone, in order
  JJ.KCOL = ['#a259ff', '#2f8cff', '#22c55e', '#ffc61a'];
  JJ.KDARK = [false, false, true, true];
  JJ.KNAME = ['Purple', 'Blue', 'Green', 'Yellow'];
  JJ.cleanName = function (s) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 12); };
  JJ.ord = function (n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
  var toastT = 0;
  JJ.toast = function (msg) { var t = JJ.$('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 3200); };
  JJ.vibrate = function (p) { try { var ua = navigator.userActivation; if (ua && !ua.hasBeenActive) return; navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  var lock = null;
  JJ.wake = async function () { try { if (!lock && navigator.wakeLock && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', function () { lock = null; }); } } catch (e) {} };
  document.addEventListener('visibilitychange', function () { if (JJ.active) JJ.wake(); });

  // the minigames: what the TV and the phones say about each
  JJ.GAMES = {
    snap: { name: 'Fly Snatch', icon: '👅', how: 'A fly buzzes over the stump. The moment it LANDS, slam your big button. Fastest tongue wins the fly. Press too early and you get dizzy!', ctl: 'big' },
    race: { name: 'Paddle Dash', icon: '🛶', how: 'Race your lily pad across the lagoon. Tap your big button as fast as you can to paddle!', ctl: 'big' },
    mem: { name: 'Flower Power', icon: '🌺', how: 'Watch the flowers light up, then repeat the pattern on your four flower keys. One slip and you go splash!', ctl: 'keys' },
    count: { name: 'Critter Count', icon: '🐞', how: 'Bugs are marching over the log. Count them carefully, then pick the right number on your flower keys.', ctl: 'keys' },
    fizz: { name: 'Fizz Pop', icon: '🍍', how: 'A fizzing pineapple is about to pop! If it lands on you, tap your big button to throw it on. Whoever holds it when it pops gets juiced.', ctl: 'big' },
    shell: { name: 'Shell Shuffle', icon: '🥥', how: 'A ladybird hides under a coconut shell, then the shells get shuffled. Follow her shell and tap the colour it stops on!', ctl: 'keys' },
    bubble: { name: 'Bubble Trouble', icon: '🧼', how: 'Tap your big button to blow your bubble bigger. Stop before it pops! Bubbles that survive score their size.', ctl: 'big' },
    glow: { name: 'Glow Clock', icon: '✨', how: 'The firefly flashes for three seconds, then the lights go out. Keep counting in your head and tap your big button on the target number!', ctl: 'big' },
    fruit: { name: 'Fruit Frenzy', icon: '🍇', how: 'When a fruit pops out of the water, tap the key of the same colour. First frog to grab it keeps it. Never touch the puffer fish!', ctl: 'keys' }
  };
  JJ.ALL = ['snap', 'race', 'mem', 'count', 'fizz', 'shell', 'bubble', 'glow', 'fruit'];
  // party lengths: how many games each one plays
  JJ.LENS = { quick: { n: 3, tv: 'quick (3 games)', pad: 'Quick party (3 games)' }, full: { n: 6, tv: 'full (6 games)', pad: 'Full party (6 games)' }, all: { n: 99, tv: 'marathon (all 9 games)', pad: 'Marathon (all 9 games)' } };
  JJ.nextLen = function (l) { return l === 'quick' ? 'full' : l === 'full' ? 'all' : 'quick'; };
  JJ.lenInfo = function (l) { return JJ.LENS[l] || JJ.LENS.quick; };
  // Fruit Frenzy: one fruit per flower key colour
  JJ.FRUIT = ['Grapes', 'Berry', 'Lime', 'Banana'];

  // a small frog for the home screen and the phones
  JJ.frogSvg = function (c) {
    return '<svg viewBox="0 0 120 96" class="frogsvg" aria-hidden="true">' +
      '<ellipse cx="60" cy="88" rx="44" ry="6" fill="rgba(0,0,0,.25)"/>' +
      '<ellipse cx="24" cy="74" rx="20" ry="13" fill="' + c + '" filter="brightness(.85)"/><ellipse cx="96" cy="74" rx="20" ry="13" fill="' + c + '"/>' +
      '<ellipse cx="60" cy="60" rx="42" ry="30" fill="' + c + '"/>' +
      '<ellipse cx="60" cy="70" rx="26" ry="16" fill="#fff" opacity=".55"/>' +
      '<circle cx="38" cy="30" r="17" fill="' + c + '"/><circle cx="82" cy="30" r="17" fill="' + c + '"/>' +
      '<circle cx="38" cy="29" r="12" fill="#fff"/><circle cx="82" cy="29" r="12" fill="#fff"/>' +
      '<circle cx="40" cy="31" r="6.5" fill="#111"/><circle cx="84" cy="31" r="6.5" fill="#111"/>' +
      '<circle cx="42" cy="28" r="2.2" fill="#fff"/><circle cx="86" cy="28" r="2.2" fill="#fff"/>' +
      '<path d="M36 58Q60 76 84 58" stroke="#1d2b12" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="30" cy="56" rx="6" ry="3.5" fill="#ff7aa2" opacity=".6"/><ellipse cx="90" cy="56" rx="6" ry="3.5" fill="#ff7aa2" opacity=".6"/>' +
      '</svg>';
  };
})();
