// Room messaging over a free public MQTT relay. Every message is encrypted
// with a key made from the room code, so only people with the code can read it.
(function () {
  var BROKER = 'wss://broker.hivemq.com:8884/mqtt';
  var enc = new TextEncoder(), dec = new TextDecoder();

  async function roomKeys(code) {
    var h = await crypto.subtle.digest('SHA-256', enc.encode('junglejam-room:' + code));
    var hex = Array.from(new Uint8Array(h)).slice(0, 10).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    var raw = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
    var key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode('junglejam-salt-v1'), iterations: 60000, hash: 'SHA-256' }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    return { base: 'junglejam-v1/' + hex, key: key };
  }

  // onMsg(path, objectOrNull), onStatus(isOnline)
  window.Relay = function (code, onMsg, onStatus) {
    var k = null, client = null, chain = Promise.resolve();
    var cid = 'c' + Math.random().toString(36).slice(2, 10);
    var ready = (async function () {
      k = await roomKeys(code);
      client = mqtt.connect(BROKER, { clientId: cid, clean: true, keepalive: 30, reconnectPeriod: 2000, connectTimeout: 10000 });
      client.on('connect', function () { onStatus && onStatus(true); client.subscribe(k.base + '/#', { qos: 1 }); });
      client.on('offline', function () { onStatus && onStatus(false); });
      client.on('close', function () { onStatus && onStatus(false); });
      var inbox = Promise.resolve(); // decrypt one at a time so messages are handled in arrival order
      client.on('message', function (topic, m) {
        var path = topic.slice(k.base.length + 1);
        inbox = inbox.then(async function () {
          if (!m.length) { onMsg(path, null); return; }
          try {
            var pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: m.slice(0, 12) }, k.key, m.slice(12));
            onMsg(path, JSON.parse(dec.decode(pt)));
          } catch (e) { /* not ours */ }
        }).catch(function (e) { console.error(e); });
      });
    })();
    // Button presses (not retained) go out at once, in order, as QoS 0. Retained state (the TV's
    // show, a player's name) is QoS 0 too: the public broker can take seconds to confirm a retained
    // QoS 1 message, and waiting for that made phones lag. One message is written per topic at a time;
    // while one is being written, newer state replaces whatever is waiting, so nothing piles up.
    var waiting = {}, flying = {};
    function pump(path) {
      if (flying[path] || !waiting[path]) return;
      var job = waiting[path]; delete waiting[path]; flying[path] = true;
      var done = false, finish = function () { if (done) return; done = true; flying[path] = false; job.res.forEach(function (f) { f(); }); pump(path); };
      client.publish(k.base + '/' + path, job.payload, { qos: 0, retain: true }, finish);
      setTimeout(finish, 4000); // no receipt (connection trouble): don't let it block newer state
    }
    function pub(path, obj, retain) {
      var text = obj != null ? JSON.stringify(obj) : null;
      var job = chain.then(async function () {
        await ready;
        var payload = '';
        if (text != null) {
          var iv = crypto.getRandomValues(new Uint8Array(12));
          var ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k.key, enc.encode(text)));
          payload = new Uint8Array(12 + ct.length); payload.set(iv); payload.set(ct, 12);
        }
        return payload;
      });
      chain = job.catch(function () {});
      return job.then(function (payload) {
        if (!retain) { client.publish(k.base + '/' + path, payload, { qos: 0, retain: false }); return; }
        return new Promise(function (res) {
          if (waiting[path]) { waiting[path].payload = payload; waiting[path].res.push(res); }
          else waiting[path] = { payload: payload, res: [res] };
          pump(path);
        });
      });
    }
    return { pub: pub, close: function () { try { client && client.end(true); } catch (e) {} } };
  };

  var CODE_CHARS = 'BCDFGHJKLMNPQRSTVWXZ';
  window.newRoomCode = function () { var c = '', r = crypto.getRandomValues(new Uint8Array(4)); for (var i = 0; i < 4; i++) c += CODE_CHARS[r[i] % CODE_CHARS.length]; return c; };
  window.cleanCode = function (s) { return String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); };
})();
