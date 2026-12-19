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
    size: 0.15, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, opacity: 0.9,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  }));
  pts.frustumCulled = false;
  var world = new THREE.Group(); world.add(pts); scene.add(world);

  // Orbit rings around the cloud
  var rings = [];
  [[7.5, 0.5, 0], [8.6, 1.2, 0.6], [9.8, 0.2, 1.1]].forEach(function (cfg, n) {
    var pp = []; for (var a = 0; a <= 128; a++) { var t = a / 128 * TAU; pp.push(new THREE.Vector3(Math.cos(t) * cfg[0], 0, Math.sin(t) * cfg[0])); }
    var ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pp), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 }));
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
    camera.setViewOffset(w, h, wide ? -w * 0.2 : 0, wide ? 0 : h * 0.13, w, h);
    camera.updateProjectionMatrix();
    camScale = wide ? 0.95 : 1.35;
  }
  window.addEventListener('resize', resize); resize();

  var mouse = { x: 0, y: 0 }, ms = { x: 0, y: 0 };
  window.addEventListener('pointermove', function (e) { mouse.x = e.clientX / window.innerWidth - 0.5; mouse.y = e.clientY / window.innerHeight - 0.5; });
  // ---- 3D scenery: solid mathematical and AI models, standing still ----
  var scenery = new THREE.Group(), swatch = [], lineSwatch = [], surfaces = [];
  scene.add(scenery);
  // Turn the set so that it sits behind the cloud as seen from this page's camera.
  scenery.rotation.y = Math.atan2(SC[PAGE].pos[0], SC[PAGE].pos[2]);
  var hemi = new THREE.HemisphereLight(0xfffaf0, 0x3a3426, 0.85), sun = new THREE.DirectionalLight(0xfff0d0, 0.8);
  sun.position.set(6, 10, 8); scene.add(hemi, sun);

  function paint(hue) {
    var m = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.25, flatShading: true, side: THREE.DoubleSide });
    swatch.push([m, hue]); return m;
  }
  function pen(hue, opacity) {
    var m = new THREE.LineBasicMaterial({ transparent: true, opacity: opacity });
    lineSwatch.push([m, hue]); return m;
  }
  function group(x, y, z, scale) {
    var g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(scale || 1); scenery.add(g); return g;
  }
  function add(parent, geo, material, x, y, z) {
    var m = new THREE.Mesh(geo, material); m.position.set(x || 0, y || 0, z || 0); parent.add(m); return m;
  }
  function outline(mesh, hue) { mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 1), pen(hue, 0.9))); return mesh; }
  function line(parent, points, material) {
    var l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material); parent.add(l); return l;
  }
  var V3 = function (x, y, z) { return new THREE.Vector3(x, y, z); };

  // Coloured surfaces y = f(x, z), with a wireframe over them.
  function surface(g, w, d, f, hueLow, hueHigh) {
    var geo2 = new THREE.PlaneBufferGeometry(w, d, 44, 30); geo2.rotateX(-Math.PI / 2);
    var at = geo2.attributes.position, cols = new Float32Array(at.count * 3), lo = 1e9, hi = -1e9, q, y;
    for (q = 0; q < at.count; q++) { y = f(at.getX(q), at.getZ(q)); at.setY(q, y); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    var tone = new THREE.Color();
    for (q = 0; q < at.count; q++) {
      tone.setHSL(hueLow + (hueHigh - hueLow) * (at.getY(q) - lo) / (hi - lo || 1), 0.85, 0.55);
      cols.set([tone.r, tone.g, tone.b], q * 3);
    }
    geo2.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo2.computeVertexNormals();
    var mesh = add(g, geo2, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.88 }));
    mesh.add(new THREE.LineSegments(new THREE.WireframeGeometry(geo2), pen(0.6, 0.18)));
    surfaces.push({ geo: geo2, lo: lo, hi: hi });
    return mesh;
  }

  // A loss landscape on the floor, with a gradient descent path down into a valley.
  function loss(x, z) { return 1.1 * Math.sin(x * 0.55) * Math.cos(z * 0.6) + 0.02 * x * x + 0.04 * z * z; }
  var land = group(0, -8.4, -8);
  surface(land, 26, 14, loss, 0.68, 0.02);
  var px = -9, pz = 5, trail = [], ball = paint(0.13);
  for (var st = 0; st < 40; st++) {
    trail.push(V3(px, loss(px, pz) + 0.18, pz));
    if (st % 3 === 0) add(land, new THREE.SphereGeometry(0.2, 16, 12), ball, px, loss(px, pz) + 0.2, pz);
    var gx = (loss(px + 0.01, pz) - loss(px - 0.01, pz)) / 0.02, gz = (loss(px, pz + 0.01) - loss(px, pz - 0.01)) / 0.02;
    px -= gx * 0.45; pz -= gz * 0.45;
  }
  line(land, trail, pen(0.13, 1));
  var rider = add(land, new THREE.SphereGeometry(0.45, 24, 18), paint(0.0), trail[0].x, trail[0].y + 0.3, trail[0].z);

  // Neural network: layers of neurons and their connections.
  var net = group(-9, 0.6, -3.5, 0.95);
  var layers = [3, 5, 6, 5, 2].map(function (count, l) {
    var list = [];
    for (var k = 0; k < count; k++) {
      var at2 = V3((l - 2) * 1.35, (k - (count - 1) / 2) * 0.95, Math.sin(k * 2 + l) * 0.5);
      add(net, new THREE.SphereGeometry(0.27, 20, 14), paint(0.5 + l * 0.1), at2.x, at2.y, at2.z);
      list.push(at2);
    }
    return list;
  });
  var links = [];
  layers.slice(0, -1).forEach(function (layer, l) { layer.forEach(function (a) { layers[l + 1].forEach(function (b) { links.push(a, b); }); }); });
  net.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(links), pen(0.58, 0.35)));
  var signals = [], pulse = paint(0.13);
  for (var sg2 = 0; sg2 < 28; sg2++) {
    var dot = add(net, new THREE.SphereGeometry(0.09, 10, 8), pulse);
    dot.userData = { link: Math.floor(rnd() * links.length / 2) * 2, offset: rnd() };
    signals.push(dot);
  }

  // A rank-3 tensor as a block of cells.
  var tensor = group(7.4, 0.8, -2.5, 0.95);
  tensor.rotation.set(0.45, -0.6, 0);
  for (var ix = 0; ix < 4; ix++) for (var iy = 0; iy < 4; iy++) for (var iz = 0; iz < 4; iz++) {
    var lift = ix === 3 && iy === 3 ? 0.55 : 0;
    outline(add(tensor, new THREE.BoxGeometry(0.62, 0.62, 0.62), paint(0.52 + (ix + iy + iz) * 0.045),
      (ix - 1.5) * 0.82 + lift, (iy - 1.5) * 0.82 + lift, (iz - 1.5) * 0.82), 0.6);
  }

  // Mobius strip.
  var mob = new THREE.ParametricBufferGeometry(function (a, b, out) {
    var th = a * TAU, s = (b - 0.5) * 1.3, r = 2 + s * Math.cos(th / 2);
    out.set(r * Math.cos(th), s * Math.sin(th / 2), r * Math.sin(th));
  }, 120, 6);
  var strip = group(-6.5, 5.4, -6); strip.rotation.x = 0.7;
  outline(add(strip, mob, paint(0.86)), 0.86);

  // Torus knot, geodesic globe and saddle surfaces.
  var knot = group(6.8, 5.6, -6);
  add(knot, new THREE.TorusKnotGeometry(1.35, 0.36, 180, 20, 3, 4), paint(0.08));
  var globe = group(0, 7.6, -9);
  outline(add(globe, new THREE.IcosahedronGeometry(1.7, 1), paint(0.55)), 0.5);
  [0.3, 1.4, 2.4].forEach(function (tilt, n) {
    add(globe, new THREE.TorusGeometry(2.4 + n * 0.3, 0.05, 10, 120), paint(0.55 + n * 0.15)).rotation.x = tilt;
  });
  var saddle = group(-13, 5, -10); saddle.rotation.x = 0.5;
  surface(saddle, 5, 5, function (x, z) { return (x * x - z * z) * 0.22; }, 0.45, 0.85);
  var ripple = group(13, 5, -10); ripple.rotation.x = 0.5;
  surface(ripple, 6, 6, function (x, z) { var r = Math.hypot(x, z); return Math.cos(r * 2.4) * 1.1 / (1 + r * 0.5); }, 0.75, 0.1);

  // Double helices as pillars at both sides.
  [-13.5, 13.5].forEach(function (x, side) {
    var h = group(x, -1.5, -5); h.userData.turn = side ? -0.6 : 0.6;
    for (var k = 0; k < 34; k++) {
      var an = k * 0.42 + side, y = (k - 17) * 0.3, c = Math.cos(an) * 1.1, s2 = Math.sin(an) * 1.1;
      add(h, new THREE.SphereGeometry(0.2, 14, 10), paint(0.52), c, y, s2);
      add(h, new THREE.SphereGeometry(0.2, 14, 10), paint(0.83), -c, y, -s2);
      if (k % 2 === 0) line(h, [V3(c, y, s2), V3(-c, y, -s2)], pen(0.6, 0.7));
    }
  });

  // The five Platonic solids on pedestals.
  [[new THREE.TetrahedronGeometry(1), -10.5, 1], [new THREE.BoxGeometry(1.3, 1.3, 1.3), -7.8, -1.5], [new THREE.OctahedronGeometry(1), 7.8, -1.5],
   [new THREE.DodecahedronGeometry(0.95), 10.5, 1], [new THREE.IcosahedronGeometry(1), 0, -12]].forEach(function (cfg, n) {
    var g = group(cfg[1], -6.4, cfg[2]);
    add(g, new THREE.CylinderGeometry(0.75, 0.95, 1.6, 24), paint(0.62), 0, 0.8, 0);
    var solid = outline(add(g, cfg[0], paint(n * 0.19), 0, 2.7, 0), n * 0.19);
    solid.rotation.set(0.5, 0.7, 0.2); solid.userData.turn = 0.7;
  });

  // 3D bar chart.
  var bars = group(5.2, -6.2, 1.5, 0.8);
  for (var bx = 0; bx < 5; bx++) for (var bz = 0; bz < 4; bz++) {
    var tall = 0.4 + 2.4 * Math.abs(Math.sin(bx * 0.9 + bz * 0.7));
    outline(add(bars, new THREE.BoxGeometry(0.45, tall, 0.45), paint(0.45 + tall * 0.13), bx * 0.65, tall / 2, bz * 0.65), 0.6);
  }

  // Vector field of arrows.
  var field = group(-6, -5.8, 2, 0.8);
  for (var vx = -3; vx <= 3; vx++) for (var vz = -2; vz <= 2; vz++) {
    var dir = V3(-vz, 0.6, vx).normalize(), arrow = new THREE.Group();
    arrow.position.set(vx * 0.75, 0, vz * 0.75);
    arrow.quaternion.setFromUnitVectors(V3(0, 1, 0), dir);
    var hue = 0.5 + (Math.abs(vx) + Math.abs(vz)) * 0.07;
    add(arrow, new THREE.CylinderGeometry(0.035, 0.035, 0.45, 8), paint(hue), 0, 0.22, 0);
    add(arrow, new THREE.ConeGeometry(0.12, 0.25, 10), paint(hue), 0, 0.55, 0);
    field.add(arrow);
  }

  // Crystals far away, for depth.
  var gem = new THREE.OctahedronGeometry(0.35), gems = [0.5, 0.62, 0.75, 0.88, 0.1].map(paint);
  for (var cr = 0; cr < 90; cr++) {
    var far = add(scenery, gem, gems[cr % 5], (rnd() - 0.5) * 48, -4 + rnd() * 18, -12 - rnd() * 14);
    far.rotation.set(rnd() * 3, rnd() * 3, 0); far.scale.setScalar(0.5 + rnd());
  }

  // ---- AI models: a transformer, a convolutional network, diffusion and an AI chip ----
  var aiMoves = [], aiTags = [];
  function tag(g, text, y) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 96;
    var tex = new THREE.CanvasTexture(c);
    var sp2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp2.scale.set(4.2, 0.79, 1); sp2.position.y = y; sp2.renderOrder = 5; g.add(sp2);
    aiTags.push(function (dark) {
      var x = c.getContext('2d'); x.clearRect(0, 0, 512, 96);
      x.font = '600 50px Georgia, serif'; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 10;
      x.strokeStyle = dark ? '#0a111f' : '#f5f1e8'; x.strokeText(text, 256, 62, 496);
      x.fillStyle = dark ? '#ece6d6' : '#14203a'; x.fillText(text, 256, 62, 496);
      tex.needsUpdate = true;
    });
  }

  // Transformer: tokens, three encoder layers and the attention arcs between positions.
  var former = group(7.2, 0.2, 3.0, 0.85);
  former.rotation.y = -0.35;
  for (var tk = 0; tk < 5; tk++) outline(add(former, new THREE.BoxGeometry(0.55, 0.55, 0.55), paint(0.05 * tk + 0.1), (tk - 2) * 0.8, -1.7, 0), 0.6);
  var arcs = [];
  [-0.7, 0.55, 1.8].forEach(function (y, l) {
    var slab = outline(add(former, new THREE.BoxGeometry(4.3, 0.22, 1.5), paint(0.3 + l * 0.1), 0, y, 0), 0.5);
    slab.material.transparent = true; slab.material.opacity = 0.55;
    for (var h = 0; h < 5; h++) add(former, new THREE.SphereGeometry(0.17, 14, 10), paint(0.55), (h - 2) * 0.8, y + 0.25, 0);
    [[0, 2], [1, 4], [2, 3], [0, 4]].forEach(function (pair, n) {
      var a = V3((pair[0] - 2) * 0.8, y + 0.3, 0), b = V3((pair[1] - 2) * 0.8, y + 0.3, 0);
      var mid = a.clone().add(b).multiplyScalar(0.5); mid.y += 0.3 + (pair[1] - pair[0]) * 0.16;
      var curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      line(former, curve.getPoints(20), pen(0.13, 0.9));
      arcs.push({ curve: curve, dot: add(former, new THREE.SphereGeometry(0.08, 8, 6), paint(0.05)), off: (l * 4 + n) / 12 });
    });
  });
  tag(former, 'Transformer', 3.3);
  aiMoves.push(function (t) {
    arcs.forEach(function (arc) { arc.dot.position.copy(arc.curve.getPoint((t * 0.55 + arc.off) % 1)); });
    former.rotation.y = -0.35 + Math.sin(t * 0.35) * 0.35;
  });

  // Convolutional network: feature maps that get smaller and deeper, then the outputs.
  var cnn = group(6.4, -4.0, 4.2, 0.75);
  [[2.6, 0.12, -2.6], [2.0, 0.28, -1.3], [1.45, 0.45, -0.1], [1.0, 0.65, 1.0]].forEach(function (cfg, n) {
    outline(add(cnn, new THREE.BoxGeometry(cfg[1], cfg[0], cfg[0]), paint(0.35 + n * 0.12), cfg[2], 0, 0), 0.6);
  });
  var outputs = [];
  for (var op = 0; op < 5; op++) outputs.push(add(cnn, new THREE.SphereGeometry(0.17, 14, 10), paint(0.1), 2.2, (op - 2) * 0.45, 0));
  var kernel = outline(add(cnn, new THREE.BoxGeometry(0.2, 0.55, 0.55), paint(0.0), -2.6, 0, 1.3), 0.1);
  tag(cnn, 'Convolutional network', 2.4);
  aiMoves.push(function (t) {
    kernel.position.set(-2.55, Math.sin(t * 1.7) * 0.9, 0.6 + Math.sin(t * 0.7) * 0.6);
    outputs.forEach(function (o, n) { o.scale.setScalar(n === Math.floor(t) % 5 ? 1.7 : 1); });
  });

  // Diffusion: noise turning step by step into a shape.
  var diff = group(2.2, 5.0, 1.0, 0.85);
  var steps = [], form = new THREE.TorusKnotGeometry(0.62, 0.2, 100, 12).attributes.position;
  for (var df = 0; df < 5; df++) {
    var count = 650, target = [], noise = [], arr = new Float32Array(count * 3);
    for (var q = 0; q < count; q++) {
      var src = Math.floor(rnd() * form.count), dir3 = sphereDir(), far2 = 0.3 + rnd() * 0.85;
      target.push(form.getX(src), form.getY(src), form.getZ(src));
      noise.push(dir3[0] * far2, dir3[1] * far2, dir3[2] * far2);
    }
    var cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    var dm = new THREE.PointsMaterial({ size: 0.09 });
    swatch.push([dm, 0.1 + df * 0.05]);
    var cloud2 = new THREE.Points(cg, dm); cloud2.position.x = (df - 2) * 2.1; diff.add(cloud2);
    steps.push({ geo: cg, target: target, noise: noise, mix: df / 4 });
    if (df < 4) add(diff, new THREE.ConeGeometry(0.14, 0.4, 10), paint(0.13), (df - 1.5) * 2.1, 0, 0).rotation.z = -Math.PI / 2;
  }
  function denoise(t) {
    steps.forEach(function (st2, n) {
      var a = st2.geo.attributes.position, k = Math.min(1, Math.max(0, st2.mix + Math.sin(t * 0.8) * 0.12));
      for (var q2 = 0; q2 < a.array.length; q2++) a.array[q2] = st2.noise[q2] + (st2.target[q2] - st2.noise[q2]) * k;
      a.needsUpdate = true;
      diff.children.forEach(function (ch) { if (ch.isPoints) ch.rotation.y = t * 0.35; });
    });
  }
  denoise(0); aiMoves.push(denoise);
  tag(diff, 'Diffusion model', 1.7);

  // AI chip: a grid of cores that light up in waves.
  var chip = group(1.2, -3.7, 5.2, 0.7);
  chip.rotation.set(0.55, 0.4, 0);
  outline(add(chip, new THREE.BoxGeometry(3.6, 0.25, 3.6), paint(0.6)), 0.6);
  var cores = [];
  for (var cx2 = 0; cx2 < 4; cx2++) for (var cz = 0; cz < 4; cz++) {
    var core = outline(add(chip, new THREE.BoxGeometry(0.55, 0.3, 0.55), paint(0.13), (cx2 - 1.5) * 0.7, 0.28, (cz - 1.5) * 0.7), 0.1);
    cores.push({ mesh: core, wave: cx2 + cz });
  }
  for (var pin = 0; pin < 9; pin++) [-1, 1].forEach(function (side) {
    add(chip, new THREE.BoxGeometry(0.5, 0.08, 0.14), paint(0.1), side * 2.0, 0, (pin - 4) * 0.38);
    add(chip, new THREE.BoxGeometry(0.14, 0.08, 0.5), paint(0.1), (pin - 4) * 0.38, 0, side * 2.0);
  });
  tag(chip, 'AI chip', 1.8);
  aiMoves.push(function (t) { cores.forEach(function (c2) { c2.mesh.scale.y = 1 + Math.max(0, Math.sin(t * 3 - c2.wave * 0.9)) * 1.6; }); });

  tensor.position.set(-3.8, 3.4, -7);
  function paintTags() { aiTags.forEach(function (draw) { draw(document.documentElement.getAttribute('data-theme') !== 'light'); }); }
  paintTags();
  new MutationObserver(paintTags).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // The central cloud holds this page's shape, coloured by position.
  var shade = new THREE.Color(), shape = shapes[PAGE];
  for (var n = 0; n < P; n++) {
    var j = n * 3;
    shade.setHSL((0.52 + Math.hypot(shape[j], shape[j + 1], shape[j + 2]) * 0.055 + shape[j + 1] * 0.02 + 1) % 1, 0.95, 0.6);
    colors[j] = shade.r; colors[j + 1] = shade.g; colors[j + 2] = shade.b;
  }
  pos.set(shape);
  geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  // ---- light and dark mode (same "theme" setting as the main TensorX site) ----
  var root = document.documentElement, themeBtn = document.getElementById('theme');
  function applyTheme() {
    var dark = root.getAttribute('data-theme') !== 'light', bg = dark ? 0x0a111f : 0xf5f1e8;
    var tones = dark ? ['#c9a85c', '#3d5a8f', '#d9d2bf', '#8a6d32', '#6f87b8'] : ['#a07d34', '#1b2c52', '#c9b98f', '#79591a', '#4a5f8c'];
    function tone(h) { return tones[Math.round(h * 20) % tones.length]; }
    renderer.setClearColor(bg, 1); scene.fog.color.set(bg);
    swatch.forEach(function (s2) { s2[0].color.set(tone(s2[1])); });
    lineSwatch.forEach(function (s2) { s2[0].color.set(dark ? '#d4b46c' : '#6b5320'); });
    rings.forEach(function (r) { r.material.color.set(dark ? '#c9a85c' : '#a07d34'); });
    grid.material.vertexColors = false; grid.material.color.set(dark ? '#26314a' : '#d9d1bf'); grid.material.needsUpdate = true;
    stars.material.color.set(dark ? '#c9a85c' : '#a07d34');

    var low = new THREE.Color(dark ? '#16233f' : '#e8dcc0'), mid2 = new THREE.Color(dark ? '#3d5a8f' : '#b79b5c'),
      high = new THREE.Color(dark ? '#c9a85c' : '#1b2c52'), mix = new THREE.Color();
    function blend(k) { return k < 0.5 ? mix.copy(low).lerp(mid2, k * 2) : mix.copy(mid2).lerp(high, k * 2 - 1); }
    surfaces.forEach(function (sf) {
      var at4 = sf.geo.attributes.position, col = sf.geo.attributes.color;
      for (var q = 0; q < at4.count; q++) { var c4 = blend((at4.getY(q) - sf.lo) / (sf.hi - sf.lo || 1)); col.setXYZ(q, c4.r, c4.g, c4.b); }
      col.needsUpdate = true;
    });

    // The central cloud: gold at the heart, navy (or ivory) towards the edge.
    var inner = new THREE.Color(dark ? '#d4b46c' : '#a07d34'), outer = new THREE.Color(dark ? '#ece6d6' : '#14203a');
    var shape2 = shapes[PAGE];
    for (var n2 = 0; n2 < P; n2++) {
      var j2 = n2 * 3, k2 = Math.min(1, Math.hypot(shape2[j2], shape2[j2 + 1], shape2[j2 + 2]) / 6.5);
      mix.copy(inner).lerp(outer, k2); colors[j2] = mix.r; colors[j2 + 1] = mix.g; colors[j2 + 2] = mix.b;
    }
    geo.attributes.color.needsUpdate = true;
    pts.material.blending = THREE.NormalBlending; pts.material.color.setScalar(1); pts.material.needsUpdate = true;
    if (themeBtn) { var label = 'Switch to ' + (dark ? 'light' : 'dark') + ' mode'; themeBtn.setAttribute('aria-label', label); themeBtn.title = label; }
  }
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    applyTheme();
  });
  applyTheme();

  // Gentle movement, which visitors can pause.
  var movers = [];
  scenery.traverse(function (o) { if (o.userData.turn) movers.push(o); });
  var floating = [tensor, strip, knot, globe, saddle, ripple, net];
  floating.forEach(function (g) { g.userData.home = g.position.y; });
  var clock = 0, paused = false, btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'pause'; btn.textContent = 'Pause animation';
  btn.addEventListener('click', function () { paused = !paused; btn.textContent = paused ? 'Play animation' : 'Pause animation'; });
  if (!reduced()) document.body.appendChild(btn);

  function move(dt) {
    clock += dt;
    world.rotation.y += dt * 0.18;
    stars.rotation.y += dt * 0.01;
    rings.forEach(function (r) { r.rotation.y += dt * r.userData.spin * 3; });
    movers.forEach(function (o) { o.rotation.y += dt * o.userData.turn; });
    floating.forEach(function (g, n) { g.position.y = g.userData.home + Math.sin(clock * 0.9 + n * 1.7) * 0.35; });
    tensor.rotation.y += dt * 0.3;
    knot.rotation.y += dt * 0.5; knot.rotation.x += dt * 0.2;
    globe.rotation.y += dt * 0.25;
    strip.rotation.y += dt * 0.35;
    saddle.rotation.y += dt * 0.3; ripple.rotation.y -= dt * 0.3;
    signals.forEach(function (d) {
      d.position.copy(links[d.userData.link]).lerp(links[d.userData.link + 1], (clock * 0.7 + d.userData.offset) % 1);
    });
    var at3 = (clock * 6) % (trail.length - 1), k = Math.floor(at3);
    rider.position.copy(trail[k]).lerp(trail[k + 1], at3 - k); rider.position.y += 0.3;
    aiMoves.forEach(function (f) { f(clock, dt); });
  }
  var camPos = new THREE.Vector3().fromArray(SC[PAGE].pos).multiplyScalar(camScale), last = performance.now();
  var up = new THREE.Vector3(0, 1, 0), want = new THREE.Vector3();
  hudText.textContent = '0' + (PAGE + 1) + ' / 05 \u00b7 ' + SC[PAGE].name;
  function frame(now) {
    var dt = Math.max(0, Math.min((now - last) / 1000, 0.05)); last = now;
    var still = reduced();
    if (!still && !paused) move(dt);
    scenery.scale.setScalar(0.74);
    // Wide screens show the cloud right of centre, so bring the set back towards the left.
    scenery.position.set(camScale > 1 ? 0 : -3, 0, 0).applyAxisAngle(up, scenery.rotation.y);
    var mx = still ? 0 : mouse.x, my = still ? 0 : mouse.y;
    want.fromArray(SC[PAGE].pos).multiplyScalar(camScale).applyAxisAngle(up, Math.sin(window.scrollY * 0.0012) * 0.3 + mx * 0.3);
    want.y -= my * 2;
    camPos.lerp(want, still ? 1 : 1 - Math.pow(0.02, dt));
    camera.position.copy(camPos); camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
