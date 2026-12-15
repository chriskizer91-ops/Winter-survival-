/* =====================================================================
   HERDFALL · 11 · THE 3D VALLEY: BUILDING THE SCENE
   Terrain, ice, the forest (Till the Thaw's trees), the outpost seen
   from outside, weather, and the models: elk, people, dogs, wolves,
   mammoths and the short-faced bear. Gameplay lives in 12_wild.js.
   ===================================================================== */

/* The sky shader from Till the Thaw asks ValleyLight for the hour. */
var ValleyLight = (() => {
  const day = { dawn: 0, dusk: 0, light: 1, cloud: 0, moon: 0, hour: .5, elevation: .5, turn: 0, arc: null, minute: -1 };
  function read() {
    if (!day.arc) day.arc = new THREE.Vector3(1, .35, 0);
    const m = G ? G.min : 600, time = clamp((m - 400) / 680);
    day.dawn = 1 - smooth(380, 560, m); day.dusk = smooth(990, 1110, m) * (1 - smooth(1140, 1230, m));
    day.moon = smooth(1130, 1220, m); day.light = 1 - smooth(1090, 1190, m);
    const w = G && G.weather; day.cloud = w ? (w.storm ? 1 : w.snow ? .32 : 0) : 0;
    day.turn = 1.09 - 2.27 * time; day.elevation = Math.max(.12, .38 + .36 * Math.sin(time * Math.PI) - smooth(1080, 1180, m) * .45);
    day.arc.set(Math.sin(day.turn), day.elevation, -Math.cos(day.turn)).normalize();
    day.minute = m; day.hour = time;
    return day;
  }
  return { read };
})();

