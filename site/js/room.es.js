// Made by tools/build_site.py from room.js. Change that file, or tools/lang.py.
// The room you clean: two matching 360 pictures (dirty, clean) and a mask you rub between them.
// u,v are positions in the full 360 picture (0..1). Press on a dirty spot to scrub, anywhere else to look around.
(() => {
  const SPOTS = window.ROOM_SPOTS, BAND = window.ROOM_BAND;           // BAND: the vertical slice of the 360 the files hold
  const sec = document.querySelector('.room'), stage = sec.querySelector('.stage'), cv = stage.querySelector('canvas');
  const $ = s => sec.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MW = 1024, MH = 512, TAU = Math.PI * 2, RAD = Math.PI / 180;
  let gl, U, fw, yaw = (SPOTS[0].u - .5) * TAU, pitch = -.12, fov = 78 * RAD, goal = null, spin = 0, dirty = true, raf = 0, mode = null, last = null, px = null, peek = 0, peekTo = 0, tour = false, foam = 0, ready = false, onscreen = false, shown = null;
  const tilt = p => { const h = vfov() / 2; return Math.max(-(BAND[1] - .5) * Math.PI + h, Math.min((.5 - BAND[0]) * Math.PI - h, p)); };   // never look past the edge of the picture
  const layer = () => { const c = document.createElement('canvas'); c.width = MW; c.height = MH; return c.getContext('2d'); };
  const mask = layer(), suds = layer();
  let fills = [];                                                      // spots being finished off, growing outwards
  SPOTS.forEach(s => { s.pts = []; for (let i = 0; i < 24; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / 24) * .86; s.pts.push({ u: s.u + Math.cos(a) * r * s.ru, v: s.v + Math.sin(a) * r * s.rv, ok: false }); } });
  window.roomDone = [];

  const list = $('.spots');
  list.innerHTML = SPOTS.map((s, i) => `<li><button type="button" id="spot-${i}" title="${s.name}" aria-label="${s.name}">${s.name}</button></li>`).join('');
  const btn = i => document.getElementById('spot-' + i), rings = SPOTS.map(() => stage.querySelector('.rings').appendChild(document.createElement('i')));
  SPOTS.forEach((s, i) => { btn(i).onclick = () => { if (mode === 'auto') return; tour = false; sec.classList.remove('bow'); look(s); card(s.done ? s : null, s); }; });

  const near = (a, b) => { let d = a - b; return d - Math.round(d); };
  const hit = (p, grow = 1.15) => SPOTS.find(s => !s.done && (near(p.u, s.u) / s.ru) ** 2 + ((p.v - s.v) / s.rv) ** 2 < grow * grow);
  const focus = () => SPOTS.filter(s => !s.done).map(s => ({ s, d: Math.hypot(near(s.u, yaw / TAU + .5), s.v - (.5 - pitch / Math.PI)) })).sort((a, b) => a.d - b.d)[0];

  function look(s) { let y = (s.u - .5) * TAU; y = yaw + Math.atan2(Math.sin(y - yaw), Math.cos(y - yaw)); goal = { y, p: tilt((.5 - s.v) * Math.PI) }; if (still) { yaw = goal.y; pitch = goal.p; goal = null; } spin = 0; wake(); }
  function card(s, next) {
    shown = next;
    $('.card h3').textContent = s ? s.after : next ? next.name : '';
    $('.card p').textContent = s ? s.text : next ? next.dirt : '';
    $('.forme').hidden = !!s; $('.nexts').hidden = !s || SPOTS.every(x => x.done);
  }
  function vfov() { const a = stage.clientWidth / stage.clientHeight; return a > 1 ? 2 * Math.atan(Math.tan(fov / 2) / a) : 66 * RAD; }
  function ray(x, y) {                                                 // screen point -> place in the 360
    const t = Math.tan(vfov() / 2), a = stage.clientWidth / stage.clientHeight;
    const X = (x / stage.clientWidth * 2 - 1) * t * a, Y = (1 - y / stage.clientHeight * 2) * t, c = Math.cos(pitch), s = Math.sin(pitch);
    const yy = Y * c + s, zz = c - Y * s;
    return { u: (((Math.atan2(X, zz) + yaw) / TAU + .5) % 1 + 1) % 1, v: .5 - Math.atan2(yy, Math.hypot(X, zz)) / Math.PI };
  }
  function project(s) {                                                // place in the 360 -> screen point
    const lo = (s.u - .5) * TAU - yaw, la = (.5 - s.v) * Math.PI, X = Math.cos(la) * Math.sin(lo), y0 = Math.sin(la), z0 = Math.cos(la) * Math.cos(lo);
    const c = Math.cos(pitch), sn = Math.sin(pitch), Y = y0 * c - z0 * sn, Z = y0 * sn + z0 * c, t = Math.tan(vfov() / 2), a = stage.clientWidth / stage.clientHeight;
    return Z > .1 && { x: (X / Z / t / a + 1) / 2 * stage.clientWidth, y: (1 - Y / Z / t) / 2 * stage.clientHeight };
  }
  function blob(c, u, v, r, a) {
    const x = u * MW, y = v * MH, sx = 1 / Math.max(.35, Math.cos((.5 - v) * Math.PI));
    for (const o of [0, -MW, MW]) {
      if (x + o < -r * 4 || x + o > MW + r * 4) continue;
      c.save(); c.translate(x + o, y); c.scale(sx, 1);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.6, `rgba(0,0,0,${a * .8})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore();
    }
  }
  function scrub(p) {
    const from = last || p, du = near(p.u, from.u), dv = p.v - from.v, n = Math.max(1, Math.ceil(Math.hypot(du * 2, dv) / .008)), R = .034;
    for (let i = 1; i <= n; i++) {
      const u = ((from.u + du * i / n) % 1 + 1) % 1, v = from.v + dv * i / n;
      blob(mask, u, v, R * MH, .55); blob(suds, u, v, R * MH * .95, .5); foam = 1;
      for (const s of SPOTS) if (!s.done) for (const q of s.pts) if (!q.ok && Math.hypot(near(q.u, u) * 2, q.v - v) < R * .85) q.ok = true;
    }
    last = p; dirty = true;
    for (const s of SPOTS) if (!s.done && s.pts.filter(q => q.ok).length / 24 > .62) complete(s);
  }
  function complete(s) {
    s.done = true; roomDone.push(s); fills.push({ s, k: .35 });
    const i = SPOTS.indexOf(s), n = roomDone.length; btn(i).classList.add('ok'); btn(i).setAttribute('aria-label', s.name + ', todo limpio');
    $('.count').textContent = n === SPOTS.length ? 'Todo limpio.' : `${n} de ${SPOTS.length} limpios`;
    $('.bar b').style.width = n / SPOTS.length * 100 + '%';
    const had = document.activeElement === $('.forme'); card(s); stage.classList.add('touched');
    document.dispatchEvent(new CustomEvent('roomspot', { detail: s }));
    if (n === SPOTS.length) { fills.push({ s: { u: s.u, v: .5, ru: .9, rv: .9 }, k: .05 }); sec.classList.add('won'); if (!still) setTimeout(() => { if (!mode) { look({ u: .2, v: .53 }); tour = true; sec.classList.add('bow'); } }, 1500); $('.before').hidden = false; $('.won-cta').hidden = false; }
    if (had) (n === SPOTS.length ? $('.won-cta .btn') : $('.nexts')).focus({ preventScroll: true });   // the pressed button is gone now
    wake();
  }
  function auto(s) {                                                   // "do this one for me", and the keyboard route
    look(s); let i = 0; const N = 46; last = null; mode = 'auto';
    const go = () => { if (s.done) { mode = null; last = null; return; } const a = i / N * TAU * 3.2, r = .15 + .75 * i / N; scrub({ u: s.u + Math.cos(a) * r * s.ru, v: s.v + Math.sin(a) * r * s.rv * .95 }); wake(); if (++i > N * 1.4) complete(s); requestAnimationFrame(go); };
    setTimeout(go, still ? 0 : 650);
  }
  $('.forme').onclick = () => { if (mode === 'auto') return; if (shown && !shown.done) auto(shown); };   // the spot on the card, even while the view is still turning
  $('.nexts').onclick = () => { const f = focus(); if (f) { look(f.s); card(null, f.s); } };
  const hold = $('.before'); hold.onclick = () => { peekTo = peekTo ? 0 : 1; hold.textContent = peekTo ? 'Ver limpio otra vez' : 'Ver cómo estaba antes'; hold.setAttribute('aria-pressed', !!peekTo); wake(); };

  const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('touchstart', e => { if (ready && e.touches.length === 1 && hit(ray(...pt(e.touches[0])))) e.preventDefault(); }, { passive: false });
  cv.addEventListener('pointerdown', e => {
    if (!ready || mode === 'auto') return; cv.setPointerCapture(e.pointerId); goal = null; spin = 0; tour = false; px = pt(e);
    const p = ray(...px), s = hit(p); mode = s ? 'scrub' : 'look'; last = null; stage.classList.add('touched'); stage.dataset.mode = mode;
    if (s) { card(null, s); scrub(p); } wake();
  });
  cv.addEventListener('pointermove', e => {
    const q = pt(e);
    if (mode === 'look') { const k = vfov() / stage.clientHeight, dx = q[0] - px[0]; yaw -= dx * k; spin = -dx * k; pitch = tilt(pitch + (q[1] - px[1]) * k); px = q; wake(); }
    else if (mode === 'scrub') { px = q; scrub(ray(...q)); wake(); }
    else if (ready && !mode) stage.dataset.mode = hit(ray(...q)) ? 'over' : '';
    if (e.pointerType === 'mouse' || mode === 'scrub') cloth.style.transform = `translate(${q[0]}px,${q[1]}px) rotate(${mode === 'scrub' ? Math.sin(q[0] / 26) * 14 : -8}deg)`;
  });
  const cloth = stage.querySelector('.cloth');
  const up = () => { if (mode === 'scrub' || mode === 'look') { mode = null; last = null; stage.dataset.mode = ''; wake(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-.16, 0], ArrowRight: [.16, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (!k) return; e.preventDefault(); goal = null; yaw += k[0]; pitch = tilt(pitch + k[1]); wake(); });

  function frame() {
    raf = 0; let more = false;
    if (goal) { yaw += (goal.y - yaw) * .1; pitch += (goal.p - pitch) * .1; if (Math.hypot(goal.y - yaw, goal.p - pitch) < .002) goal = null; else more = true; }
    else if (!mode && Math.abs(spin) > .0004 && !still) { yaw += spin; spin *= .93; more = true; }
    else if (tour && onscreen) { yaw += .0022; more = true; }            // a slow lap of honour once it's all clean
    if (mode === 'scrub' && px) {                                      // rubbing near the edge turns your head
      const e = px[0] / stage.clientWidth; const t = e < .08 ? -.012 : e > .92 ? .012 : 0; if (t) { yaw += t; more = true; }
    }
    for (const f of fills) { f.k += .035; const { s } = f; mask.save(); for (const o of [0, -1, 1]) { mask.beginPath(); mask.ellipse((s.u + o) * MW, s.v * MH, s.ru * MW * f.k * 1.3, s.rv * MH * f.k * 1.3, 0, 0, TAU); mask.filter = 'blur(6px)'; mask.fill(); } mask.restore(); dirty = more = true; }
    fills = fills.filter(f => f.k < 1.05);
    if (foam > 0 && mode !== 'scrub') { suds.globalCompositeOperation = 'destination-out'; suds.fillStyle = 'rgba(0,0,0,.045)'; suds.fillRect(0, 0, MW, MH); suds.globalCompositeOperation = 'source-over'; foam -= .016; if (foam <= 0) suds.clearRect(0, 0, MW, MH); dirty = more = true; }
    if (Math.abs(peekTo - peek) > .004) { peek += (peekTo - peek) * .09; more = true; } else peek = peekTo;
    const w = stage.clientWidth, h = stage.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); gl.viewport(0, 0, cv.width, cv.height); }
    if (dirty) { put(2, mask.canvas, gl.ALPHA); put(3, suds.canvas, gl.ALPHA); dirty = false; }
    if (!goal) pitch = tilt(pitch);
    const t = Math.tan(vfov() / 2); gl.uniform2f(U('lens'), t * w / h, t); gl.uniform2f(U('turn'), yaw, pitch); gl.uniform1f(U('peek'), peek);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    SPOTS.forEach((s, i) => { const p = !s.done && project(s), r = rings[i]; r.style.opacity = p ? 1 : 0; if (p) r.style.transform = `translate(${p.x}px,${p.y}px)`; });
    if (more) wake();
  }
  const wake = () => { if (ready) raf = raf || requestAnimationFrame(frame); };
  function put(unit, src, fmt) { gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, fmt, fmt, gl.UNSIGNED_BYTE, src); }

  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  async function start() {
    gl = cv.getContext('webgl', { antialias: false }); if (!gl) return stage.classList.add('flat');
    const big = gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 8192 && Math.max(screen.width, screen.height) * (devicePixelRatio || 1) > 1400 && !matchMedia('(max-width: 700px)').matches ? '-8k' : '-4k';
    const max = gl.getParameter(gl.MAX_TEXTURE_SIZE), fit = i => { if (i.width <= max) return i; const c = document.createElement('canvas'); c.width = max; c.height = i.height * max / i.width; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c; };   // old phones
    const names = ['room-dirty' + big, 'room-clean' + big]; let n = 0;
    const imgs = await Promise.all([...names.map(f => `img/${f}.webp`), big === '-8k' ? 'img/suds.webp' : 'img/suds-s.webp'].map(s => load(s).then(i => { stage.style.setProperty('--load', ++n / 3); return fit(i); })));
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 q;void main(){q=a;gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, `precision highp float;varying vec2 q;
      uniform sampler2D dirt,clean,mask,foam,tx;uniform vec2 lens,turn;uniform float peek;
      void main(){
        float c=cos(turn.y),s=sin(turn.y);vec3 d=vec3(q.x*lens.x,q.y*lens.y*c+s,c-q.y*lens.y*s);
        float u=fract((atan(d.x,d.z)+turn.x)/6.2831853+.5),v=.5-atan(d.y,length(d.xz))/3.14159265;
        vec2 p=vec2(u,(v-${BAND[0].toFixed(5)})/${(BAND[1] - BAND[0]).toFixed(5)});
        vec3 tex=texture2D(tx,fract(vec2(u*9.,v*5.))).rgb;float l=dot(tex,vec3(.333));
        float m=smoothstep(.2,.7,texture2D(mask,vec2(u,v)).a)*(1.-peek),w=texture2D(foam,vec2(u,v)).a;
        vec3 o=mix(texture2D(dirt,p).rgb,texture2D(clean,p).rgb,m);
        float a=smoothstep(.0,.5,w-(.95-l)*.55)*.92;
        gl_FragColor=vec4(mix(o,tex*1.08,a),1.);
      }`]]) { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh); }
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return stage.classList.add('flat'); }
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const memo = {}; U = k => memo[k] || (memo[k] = gl.getUniformLocation(prog, k));
    ['dirt', 'clean', 'mask', 'foam', 'tx'].forEach((k, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.uniform1i(U(k), i);
      for (const [w, f] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, w, f);
    });
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    put(0, imgs[0], gl.RGB); put(1, imgs[1], gl.RGB); put(4, imgs[2], gl.RGB);
    ready = true; stage.classList.add('ready'); card(null, SPOTS[0]); look(SPOTS[0]); wake();
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; stage.classList.remove('ready'); stage.classList.add('flat'); });
  new ResizeObserver(() => wake()).observe(stage);
  new IntersectionObserver(es => { onscreen = es[0].isIntersecting; wake(); }).observe(stage);
  // shortcut: pictures load when the room is one screen away, so the first screen stays light
  new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { io.disconnect(); start().catch(() => stage.classList.add('flat')); } }, { rootMargin: '100% 0px' }).observe(stage);
  if (location.search.includes('selftest')) {                          // ray() and project() must undo each other
    yaw = 1.1; pitch = -.3; const s = { u: .62, v: .58 }, p = project(s), b = ray(p.x, p.y); console.assert(Math.hypot(near(b.u, s.u), b.v - s.v) < 1e-6, 'ray/project mismatch', b); console.log('selftest ok');
  }
})();
