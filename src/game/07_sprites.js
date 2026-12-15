/* =====================================================================
   HERDFALL · 07 · PIXEL SPRITES
   The villager sprite from Till the Thaw, recoloured per person, plus
   new pixel art in the same palette: predators, mammoths and the
   outpost's buildings. Everything is painted once and cached.
   ===================================================================== */
const Sprites = (() => {
  const C = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g] };
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const key3 = (r, g, b) => (r << 16) | (g << 8) | b;
  const shade = (rgb, k) => rgb.map(v => Math.max(0, Math.min(255, Math.round(v * k))));

  /* ---------- People: one recolour map per person ---------- */
  const COAT = ['#8f4626', '#ba6025', '#e58822', '#ffb62f', '#ffdb5d', '#ffed95'], COATK = [.42, .6, .8, 1, 1.15, 1.3];
  const HAT = ['#6c2736', '#a12932', '#d83a30', '#ff6737', '#ff9960'], HATK = [.45, .66, .86, 1.05, 1.25];
  const SKINSRC = ['#ffd49f', '#ffb47b', '#ec9063'];
  const maps = {};
  function mapFor(id) {
    if (maps[id]) return maps[id];
    const p = PERSON[id], m = new Map();
    COAT.forEach((h, i) => m.set(key3(...hex(h)), shade(p.coat, COATK[i])));
    HAT.forEach((h, i) => m.set(key3(...hex(h)), shade(p.hat, HATK[i])));
    SKINSRC.forEach((h, i) => m.set(key3(...hex(h)), hex(SKIN[p.skin][i])));
    return maps[id] = m;
  }
  const people = new Map();
  /* Draw person id at feet (x,y). dir: down/up/left/right. act: false, 'work', 'carry', 'hunt', 'axe'. */
  function person(ctx, id, x, y, t, dir = 'down', walk = false, act = false) {
    const frame = walk ? Math.floor(t * 11) % 8 : act === 'work' ? Math.floor(t * 9) % 6 : act === 'axe' ? Math.floor(t * 25) % 15 : (t % 4.3 < .13 ? 9 : t % 3.5 > 2.1 ? 8 : 0);
    const k = id + dir + frame + (walk ? 'w' : '') + act;
    let img = people.get(k);
    if (!img) {
      const [c, g] = C(88, 60);
      const tt = walk ? (frame + .5) / 11 : act === 'work' ? (frame + .5) / 9 : act === 'axe' ? (frame + .5) / 25 : frame === 9 ? .05 : frame === 8 ? 2.5 : .5;
      drawKeeper(g, 44, 52, tt, dir, walk, act);
      const d = g.getImageData(0, 0, 88, 60), a = d.data, m = mapFor(id);
      for (let i = 0; i < a.length; i += 4) {
        if (a[i + 3] < 250) continue;
        const r = m.get(key3(a[i], a[i + 1], a[i + 2]));
        if (r) { a[i] = r[0]; a[i + 1] = r[1]; a[i + 2] = r[2] }
      }
      g.putImageData(d, 0, 0);
      img = c; people.set(k, img);
    }
    ctx.drawImage(img, Math.round(x) - 44, Math.round(y) - 52);
  }
  const portraits = {};
  function portrait(id) {
    if (portraits[id]) return portraits[id];
    const [c, g] = C(32, 32);
    g.fillStyle = '#2f4760'; g.fillRect(0, 0, 32, 32);
    g.save(); g.translate(0, 0); person(g, id, 16, 41, 0, 'down'); g.restore();
    return portraits[id] = c.toDataURL();
  }

  /* ---------- Wolves: the husky sprite in wild colours ---------- */
  const wolfMap = new Map([['#ad1c1b', '#6d6a63'], ['#f34427', '#8a867c'], ['#690c14', '#4e4b45']].map(([a, b]) => [key3(...hex(a)), hex(b)]));
  const wolves = new Map();
  function wolf(ctx, x, y, t, dir, moving, scale = 1) {
    const f = moving ? Math.floor(t * 10) % 6 : 0, k = dir + f + (moving ? 'm' : '');
    let img = wolves.get(k);
    if (!img) {
      const [c, g] = C(64, 40); g.translate(32, 34);
      Pets.draw(g, 'birch', moving ? f / 10 + .05 : 1, dir, moving);
      const d = g.getImageData(0, 0, 64, 40), a = d.data;
      for (let i = 0; i < a.length; i += 4) {
        if (a[i + 3] < 200) continue;
        const r = wolfMap.get(key3(a[i], a[i + 1], a[i + 2]));
        if (r) { a[i] = r[0]; a[i + 1] = r[1]; a[i + 2] = r[2] }
        else { // warm the grey husky toward a timber wolf
          const l = (a[i] + a[i + 1] + a[i + 2]) / 3; a[i] = Math.min(255, l * 1.05 + 6); a[i + 1] = Math.min(255, l * .98 + 2); a[i + 2] = l * .86;
        }
      }
      g.putImageData(d, 0, 0); img = c; wolves.set(k, img);
    }
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (scale !== 1) ctx.scale(scale, scale); ctx.drawImage(img, -32, -34); ctx.restore();
  }

  /* ---------- New pixel beasts: drawn in rows so edges stay crisp ---------- */
  function ell(g, cx, cy, rx, ry, col) {
    g.fillStyle = col;
    for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)))); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1) }
  }
  function outlined(g, parts, ink) { // parts: [cx,cy,rx,ry,col]
    for (const p of parts) ell(g, p[0], p[1], p[2] + 1, p[3] + 1, ink);
    for (const p of parts) ell(g, p[0], p[1], p[2], p[3], p[4]);
  }
  const beasts = new Map();
  function beast(kind, frame) {
    const k = kind + frame; if (beasts.has(k)) return beasts.get(k);
    let c, g; const ink = '#231c26';
    const leg = (x, y, h, col, w = 3) => { g.fillStyle = ink; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = col; g.fillRect(x, y, w, h) };
    const s = [0, 2, 0, -2][frame];
    if (kind === 'bear') {           // short-faced bear: long legs, short face, facing right
      [c, g] = C(72, 52); const B = '#6b4630', D = '#4a2e20', L = '#8c6142';
      leg(18 + s, 30, 18, D, 5); leg(28 - s, 30, 18, D, 5); leg(44 - s, 30, 18, D, 5); leg(54 + s, 30, 18, D, 5);
      outlined(g, [[36, 26, 22, 12, B], [56, 20, 9, 8, B], [63, 22, 5, 4, L], [53, 12, 3, 3, B]], ink);
      ell(g, 32, 20, 16, 5, L); g.fillStyle = '#120c10'; g.fillRect(58, 18, 2, 2); g.fillRect(67, 21, 2, 2);
      ell(g, 36, 34, 18, 3, D);
    } else if (kind === 'mammoth') {  // woolly mammoth facing right
      [c, g] = C(110, 90); const B = '#7a5236', D = '#553722', L = '#9c6c48', T = '#f1e6cf';
      leg(28 + s, 50, 30, D, 9); leg(42 - s, 50, 30, D, 9); leg(66 - s, 50, 30, D, 9); leg(80 + s, 50, 30, D, 9);
      outlined(g, [[52, 42, 34, 24, B], [86, 30, 15, 17, B], [84, 16, 9, 7, B], [98, 46, 5, 12, B], [101, 60, 3, 7, B]], ink);
      ell(g, 46, 30, 24, 8, L); ell(g, 52, 60, 30, 5, D);
      for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? D : L; g.fillRect(22 + i * 2.4, 62 + (i % 3), 1, 6 + (i % 4)) }
      g.strokeStyle = T; g.lineWidth = 3; g.beginPath(); g.moveTo(92, 44); g.quadraticCurveTo(106, 62, 92, 66); g.stroke();
      g.fillStyle = '#120c10'; g.fillRect(90, 27, 2, 2);
    } else if (kind === 'saber') {    // sabertooth: tan, bob tail, two fangs
      [c, g] = C(66, 44); const B = '#c49255', D = '#8f6435', L = '#e2bd86';
      leg(16 + s, 26, 13, D, 4); leg(24 - s, 26, 13, D, 4); leg(40 - s, 26, 13, D, 4); leg(48 + s, 26, 13, D, 4);
      outlined(g, [[32, 23, 19, 8, B], [52, 17, 8, 7, B], [12, 17, 3, 2, B]], ink);
      ell(g, 30, 19, 14, 3, L); g.fillStyle = '#f7f2e4'; g.fillRect(56, 22, 2, 6); g.fillRect(53, 22, 2, 5);
      g.fillStyle = '#120c10'; g.fillRect(55, 14, 2, 2);
      for (let i = 0; i < 4; i++) { g.fillStyle = D; g.fillRect(24 + i * 6, 18, 2, 6) }
    }
    beasts.set(k, c); return c;
  }
  function drawBeast(ctx, kind, x, y, t, dir, moving, scale = 1) {
    const img = beast(kind, moving ? Math.floor(t * 6) % 4 : 0);
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (dir === 'left') ctx.scale(-scale, scale); else ctx.scale(scale, scale);
    ctx.globalAlpha = .25; ctx.fillStyle = '#3b4d70'; ctx.beginPath(); ctx.ellipse(0, -1, img.width * .36, 4, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ctx.drawImage(img, -img.width / 2, -img.height + 4); ctx.restore();
  }

  /* ---------- Buildings ---------- */
  const PAL = { ink: '#25304a', grain: '#714142', oak: '#9d5941', toast: '#c17a4d', amber: '#e8a65d', cream: '#fff5dc', snow: '#f4f8ff', snow2: '#dfe8f5', shade: '#b9c8de', dark: '#4a3a3e', smoke: '#9aa7b8', glow: '#ffd27a' };
  const cache = new Map();
  function logs(g, x, y, w, h, vertical) { // a log wall
    g.fillStyle = PAL.ink; g.fillRect(x - 1, y - 1, w + 2, h + 2);
    if (vertical) for (let i = 0; i < w; i += 4) { g.fillStyle = (i / 4) % 2 ? PAL.oak : PAL.toast; g.fillRect(x + i, y, 4, h); g.fillStyle = PAL.grain; g.fillRect(x + i + 3, y, 1, h) }
    else for (let j = 0; j < h; j += 4) { g.fillStyle = (j / 4) % 2 ? PAL.oak : PAL.toast; g.fillRect(x, y + j, w, 3); g.fillStyle = PAL.grain; g.fillRect(x, y + j + 3, w, 1); g.fillStyle = PAL.amber; g.fillRect(x + 1, y + j, 2, 1) }
  }
  function roof(g, x, y, w, h) { // snowy roof seen from the 3/4 view
    g.fillStyle = PAL.ink; g.fillRect(x - 2, y - 1, w + 4, h + 3);
    g.fillStyle = PAL.snow2; g.fillRect(x - 1, y, w + 2, h + 1);
    g.fillStyle = PAL.snow; g.fillRect(x, y, w, h - 3);
    g.fillStyle = PAL.shade; for (let i = 3; i < w; i += 9) g.fillRect(x + i, y + h - 3, 4, 2);
    g.fillStyle = '#ffffff'; g.fillRect(x + 2, y + 1, w - 4, 1);
    g.fillStyle = PAL.cream; for (let i = 6; i < w - 4; i += 11) g.fillRect(x + i, y + h + 1, 1, 2 + (i % 3)); // icicles
  }
  function door(g, x, y, w = 8, h = 11) { g.fillStyle = PAL.ink; g.fillRect(x - 1, y - 1, w + 2, h + 1); g.fillStyle = PAL.grain; g.fillRect(x, y, w, h); g.fillStyle = PAL.oak; g.fillRect(x + 1, y + 1, w - 2, h - 2); g.fillStyle = PAL.amber; g.fillRect(x + w - 3, y + h / 2, 1, 1) }
  function win(g, x, y, lit) { g.fillStyle = PAL.ink; g.fillRect(x - 1, y - 1, 7, 7); g.fillStyle = lit ? PAL.glow : '#53627d'; g.fillRect(x, y, 5, 5); g.fillStyle = PAL.ink; g.fillRect(x + 2, y, 1, 5); g.fillRect(x, y + 2, 5, 1) }
  function building(kind, lit) {
    const k = kind + (lit ? 1 : 0); if (cache.has(k)) return cache.get(k);
    let c, g;
    if (kind === 'smokehouse') {
      [c, g] = C(64, 64); logs(g, 6, 28, 52, 30); roof(g, 4, 10, 56, 20); door(g, 27, 46); win(g, 12, 36, lit);
      g.fillStyle = PAL.ink; g.fillRect(44, 2, 9, 12); g.fillStyle = '#6d6470'; g.fillRect(45, 3, 7, 11);
    } else if (kind === 'woodshed') {
      [c, g] = C(80, 56); g.fillStyle = PAL.ink; g.fillRect(4, 18, 72, 34); g.fillStyle = '#3c2c2c'; g.fillRect(5, 19, 70, 32);
      roof(g, 2, 8, 76, 12);
      for (const px of [5, 73]) { g.fillStyle = PAL.ink; g.fillRect(px - 1, 18, 4, 34); g.fillStyle = PAL.oak; g.fillRect(px, 18, 2, 34) }
    } else if (kind === 'tannery') {
      [c, g] = C(64, 56); logs(g, 6, 24, 40, 28); roof(g, 4, 8, 44, 18); door(g, 18, 41); win(g, 32, 30, lit);
      // hide frames beside it
      for (const fx of [50]) { g.fillStyle = PAL.ink; g.fillRect(fx - 1, 20, 14, 30); g.fillStyle = PAL.oak; g.fillRect(fx, 21, 12, 2); g.fillRect(fx, 46, 12, 2); g.fillRect(fx, 21, 2, 27); g.fillRect(fx + 10, 21, 2, 27); g.fillStyle = '#d6b48a'; g.fillRect(fx + 2, 24, 8, 21); g.fillStyle = '#c29a6c'; g.fillRect(fx + 3, 26, 6, 17) }
    } else if (kind === 'radio') {
      [c, g] = C(48, 80); logs(g, 6, 50, 36, 26); roof(g, 4, 36, 40, 16); door(g, 18, 65); win(g, 30, 56, lit);
      g.fillStyle = PAL.ink; g.fillRect(9, 0, 3, 40); g.fillStyle = '#7a8597'; g.fillRect(10, 0, 1, 40);
      g.fillStyle = '#7a8597'; for (let i = 0; i < 40; i += 8) g.fillRect(8, i, 5, 1);
      g.fillStyle = '#ff6a5a'; g.fillRect(9, 0, 3, 2);
    } else if (kind === 'platform') {
      [c, g] = C(40, 56); for (const px of [6, 32]) { g.fillStyle = PAL.ink; g.fillRect(px - 1, 22, 5, 34); g.fillStyle = PAL.oak; g.fillRect(px, 22, 3, 34) }
      g.fillStyle = PAL.ink; g.fillRect(9, 30, 22, 2); g.fillRect(9, 42, 22, 2);
      g.fillStyle = PAL.ink; g.fillRect(2, 14, 36, 12); logs(g, 3, 15, 34, 10); g.fillStyle = PAL.snow; g.fillRect(3, 13, 34, 3);
      g.fillStyle = PAL.ink; g.fillRect(4, 2, 2, 12); g.fillRect(34, 2, 2, 12); roof(g, 1, 0, 38, 5);
    } else if (kind === 'racks') {
      [c, g] = C(72, 36);
      for (let r = 0; r < 2; r++) {
        const y = 6 + r * 16;
        for (const px of [3, 35, 67]) { g.fillStyle = PAL.ink; g.fillRect(px - 1, y - 1, 4, 16); g.fillStyle = PAL.oak; g.fillRect(px, y, 2, 15) }
        g.fillStyle = PAL.ink; g.fillRect(2, y, 68, 2); g.fillStyle = PAL.grain; g.fillRect(3, y, 66, 1);
      }
      c.strips = true;
    } else if (kind === 'kennel') {
      [c, g] = C(44, 40); logs(g, 6, 16, 32, 20); roof(g, 3, 4, 38, 14);
      g.fillStyle = PAL.ink; g.beginPath(); g.ellipse(22, 31, 6, 7, 0, Math.PI, 0); g.fill(); g.fillRect(16, 30, 13, 6);
    } else if (kind === 'firepit') {
      [c, g] = C(24, 16); ell(g, 12, 10, 10, 5, '#6b6f80'); ell(g, 12, 10, 7, 3, '#2b2630');
    }
    cache.set(k, c); return c;
  }
  /* Meat strips on the racks: more meat, fuller racks. */
  function rackMeat(g, x, y, frac, t) {
    const n = Math.round(frac * 30);
    for (let i = 0; i < n; i++) {
      const row = i % 2, col = Math.floor(i / 2), px = x + 5 + col * 4.2, py = y + 8 + row * 16;
      g.fillStyle = '#5a2620'; g.fillRect(Math.round(px), py, 2, 6 + (i % 3)); g.fillStyle = '#8c3a2c'; g.fillRect(Math.round(px), py, 1, 5);
    }
  }
  function smoke(g, x, y, t, n = 5) {
    for (let i = 0; i < n; i++) {
      const p = (t * .35 + i / n) % 1, r = 2 + p * 6;
      g.globalAlpha = .45 * (1 - p); g.fillStyle = PAL.smoke;
      g.beginPath(); g.arc(x + Math.sin(t + i) * 3 + p * 10, y - p * 34, r, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }
  function fire(g, x, y, t, size = 1) {
    for (let i = 0; i < 6; i++) {
      const f = (t * 3 + i * .37) % 1, h = (6 + 5 * Math.sin(i * 2.1)) * size * (1 - f * .5);
      g.fillStyle = i % 3 === 0 ? '#ffe08a' : i % 3 === 1 ? '#ff9a3c' : '#e8502a';
      g.fillRect(Math.round(x - 4 * size + i * 1.5 * size), Math.round(y - h * (1 - f * .3)), Math.max(1, Math.round(2 * size)), Math.round(h * (1 - f)));
    }
  }
  /* Palisade stake column. hp 0..100. */
  function stake(g, x, y, hp, h = 22) {
    if (hp <= 0) { g.fillStyle = PAL.ink; g.fillRect(x + 2, y - 4, 3, 4); g.fillStyle = PAL.grain; g.fillRect(x + 6, y - 3, 6, 2); return }
    const hh = Math.round(h * (hp < 35 ? .6 : 1)), lean = hp < 60 ? 1 : 0;
    for (let i = 0; i < 3; i++) {
      const sx = x + i * 5 + (i === 1 ? lean : 0), sh = hh - (i === 1 ? 0 : 2) - (hp < 35 && i === 2 ? 6 : 0);
      g.fillStyle = PAL.ink; g.fillRect(sx, y - sh - 2, 6, sh + 2);
      g.fillStyle = i % 2 ? PAL.oak : PAL.toast; g.fillRect(sx + 1, y - sh, 4, sh);
      g.fillStyle = PAL.amber; g.fillRect(sx + 1, y - sh, 1, sh);
      g.fillStyle = PAL.snow; g.fillRect(sx + 1, y - sh - 1, 4, 2);
    }
    g.fillStyle = PAL.grain; g.fillRect(x, y - Math.round(hh * .55), 16, 2);
  }
  function pit(g, x, y, trapped) { ell(g, x, y, 9, 5, '#cfdaea'); ell(g, x, y, 7, 3, trapped ? '#3c3036' : '#7d8aa3'); g.fillStyle = PAL.grain; g.fillRect(x - 8, y - 1, 16, 1) }
  function firewood(g, x, y) { g.fillStyle = PAL.grain; g.fillRect(x - 7, y - 3, 14, 3); g.fillStyle = PAL.oak; g.fillRect(x - 6, y - 5, 12, 2) }

  return { person, portrait, wolf, drawBeast, building, rackMeat, smoke, fire, stake, pit, firewood, PAL, ell, C };
})();
