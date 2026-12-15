/* =====================================================================
   HERDFALL · 01 · SMALL HELPERS
   Maths, seeded randomness, safe storage, DOM shortcuts.
   ===================================================================== */
'use strict';
const $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) };
const TAU = Math.PI * 2;
const wrapAngle = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI };
const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length) % arr.length];
const round = Math.round, floor = Math.floor;

/* Seeded random. Same seed, same world. */
function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}
function hash2(x, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/* Smooth value noise, good enough for hills and ice. */
function noise2(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, z, oct = 3) {
  let s = 0, a = .5, f = 1;
  for (let i = 0; i < oct; i++) { s += a * noise2(x * f, z * f); f *= 2.03; a *= .5 }
  return s;
}

/* Storage never crashes the game: every call is wrapped. */
const Store = {
  key: 'herdfall.save.v1',
  load() { try { const s = localStorage.getItem(this.key); return s ? JSON.parse(s) : null } catch (e) { return null } },
  save(data) { try { localStorage.setItem(this.key, JSON.stringify(data)); return true } catch (e) { return false } },
  clear() { try { localStorage.removeItem(this.key) } catch (e) { } },
  get(k, d) { try { const v = localStorage.getItem('herdfall.' + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } },
  set(k, v) { try { localStorage.setItem('herdfall.' + k, JSON.stringify(v)) } catch (e) { } }
};

const fmtTemp = c => { const r = Math.round(c); return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r) + '°' };
const fmtClock = min => { min = ((min % 1440) + 1440) % 1440; const h = floor(min / 60), m = floor(min % 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') };
const plural = (n, a, b) => n + ' ' + (n === 1 ? a : (b || a + 's'));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
