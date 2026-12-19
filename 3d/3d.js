(function () {
  function reduced() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  var PAGE = Number(document.body.getAttribute('data-page')) || 0;
  var hudText = document.getElementById('hud-text');
  // Morph from the shape of the page the visitor just left.
  var FROM = PAGE;
  try {
    var last0 = sessionStorage.getItem('tx-scene');
    if (last0 !== null && last0 >= 0 && last0 <= 4) FROM = Number(last0);
    sessionStorage.setItem('tx-scene', PAGE);
  } catch (e) {}
  // One scene per section: camera position, and a name for the HUD.
  var SC = [
    { name: 'Tensor lattice', pos: [7, 4, 12] },
    { name: 'Four solids', pos: [-3, 2, 13] },
    { name: 'Double helix', pos: [9, 1, 10] },
    { name: 'Torus knot (2, 3)', pos: [-6, 3, 10] },
    { name: 'Lorenz attractor', pos: [4, -2, 11] }
  ];

  if (typeof THREE === 'undefined') { document.documentElement.classList.add('no-webgl'); return; }
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('scene'), antialias: true });
  } catch (err) { document.documentElement.classList.add('no-webgl'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 1);

  var scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x000000, 0.028);
  var camera = new THREE.PerspectiveCamera(50, 1, 0.1, 120);

  // ---- target shapes for the point cloud ----
  var P = 9000, TAU = Math.PI * 2;
  function rnd() { return Math.random(); }
  function sphereDir() { var z = rnd() * 2 - 1, p = rnd() * TAU, r = Math.sqrt(1 - z * z); return [r * Math.cos(p), r * Math.sin(p), z]; }
  var shapes = [];

  // 0: tensor lattice, points along the edges of a 6x6x6 grid
  (function () {
    var M = 6, S = 1.2, off = (M - 1) / 2 * S, segs = [], a, b, c;
    for (a = 0; a < M; a++) for (b = 0; b < M; b++) for (c = 0; c < M; c++) {
      var p = [a * S - off, b * S - off, c * S - off];
      if (a < M - 1) segs.push([p, [p[0] + S, p[1], p[2]]]);
      if (b < M - 1) segs.push([p, [p[0], p[1] + S, p[2]]]);
      if (c < M - 1) segs.push([p, [p[0], p[1], p[2] + S]]);
    }
    var out = new Float32Array(P * 3), per = Math.ceil(P / segs.length);
    for (var i = 0; i < P; i++) {
      var s = segs[i % segs.length], t = (Math.floor(i / segs.length) + rnd()) / per;
      for (var d = 0; d < 3; d++) out[i * 3 + d] = s[0][d] + (s[1][d] - s[0][d]) * t + (rnd() - 0.5) * 0.03;
    }
    shapes.push(out);
  })();

  // 1: four solids (cube, sphere, torus, octahedron), one per service
  (function () {
    var cen = [[-2.4, 2.2, 0], [2.4, 2.2, 0], [-2.4, -2.2, 0], [2.4, -2.2, 0]], out = new Float32Array(P * 3);
    for (var i = 0; i < P; i++) {
      var g = i % 4, q = [0, 0, 0], r = 1.35;
      if (g === 0) {
        var ax = Math.floor(rnd() * 3), sg = rnd() < 0.5 ? -1 : 1;
        for (var d = 0; d < 3; d++) q[d] = (rnd() * 2 - 1) * r * 0.85;
        q[ax] = sg * r * 0.85;
      } else if (g === 1) {
        var v = sphereDir(); q = [v[0] * r, v[1] * r, v[2] * r];
      } else if (g === 2) {
        var u = rnd() * TAU, w = rnd() * TAU, R = 1.05, rr = 0.42;
        q = [(R + rr * Math.cos(w)) * Math.cos(u), rr * Math.sin(w) * 1.0, (R + rr * Math.cos(w)) * Math.sin(u)];
        q = [q[0], q[2], q[1]];
      } else {
        var A = rnd(), B = rnd(); if (A + B > 1) { A = 1 - A; B = 1 - B; }
        var C = 1 - A - B, sx = rnd() < 0.5 ? -1 : 1, sy = rnd() < 0.5 ? -1 : 1, sz = rnd() < 0.5 ? -1 : 1;
        q = [sx * A * r * 1.25, sy * B * r * 1.25, sz * C * r * 1.25];
      }
      for (var e = 0; e < 3; e++) out[i * 3 + e] = cen[g][e] + q[e];
    }
    shapes.push(out);
  })();

  // 2: double helix with rungs
  (function () {
    var out = new Float32Array(P * 3);
    for (var i = 0; i < P; i++) {
      var x, y, z;
      if (rnd() < 0.62) {
        var s = i % 2, t = rnd(), ang = t * TAU * 3 + s * Math.PI;
        y = (t - 0.5) * 9; x = 1.6 * Math.cos(ang); z = 1.6 * Math.sin(ang);
      } else {
        var t2 = Math.floor(rnd() * 30) / 30, an = t2 * TAU * 3, m = rnd();
        y = (t2 - 0.5) * 9;
        x = 1.6 * Math.cos(an) * (1 - 2 * m); z = 1.6 * Math.sin(an) * (1 - 2 * m);
      }
      out[i * 3] = x + (rnd() - 0.5) * 0.12; out[i * 3 + 1] = y + (rnd() - 0.5) * 0.12; out[i * 3 + 2] = z + (rnd() - 0.5) * 0.12;
    }
    shapes.push(out);
  })();

  // 3: (2,3) torus knot
  (function () {
    var out = new Float32Array(P * 3);
    for (var i = 0; i < P; i++) {
      var t = rnd() * TAU, r = Math.cos(3 * t) + 2, v = sphereDir(), k = 0.32 * Math.cbrt(rnd());
      out[i * 3] = 1.75 * r * Math.cos(2 * t) + v[0] * k;
      out[i * 3 + 1] = 1.75 * r * Math.sin(2 * t) + v[1] * k;
      out[i * 3 + 2] = -1.75 * Math.sin(3 * t) * 1.4 + v[2] * k;
    }
    shapes.push(out);
  })();

  // 4: Lorenz attractor, integrated once
  (function () {
    var x = 0.1, y = 0, z = 0, dt = 0.0065, path = [], mx = 0, my = 0, mz = 0, i;
    for (i = 0; i < P + 300; i++) {
      var dx = 10 * (y - x), dy = x * (28 - z) - y, dz = x * y - 8 / 3 * z;
      x += dx * dt; y += dy * dt; z += dz * dt;
      if (i >= 300) { path.push([x, y, z]); mx += x; my += y; mz += z; }
    }
    mx /= P; my /= P; mz /= P;
    var mr = 0; path.forEach(function (p) { mr = Math.max(mr, Math.hypot(p[0] - mx, p[1] - my, p[2] - mz)); });
    var sc = 4.6 / mr, out = new Float32Array(P * 3);
    for (i = 0; i < P; i++) {
      out[i * 3] = (path[i][0] - mx) * sc + (rnd() - 0.5) * 0.06;
      out[i * 3 + 1] = (path[i][2] - mz) * sc + (rnd() - 0.5) * 0.06;
      out[i * 3 + 2] = (path[i][1] - my) * sc + (rnd() - 0.5) * 0.06;
    }
    shapes.push(out);
  })();

  // ---- the point cloud ----
  var pos = new Float32Array(shapes[0]), delay = new Float32Array(P), burst = new Float32Array(P * 3), colors = new Float32Array(P * 3);
  for (var i = 0; i < P; i++) {
    delay[i] = rnd();
    var v = sphereDir(), m = 1 + rnd() * 1.6;
    burst[i * 3] = v[0] * m; burst[i * 3 + 1] = v[1] * m; burst[i * 3 + 2] = v[2] * m;
    var g = 0.45 + rnd() * 0.55; colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = g;
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  var cv = document.createElement('canvas'); cv.width = cv.height = 64;
  var cx = cv.getContext('2d'), gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
  var pts = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.11, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, opacity: 0.9,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  }));
  pts.frustumCulled = false;
  var world = new THREE.Group(); world.add(pts); scene.add(world);

  // Orbit rings around the cloud
  var rings = [];
  [[7.5, 0.5, 0], [8.6, 1.2, 0.6], [9.8, 0.2, 1.1]].forEach(function (cfg, n) {
    var pp = []; for (var a = 0; a <= 128; a++) { var t = a / 128 * TAU; pp.push(new THREE.Vector3(Math.cos(t) * cfg[0], 0, Math.sin(t) * cfg[0])); }
    var ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pp), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16 }));
    ring.rotation.x = cfg[1]; ring.rotation.z = cfg[2]; ring.userData.spin = 0.04 + n * 0.02;
    scene.add(ring); rings.push(ring);
  });

  // Floor grid and distant stars
  var grid = new THREE.GridHelper(70, 70, 0x555555, 0x222222); grid.position.y = -6.5; scene.add(grid);
  var SN = 500, sp = new Float32Array(SN * 3);
  for (var s = 0; s < SN; s++) {
    var rr = 16 + rnd() * 30, d2 = sphereDir(); sp[s * 3] = d2[0] * rr; sp[s * 3 + 1] = d2[1] * rr; sp[s * 3 + 2] = d2[2] * rr;
  }
  var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  var stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.08, transparent: true, opacity: 0.7 }));
  scene.add(stars);

  // ---- sizing: shift the scene right of the text panel on wide screens, up on phones ----
  var camScale = 1;
  function resize() {
    var w = window.innerWidth, h = window.innerHeight, wide = w > 900 && w / h > 1.15;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, wide ? -w * 0.2 : 0, wide ? 0 : h * 0.16, w, h);
    camera.updateProjectionMatrix();
    camScale = wide ? 1 : 1.55;
  }
  window.addEventListener('resize', resize); resize();

  var mouse = { x: 0, y: 0 }, ms = { x: 0, y: 0 };
  window.addEventListener('pointermove', function (e) { mouse.x = e.clientX / window.innerWidth - 0.5; mouse.y = e.clientY / window.innerHeight - 0.5; });
  var camPos = new THREE.Vector3().fromArray(SC[FROM].pos), last = performance.now(), t0 = last;
  hudText.textContent = '0' + (PAGE + 1) + ' / 05 \u00b7 ' + SC[PAGE].name;
  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.05); last = now;
    var still = reduced();
    var fr = still || FROM === PAGE ? 1 : Math.min((now - t0) / 1800, 1);

    // Morph each point, with a per-point delay and an outward burst mid-way.
    var A = shapes[FROM], B = shapes[PAGE], sw = Math.sin(fr * Math.PI);
    for (var i = 0; i < P; i++) {
      var l = fr * 1.7 - delay[i] * 0.7; l = l < 0 ? 0 : l > 1 ? 1 : l;
      var e = l * l * (3 - 2 * l), bs = Math.sin(l * Math.PI) * 1.4, j = i * 3;
      pos[j] = A[j] + (B[j] - A[j]) * e + burst[j] * bs;
      pos[j + 1] = A[j + 1] + (B[j + 1] - A[j + 1]) * e + burst[j + 1] * bs;
      pos[j + 2] = A[j + 2] + (B[j + 2] - A[j + 2]) * e + burst[j + 2] * bs;
    }
    geo.attributes.position.needsUpdate = true;

    ms.x += (mouse.x - ms.x) * 0.05; ms.y += (mouse.y - ms.y) * 0.05;
    var b = SC[PAGE].pos;
    var tx = b[0] * camScale + ms.x * 2.2, ty = b[1] * camScale - ms.y * 1.6, tz = b[2] * camScale;
    var ease = still ? 1 : 1 - Math.pow(0.05, dt);
    camPos.x += (tx - camPos.x) * ease; camPos.y += (ty - camPos.y) * ease; camPos.z += (tz - camPos.z) * ease;
    camera.position.copy(camPos); camera.lookAt(0, 0, 0);

    if (!still) {
      world.rotation.y += dt * (0.14 + sw * 0.5);
      rings.forEach(function (r) { r.rotation.y += dt * r.userData.spin; });
      stars.rotation.y += dt * 0.01;
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
