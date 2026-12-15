/* =====================================================================
   HERDFALL · 06 · INTERFACE AND INPUT
   The HUD (time, temperature, wind), the one menu button, panels,
   the right-thumb action buttons, and the left-thumb stick.
   ===================================================================== */
const UI = (() => {
  let toastTimer = 0, sayTimer = 0, actKey = '', panelHandlers = {}, panelClose = null;
  const hud = $('hud');

  function toast(text, ms = 2600) {
    const t = $('toast'); t.innerHTML = text; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  }
  function say(who, text, ms = 4200) {
    const s = $('say'); s.innerHTML = (who ? '<b>' + esc(who) + ':</b> ' : '') + esc(text); s.classList.add('show');
    clearTimeout(sayTimer); sayTimer = setTimeout(() => s.classList.remove('show'), ms);
  }
  function hint(text) { $('hint').innerHTML = text || '' }

  /* ---------- HUD: time · temperature · wind ---------- */
  function updateHud(o) {
    $('chipTime').innerHTML = o.time;
    $('chipTemp').innerHTML = o.temp;
    $('chipWind').lastChild.innerHTML = o.wind;
    $('windArrow').style.transform = 'rotate(' + (o.windAngle || 0) + 'rad)';
  }

  /* ---------- Right-thumb actions. Rebuilt only when they change. ---------- */
  function actions(list) {
    const key = list.map(a => a.label + (a.cls || '') + (a.disabled ? 'x' : '')).join('|');
    if (key === actKey) { list.forEach((a, i) => { const b = $('acts').children[i]; if (b) b._a = a }); return }
    actKey = key;
    const box = $('acts'); box.innerHTML = ''; box.classList.toggle('many', list.length > 4);
    for (const a of list) {
      const b = document.createElement('button');
      b.innerHTML = a.label; if (a.cls) b.className = a.cls; b.disabled = !!a.disabled; b._a = a;
      if (a.hold) {
        const start = e => { e.preventDefault(); b._a.hold.start && b._a.hold.start() };
        const end = e => { e.preventDefault(); b._a.hold.end && b._a.hold.end() };
        b.addEventListener('pointerdown', start); b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); b.addEventListener('pointerleave', end);
      } else b.addEventListener('click', e => { e.stopPropagation(); Sound.play('tap'); b._a.fn && b._a.fn() });
      box.appendChild(b);
    }
  }
  function meter(text, frac) {
    $('meter').hidden = text == null; if (text == null) return;
    $('meterText').innerHTML = text; $('meterFill').style.width = (clamp(frac) * 100) + '%';
  }

  /* ---------- Panels ----------
     html may contain <button data-a="key">; handlers[key](button) runs on tap. */
  function panel(html, handlers = {}, opts = {}) {
    panelHandlers = handlers; panelClose = opts.onClose || null;
    const card = $('card');
    card.innerHTML = (opts.noClose ? '' : '<button class="x" data-a="__close" aria-label="Close">✕</button>') + html;
    $('panel').hidden = false;
    card.scrollTop = 0;
    Game.pause(true);
  }
  function close() {
    if ($('panel').hidden) return;
    $('panel').hidden = true; $('card').innerHTML = '';
    const f = panelClose; panelClose = null; panelHandlers = {};
    Game.pause(false);
    if (f) f();
  }
  const isOpen = () => !$('panel').hidden;
  $('card').addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const k = b.dataset.a; Sound.play('tap');
    if (k === '__close') return close();
    const f = panelHandlers[k] || panelHandlers['*'];
    if (f) f(b, k);
  });

  const stat = (label, value) => '<div class="stat"><span>' + label + '</span><span>' + value + '</span></div>';
  const bar = (frac, color = '#e8b060') => '<div class="meterbar"><div style="width:' + Math.round(clamp(frac) * 100) + '%;background:' + color + '"></div></div>';

  function fade(on) { $('fade').classList.toggle('on', on) }

  return { toast, say, hint, updateHud, actions, meter, panel, close, isOpen, stat, bar, fade, hud };
})();

/* =====================================================================
   INPUT · left thumb moves, right thumb acts and looks
   ===================================================================== */
const Input = (() => {
  const st = { id: null, ox: 0, oy: 0, x: 0, y: 0 };            // movement stick
  const look = { id: null, lx: 0, ly: 0, dx: 0, dy: 0, moved: 0, t0: 0, sx: 0, sy: 0 };
  const keys = new Set();
  const taps = [];
  const stickEl = $('stick'), knob = stickEl.firstChild;
  const R = 52;
  let enabled = true;

  function down(e) {
    if (!enabled || UI.isOpen()) return;
    if (e.target.closest('button, #panel, #title, #thanks, #rotate')) return; // only touches on the world itself
    const left = e.clientX < innerWidth * .42;
    if (left && st.id == null) {
      st.id = e.pointerId; st.ox = e.clientX; st.oy = e.clientY; st.x = st.y = 0; st.far = 0; st.t0 = performance.now();
      stickEl.style.display = 'block'; stickEl.style.left = st.ox + 'px'; stickEl.style.top = st.oy + 'px'; knob.style.translate = '0 0';
    } else if (look.id == null) {
      look.id = e.pointerId; look.lx = look.sx = e.clientX; look.ly = look.sy = e.clientY; look.moved = 0; look.t0 = performance.now();
    }
  }
  function move(e) {
    if (e.pointerId === st.id) {
      let dx = e.clientX - st.ox, dy = e.clientY - st.oy; const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d }
      st.far = Math.max(st.far, d);
      st.x = dx / R; st.y = dy / R; knob.style.translate = dx + 'px ' + dy + 'px';
    } else if (e.pointerId === look.id) {
      look.dx += e.clientX - look.lx; look.dy += e.clientY - look.ly;
      look.moved += Math.abs(e.clientX - look.lx) + Math.abs(e.clientY - look.ly);
      look.lx = e.clientX; look.ly = e.clientY;
    }
  }
  function up(e) {
    if (e.pointerId === st.id) {
      // a quick touch that never moved is a tap, wherever it lands (buildings on the left of the fort)
      if (st.far < 12 && performance.now() - st.t0 < 400) taps.push({ x: st.ox, y: st.oy });
      st.id = null; st.x = st.y = 0; stickEl.style.display = 'none';
    }
    else if (e.pointerId === look.id) {
      if (look.moved < 12 && performance.now() - look.t0 < 400) taps.push({ x: look.sx, y: look.sy });
      look.id = null;
    }
  }
  // the HUD layer lets touches fall through to the canvases, so listen on the whole window
  addEventListener('pointerdown', down);
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  addEventListener('keydown', e => { keys.add(e.key.toLowerCase()); if (e.key === 'Escape') UI.close() });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());

  function stick() {
    let x = st.x, y = st.y;
    if (keys.has('a') || keys.has('arrowleft')) x = -1;
    if (keys.has('d') || keys.has('arrowright')) x = 1;
    if (keys.has('w') || keys.has('arrowup')) y = -1;
    if (keys.has('s') || keys.has('arrowdown')) y = 1;
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m }
    return { x, y, mag: Math.min(1, m), run: keys.has('shift') };
  }
  function takeLook() { const d = { x: look.dx, y: look.dy }; look.dx = look.dy = 0; return d }
  function takeTaps() { return taps.splice(0) }
  function reset() { st.id = null; st.x = st.y = 0; stickEl.style.display = 'none'; look.id = null; look.dx = look.dy = 0; taps.length = 0 }
  return { stick, takeLook, takeTaps, reset, keys, set enabled(v) { enabled = v; if (!v) reset() } };
})();