const World3D = (() => {
  let T, renderer = null, scene, camera, hemi, sun, sky, forest, terrain, ice, palisade, ribbons, cacheMesh, herdImp, smoke, snow, fireMesh, fireLight, tracks;
  let ready = false, high = true;
  const rigs = { bull: [], cow: [], calf: [], giant: [] }, people = {}, dogs = [], wolves = [];
  let sled = null, mammoths = [], bear = null;
  const c3 = $('c3');

  /* ---------- small geometry kit ---------- */
  function merge(parts) { // [{geo, m: Matrix4, c: color}] → one non-indexed geometry with vertex colours
    const P = [], N = [], C = [];
    for (const { geo, m, c } of parts) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m);
      const p = g.attributes.position.array, n = g.attributes.normal.array, col = new T.Color(c);
      for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(col.r, col.g, col.b) }
    }
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); out.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    return out;
  }
  const M4 = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
  const SPH = () => new T.SphereGeometry(1, 10, 7), CYL = (a = 1, b = 1) => new T.CylinderGeometry(a, b, 1, 7);
  function canvasTex(w, h, f, repeat) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat, repeat) } return t }
  const softDot = canvasTex => canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64) });

  /* ---------- Terrain ---------- */
  function makeTerrain() {
    const B = Valley.BOUNDS, w = B.x1 - B.x0 + 40, d = B.z1 - B.z0 + 40, seg = high ? 200 : 150;
    const geo = new T.PlaneGeometry(w, d, seg, seg); geo.rotateX(-Math.PI / 2);
    geo.translate((B.x0 + B.x1) / 2, 0, (B.z0 + B.z1) / 2);
    const p = geo.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = Valley.height(x, z); p.setY(i, h);
      let r = .95, g = .97, b = 1;
      const n = fbm(x / 25, z / 25, 2);
      if (x > 100) { const k = .1 + .08 * n; r -= k * .2; g -= k * .35; b -= k * .8 }             // grass shows through on the plain
      if (h > 4) { r -= .04; g -= .03 }
      const shade = .93 + .07 * n; col.push(r * shade, g * shade, b * shade);
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const grain = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const r = rng(77); for (let i = 0; i < 2600; i++) { g.fillStyle = r() < .5 ? 'rgba(200,215,235,.55)' : 'rgba(255,255,255,1)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1) } }, 90);
    const mat = new T.MeshLambertMaterial({ vertexColors: true, map: grain });
    const m = new T.Mesh(geo, mat); m.name = 'terrain'; return m;
  }
  /* Plain grass tufts poking through the snow: one instanced mesh. */
  function makeGrass() {
    const tex = canvasTex(64, 64, (g) => { const r = rng(9); for (let i = 0; i < 26; i++) { const x = 8 + r() * 48; g.strokeStyle = r() < .5 ? '#b39b62' : '#8f7a4a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + (r() - .5) * 10, 40, x + (r() - .5) * 18, 10 + r() * 30); g.stroke() } });
    const geo = new T.PlaneGeometry(1.1, .8); geo.translate(0, .4, 0);
    const g2 = geo.clone().rotateY(Math.PI / 2), both = merge([{ geo, m: new T.Matrix4(), c: 0xffffff }, { geo: g2, m: new T.Matrix4(), c: 0xffffff }]);
    const mat = new T.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: .4, side: T.DoubleSide });
    const n = high ? 3500 : 1800, mesh = new T.InstancedMesh(both, mat, n), r = rng(31), m = new T.Matrix4();
    let k = 0;
    while (k < n) {
      const x = 100 + r() * 410, z = -500 + r() * 740;
      if (Valley.waterAt(x, z) || Math.abs(Valley.riverOff(x, z)) < 1.4) continue;
      m.compose(new T.Vector3(x, Valley.height(x, z) - .05, z), new T.Quaternion().setFromEuler(new T.Euler(0, r() * 6, 0)), new T.Vector3(1, .6 + r() * .8, 1));
      mesh.setMatrixAt(k++, m);
    }
    return mesh;
  }

  /* ---------- Ice: one sheet, coloured by thickness ---------- */
  function makeIce() {
    const B = Valley.BOUNDS, seg = high ? 220 : 170;
    const geo = new T.PlaneGeometry(B.x1 - B.x0 + 40, B.z1 - B.z0 + 40, seg, seg); geo.rotateX(-Math.PI / 2); geo.translate((B.x0 + B.x1) / 2, Valley.ICE_Y, (B.z0 + B.z1) / 2);
    geo.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3));
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .05 });
    const m = new T.Mesh(geo, mat); m.name = 'ice'; return m;
  }
  const ICECOL = { thick: new THREE.Color(0xe6f0fa), mid: new THREE.Color(0xa9c8e6), thin: new THREE.Color(0x6d8db3), bad: new THREE.Color(0x3a5576), water: new THREE.Color(0x15222f), plain: new THREE.Color(0xdbe7f3) };
  function colourIce(siv) {
    const p = ice.geometry.attributes.position, c = ice.geometry.attributes.color, tmp = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), cm = Valley.ice(x, z);
      if (cm === null) { c.setXYZ(i, .9, .93, .97); continue }
      if (cm < 1) tmp.copy(ICECOL.water);
      else if (siv) tmp.copy(cm < 5 ? ICECOL.bad : cm < 10 ? ICECOL.thin.clone().lerp(ICECOL.bad, (10 - cm) / 5) : cm < 22 ? ICECOL.mid.clone().lerp(ICECOL.thin, (22 - cm) / 12) : ICECOL.thick.clone().lerp(ICECOL.mid, clamp((34 - cm) / 12)));
      else tmp.copy(ICECOL.plain).lerp(ICECOL.thin, cm < 3 ? .5 : 0);
      const n = .96 + .04 * noise2(x / 3, z / 3); c.setXYZ(i, tmp.r * n, tmp.g * n, tmp.b * n);
    }
    c.needsUpdate = true;
  }

  /* ---------- The outpost seen from outside ---------- */
  function makePalisade() {
    const post = merge([{ geo: CYL(.2, .22), m: M4(0, 1.6, 0, 1, 3.2, 1), c: 0x7d5236 }, { geo: new T.ConeGeometry(.22, .5, 7), m: M4(0, 3.45, 0), c: 0x5e3c26 }, { geo: SPH(), m: M4(0, 3.25, 0, .21, .06, .21), c: 0xf4f8ff }]);
    const mat = new T.MeshLambertMaterial({ vertexColors: true });
    const list = [];
    const hx = Valley.HALF_X, hz = Valley.HALF_Z;
    for (let x = -hx; x <= hx; x += .48) { list.push([x, -hz]); if (Math.abs(x) > 1.6) list.push([x, hz]) }
    for (let z = -hz + .48; z < hz; z += .48) { list.push([-hx, z]); list.push([hx, z]) }
    const mesh = new T.InstancedMesh(post, mat, list.length); mesh.userData.list = list;
    const g = new T.Group(); g.add(mesh);
    // gate posts and beam, watch platforms, roofs over the wall, the radio mast
    const wood = new T.MeshLambertMaterial({ color: 0x6b4430 }), roof = new T.MeshLambertMaterial({ color: 0xf2f6fc }), dark = new T.MeshLambertMaterial({ color: 0x4a3328 });
    for (const sx of [-1.7, 1.7]) { const p = new T.Mesh(CYL(.26, .28), wood); p.scale.set(1, 4.4, 1); p.position.set(sx, 2.2, hz); g.add(p) }
    const beam = new T.Mesh(new T.BoxGeometry(4, .35, .35), wood); beam.position.set(0, 4.2, hz); g.add(beam);
    for (const [px, pz] of [[-hx + 1, -hz + 1], [hx - 1, -hz + 1], [-hx + 1, hz - 1], [hx - 1, hz - 1]]) {
      const box = new T.Mesh(new T.BoxGeometry(2.6, .9, 2.6), wood); box.position.set(px, 4.6, pz); g.add(box);
      const r = new T.Mesh(new T.ConeGeometry(2.2, 1.2, 4), roof); r.rotation.y = Math.PI / 4; r.position.set(px, 6.2, pz); g.add(r);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = new T.Mesh(CYL(.1, .1), dark); l.scale.set(1, 5.6, 1); l.position.set(px + a * 1.1, 2.8, pz + b * 1.1); g.add(l) }
    }
    const bunk = new T.Mesh(new T.BoxGeometry(13, 3.4, 7), wood); bunk.position.set(0, 1.7, -8); g.add(bunk);
    const br = new T.Mesh(new T.CylinderGeometry(.1, 5.2, 2.4, 4, 1), roof); br.scale.set(1.75, 1, 1); br.rotation.y = Math.PI / 4; br.position.set(0, 4.5, -8); g.add(br);
    const smk = new T.Mesh(new T.BoxGeometry(4, 3, 4), wood); smk.position.set(-12, 1.5, -11); g.add(smk);
    const sr = new T.Mesh(new T.ConeGeometry(3.4, 1.5, 4), roof); sr.rotation.y = Math.PI / 4; sr.position.set(-12, 3.7, -11); g.add(sr);
    const mast = new T.Mesh(CYL(.06, .08), dark); mast.scale.set(1, 12, 1); mast.position.set(16, 6, -3); g.add(mast);
    g.userData.smokeAt = new T.Vector3(-12, 4.4, -11);
    return g;
  }
  function updatePalisade() {
    const mesh = palisade.children[0], list = mesh.userData.list, m = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), s = new T.Vector3();
    list.forEach(([x, z], i) => {
      const [tx, ty] = Valley.worldToTile(x, z), seg = G.wall && Fort.segAt(Math.round(tx), Math.round(ty));
      const hp = seg ? seg.hp : 100, k = hp <= 0 ? 0.001 : hp < 35 ? .55 : 1;
      q.setFromEuler(new T.Euler((hp < 60 ? .08 : 0) * Math.sin(i), i * 1.7, 0));
      m.compose(v.set(x, Valley.groundY(x, z) - .2, z), q, s.set(1, k * (.92 + .16 * hash2(i, 3)), 1)); mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  /* ---------- Models made here: elk stand-in, mammoth, bear ---------- */
  function elkStandIn() {
    const body = 0x8a6a48, dark = 0x523826, leg = 0x3f2c20, rump = 0xd9c6a2;
    return merge([
      { geo: SPH(), m: M4(0, 1.32, 0, 1.0, .52, .42), c: body }, { geo: SPH(), m: M4(-.92, 1.38, 0, .3, .34, .3), c: rump },
      { geo: CYL(.17, .22), m: M4(.86, 1.7, 0, 1, .8, 1, 0, 0, -.8), c: dark }, { geo: SPH(), m: M4(1.22, 1.98, 0, .34, .17, .15), c: dark },
      ...[[.55, .2], [.55, -.2], [-.6, .2], [-.6, -.2]].map(([x, z]) => ({ geo: CYL(.06, .05), m: M4(x, .5, z, 1, 1.05, 1), c: leg }))
    ]);
  }
  function makeBeast(kind) {
    const g = new T.Group(), legs = [];
    const fur = new T.MeshLambertMaterial({ color: kind === 'mammoth' ? 0x6b4a30 : 0x5d3d28 }), darkMat = new T.MeshLambertMaterial({ color: kind === 'mammoth' ? 0x4c321f : 0x3d2819 });
    const add = (geo, mat, x, y, z, sx, sy, sz, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.z = rz; g.add(m); return m };
    if (kind === 'mammoth') {
      add(SPH(), fur, 0, 2.7, 0, 2.3, 1.85, 1.5); add(SPH(), fur, 2.1, 3.3, 0, 1.1, 1.15, 1); add(SPH(), fur, 1.9, 4.1, 0, .7, .55, .6);
      add(new T.ConeGeometry(1, 1, 10, 1, true), darkMat, 0, 1.25, 0, 2.3, 1.4, 1.6);
      add(CYL(.28, .12), darkMat, 2.95, 1.9, 0, 1, 2.6, 1, .15);
      const tusk = new T.MeshLambertMaterial({ color: 0xf1e6cf });
      for (const s of [-1, 1]) { const t = new T.Mesh(new T.TorusGeometry(1.1, .1, 6, 12, 2.2), tusk); t.position.set(2.85, 2.2, s * .45); t.rotation.set(0, 0, -1.2); g.add(t) }
      for (const [x, z] of [[1.3, .8], [1.3, -.8], [-1.3, .8], [-1.3, -.8]]) { const p = new T.Group(); p.position.set(x, 2, z); const l = new T.Mesh(CYL(.45, .38), darkMat); l.scale.set(1, 2.1, 1); l.position.y = -1.05; p.add(l); g.add(p); legs.push(p) }
    } else {
      add(SPH(), fur, 0, 1.35, 0, 1.25, .72, .6); add(SPH(), fur, .9, 1.7, 0, .55, .5, .45);
      add(SPH(), fur, 1.45, 1.6, 0, .38, .33, .31); add(SPH(), darkMat, 1.78, 1.52, 0, .2, .15, .15);
      for (const s of [-1, 1]) add(SPH(), darkMat, 1.4, 1.92, s * .2, .09, .1, .06);
      for (const [x, z] of [[.75, .35], [.75, -.35], [-.75, .35], [-.75, -.35]]) { const p = new T.Group(); p.position.set(x, 1.15, z); const l = new T.Mesh(CYL(.17, .14), darkMat); l.scale.set(1, 1.15, 1); l.position.y = -.58; p.add(l); g.add(p); legs.push(p) }
    }
    g.userData.update = (t, moving) => { legs.forEach((l, i) => l.rotation.z = moving ? Math.sin(t * (kind === 'mammoth' ? 2.4 : 5) + (i % 2 ? 0 : Math.PI) + (i > 1 ? Math.PI / 2 : 0)) * .35 : 0) };
    return g;
  }

  /* ---------- Build everything ---------- */
  function init(isHigh) {
    if (ready) return;
    T = THREE; high = isHigh;
    renderer = new T.WebGLRenderer({ canvas: c3, antialias: high, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, high ? 1.5 : 1));
    renderer.outputColorSpace = T.SRGBColorSpace;
    scene = new T.Scene(); scene.fog = new T.FogExp2(0xcddceb, .0075);
    camera = new T.PerspectiveCamera(66, 1, .08, 1500); camera.rotation.order = 'YXZ';
    hemi = new T.HemisphereLight(0xe6efff, 0xa2a7b0, 1.75); sun = new T.DirectionalLight(0xffe1b5, 2.3); scene.add(hemi, sun, sun.target);
    sky = makeSky3(!high); scene.add(sky);
    terrain = makeTerrain(); scene.add(terrain);
    scene.add(makeGrass());
    ice = makeIce(); scene.add(ice);
    const list = Valley.trees();
    forest = makeForest3(list, !high); scene.add(forest);
    palisade = makePalisade(); scene.add(palisade);
    // red ribbons on trees known to be standing dead
    ribbons = new T.InstancedMesh(new T.BoxGeometry(.5, .14, .5), new T.MeshBasicMaterial({ color: 0xe4402c }), 400); ribbons.count = 0; scene.add(ribbons);
    // caches: a pole with a flag over a mound
    cacheMesh = new T.InstancedMesh(merge([{ geo: SPH(), m: M4(0, 0, 0, .9, .45, .9), c: 0x8b6a4a }, { geo: CYL(.04, .04), m: M4(0, 1.2, 0, 1, 2.4, 1), c: 0x4a3328 }, { geo: new T.BoxGeometry(.5, .3, .02), m: M4(.25, 2.2, 0), c: 0xe4402c }]), new T.MeshLambertMaterial({ vertexColors: true }), 40); cacheMesh.count = 0; scene.add(cacheMesh);
    herdImp = new T.InstancedMesh(elkStandIn(), new T.MeshLambertMaterial({ vertexColors: true }), 64); herdImp.count = 0; scene.add(herdImp);
    tracks = new T.InstancedMesh(new T.CircleGeometry(.13, 6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x8796ad, transparent: true, opacity: .55, depthWrite: false }), 1400); tracks.count = 0; scene.add(tracks);
    // full elk rigs, kept in a small pool
    for (const [k, n] of [['bull', 2], ['cow', 6], ['calf', 2], ['giant', 1]]) for (let i = 0; i < n; i++) { const r = makeStag3(k === 'giant' ? 'bull' : k); if (k === 'giant') r.scale.setScalar(1.35); r.visible = false; scene.add(r); rigs[k].push(r) }
    for (let i = 0; i < 3; i++) { const w = makeHound3('wolf'); w.scale.setScalar(1.25); w.visible = false; scene.add(w); wolves.push(w) }
    for (let i = 0; i < 4; i++) { const m = makeBeast('mammoth'); m.visible = false; scene.add(m); mammoths.push(m) }
    bear = makeBeast('bear'); bear.visible = false; scene.add(bear);
    // a fire you can build, its light, smoke and falling snow
    fireLight = new T.PointLight(0xff9a50, 0, 14, 1.6); scene.add(fireLight);
    fireMesh = new T.Group();
    const logs = new T.MeshLambertMaterial({ color: 0x5a3a26 });
    for (let i = 0; i < 4; i++) { const l = new T.Mesh(CYL(.06, .06), logs); l.scale.set(1, .9, 1); l.rotation.set(Math.PI / 2 - .5, i * Math.PI / 2, 0); l.position.y = .2; fireMesh.add(l) }
    const flame = new T.Sprite(new T.SpriteMaterial({ map: softDot(canvasTex), color: 0xffa040, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); flame.scale.set(1, 1.4, 1); flame.position.y = .55; fireMesh.add(flame); fireMesh.userData.flame = flame;
    fireMesh.visible = false; scene.add(fireMesh);
    const dot = softDot(canvasTex);
    smoke = []; for (let i = 0; i < 8; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: dot, color: 0xb8c2cf, transparent: true, opacity: .4, depthWrite: false })); scene.add(s); smoke.push(s) }
    const sg = new T.BufferGeometry(), sp = new Float32Array(900 * 3); for (let i = 0; i < sp.length; i++) sp[i] = (Math.random() - .5) * 60;
    sg.setAttribute('position', new T.BufferAttribute(sp, 3));
    snow = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: .09, transparent: true, opacity: .85, depthWrite: false })); snow.frustumCulled = false; scene.add(snow);
    resize();
    ready = true;
  }
  function resize() { if (!renderer) return; renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix() }

  /* People and dogs are made when a party leaves (each takes a moment to sew). */
  function person(id) { if (!people[id]) { const p = makeKeeper3(PERSON[id].coat); p.visible = false; scene.add(p); people[id] = p } return people[id] }
  function team() { if (!dogs.length) { for (const k of ['birch', 'honey']) { const d = makeHound3(k); d.visible = false; scene.add(d); dogs.push(d) } sled = makeFreight3(); sled.visible = false; scene.add(sled) } return { dogs, sled } }

  /* ---------- Light and weather follow the clock ---------- */
  const C = h => new T.Color(h);
  function light(t, x, z) {
    const d = ValleyLight.read(), rose = (d.dusk + d.dawn * .82) * (1 - d.cloud), slate = 1 - .74 * d.moon;
    hemi.color.set(0xbfd9ff).lerp(C(0x92b6f6), rose).lerp(C(0xb4cee6), d.cloud).lerp(C(0x83aeec), d.moon);
    hemi.groundColor.set(0xa5bcd3).lerp(C(0xc4b1bb), rose).lerp(C(0x637ba9), d.moon);
    hemi.intensity = (1.57 + d.cloud * .49 - .14 * rose) * slate;
    sun.color.set(0xffe9c7).lerp(C(0xffbc80), d.dawn).lerp(C(0xffa377), d.dusk).lerp(C(0xe3e9ff), d.cloud).lerp(C(0xaccffb), d.moon);
    sun.intensity = (2.3 + 1.8 * rose) * d.light * (1 - d.cloud * .84) + d.moon * .45;
    scene.fog.color.set(0xc8dfec).lerp(C(0xf5beae), d.dawn * .78).lerp(C(0xefafae), d.dusk * .84).lerp(C(0xb5cedf), d.cloud).lerp(C(0x344e76), d.moon);
    scene.fog.density = .0068 + .005 * rose + .006 * d.moon + .01 * d.cloud;
    sun.position.set(x + d.arc.x * 60, d.arc.y * 60, z + d.arc.z * 60); sun.target.position.set(x, 0, z);
    sky.userData.update(camera, t, d.moon, G.weather.storm, seasonOf(G.day).id === 'soft');
  }
  function weather(t, dt) {
    const w = G.weather, wind = Weather.wind();
    snow.visible = !!(w.snow || w.storm);
    if (snow.visible) {
      snow.position.set(camera.position.x, camera.position.y, camera.position.z);
      const p = snow.geometry.attributes.position.array, wx = Math.sin(wind.dir) * wind.speed / 10, wz = -Math.cos(wind.dir) * wind.speed / 10;
      for (let i = 0; i < p.length; i += 3) {
        p[i + 1] -= dt * 1.3; p[i] += dt * wx; p[i + 2] += dt * wz;
        if (p[i + 1] < -6) p[i + 1] += 26; if (p[i] > 30) p[i] -= 60; if (p[i] < -30) p[i] += 60; if (p[i + 2] > 30) p[i + 2] -= 60; if (p[i + 2] < -30) p[i + 2] += 60;
      }
      snow.geometry.attributes.position.needsUpdate = true;
    }
    const at = palisade.userData.smokeAt;
    smoke.forEach((s, i) => { const k = (t * .08 + i / smoke.length) % 1; s.position.set(at.x + Math.sin(wind.dir) * k * 14, at.y + k * 16, at.z - Math.cos(wind.dir) * k * 14); s.scale.setScalar(1.2 + k * 6); s.material.opacity = .45 * (1 - k) * (sum(G.s.racks) > 0 ? 1 : .4) });
  }

  return {
    init, resize, person, team, light, weather, colourIce, updatePalisade,
    get ready() { return ready }, get high() { return high }, get renderer() { return renderer }, get scene() { return scene }, get camera() { return camera }, get forest() { return forest },
    get ribbons() { return ribbons }, get cacheMesh() { return cacheMesh }, get herdImp() { return herdImp }, get tracks() { return tracks }, get fire() { return fireMesh }, get fireLight() { return fireLight },
    rigs, wolves, mammoths, get bear() { return bear }, people, get canvas() { return c3 }, merge, M4
  };
})();
