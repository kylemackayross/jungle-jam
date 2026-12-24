// Jungle Jam's 3D lagoon: frogs on lily pads, Tango the toucan, and the props for every minigame.
(function () {
  var T = window.THREE; if (!T) return;
  var V3 = T.Vector3;
  JJ.makeWorld = function (canvas, opt) {
    var renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
    if (!renderer || !renderer.getContext()) return null;
    if (T.ColorManagement) T.ColorManagement.legacyMode = false;
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5); renderer.setPixelRatio(dpr);
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 16 / 9, .1, 300);
    scene.fog = new T.Fog(0xa8dcc8, 34, 110);
    var bubble = opt && opt.bubble;

    /* ---------- helpers ---------- */
    function std(c, o) { var m = new T.MeshStandardMaterial({ color: c, roughness: .6, metalness: 0 }); if (o) for (var k in o) m[k] = o[k]; return m; }
    function basic(c, o) { var m = new T.MeshBasicMaterial({ color: c }); if (o) for (var k in o) m[k] = o[k]; return m; }
    function mesh(parent, geo, mat, x, y, z) { var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); parent.add(m); return m; }
    function sph(r, w, h) { return new T.SphereGeometry(r, w || 24, h || 16); }
    function cyl(a, b, h, s) { return new T.CylinderGeometry(a, b, h, s || 16); }
    function tex(w, h, draw, rep) {
      var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
      var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
      if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
      t._c = c; t._d = draw; return t;
    }
    function redraw(t) { var g = t._c.getContext('2d'); g.clearRect(0, 0, t._c.width, t._c.height); t._d(g, t._c.width, t._c.height); t.needsUpdate = true; }
    function shade(o, cast, recv) { o.traverse(function (m) { if (m.isMesh) { m.castShadow = !!cast; m.receiveShadow = !!recv; } }); return o; }
    function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    function rand(a, b) { return a + Math.random() * (b - a); }
    function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
    var glowT = tex(64, 64, function (g) { var r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    function glow(parent, x, y, z, s, c, op) { var m = new T.SpriteMaterial({ map: glowT, color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op == null ? 1 : op, fog: false }); var sp = new T.Sprite(m); sp.position.set(x, y, z); sp.scale.set(s, s, 1); parent.add(sp); return sp; }
    var DISP = '"Lilita One", "Arial Black", Impact, sans-serif';

    /* ---------- sky, light and the far jungle ---------- */
    var skyMat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new T.Color('#1f6fb8') }, mid: { value: new T.Color('#86d4e6') }, bot: { value: new T.Color('#ffd7a0') }, sun: { value: new V3(-.35, .28, -1).normalize() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 top, mid, bot, sun; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > .1 ? mix(mid, top, smoothstep(.1, .75, h)) : mix(bot, mid, smoothstep(-.06, .1, h)); float s = max(0., dot(normalize(vP), sun)); c += vec3(1., .85, .55) * (pow(s, 60.) * 1.2 + pow(s, 6.) * .25); gl_FragColor = vec4(c, 1.); \n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'
    });
    scene.add(new T.Mesh(new T.SphereGeometry(150, 32, 16), skyMat));
    // soft image lighting from a painted sky, so shiny things (crowns, eyes, shiny bugs) catch the light
    var envScene = new T.Scene(), envT = tex(256, 128, function (g, w, h) {
      var l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#4f9fe0'); l.addColorStop(.42, '#d4f0f2'); l.addColorStop(.5, '#ffe2b0'); l.addColorStop(.56, '#4f8a3f'); l.addColorStop(1, '#1f4a2a'); g.fillStyle = l; g.fillRect(0, 0, w, h);
      var r = g.createRadialGradient(w * .62, h * .22, 0, w * .62, h * .22, 30); r.addColorStop(0, 'rgba(255,250,225,1)'); r.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h);
    });
    envScene.add(new T.Mesh(new T.SphereGeometry(10, 32, 16), new T.MeshBasicMaterial({ map: envT, side: T.BackSide })));
    var pmrem = new T.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(envScene, .02).texture; pmrem.dispose();
    var hemi = new T.HemisphereLight(0xd8f4ff, 0x3a5a2a, .35); scene.add(hemi);
    var sun = new T.DirectionalLight(0xffe7c2, 1.6); sun.position.set(7, 15, 11); scene.add(sun); scene.add(sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); var sc = sun.shadow.camera; sc.left = -13; sc.right = 13; sc.top = 11; sc.bottom = -9; sc.near = 1; sc.far = 50; sun.shadow.bias = -.0008; sun.shadow.normalBias = .02;
    var rim = new T.DirectionalLight(0xffc98a, .7); rim.position.set(-8, 7, -14); scene.add(rim);

    // far jungle: two rings of tree-line silhouettes
    function treeline(color, seed, h) {
      return tex(1024, 256, function (g, w, H) {
        g.fillStyle = color; g.beginPath(); g.moveTo(0, H);
        var x = 0, s = seed; function r() { s = (s * 9301 + 49297) % 233280; return s / 233280; }
        while (x < w) { var bw = 24 + r() * 60, top = H * (h - r() * .45); g.lineTo(x, top + 18); g.quadraticCurveTo(x + bw / 2, top - 22 * r(), x + bw, top + 18); x += bw * .8; }
        g.lineTo(w, H); g.closePath(); g.fill();
      });
    }
    [[70, 22, '#3f8f7a', 11, .55], [52, 15, '#21604a', 4, .45]].forEach(function (L, i) {
      var t = treeline(L[2], L[3], L[4]); t.wrapS = T.RepeatWrapping; t.repeat.set(3, 1);
      var m = new T.Mesh(new T.CylinderGeometry(L[0], L[0], L[1], 64, 1, true), new T.MeshBasicMaterial({ map: t, transparent: true, side: T.BackSide, depthWrite: false, fog: true }));
      m.position.y = L[1] / 2 - 2 - i; m.renderOrder = -1 + i; scene.add(m);
    });

    /* ---------- the lagoon ---------- */
    var waterMat = new T.ShaderMaterial({
      fog: true,
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { t: { value: 0 }, deep: { value: new T.Color('#0b5866') }, shallow: { value: new T.Color('#2bb3a3') }, sky: { value: new T.Color('#a6e4ec') }, foam: { value: new T.Color('#ffffff') } }]),
      vertexShader: 'varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: 'uniform float t; uniform vec3 deep, shallow, sky, foam; varying vec3 vW;\n#include <fog_pars_fragment>\nvoid main(){ vec2 p = vW.xz; float a = sin(p.x * 1.3 + t * 1.1 + sin(p.y * .9 + t * .7) * 1.5); float b = sin(p.y * 1.7 - t * 1.3 + sin(p.x * .8 - t * .5) * 1.4); float c = pow(max(0., a * b), 3.); float d = clamp((6. - vW.z) / 26., 0., 1.); vec3 col = mix(shallow, deep, d); col += foam * c * .28; float f = smoothstep(5., 34., length(cameraPosition.xz - vW.xz)); col = mix(col, sky, f * .55); col += foam * .05 * sin(p.x * 3. + t * 2.) * sin(p.y * 3. - t * 1.7); gl_FragColor = vec4(col, 1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n#include <fog_fragment>\n}'
    });
    var water = new T.Mesh(new T.PlaneGeometry(240, 240), waterMat); water.rotation.x = -Math.PI / 2; scene.add(water);

    var grassT = tex(256, 256, function (g, w, h) { g.fillStyle = '#4c9a3a'; g.fillRect(0, 0, w, h); for (var i = 0; i < 1600; i++) { g.fillStyle = ['#5fb446', '#3f8a32', '#6cc24f', '#2f7a2c'][i % 4]; g.globalAlpha = .5; g.fillRect(Math.random() * w, Math.random() * h, 2, 5); } g.globalAlpha = 1; }, [8, 8]);
    var grass = std(0xffffff, { map: grassT, roughness: .95 });
    var rockM = std(0x7d8a74, { roughness: .9, flatShading: true }), mossM = std(0x4f8f3a, { roughness: .95, flatShading: true });
    function bank(x, y, z, sx, sy, sz) { var m = mesh(scene, sph(1, 40, 20), grass, x, y, z); m.scale.set(sx, sy, sz); m.receiveShadow = true; return m; }
    bank(0, -2.2, -13.5, 22, 3.1, 6.5); bank(-15, -1.6, -4, 6, 2.4, 11); bank(15, -1.6, -4, 6, 2.4, 11); bank(-19, -1.5, 8, 6, 2, 8); bank(19, -1.5, 8, 6, 2, 8);
    function rock(x, y, z, s, m) { var r = mesh(scene, new T.DodecahedronGeometry(s, 1), m || rockM, x, y, z); r.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3)); r.scale.y = .7; shade(r, true, true); return r; }
    rock(-10.5, .2, -6.6, 1.1); rock(10.6, .2, -6.4, 1.2); rock(-12, .3, 1, 1.3, mossM); rock(12.4, .2, 1.5, 1.1, mossM); rock(-7.5, .1, -9, .9); rock(8, .1, -9.5, 1); rock(-13, .2, 5.5, 1); rock(13.5, .2, 6, .9, mossM);

    // waterfall behind on the left
    var cliff = new T.Group(); cliff.position.set(-8.5, 0, -15.5); scene.add(cliff);
    for (var ci = 0; ci < 9; ci++) { var cr = mesh(cliff, new T.DodecahedronGeometry(1.6 + Math.random(), 1), ci % 3 ? rockM : mossM, (ci % 3 - 1) * 2.3 + rand(-.3, .3), ci * .9 + .5, rand(-.5, .5)); cr.scale.set(1.1, .9, .8); cr.rotation.set(rand(0, 3), rand(0, 3), 0); }
    var fallT = tex(64, 256, function (g, w, h) { g.fillStyle = 'rgba(200,240,255,.55)'; g.fillRect(0, 0, w, h); for (var i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,' + (.3 + Math.random() * .6) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 20 + Math.random() * 60); } }, [2, 1]);
    var fall = mesh(cliff, new T.PlaneGeometry(2.4, 7.4, 1, 1), new T.MeshBasicMaterial({ map: fallT, transparent: true, depthWrite: false }), 0, 3.6, 1.7);
    var mists = []; for (var mi = 0; mi < 5; mi++) mists.push(glow(cliff, rand(-1.4, 1.4), .3, 2.3, rand(2, 3.2), 0xffffff, .45));

    /* ---------- plants ---------- */
    var leafT = tex(128, 256, function (g, w, h) {
      g.fillStyle = '#3fa34a'; g.beginPath(); g.moveTo(w / 2, 2); g.bezierCurveTo(w * 1.05, h * .3, w * .9, h * .8, w / 2, h - 2); g.bezierCurveTo(w * .1, h * .8, -w * .05, h * .3, w / 2, 2); g.fill();
      var lg = g.createLinearGradient(0, 0, w, 0); lg.addColorStop(0, 'rgba(0,40,0,.35)'); lg.addColorStop(.5, 'rgba(255,255,200,.1)'); lg.addColorStop(1, 'rgba(0,40,0,.35)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = lg; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(220,255,180,.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, 4); g.lineTo(w / 2, h - 4); g.stroke();
      g.lineWidth = 1.5; g.strokeStyle = 'rgba(220,255,180,.35)'; for (var y = 20; y < h - 20; y += 14) { g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w * .3, y + 4, w * .08, y + 16); g.moveTo(w / 2, y); g.quadraticCurveTo(w * .7, y + 4, w * .92, y + 16); g.stroke(); }
    });
    var frondT = tex(64, 256, function (g, w, h) {
      g.strokeStyle = '#2f8a3a'; g.lineCap = 'round';
      for (var y = 10; y < h - 6; y += 6) { var L = (1 - Math.abs(y / h - .45) * 1.4) * w * .5; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 - L, y + 16); g.moveTo(w / 2, y); g.lineTo(w / 2 + L, y + 16); g.stroke(); }
      g.strokeStyle = '#5a7a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
    });
    var leafM = std(0xffffff, { map: leafT, alphaTest: .5, side: T.DoubleSide, roughness: .7 }), frondM = std(0xffffff, { map: frondT, alphaTest: .5, side: T.DoubleSide, roughness: .7 });
    function bentPlane(w, h, segs, bend, twist) {
      var geo = new T.PlaneGeometry(w, h, 2, segs); geo.translate(0, h / 2, 0); var p = geo.attributes.position;
      for (var i = 0; i < p.count; i++) { var y = p.getY(i), x = p.getX(i), f = y / h; p.setZ(i, -bend * f * f * h + Math.abs(x) * twist); p.setY(i, y * (1 - .25 * f * bend)); }
      geo.computeVertexNormals(); return geo;
    }
    var frondGeo = bentPlane(1.3, 4.2, 12, .85, .35), leafGeo = bentPlane(1.2, 2.6, 10, .5, .25);
    function palm(x, z, h, lean, rotY) {
      var g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rotY || 0; scene.add(g);
      var pts = []; for (var i = 0; i <= 6; i++) { var f = i / 6; pts.push(new V3(Math.sin(f * 1.4) * lean, f * h, 0)); }
      var trunkT = tex(64, 64, function (c, w, H) { c.fillStyle = '#8a6a44'; c.fillRect(0, 0, w, H); for (var y = 0; y < H; y += 8) { c.fillStyle = '#6b4f30'; c.fillRect(0, y, w, 3); } }, [1, 10]);
      var trunk = mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 20, .28, 10, false), std(0xffffff, { map: trunkT, roughness: .9 })); trunk.castShadow = true;
      var top = pts[pts.length - 1], crown = new T.Group(); crown.position.copy(top); g.add(crown);
      for (var k = 0; k < 9; k++) { var fr = mesh(crown, frondGeo, frondM); fr.rotation.set(-Math.PI / 2 + .35 + rand(-.15, .2), k / 9 * Math.PI * 2 + rand(-.2, .2), 0, 'YXZ'); }
      for (var c = 0; c < 3; c++) mesh(crown, sph(.2, 12, 8), std(0x6b4a26, { roughness: .8 }), Math.cos(c * 2.1) * .25, -.25, Math.sin(c * 2.1) * .25);
      return { g: g, crown: crown, ph: Math.random() * 6 };
    }
    var palms = [palm(-11, -9, 8.5, 1.4, .3), palm(-14, -3, 7, -1.2, 2.2), palm(11.5, -9.5, 9, -1.6, -.2), palm(15, -2.5, 7.5, 1.3, -2.4), palm(-5.5, -13, 9.5, .8, 1.2), palm(6.5, -14, 8, -1, -1.4), palm(2, -17, 10, .6, .4), palm(-17, 3.5, 6.5, 1.5, 2.8), palm(17.5, 4, 7, -1.5, -2.9)];
    // leafy clumps along the banks
    var leafSpots = [];
    for (var ls = 0; ls < 70; ls++) { var a = rand(-1, 1); leafSpots.push(ls < 40 ? [a * 13, rand(.3, .8), -9.5 + rand(-1.2, 1.5)] : [(ls % 2 ? 1 : -1) * rand(10.5, 14), rand(.3, .8), rand(-6, 7)]); }
    var leaves = new T.InstancedMesh(leafGeo, leafM, leafSpots.length), dummy = new T.Object3D();
    leafSpots.forEach(function (p, i) { dummy.position.set(p[0], p[1] - .3, p[2]); dummy.rotation.set(rand(-.5, .2), rand(0, 6.3), rand(-.4, .4)); dummy.scale.setScalar(rand(.7, 1.3)); dummy.updateMatrix(); leaves.setMatrixAt(i, dummy.matrix); });
    scene.add(leaves);
    // big leaves framing the front corners, and vines from the top
    [[-9.4, -1.3, 7.2, .5], [-10.2, -1.1, 6, -.3], [9.6, -1.3, 7, -.6], [10.4, -1.2, 5.6, .2]].forEach(function (p) { var m = mesh(scene, bentPlane(2.4, 5, 10, .6, .3), leafM, p[0], p[1], p[2]); m.rotation.set(-.2, p[3] + (p[0] < 0 ? .6 : -.6), p[0] < 0 ? -.35 : .35); });
    var vines = [];
    [[-8.6, 4.5], [-7.4, 5.5], [8.2, 4.8], [9.3, 5.2]].forEach(function (v, i) {
      var g = new T.Group(); g.position.set(v[0], 11, v[1]); scene.add(g);
      var len = rand(4, 6.5), pts = []; for (var k = 0; k <= 8; k++) pts.push(new V3(Math.sin(k * .8 + i) * .25, -k / 8 * len, 0));
      mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, .06, 6, false), std(0x3d6b2a));
      for (var k2 = 1; k2 < 8; k2++) { var lf = mesh(g, leafGeo, leafM, pts[k2].x, pts[k2].y, 0); lf.scale.setScalar(.28); lf.rotation.set(rand(-1, 1), rand(0, 6), rand(-1, 1)); }
      vines.push({ g: g, ph: rand(0, 6) });
    });

    /* ---------- the stump in the middle (where the fly lands) ---------- */
    var STUMP = new V3(0, 1.02, -1.8);
    mesh(scene, sph(1, 24, 12), mossM, 0, -.35, -1.8).scale.set(1.6, .6, 1.3);
    var barkT = tex(128, 64, function (g, w, h) { g.fillStyle = '#7a5532'; g.fillRect(0, 0, w, h); for (var i = 0; i < 40; i++) { g.fillStyle = 'rgba(40,20,5,.4)'; g.fillRect(Math.random() * w, 0, 2 + Math.random() * 3, h); } }, [3, 1]);
    var ringT = tex(128, 128, function (g, w) { g.fillStyle = '#d9b27c'; g.fillRect(0, 0, w, w); g.strokeStyle = '#a77d4c'; for (var r = 8; r < 64; r += 8) { g.lineWidth = 2; g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); } });
    var stump = mesh(scene, cyl(.62, .78, 1, 18), [std(0xffffff, { map: barkT, roughness: .9 }), std(0xffffff, { map: ringT }), std(0x5a3d22)], 0, .5, -1.8); shade(stump, true, true);
    var landGlow = glow(scene, 0, 1.08, -1.8, 2.2, 0xfff3a0, 0);

    /* ---------- the four memory flowers on the far bank ---------- */
    var FCOL = JJ.KCOL.map(function (c) { return new T.Color(c); }), flowers = [];
    FCOL.forEach(function (c, i) {
      var g = new T.Group(); g.position.set(-4.5 + i * 3, .6, -8.8); scene.add(g);
      mesh(g, cyl(.08, .12, 2.2, 8), std(0x3f8f3a), 0, 1.1, 0);
      var head = new T.Group(); head.position.set(0, 2.3, 0); head.rotation.x = .45; g.add(head);
      var pm = std(c.clone(), { emissive: c.clone(), emissiveIntensity: .15, roughness: .45 });
      for (var k = 0; k < 7; k++) { var p = mesh(head, sph(.5, 16, 12), pm, Math.cos(k / 7 * 6.283) * .55, Math.sin(k / 7 * 6.283) * .55, 0); p.scale.set(.75, .75, .22); p.rotation.z = k / 7 * 6.283; }
      mesh(head, sph(.32, 16, 12), std(0xffd23f, { emissive: 0x6a4a00, emissiveIntensity: .4 }), 0, 0, .1).scale.z = .5;
      var lf = mesh(g, leafGeo, leafM, .2, .4, 0); lf.scale.setScalar(.6); lf.rotation.set(-.9, .4, -.8);
      var gl = glow(head, 0, 0, .3, 4, c.getHex(), 0);
      shade(g, true, false);
      flowers.push({ g: g, head: head, mat: pm, glow: gl, lit: 0 });
    });

    /* ---------- the log for the bug parade ---------- */
    var LOGZ = -6.3, LOGY = .62;
    var logM = std(0xffffff, { map: barkT, roughness: .9 });
    var log = mesh(scene, cyl(.5, .55, 26, 16), logM, 0, LOGY - .38, LOGZ); log.rotation.z = Math.PI / 2; shade(log, true, true);

    /* ---------- decorative lily pads and lotus flowers ---------- */
    var padT = tex(256, 256, function (g, w) {
      var r = g.createRadialGradient(128, 128, 10, 128, 128, 128); r.addColorStop(0, '#7fd35a'); r.addColorStop(1, '#3f9a3a'); g.fillStyle = r; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill();
      g.strokeStyle = 'rgba(220,255,190,.45)'; g.lineWidth = 3; for (var k = 0; k < 14; k++) { var a = k / 14 * 6.283; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 120, 128 + Math.sin(a) * 120); g.stroke(); }
    });
    var padGeo = new T.CircleGeometry(1, 40, .3, Math.PI * 2 - .6); padGeo.rotateX(-Math.PI / 2);
    var padM = std(0xffffff, { map: padT, roughness: .55 });
    function lotus(parent, x, y, z, s, c) {
      var g = new T.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
      var m = std(c, { roughness: .5, emissive: new T.Color(c), emissiveIntensity: .12 });
      for (var k = 0; k < 8; k++) { var p = mesh(g, sph(.2, 10, 8), m, Math.cos(k * .785) * .14, .12, Math.sin(k * .785) * .14); p.scale.set(.5, 1, .3); p.rotation.set(Math.sin(k * .785) * .6, 0, -Math.cos(k * .785) * .6); }
      mesh(g, sph(.1, 10, 8), std(0xffd23f), 0, .14, 0);
      return g;
    }
    [[-6, 0, -4, .8, 0xffa6c9], [6.8, 0, -3.2, 1, 0xffffff], [-3.8, 0, -6.3, .6, 0xffc3e0], [4.6, 0, -5.6, .7, 0xffa6c9], [-8.4, 0, 2.2, .9, 0xffffff], [8.6, 0, 1.4, .8, 0xffa6c9], [2.8, 0, 7.4, .7, 0xffffff], [-3.4, 0, 7.6, .6, 0xffc3e0]].forEach(function (d) {
      var p = mesh(scene, padGeo, padM, d[0], .02, d[2]); p.scale.setScalar(d[3]); p.rotation.y = rand(0, 6); p.receiveShadow = true;
      if (Math.random() < .7) lotus(scene, d[0] + .2, .02, d[2], d[3] * 1.2, d[4]);
    });

    /* ---------- sparkle: fireflies, god rays ---------- */
    var FF = 90, ffPos = new Float32Array(FF * 3), ffData = [];
    for (var f = 0; f < FF; f++) { ffData.push({ x: rand(-14, 14), y: rand(.5, 6), z: rand(-12, 8), p: rand(0, 6), s: rand(.3, 1) }); }
    var ffGeo = new T.BufferGeometry(); ffGeo.setAttribute('position', new T.BufferAttribute(ffPos, 3));
    var fireflies = new T.Points(ffGeo, new T.PointsMaterial({ map: glowT, color: 0xfff6a8, size: .35, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: .85 }));
    scene.add(fireflies);
    var rayAlpha = tex(4, 128, function (g, w, h) { var l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#fff'); l.addColorStop(1, '#000'); g.fillStyle = l; g.fillRect(0, 0, w, h); });
    var rays = [];
    [[-6, -6, .5], [-1, -9, .35], [4, -7, .45]].forEach(function (r) {
      var geo = new T.ConeGeometry(2.2, 22, 24, 1, true); geo.translate(0, -11, 0);
      var m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: .07, alphaMap: rayAlpha, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
      m.position.set(r[0] - 6, 18, r[1]); m.rotation.z = -r[2]; scene.add(m); rays.push(m);
    });

    /* ---------- particles, ripples and confetti ---------- */
    var PN = 400, pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), parts = [];
    for (var pi = 0; pi < PN; pi++) { parts.push({ life: 0 }); pPos[pi * 3 + 1] = -99; }
    var pGeo = new T.BufferGeometry(); pGeo.setAttribute('position', new T.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new T.BufferAttribute(pCol, 3));
    var pts = new T.Points(pGeo, new T.PointsMaterial({ map: glowT, size: .32, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
    var pNext = 0;
    function burst(at, color, n, speed, up, life, grav) {
      var c = new T.Color(color);
      for (var i = 0; i < n; i++) {
        var p = parts[pNext]; pNext = (pNext + 1) % PN;
        p.life = p.max = life * rand(.6, 1.1); p.x = at.x; p.y = at.y; p.z = at.z;
        var a = rand(0, 6.283), s = speed * rand(.3, 1); p.vx = Math.cos(a) * s; p.vz = Math.sin(a) * s; p.vy = up * rand(.5, 1.2); p.g = grav; p.c = c;
      }
    }
    var ringGeo = new T.RingGeometry(.8, 1, 40); ringGeo.rotateX(-Math.PI / 2);
    var ripples = []; for (var ri = 0; ri < 18; ri++) { var rm = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); rm.position.y = .04; rm.visible = false; scene.add(rm); ripples.push({ m: rm, t: 1 }); }
    var rNext = 0;
    function ripple(x, z, size) { var r = ripples[rNext]; rNext = (rNext + 1) % ripples.length; r.t = 0; r.s = size || 1; r.m.position.x = x; r.m.position.z = z; r.m.visible = true; }
    var CONF = 240, conf = new T.InstancedMesh(new T.PlaneGeometry(.16, .09), new T.MeshBasicMaterial({ side: T.DoubleSide }), CONF), cbits = [], confOn = 0;
    for (var cf = 0; cf < CONF; cf++) { cbits.push({ p: new V3(0, -50, 0), v: new V3(), r: new V3(rand(0, 6), rand(0, 6), rand(0, 6)), w: new V3(rand(-4, 4), rand(-4, 4), rand(-4, 4)) }); conf.setColorAt(cf, new T.Color(JJ.PCOL[cf % 8])); }
    conf.frustumCulled = false; scene.add(conf);
    function confetti(secs, at) { confOn = now + secs; cbits.forEach(function (b) { respawn(b, true, at); }); }
    function respawn(b, high, at) { var c = at || new V3(0, 0, 0); b.p.set(c.x + rand(-9, 9), high ? rand(8, 16) : 11, c.z + rand(-6, 5)); b.v.set(rand(-.3, .3), -rand(1.2, 2.6), rand(-.3, .3)); }

    /* ---------- Tango the toucan ---------- */
    var tango = (function () {
      var g = new T.Group(); g.position.set(-7.1, 2.85, -.6); g.rotation.y = .55; g.scale.setScalar(1.3); scene.add(g);
      // branch
      var bp = [new V3(-4.5, -.9, -2.5), new V3(-2, -.45, -.6), new V3(0, -.42, 0), new V3(1.2, -.55, .3)];
      var branch = mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(bp), 24, .14, 10, false), std(0xffffff, { map: barkT, roughness: .9 })); branch.castShadow = true;
      for (var k = 0; k < 6; k++) { var lf = mesh(g, leafGeo, leafM, -3 + k * .7, -.6, -1.4 + k * .3); lf.scale.setScalar(.45); lf.rotation.set(rand(-1.4, -.4), rand(0, 6), rand(-.5, .5)); }
      var body = new T.Group(); g.add(body);
      var black = std(0x17171c, { roughness: .35, metalness: .1 }), cream = std(0xfff1c4, { roughness: .5 }), red = std(0xe2262e, { roughness: .4 });
      mesh(body, sph(.5, 28, 20), black, 0, .55, 0).scale.set(.85, 1.15, .8);
      mesh(body, sph(.42, 24, 18), cream, 0, .72, .2).scale.set(.75, .72, .55);
      mesh(body, sph(.2, 16, 12), red, 0, .12, .18).scale.set(.9, .6, .6);
      var tail = mesh(body, sph(.3, 16, 12), black, 0, .05, -.42); tail.scale.set(.6, .3, 1.3); tail.rotation.x = .9;
      var wings = [-1, 1].map(function (s) { var w = new T.Group(); w.position.set(s * .38, .85, -.05); body.add(w); var m = mesh(w, sph(.32, 18, 14), black, 0, -.3, 0); m.scale.set(.32, 1.05, .75); return w; });
      [-1, 1].forEach(function (s) { var ft = mesh(body, cyl(.04, .04, .22, 8), std(0x5a7fa8), s * .16, -.02, .12); ft.rotation.x = .4; });
      // bow tie: he is in showbiz
      [-1, 1].forEach(function (s) { var b = mesh(body, new T.ConeGeometry(.09, .16, 4), std(0x2f8cff, { roughness: .4 }), s * .09, 1.0, .33); b.rotation.z = -s * Math.PI / 2; });
      mesh(body, sph(.045, 10, 8), std(0x1f5fbf), 0, 1.0, .35);
      var head = new T.Group(); head.position.set(0, 1.28, .05); body.add(head);
      mesh(head, sph(.4, 28, 20), black).scale.set(.95, .95, .92);
      mesh(head, sph(.3, 20, 14), cream, 0, -.12, .2).scale.set(.9, .7, .6);
      var eyes = [], lids = [];
      [-1, 1].forEach(function (s) {
        var ring = mesh(head, new T.TorusGeometry(.13, .04, 10, 24), std(0x39b6ff, { roughness: .4 }), s * .2, .08, .3); ring.rotation.y = s * .5;
        var e = mesh(head, sph(.12, 18, 14), std(0xffffff, { roughness: .15 }), s * .2, .08, .31); e.rotation.y = s * .5;
        var p = mesh(e, sph(.06, 12, 10), basic(0x111111), 0, 0, .085); mesh(p, sph(.018, 8, 6), basic(0xffffff), .02, .025, .05);
        eyes.push(e);
        var lid = mesh(head, new T.SphereGeometry(.13, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), black, s * .2, .08, .31); lid.rotation.set(-1.4, s * .5, 0, 'YXZ'); lids.push(lid);
      });
      // the big rainbow beak
      var beakT = tex(256, 32, function (c, w, h) { var l = c.createLinearGradient(0, 0, w, 0); l.addColorStop(0, '#7fd44a'); l.addColorStop(.3, '#ffd21f'); l.addColorStop(.62, '#ff8a1f'); l.addColorStop(.9, '#e2262e'); l.addColorStop(1, '#1a1a1a'); c.fillStyle = l; c.fillRect(0, 0, w, h); });
      function beakGeo(len, r) {
        var pts = []; for (var i = 0; i <= 14; i++) { var f = i / 14; pts.push(new T.Vector2(Math.max(.003, r * Math.pow(1 - f, .75) * (1 - .25 * f)), f * len)); }
        var g2 = new T.LatheGeometry(pts, 20); g2.rotateX(Math.PI / 2);
        var uv = g2.attributes.uv; for (var j = 0; j < uv.count; j++) uv.setXY(j, uv.getY(j), uv.getX(j));
        return g2;
      }
      var beakM = std(0xffffff, { map: beakT, roughness: .3 });
      var upper = mesh(head, beakGeo(.95, .2), beakM, 0, .0, .28); upper.scale.set(.7, 1, 1); upper.rotation.x = .28;
      var jaw = new T.Group(); jaw.position.set(0, -.1, .26); head.add(jaw);
      var lower = mesh(jaw, beakGeo(.82, .14), beakM, 0, 0, 0); lower.scale.set(.62, .8, 1); lower.rotation.x = .36;
      var anchor = new T.Object3D(); anchor.position.set(0, .55, 0); head.add(anchor);
      shade(g, true, false);
      return { g: g, body: body, head: head, jaw: jaw, wings: wings, eyes: eyes, lids: lids, anchor: anchor, open: 0, flap: 0 };
    })();

    /* ---------- lip sync ---------- */
    var lip = { tl: [], t: 0, on: false, i: 0 };
    function timeline(text, rate) {
      var out = [], t = 0, cps = 14 * (rate || 1), re = /([A-Za-z0-9'’]+)|([,;:—–-])|([.!?…]+)/g, m;
      while ((m = re.exec(text))) {
        if (m[1]) {
          var w = m[1].toLowerCase(), sy = w.match(/[aeiouy]+/g) || ['a'], dur = Math.max(.13, w.length / cps);
          if (/^\d+$/.test(w)) { sy = []; for (var d = 0; d < w.length * 2; d++) sy.push('a'); dur = w.length * .3; }
          var sd = dur / sy.length;
          for (var k = 0; k < sy.length; k++) out.push({ t0: t + k * sd, t1: t + (k + 1) * sd, big: /[ao]/.test(sy[k]), ci: m.index });
          t += dur + .035;
        } else if (m[2]) t += .2; else if (m[3]) t += .4;
      }
      return out;
    }
    function lipAt(dt) {
      if (!lip.on) return 0;
      lip.t += dt; var tl = lip.tl;
      while (lip.i < tl.length - 1 && tl[lip.i].t1 < lip.t) lip.i++;
      var s = tl[lip.i]; if (!s || lip.t < s.t0 || lip.t > s.t1) return 0;
      return Math.sin((lip.t - s.t0) / (s.t1 - s.t0) * Math.PI) * (s.big ? 1 : .65);
    }

    /* ---------- frogs ---------- */
    var frogs = {}, order = [], ST = null, phase = '', gameKey = '', phaseT0 = 0, now = 0;
    function tagDraw(f) { return function (g, w, h) { g.font = '700 52px Nunito, sans-serif'; var tw = Math.min(w - 40, g.measureText(f.name).width + 60); g.fillStyle = 'rgba(8,32,20,.78)'; rr(g, (w - tw) / 2, 8, tw, h - 16, (h - 16) / 2); g.fill(); g.lineWidth = 6; g.strokeStyle = f.col; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.name, w / 2, h / 2 + 2, w - 70); }; }
    var crownM = std(0xffc61a, { metalness: .2, roughness: .35, emissive: 0xffa800, emissiveIntensity: .6, side: T.DoubleSide });
    function makeFrog(id, P) {
      var col = new T.Color(JJ.PCOL[P.ci % 8]), f = { id: id, ci: P.ci, name: P.n, col: JJ.PCOL[P.ci % 8], mode: 'idle', mt0: now, hopT: -9, splashT: -9, juiceT: -9, tongueT: -9, blink: rand(2.5, 5), ph: rand(0, 6) };
      var root = new T.Group(); scene.add(root); f.root = root;
      f.pad = mesh(root, padGeo, padM, 0, .03, 0); f.pad.scale.setScalar(1.05); f.pad.rotation.y = rand(0, 6); f.pad.receiveShadow = true;
      var g = new T.Group(); root.add(g); f.g = g;
      var body = new T.Group(); g.add(body); f.body = body;
      var skin = std(col, { roughness: .32, metalness: .05 }), belly = std(col.clone().lerp(new T.Color(0xfff6d0), .65), { roughness: .5 }), dark = std(col.clone().multiplyScalar(.55), { roughness: .4 });
      mesh(body, sph(.5, 32, 24), skin, 0, .42, 0).scale.set(1.08, .78, .95);
      mesh(body, sph(.42, 24, 18), belly, 0, .34, .2).scale.set(.92, .68, .62);
      for (var s = 0; s < 4; s++) mesh(body, sph(.09, 10, 8), dark, rand(-.3, .3), .68 + rand(-.05, .05), rand(-.35, -.05)).scale.set(1, .35, 1);
      f.eyes = []; f.lids = [];
      [-1, 1].forEach(function (sd) {
        mesh(body, sph(.2, 20, 16), skin, sd * .25, .74, .1);
        var e = mesh(body, sph(.16, 20, 16), std(0xffffff, { roughness: .12 }), sd * .25, .78, .17);
        var p = mesh(e, sph(.08, 14, 10), basic(0x101010), sd * .015, .0, .12); mesh(p, sph(.025, 8, 6), basic(0xffffff), .025, .03, .06);
        f.eyes.push(e);
        var lid = mesh(body, new T.SphereGeometry(.172, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), skin, sd * .25, .78, .17); lid.rotation.x = -1.5; f.lids.push(lid);
        mesh(body, sph(.07, 10, 8), std(0xff7aa2, { transparent: true, opacity: .55 }), sd * .3, .47, onBody(.3, .47) - .02).scale.set(1, .55, .4);
        var thigh = mesh(body, sph(.27, 18, 14), skin, sd * .42, .2, -.06); thigh.scale.set(.7, .55, 1.1);
        var foot = mesh(body, sph(.2, 14, 10), skin, sd * .5, .04, .28); foot.scale.set(.75, .2, 1);
        var arm = new T.Group(); arm.position.set(sd * .3, .36, .3); body.add(arm); (f.arms = f.arms || []).push(arm);
        var a = mesh(arm, new T.CapsuleGeometry(.065, .18, 4, 8), skin, 0, -.13, 0); a.rotation.z = sd * .15;
        mesh(arm, sph(.08, 10, 8), skin, sd * .02, -.27, .03).scale.set(1.2, .5, 1.2);
      });
      function onBody(x, y) { return .475 * Math.sqrt(Math.max(0, 1 - Math.pow(x / .54, 2) - Math.pow((y - .42) / .39, 2))) + .012; }
      function lipLine(sign) { var ps = []; for (var u = -1; u <= 1.001; u += .1) { var x = .27 * u, y = sign > 0 ? .5 - .075 * (1 - u * u) : .43 + .05 * (1 - u * u); ps.push(new V3(x, y, onBody(x, y))); } return new T.TubeGeometry(new T.CatmullRomCurve3(ps), 24, .018, 6, false); }
      var mm = basic(0x1d2b12); f.smile = mesh(body, lipLine(1), mm); f.frown = mesh(body, lipLine(-1), mm); f.frown.visible = false;
      // tongue for Fly Snatch
      var tg = new T.Group(); tg.position.set(0, .5, .4); body.add(tg); tg.visible = false; f.tongue = tg;
      var tgeo = cyl(.05, .05, 1, 8); tgeo.rotateX(Math.PI / 2); tgeo.translate(0, 0, .5);
      f.tongueRod = mesh(tg, tgeo, std(0xff5a8a, { roughness: .3 })); f.tongueTip = mesh(tg, sph(.08, 12, 10), std(0xff5a8a, { roughness: .3 }), 0, 0, 1);
      // crown, dizzy stars, juice
      var crown = new T.Group(); crown.position.set(0, 1.0, .1); body.add(crown); crown.visible = false; f.crown = crown;
      mesh(crown, cyl(.2, .2, .14, 16, 1, true), crownM);
      for (var k = 0; k < 5; k++) { var pk = mesh(crown, new T.ConeGeometry(.05, .14, 6), crownM, Math.cos(k * 1.2566) * .2, .13, Math.sin(k * 1.2566) * .2); mesh(crown, sph(.03, 8, 6), basic(JJ.PCOL[(k + 2) % 8]), Math.cos(k * 1.2566) * .205, .02, Math.sin(k * 1.2566) * .205); }
      var stars = new T.Group(); stars.position.y = 1.15; body.add(stars); stars.visible = false; f.stars = stars;
      for (var k2 = 0; k2 < 3; k2++) glow(stars, Math.cos(k2 * 2.09) * .32, 0, Math.sin(k2 * 2.09) * .32, .4, 0xffe14a, 1);
      var juice = new T.Group(); body.add(juice); juice.visible = false; f.juice = juice;
      for (var k3 = 0; k3 < 6; k3++) mesh(juice, sph(.12, 10, 8), std(0xffd21f, { transparent: true, opacity: .85, roughness: .1 }), rand(-.35, .35), rand(.55, .85), rand(-.1, .35)).scale.set(1, .45, 1);
      // name tag
      f.tagT = tex(512, 128, tagDraw(f)); var tag = new T.Sprite(new T.SpriteMaterial({ map: f.tagT, depthTest: false, transparent: true, fog: false })); tag.scale.set(1.9, .47, 1); tag.position.y = 1.55; tag.renderOrder = 10; g.add(tag); f.tag = tag;
      shade(g, true, false);
      f.pos = new V3(rand(-3, 3), 6, 2); f.want = new V3(); f.yaw = 0; f.wantYaw = 0;
      root.position.copy(f.pos);
      return f;
    }
    function setMode(f, m) { if (f && f.mode !== m) { f.mode = m; f.mt0 = now; } }
    function hop(f, h) { if (f) { f.hopT = now; f.hopH = h || .7; } }

    /* ---------- props: the fly, the finish line, the pineapple ---------- */
    var fly = new T.Group(); fly.visible = false; scene.add(fly);
    mesh(fly, sph(.12, 12, 10), std(0x222a22, { metalness: .4, roughness: .3 })).scale.set(1, .85, 1.3);
    [-1, 1].forEach(function (s) { mesh(fly, sph(.05, 8, 6), basic(0xff3030), s * .06, .05, .12); });
    var flyWings = [-1, 1].map(function (s) { var w = mesh(fly, new T.PlaneGeometry(.22, .12), new T.MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: .6, side: T.DoubleSide }), s * .12, .08, 0); w.rotation.x = -Math.PI / 2; return w; });
    var flyGlow = glow(fly, 0, 0, 0, .9, 0xfffbd0, .5);
    var flyS = { mode: 'off', t0: 0, from: new V3(), carry: null };

    var finish = new T.Group(); finish.visible = false; scene.add(finish);
    var startX = -8.5, endX = 8.5;
    [-1, 1].forEach(function (s) { mesh(finish, cyl(.08, .1, 3.2, 8), std(0xd9c27a), endX, 1.4, s * 4.2 - .2); });
    var flagT = tex(512, 64, function (g, w, h) { for (var i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#111' : '#fff'; g.fillRect(i * 32, 0, 32, h / 2); g.fillStyle = i % 2 ? '#fff' : '#111'; g.fillRect(i * 32, h / 2, 32, h / 2); } });
    var banner = mesh(finish, new T.PlaneGeometry(8.4, .55), std(0xffffff, { map: flagT, side: T.DoubleSide }), endX, 2.8, -.2); banner.rotation.y = Math.PI / 2;
    var bunting = []; for (var bi = 0; bi < 12; bi++) bunting.push(mesh(finish, new T.ConeGeometry(.16, .32, 3), std(JJ.PCOL[bi % 8]), endX, 2.4, -4 + bi * .72));
    bunting.forEach(function (b) { b.rotation.x = Math.PI; });

    var pine = new T.Group(); pine.visible = false; scene.add(pine);
    var pineT = tex(128, 128, function (g, w, h) { g.fillStyle = '#e8a51a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9a5f10'; g.lineWidth = 3; for (var i = -h; i < w + h; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } g.fillStyle = '#ffd86a'; for (var y = 8; y < h; y += 16) for (var x = 8; x < w; x += 16) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } });
    var pineBody = mesh(pine, sph(.32, 24, 18), std(0xffffff, { map: pineT, roughness: .5 })); pineBody.scale.set(1, 1.3, 1);
    for (var pk = 0; pk < 8; pk++) { var sp = mesh(pine, new T.ConeGeometry(.07, .5, 6), std(0x3faa45), Math.cos(pk * .785) * .08, .55, Math.sin(pk * .785) * .08); sp.rotation.set(Math.sin(pk * .785) * .5, 0, -Math.cos(pk * .785) * .5); }
    var fuse = glow(pine, 0, .85, 0, .7, 0xffd36a, 1);
    var pineS = { mode: 'off', from: new V3(), to: null, t0: 0, holder: null };
    shade(pine, true, false);

    /* ---------- bugs for the parade ---------- */
    var bugs = [];
    var wingT = tex(128, 128, function (g, w, h) { var r = g.createRadialGradient(64, 64, 6, 64, 64, 64); r.addColorStop(0, '#ffe14a'); r.addColorStop(.55, '#ff7a1f'); r.addColorStop(.85, '#1a1a1a'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.beginPath(); g.ellipse(64, 64, 62, 54, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; [[30, 40], [98, 40], [40, 92], [88, 92]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 6, 0, 7); g.fill(); }); });
    var wing2T = tex(128, 128, function (g) { var r = g.createRadialGradient(64, 64, 6, 64, 64, 64); r.addColorStop(0, '#9ef0ff'); r.addColorStop(.55, '#2f8cff'); r.addColorStop(.85, '#10205a'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.beginPath(); g.ellipse(64, 64, 62, 54, 0, 0, 7); g.fill(); });
    var ladyT = tex(128, 64, function (g, w, h) { g.fillStyle = '#e0141e'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.fillRect(w / 2 - 2, 0, 4, h); [[20, 20], [44, 34], [84, 20], [108, 34], [30, 48], [98, 48]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 8, 0, 7); g.fill(); }); });
    function makeBug(kind) {
      var g = new T.Group(); g.scale.setScalar(1.25); scene.add(g); var b = { g: g, kind: kind, wings: [] };
      if (kind === 'butterflies') {
        mesh(g, new T.CapsuleGeometry(.04, .3, 4, 8), std(0x222222), 0, 0, 0).rotation.x = Math.PI / 2;
        var wm = new T.MeshStandardMaterial({ map: Math.random() < .5 ? wingT : wing2T, transparent: true, side: T.DoubleSide, roughness: .6, alphaTest: .1 });
        [-1, 1].forEach(function (s) { var w = new T.Group(); g.add(w); var p = mesh(w, new T.PlaneGeometry(.5, .45), wm, s * .26, 0, 0); p.rotation.x = -Math.PI / 2; b.wings.push(w); });
      } else if (kind === 'ladybirds') {
        mesh(g, new T.SphereGeometry(.24, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0xffffff, { map: ladyT, roughness: .25 }), 0, 0, 0).scale.set(1, .8, 1.2);
        mesh(g, sph(.11, 12, 10), std(0x111111), 0, .03, .27);
        [-1, 1].forEach(function (s) { mesh(g, sph(.03, 6, 6), basic(0xffffff), s * .05, .08, .34); });
      } else {
        // a caterpillar: a wiggly chain of green beads with a smiley head
        b.segs = [];
        var cm = std(0x7fd44a, { roughness: .45 }), cm2 = std(0xffd21f, { roughness: .45 });
        for (var sg = 0; sg < 6; sg++) { var bead = mesh(g, sph(.11 - sg * .006, 14, 10), sg % 2 ? cm2 : cm, 0, .1, -sg * .15); b.segs.push(bead); }
        var hd = mesh(g, sph(.14, 16, 12), cm, 0, .16, .16); b.segs.unshift(hd);
        [-1, 1].forEach(function (s) { mesh(hd, sph(.035, 8, 6), basic(0x111111), s * .06, .04, .11); var an = mesh(hd, cyl(.01, .01, .14, 4), basic(0x222222), s * .05, .14, 0); an.rotation.z = -s * .3; });
      }
      for (var l = 0; l < 6; l++) if (kind === 'ladybirds') { var lg = mesh(g, cyl(.012, .012, .22, 4), basic(0x111111), (l % 2 ? 1 : -1) * .2, -.02, -.12 + Math.floor(l / 2) * .12); lg.rotation.z = (l % 2 ? 1 : -1) * 1.1; }
      shade(g, true, false);
      return b;
    }
    function clearBugs() { bugs.forEach(function (b) { scene.remove(b.g); }); bugs = []; }

    /* ---------- layout ---------- */
    function homeSpot(i, n) {
      var sp = Math.min(2.3, 13 / Math.max(1, n)), x = (i - (n - 1) / 2) * sp;
      return new V3(x, 0, 3.4 - Math.abs(x) * .14);
    }
    function raceSpot(i, n, prog) { var z = 3.6 - i * Math.min(1.35, 7.4 / Math.max(1, n)); return new V3(startX + (endX - startX) * prog, 0, z); }
    // Fly Snatch: frogs gather round the back of the stump, alternating sides so none hides behind it
    function snapSpot(i) { var r = 3, a = (i % 2 ? -1 : 1) * (.5 + Math.floor(i / 2) * .5); return new V3(STUMP.x + Math.sin(a) * r, 0, STUMP.z - Math.cos(a) * r); }
    function finalSpot(i, n) { var a = (i - (n - 1) / 2) * .8; return new V3(Math.sin(a) * .35 * (n > 1 ? 1 : 0), 1.02, -1.8 + Math.cos(a) * .1); }

    /* ---------- show state from the TV ---------- */
    function update(S) {
      ST = S;
      var ids = Object.keys(S.players).sort(function (a, b) { return S.players[a].at - S.players[b].at; });
      Object.keys(frogs).forEach(function (id) { if (!S.players[id]) { scene.remove(frogs[id].root); delete frogs[id]; } });
      ids.forEach(function (id) {
        var P = S.players[id], f = frogs[id];
        if (!f) f = frogs[id] = makeFrog(id, P);
        if (f.name !== P.n) { f.name = P.n; redraw(f.tagT); }
        f.away = !!P.away;
      });
      order = ids;
      var gk = S.game && S.game.key || '';
      if (S.phase !== phase || gk !== gameKey) {
        var prev = phase; phase = S.phase; gameKey = gk; phaseT0 = now;
        if (phase !== 'play') { finish.visible = false; if (pineS.mode !== 'pop') { pine.visible = false; pineS.mode = 'off'; } if (flyS.mode !== 'eaten') { fly.visible = false; flyS.mode = 'off'; } }
        if (phase === 'lobby' || phase === 'intro' || phase === 'title') ids.forEach(function (id) { setMode(frogs[id], 'idle'); frogs[id].juiceT = -9; });
        if (phase !== 'play') ids.forEach(function (id) { if (frogs[id].mode === 'race' || frogs[id].mode === 'dizzy') setMode(frogs[id], 'idle'); });
        if (phase === 'intro') { ids.forEach(function (id, i) { setTimeout(function () { hop(frogs[id], 1); }, i * 180); }); }
        if (phase === 'final') { /* handled by the final event */ }
        else if (prev === 'final') { confOn = 0; }
      }
      ids.forEach(function (id) {
        var f = frogs[id];
        f.crown.visible = (S.phase === 'lobby' && id === S.captain) || (S.phase === 'final' && (S.winner || []).indexOf(id) >= 0);
      });
    }

    /* ---------- one-off moments ---------- */
    function event(name, d) {
      var f = typeof d === 'string' ? frogs[d] : null;
      switch (name) {
        case 'join': break;
        case 'dizzy': if (f) { setMode(f, 'dizzy'); } break;
        case 'flyWait':
          order.forEach(function (id) { if (frogs[id].mode === 'dizzy') setMode(frogs[id], 'idle'); });
          fly.visible = true; flyS.mode = 'buzz'; flyS.t0 = now; flyS.carry = null; fly.scale.setScalar(1); landGlow.material.opacity = 0;
          if (fly.position.y < .5) fly.position.set(rand(-6, 6), 4, -3);
          break;
        case 'flyGo': flyS.mode = 'land'; flyS.t0 = now; flyS.from.copy(fly.position); break;
        case 'tongue': if (f) { f.tongueT = now; flyS.mode = 'caught'; flyS.carry = f; flyS.t0 = now; landGlow.material.opacity = 0; setTimeout(function () { hop(f, .9); setMode(f, 'cheer'); setTimeout(function () { if (f.mode === 'cheer') setMode(f, 'idle'); }, 1500); }, 450); } break;
        case 'flyAway': flyS.mode = 'away'; flyS.t0 = now; flyS.from.copy(fly.position); landGlow.material.opacity = 0; break;
        case 'raceReady': finish.visible = true; (d || []).forEach(function (id) { if (frogs[id]) setMode(frogs[id], 'race'); }); break;
        case 'finish': if (f) { setMode(f, 'cheer'); burst(f.root.position.clone().setY(1.2), f.col, 40, 3, 4, 1.2, 6); ripple(f.root.position.x, f.root.position.z, 1.4); } break;
        case 'flower': { var fl = flowers[d]; if (fl) { fl.lit = 1; burst(fl.head.getWorldPosition(new V3()), JJ.KCOL[d], 24, 2.2, 2, .9, 2); } break; }
        case 'key': { var fk = frogs[d.id]; if (fk) hop(fk, .35); var fl2 = flowers[d.c]; if (fl2) fl2.lit = Math.max(fl2.lit, .45); break; }
        case 'hop': if (f) hop(f, .7); break;
        case 'splash': if (f) { f.splashT = now; setMode(f, 'sad'); var p = f.root.position; burst(new V3(p.x, .2, p.z), '#bfefff', 50, 2.5, 5, 1.1, 9); ripple(p.x, p.z, 2); } break;
        case 'parade': {
          clearBugs();
          d.list.forEach(function (c) { var b = makeBug(c.t); b.at = now + c.at / 1000; b.lane = (c.lane - .5) * .5; b.g.visible = false; b.ph = rand(0, 6); bugs.push(b); });
          break;
        }
        case 'fizzStart': if (frogs[d]) { pine.visible = true; pine.scale.setScalar(1); pineS.mode = 'hold'; pineS.holder = frogs[d]; pineS.t0 = now; } break;
        case 'pass': if (frogs[d.to] && frogs[d.from]) { pineS.mode = 'fly'; pineS.from.copy(pine.position); pineS.holder = frogs[d.to]; pineS.t0 = now; hop(frogs[d.from], .5); } break;
        case 'pop': if (f) { pineS.mode = 'pop'; pine.visible = false; var pp = f.root.position; burst(new V3(pp.x, 1.4, pp.z), '#ffd21f', 90, 4.5, 5, 1.4, 7); burst(new V3(pp.x, 1.4, pp.z), '#ffffff', 30, 3, 4, .8, 5); f.juiceT = now; setMode(f, 'sad'); hop(f, .4); order.forEach(function (id) { if (id !== d && frogs[id]) setMode(frogs[id], 'cheer'); }); setTimeout(function () { order.forEach(function (id) { if (frogs[id] && frogs[id].mode === 'cheer') setMode(frogs[id], 'idle'); }); }, 1800); } break;
        case 'results':
          (d.win || []).forEach(function (id) { if (frogs[id]) { setMode(frogs[id], 'cheer'); } });
          (d.lose || []).forEach(function (id) { if (frogs[id]) setMode(frogs[id], 'sad'); });
          tango.flap = now;
          setTimeout(function () { order.forEach(function (id) { var fr = frogs[id]; if (fr && (fr.mode === 'cheer' || fr.mode === 'sad') && phase !== 'final') setMode(fr, 'idle'); }); }, 2600);
          break;
        case 'final':
          d.forEach(function (id) { if (frogs[id]) { setMode(frogs[id], 'win'); hop(frogs[id], 1.6); } });
          order.forEach(function (id) { if (d.indexOf(id) < 0 && frogs[id]) setMode(frogs[id], 'cheer'); });
          confetti(10, STUMP); tango.flap = now;
          break;
      }
    }

    /* ---------- camera ---------- */
    var camPos = new V3(0, 12, 28), camLook = new V3(0, 1.5, 0), wantPos = new V3(), wantLook = new V3();
    function shot(t) {
      var sp = 1.4, pt = t - phaseT0; wantPos.set(0, 4.9, 14.2); wantLook.set(0, 1.5, -1);
      switch (phase) {
        case 'lobby': wantPos.x = Math.sin(t * .1) * .8; wantPos.y += Math.sin(t * .13) * .2; sp = .7; break;
        case 'intro': wantPos.set(Math.sin(t * .2) * 1.2, 4.4, 12.5); sp = pt < 3 ? .6 : 1; break;
        case 'title': wantPos.set(-2.6, 4.2, 10.6); wantLook.set(-3.4, 2.2, -1); sp = 1; break;
        case 'play':
          if (gameKey === 'snap') { wantPos.set(Math.sin(t * .15) * .6, 3.6, 7.6); wantLook.set(0, 1.1, -2.6); }
          else if (gameKey === 'race') {
            var lead = startX; order.forEach(function (id) { var f = frogs[id]; if (f && f.mode === 'race' || f && f.mode === 'cheer') lead = Math.max(lead, f.root.position.x); });
            var cx = Math.max(-3, Math.min(3.5, lead * .55)); wantPos.set(cx, 6, 12.4); wantLook.set(cx * 1.1, .4, -.4); sp = 1.2;
          }
          else if (gameKey === 'mem') { wantPos.set(Math.sin(t * .12) * .4, 3.3, 8.8); wantLook.set(0, 2.1, -7.5); }
          else if (gameKey === 'count') { wantPos.set(0, 4.6, 1.2); wantLook.set(0, 1.1, LOGZ); }
          else if (gameKey === 'fizz') { wantPos.set(Math.sin(t * .2) * .8, 3.9, 10.2); wantLook.set(0, 1.4, 2.6); }
          break;
        case 'results': wantPos.set(Math.sin(t * .2) * 1.2, 3.7, 10.6); wantLook.set(0, 1.2, 2.5); break;
        case 'scores': wantPos.set(Math.sin(t * .25) * 2, 4.6, 13.4); break;
        case 'final': {
          // swing in front of the stump, aiming off to the right so the crowned winner sits in the clear left side of the screen, beside the results card
          var a = Math.sin(t * .22) * .7, R = 6.3, k = .5 * Math.tan(T.MathUtils.degToRad(cam.fov / 2)) * cam.aspect * R;
          wantPos.set(Math.sin(a) * R, 3.3, -1.8 + Math.cos(a) * R); wantLook.set(Math.cos(a) * k, 1.6, -1.8 - Math.sin(a) * k); sp = 1; break;
        }
      }
      return sp;
    }

    /* ---------- sizing ---------- */
    function resize() {
      var w = window.innerWidth, h = window.innerHeight;
      renderer.setSize(w, h, false); cam.aspect = w / h;
      cam.fov = w / h < 1.5 ? 50 : 42; cam.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize); resize();

    /* ---------- animation ---------- */
    var clock = new T.Clock(), tmp = new V3(), tmp2 = new V3(), slow = 0, frames = 0, perfT = 0, degraded = false;
    function animFrog(f, i, n, t, dt) {
      var S = ST, g = S && S.g;
      // where should this frog be?
      if (phase === 'play' && gameKey === 'race' && g && g.prog && g.prog[f.id] != null) { f.want.copy(raceSpot(i, n, g.prog[f.id])); f.wantYaw = Math.PI / 2; }
      else if (phase === 'final' && f.mode === 'win') { var wi = (S.winner || []).indexOf(f.id); f.want.copy(finalSpot(wi, (S.winner || []).length)); f.wantYaw = 0; }
      else if (phase === 'play' && gameKey === 'snap') { f.want.copy(snapSpot(i)); f.wantYaw = Math.atan2(STUMP.x - f.want.x, STUMP.z - f.want.z); }
      else {
        f.want.copy(homeSpot(i, n));
        var look = phase === 'play' && gameKey === 'mem' ? Math.PI : phase === 'play' && gameKey === 'count' ? Math.PI : 0;
        f.wantYaw = look ? Math.PI + Math.atan2(f.want.x * .15, 1) : Math.atan2(camPos.x - f.want.x, camPos.z - f.want.z) * .6;
        if (phase === 'play' && gameKey === 'fizz' && pineS.holder && pine.visible) f.wantYaw = Math.atan2(pine.position.x - f.want.x, pine.position.z - f.want.z) * .7;
      }
      var k = Math.min(1, dt * (f.mode === 'race' ? 6 : 3));
      f.pos.lerp(f.want, k);
      var dy = f.wantYaw - f.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; f.yaw += dy * Math.min(1, dt * 5);
      f.root.position.set(f.pos.x, f.pos.y, f.pos.z);
      f.root.rotation.y = f.yaw;
      if (phase === 'final' && f.mode === 'win') f.pad.visible = false; else f.pad.visible = true;
      // bobbing pad, hops, splashes
      var bob = Math.sin(t * 1.6 + f.ph) * .025, y = 0, sq = 1;
      var ht = t - f.hopT; if (ht < .55) { var hp = ht / .55; y = Math.sin(hp * Math.PI) * f.hopH; sq = 1 + Math.sin(hp * Math.PI) * .12; if (ht > .5 && !f.landed) { f.landed = true; ripple(f.pos.x, f.pos.z, .9); } } else f.landed = false;
      var mt = t - f.mt0;
      if (f.mode === 'cheer' || f.mode === 'win') { var c = (mt * (f.mode === 'win' ? 1.6 : 2.1)) % 1; y = Math.max(y, Math.sin(c * Math.PI) * (f.mode === 'win' ? .9 : .55)); }
      if (f.mode === 'race' && g && g.st === 'go' && g.fin.indexOf(f.id) < 0) { y += Math.abs(Math.sin(t * 9 + f.ph)) * .12; if (Math.random() < dt * 6) ripple(f.pos.x - .6, f.pos.z, .6); }
      var st = t - f.splashT; if (st < 2.2) { y += st < .4 ? -st / .4 * 1.1 : st < 1.6 ? -1.1 : -1.1 + (st - 1.6) / .6 * 1.1; }
      f.g.position.y = y + bob + (f.mode === 'win' ? 0 : 0);
      f.pad.position.y = .03 + bob * .6;
      var sad = f.mode === 'sad' || f.away;
      f.body.scale.set(1 / Math.sqrt(sq), sq * (sad ? .9 : 1) * (1 + Math.sin(t * 2.4 + f.ph) * .015), 1 / Math.sqrt(sq));
      f.body.rotation.z = f.mode === 'dizzy' ? Math.sin(t * 6) * .18 : sad ? Math.sin(t * 1.2) * .04 : 0;
      f.body.rotation.x = sad ? .18 : f.mode === 'race' ? -.12 : 0;
      // arms: up when cheering, paddling in the race
      f.arms.forEach(function (a, s) { var sd = s ? 1 : -1; var wantZ = (f.mode === 'cheer' || f.mode === 'win') ? sd * (2.3 + Math.sin(t * 12 + s) * .3) : 0, wantX = f.mode === 'race' && g && g.st === 'go' ? Math.sin(t * 14 + s * 3.1) * 1.1 : 0; a.rotation.z += (wantZ - a.rotation.z) * Math.min(1, dt * 10); a.rotation.x += (wantX - a.rotation.x) * Math.min(1, dt * 10); });
      // eyes: blink, sleepy when away, half shut when sad
      var b = (t + f.ph) % f.blink < .12, lid = b ? 1.2 : f.away ? .9 : sad ? 0 : f.mode === 'dizzy' ? -.3 : -1.5;
      f.lids.forEach(function (l) { l.rotation.x += (lid - l.rotation.x) * Math.min(1, dt * 18); });
      f.smile.visible = !sad; f.frown.visible = sad;
      f.stars.visible = f.mode === 'dizzy'; if (f.stars.visible) f.stars.rotation.y = t * 4;
      f.juice.visible = t - f.juiceT < 5;
      f.crown.rotation.y = f.mode === 'win' ? t * 1.5 : 0;
      // the tongue
      var tt = t - f.tongueT;
      if (tt < .45 && flyS.carry === f) {
        f.tongue.visible = true; f.tongue.updateWorldMatrix(true, false);
        var from = f.tongue.getWorldPosition(tmp), d = from.distanceTo(STUMP), ext = tt < .12 ? tt / .12 : 1 - (tt - .12) / .33;
        f.tongue.lookAt(STUMP); f.tongueRod.scale.z = d * ext; f.tongueTip.position.z = d * ext;
        if (tt > .12) fly.position.copy(f.tongueTip.getWorldPosition(tmp2));
      } else f.tongue.visible = false;
      f.tag.material.opacity = f.away ? .5 : 1;
      var ts = Math.min(1, Math.max(.45, camPos.distanceTo(f.root.position) / 12)); f.tag.scale.set(1.9 * ts, .47 * ts, 1); f.tag.position.y = 1.25 + .3 * ts;
    }
    function animTango(t, dt) {
      var o = lipAt(dt); tango.open += (o - tango.open) * Math.min(1, dt * 25);
      tango.jaw.rotation.x = tango.open * .38;
      var talking = lip.on, ft = t - tango.flap;
      tango.body.rotation.z = Math.sin(t * 1.1) * .04;
      tango.body.position.y = Math.sin(t * 2.2) * .02 + (ft < 1.5 ? Math.abs(Math.sin(ft * 9)) * .12 : 0);
      var look = phase === 'play' ? .25 : 0;
      tango.head.rotation.set((talking ? Math.sin(t * 5.3) * .08 : Math.sin(t * .8) * .04) - tango.open * .05, look + Math.sin(t * .5) * .15, Math.sin(t * .9) * .12 + (talking ? Math.sin(t * 3.1) * .06 : 0));
      tango.wings.forEach(function (w, i) { var s = i ? 1 : -1, fl = ft < 1.6 ? Math.abs(Math.sin(ft * 14)) * 1.1 : talking ? Math.abs(Math.sin(t * 4)) * .15 : 0; w.rotation.z = s * fl; });
      var bl = (t % 3.7) < .12;
      tango.lids.forEach(function (l) { l.rotation.x = bl ? 1.3 : -1.4; });
    }
    function placeBubble() {
      if (!bubble || bubble.hidden) return;
      tango.anchor.getWorldPosition(tmp); tmp.project(cam);
      var W = window.innerWidth, H = window.innerHeight, x = (tmp.x * .5 + .5) * W, y = (-tmp.y * .5 + .5) * H;
      var bw = bubble.offsetWidth, bh = bubble.offsetHeight, vw = W / 100;
      var side = false, left, top;
      if (tmp.z < 1 && x > -2 * vw && x < W * .8 && y < H) {
        top = y - bh - 1.6 * vw; left = Math.max(vw, Math.min(W - bw - vw, x - 3 * vw));
        if (top < 5.5 * vw) { side = true; left = Math.max(vw, x + 4.5 * vw); top = Math.max(5.5 * vw, Math.min(H - bh - 6 * vw, y + 2 * vw)); }
      } else { left = vw * 2; top = vw * 6; }
      bubble.style.left = left + 'px'; bubble.style.top = top + 'px'; bubble.classList.toggle('s', side); bubble.classList.remove('r');
    }
    var tmpQ = new T.Quaternion(), tmpE = new T.Euler(), one = new V3(1, 1, 1), m4 = new T.Matrix4();
    var raf = 0;
    function frame() {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(.1, clock.getDelta()); now += dt; var t = now;
      if (!degraded && t > 4) { frames++; perfT += dt; if (frames === 120) { if (perfT / frames > .045) { degraded = true; renderer.setPixelRatio(Math.max(.6, dpr * .6)); sun.castShadow = false; renderer.shadowMap.enabled = false; resize(); } frames = 0; perfT = 0; } }
      waterMat.uniforms.t.value = t;
      fallT.offset.y = (fallT.offset.y + dt * 1.4) % 1;
      mists.forEach(function (m, i) { m.material.opacity = .3 + .2 * Math.sin(t * 2 + i); m.position.y = .4 + Math.sin(t * 1.3 + i) * .2; });
      palms.forEach(function (p) { p.crown.rotation.z = Math.sin(t * .7 + p.ph) * .03; p.crown.rotation.x = Math.sin(t * .5 + p.ph) * .02; });
      vines.forEach(function (v) { v.g.rotation.z = Math.sin(t * .6 + v.ph) * .05; });
      rays.forEach(function (r, i) { r.material.opacity = .05 + .03 * Math.sin(t * .4 + i * 2); });
      for (var i = 0; i < FF; i++) { var d = ffData[i]; ffPos[i * 3] = d.x + Math.sin(t * .3 * d.s + d.p) * 1.2; ffPos[i * 3 + 1] = d.y + Math.sin(t * .5 * d.s + d.p * 2) * .5; ffPos[i * 3 + 2] = d.z + Math.cos(t * .27 * d.s + d.p) * 1.2; }
      ffGeo.attributes.position.needsUpdate = true;
      // flowers
      flowers.forEach(function (fl, i) {
        fl.lit = Math.max(0, fl.lit - dt * 1.8);
        var l = fl.lit; fl.mat.emissiveIntensity = .15 + l * 1.6; fl.glow.material.opacity = l; fl.head.scale.setScalar(1 + l * .3);
        fl.g.rotation.z = Math.sin(t * .9 + i) * .03;
      });
      // frogs
      order.forEach(function (id, i) { if (frogs[id]) animFrog(frogs[id], i, order.length, t, dt); });
      animTango(t, dt);
      // the fly
      if (fly.visible) {
        flyWings.forEach(function (w, i) { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 60) * .6; });
        var ft = t - flyS.t0;
        if (flyS.mode === 'buzz') { var a = t * 1.7; tmp.set(STUMP.x + Math.sin(a) * 2.4 + Math.sin(a * 2.3) * .5, 2.1 + Math.sin(a * 1.9) * .5, STUMP.z + Math.sin(a * 2) * 1.1); fly.position.lerp(tmp, Math.min(1, dt * 4)); }
        else if (flyS.mode === 'land') { var lp = Math.min(1, ft / .25); fly.position.lerpVectors(flyS.from, STUMP, ease(lp)); landGlow.material.opacity = .6 + .4 * Math.sin(t * 12); landGlow.scale.setScalar(1.6 + Math.sin(t * 12) * .3); }
        else if (flyS.mode === 'away') { fly.position.copy(flyS.from).add(tmp.set(ft * 6, ft * 4, -ft * 2)); if (ft > 1.5) { fly.visible = false; flyS.mode = 'off'; } }
        else if (flyS.mode === 'caught' && ft > .45) { fly.visible = false; flyS.mode = 'eaten'; }
      }
      // the pineapple
      if (pine.visible) {
        var holder = pineS.holder, hp = holder ? tmp.copy(holder.root.position).add(tmp2.set(0, 1.6 + holder.g.position.y, 0)) : tmp.set(0, 2, 2);
        if (pineS.mode === 'fly') { var pf = Math.min(1, (t - pineS.t0) / .45); pine.position.lerpVectors(pineS.from, hp, pf); pine.position.y += Math.sin(pf * Math.PI) * 2.2; pine.rotation.z += dt * 12; if (pf >= 1) { pineS.mode = 'hold'; hop(holder, .3); } }
        else if (pineS.mode === 'hold') { pine.position.lerp(hp, Math.min(1, dt * 12)); pine.rotation.z = Math.sin(t * 20) * .15; }
        var swell = 1 + Math.min(.35, (t - pineS.t0) * .01) + Math.sin(t * 18) * .03; pine.scale.setScalar(swell);
        fuse.material.opacity = .6 + .4 * Math.random(); fuse.scale.setScalar(.5 + Math.random() * .5);
        if (Math.random() < dt * 30) burst(tmp2.copy(pine.position).setY(pine.position.y + .9), '#ffcf5a', 1, .8, 1.5, .5, 2);
      }
      // bugs
      for (var bi = 0; bi < bugs.length; bi++) {
        var b = bugs[bi], bt = t - b.at; if (bt < 0) continue;
        var dur = 2.6, bp = bt / dur; if (bp > 1) { b.g.visible = false; continue; }
        b.g.visible = true;
        var x = -11 + 22 * bp;
        if (b.kind === 'butterflies') { b.g.position.set(x, LOGY + .9 + Math.sin(bt * 5 + b.ph) * .35, LOGZ + b.lane * 1.4); b.wings.forEach(function (w, i) { w.rotation.z = (i ? 1 : -1) * (.2 + Math.abs(Math.sin(bt * 14 + b.ph)) * 1.1); }); b.g.rotation.set(.2, Math.PI / 2, 0); }
        else {
          b.g.position.set(x, LOGY + .02 + (b.segs ? 0 : Math.abs(Math.sin(bt * 16 + b.ph)) * .04), LOGZ + b.lane * .5); b.g.rotation.set(0, Math.PI / 2, b.segs ? 0 : Math.sin(bt * 16) * .05);
          if (b.segs) b.segs.forEach(function (sg, k) { sg.position.y = (k ? .1 : .16) + Math.max(0, Math.sin(bt * 9 - k * .8)) * .09; });
        }
      }
      // particles
      for (var p = 0; p < PN; p++) {
        var q = parts[p];
        if (q.life > 0) { q.life -= dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < 0) { q.y = 0; q.vy *= -.3; } var a2 = Math.max(0, q.life / q.max); pPos[p * 3] = q.x; pPos[p * 3 + 1] = q.y; pPos[p * 3 + 2] = q.z; pCol[p * 3] = q.c.r * a2; pCol[p * 3 + 1] = q.c.g * a2; pCol[p * 3 + 2] = q.c.b * a2; }
        else if (pPos[p * 3 + 1] !== -99) { pPos[p * 3 + 1] = -99; }
      }
      pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
      ripples.forEach(function (r) { if (r.t >= 1) { r.m.visible = false; return; } r.t += dt / 1.4; r.m.scale.setScalar((.3 + r.t * 1.6) * r.s); r.m.material.opacity = (1 - r.t) * .55; });
      // confetti
      if (now < confOn + 4) {
        conf.visible = true;
        for (var ci2 = 0; ci2 < CONF; ci2++) {
          var cb = cbits[ci2]; cb.p.addScaledVector(cb.v, dt); cb.r.addScaledVector(cb.w, dt); cb.p.x += Math.sin(t * 2 + ci2) * dt * .4;
          if (cb.p.y < 0) { if (now < confOn) respawn(cb, false, STUMP); else cb.p.y = -50; }
          tmpE.set(cb.r.x, cb.r.y, cb.r.z); tmpQ.setFromEuler(tmpE); m4.compose(cb.p, tmpQ, one); conf.setMatrixAt(ci2, m4);
        }
        conf.instanceMatrix.needsUpdate = true;
      } else conf.visible = false;
      // camera
      var sp = shot(t), kk = 1 - Math.exp(-dt * sp);
      camPos.lerp(wantPos, kk); camLook.lerp(wantLook, kk);
      cam.position.copy(camPos); cam.lookAt(camLook);
      renderer.render(scene, cam);
      placeBubble();
    }
    raf = requestAnimationFrame(frame);
    if (document.fonts && document.fonts.load) document.fonts.load('40px "Lilita One"').then(function () { Object.keys(frogs).forEach(function (id) { redraw(frogs[id].tagT); }); }).catch(function () {});

    return {
      update: update, event: event,
      speak: function (text, rate) { lip.tl = timeline(text, rate); lip.t = 0; lip.i = 0; lip.on = true; },
      boundary: function (ci) { if (!lip.on) return; for (var i = 0; i < lip.tl.length; i++) if (lip.tl[i].ci >= ci) { if (Math.abs(lip.t - lip.tl[i].t0) > .1) { lip.t = lip.tl[i].t0; lip.i = i; } return; } },
      hush: function () { lip.on = false; },
      _dbg: { scene: scene, cam: cam, frogs: frogs, tango: tango }
    };
  };
})();
