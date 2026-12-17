// Made by tools/build_site.py from window.js. Change that file, or tools/lang.py.
// The opening, driven only by scrolling: the squeegee wipes the suds off, the headline shows, suds come back up,
// and one long pull of a wide squeegee uncovers the film. Everything is a function of the scroll position, so it plays backwards too.
// mask canvas: alpha 0 = suds, alpha 1 = clean glass. A small shader turns it into foam with thick, shadowed edges.
(() => {
  const sec = document.querySelector('.show'), $ = s => sec.querySelector(s), pin = $('.pin'), win = $('.win'), cv = $('.glass'), tool = $('.tool'), wide = $('.wide');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return sec.classList.add('flat');
  const WIPED = 1.25, RISE = 1.75, COVERED = 2.3, END = +sec.dataset.from;                // in screens of scrolling
  const clamp = v => Math.max(0, Math.min(1, v)), ease = f => f * f * (3 - 2 * f), lerp = (a, b, f) => a + (b - a) * f;
  let W = 0, H = 0, S = 1, half = 100, rows = 3, pos = 0, was = 0, raf = 0, drawn = -1, draw = () => {};
  const target = () => Math.max(0, Math.min(END, -sec.getBoundingClientRect().top / pin.clientHeight));

  function stage(p) {                                                                     // what the page itself shows at this point
    const s = clamp(p / WIPED), gl = draw.glass;
    win.style.setProperty('--dark', gl ? .82 * (1 - clamp((s - .02) / .1)) : 0);
    win.style.opacity = gl ? 1 : 1 - clamp((p - RISE) / (COVERED - RISE));
    win.style.visibility = p >= (gl ? COVERED : END) ? 'hidden' : 'visible';
    sec.classList.toggle('waiting', s < .07); sec.classList.toggle('clean', s > .9 && p < RISE + .12);
  }
  function frame(now) {
    raf = 0; const t = target(), gap = t - pos, dt = Math.min(.1, Math.max(.008, (now - was) / 1000)); was = now;
    pos = Math.abs(gap) < .0008 ? t : pos + gap * (1 - Math.exp(-9 * dt));
    if (pos !== drawn) { drawn = pos; stage(pos); draw(pos); sec.dataset.p = pos.toFixed(3); }
    if (pos !== t) wake();
  }
  const wake = () => { raf = raf || requestAnimationFrame(frame); };
  addEventListener('scroll', wake, { passive: true }); wake();

  const img = new Image(), late = setTimeout(() => plain(), 8000);                       // suds that never arrive must not hide the page
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true });
  const plain = () => { img.onload = null; clearTimeout(late); cv.remove(); tool.remove(); wide.remove(); sec.classList.remove('soapy', 'ready'); drawn = -1; wake(); };   // no WebGL: the room fades into the film
  if (!gl) return plain();
  const FS = `precision mediump float;uniform sampler2D mask,suds,note;uniform vec2 res,cover;uniform float t,say;
  float clean(vec2 p){return texture2D(mask,clamp(p,0.,1.)).a;}
  void main(){
    vec2 p=gl_FragCoord.xy/res;p.y=1.-p.y;
    vec3 f=texture2D(suds,(p-.5)*cover+.5).rgb;float l=dot(f,vec3(.333));
    float px=1./res.y;vec2 e=vec2(res.y/res.x,1.)*px*res.y/900.;
    float m=(clean(p)*2.+clean(p+vec2(7.,3.)*e)+clean(p+vec2(-7.,-3.)*e)+clean(p+vec2(-3.,7.)*e)+clean(p+vec2(3.,-7.)*e)+clean(p+vec2(13.,0.)*e)+clean(p+vec2(-13.,0.)*e)+clean(p+vec2(0.,13.)*e)+clean(p+vec2(0.,-13.)*e))/10.;
    float k=smoothstep(.42,.56,m+(l-.74)*1.5*min(1.,m*(1.-m)*5.));   // foam eats into the edge unevenly
    k=max(k,smoothstep(.3,.6,texture2D(note,p).a+(l-.74)*.5)*.96*say);   // the finger-written note, kept crisp
    float ridge=smoothstep(.06,.5,m)*(1.-k);                         // suds pushed up along the blade line
    float sh=k*(1.-smoothstep(.5,.98,m));                            // thin wet shadow under the ridge
    f=mix(f,vec3(.985,.995,1.),ridge*.6)*(.97+.05*sin(p.y*9.+t*4.));
    float a=(1.-k)*mix(.95,1.,l);
    gl_FragColor=vec4(f*a,a+sh*.2*(1.-a));
  }`;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return plain();
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.bindAttribLocation(prog, 0, 'a'); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  ['mask', 'suds', 'note'].forEach((n, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.uniform1i(U(n), unit);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  });
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const mask = document.createElement('canvas'), m = mask.getContext('2d');

  function size() {
    const w = pin.clientWidth, h = pin.clientHeight; if (w === W && h === H) return;
    W = w; H = h; S = Math.min(1, 900 / W); rows = W < 640 ? 4 : 3; half = H / rows / 2 * 1.1;
    const d = Math.min(devicePixelRatio || 1, 1.5), r = (W / H) / (16 / 9);
    cv.width = W * d; cv.height = H * d; mask.width = W * S; mask.height = H * S; tool.style.width = half * 2 + 'px';
    writeOnGlass(); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U('res'), cv.width, cv.height); gl.uniform2f(U('cover'), r > 1 ? 1 : r, r > 1 ? 1 / r : 1);
    drawn = -1; wake();
  }
  function writeOnGlass() {                                          // the invitation, written with a finger
    const c = Object.assign(document.createElement('canvas'), { width: Math.min(1440, W * 1.5), height: 0 }), k = c.width / W; c.height = H * k;
    const n = c.getContext('2d'), fs = Math.min(c.width * (W < 640 ? .24 : .175), c.height * .42);
    n.translate(c.width * (W < 640 ? .5 : .44), c.height * (W < 640 ? .4 : .55)); n.rotate(-.06);
    n.font = `${fs}px "Gochi Hand"`; n.textAlign = 'center'; n.lineWidth = fs * .03; n.lineJoin = 'round'; n.strokeText('me lave', 0, 0); n.fillText('me lave', 0, 0);
    gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, gl.ALPHA, gl.UNSIGNED_BYTE, c);
  }
  // Where the squeegee is after a share s of the first wipe. Rows alternate direction; it turns around off the glass.
  const START = .12, rowY = r => H * (r + .5) / rows, out = () => half * .96 + 24;
  function at(s) {
    const rest = { x: W * (W < 640 ? .72 : .82), y: H * (W < 640 ? .56 : .5), a: .32 }, from = { x: W + out(), y: rowY(0), a: Math.PI / 2 };
    if (s < START) { const f = ease(s / START); return { x: lerp(rest.x, from.x, f), y: lerp(rest.y, from.y, f), a: lerp(rest.a, from.a, f), row: -1, q: 0 }; }
    const k = (s - START) / (1 - START) * rows, row = Math.min(rows - 1, Math.floor(k)), q = k - row, left = row % 2 === 0, f = left ? 1 - q : q;
    return { x: lerp(-out(), W + out(), f), y: rowY(row) + Math.sin(q * Math.PI * 2) * H * .012, a: (left ? 1 : -1) * Math.PI / 2 + Math.sin(q * Math.PI * 2) * .07, row, q };
  }
  const quad = (a, b) => {                                            // glass cleaned while the blade moves from a to b
    const e = p => { const x = Math.cos(p.a) * half, y = Math.sin(p.a) * half; return [(p.x + x) * S, (p.y + y) * S, (p.x - x) * S, (p.y - y) * S]; }, i = e(a), j = e(b);
    m.beginPath(); m.moveTo(i[0], i[1]); m.lineTo(j[0], j[1]); m.lineTo(j[2], j[3]); m.lineTo(i[2], i[3]); m.closePath(); m.fill(); m.stroke();
  };
  const DRIPS = [[0, .16, .5], [0, .44, .9], [0, .71, .6], [1, .23, .8], [1, .58, .5], [1, .85, 1], [2, .3, .7], [2, .66, .5], [3, .5, .6]];   // row, along, length
  function wiping(s) {
    const now = at(s); tool.style.transform = `translate(${now.x}px,${now.y}px) rotate(${now.a}rad) translate(-50%,-4%)`;
    m.lineWidth = 4;
    for (let r = 0; r <= now.row; r++) {
      const upTo = r < now.row ? 1 : now.q, n = Math.ceil(upTo * 14), p = i => at(START + (r + Math.min(upTo, i / 14) * .9999) / rows * (1 - START)); let a = p(0);
      for (let i = 1; i <= n; i++) { const b = p(i); quad(a, b); a = b; }
      for (const [dr, q, len] of DRIPS) if (dr === r && (r < now.row || q < now.q)) {              // water runs down from the edge the blade left
        const age = clamp((now.row - r + now.q - q) * 1.4), x = (r % 2 ? q : 1 - q) * W * S, y = (rowY(r) + half * .9) * S, d = 5.5 * S;
        m.save(); m.lineCap = 'round'; m.lineWidth = d * 2; m.beginPath(); m.moveTo(x, y); m.lineTo(x, y + age * len * half * .9 * S); m.stroke(); m.restore();
      }
    }
  }
  function rising(k) {                                                // suds climb from the bottom, bubbles first
    const w = mask.width, h = mask.height, y = h * (1.12 - 1.3 * ease(k));
    m.fillRect(0, 0, w, h); m.globalCompositeOperation = 'destination-out'; m.fillRect(0, y, w, h * 2);
    for (let i = 0; i < 26; i++) { const r = h * (.035 + .05 * ((i * 7) % 5) / 4), x = (i + .5) / 26 * w + Math.sin(i * 2.4) * r; m.beginPath(); m.arc(x, y + Math.sin(i * 1.9 + k * 5) * h * .035, r * (.6 + k * .7), 0, 7); m.fill(); }
    for (let i = 0; i < 14; i++) { const x = ((i * 37) % 100) / 100 * w, r = h * (.017 + .02 * ((i * 3) % 4) / 3); m.beginPath(); m.arc(x + Math.sin(k * 6 + i) * r * 2, y - h * (.06 + .13 * ((i * 5) % 7) / 6) * Math.min(1, k * 3), r, 0, 7); m.fill(); }
    m.globalCompositeOperation = 'source-over';
  }
  function pulling(k) {                                               // one pull of a blade as wide as the glass
    const long = wide.clientHeight, y = lerp(-long * .12, H + long * 1.05, k); wide.style.transform = `translate(-50%,${y}px)`;
    m.fillRect(0, 0, mask.width, y * S + 2);
  }
  function glass(p) {
    const s = clamp(p / WIPED), pull = p > COVERED;
    tool.style.visibility = s < 1 ? 'visible' : 'hidden'; wide.style.visibility = pull && p < END ? 'visible' : 'hidden'; cv.style.visibility = p >= END ? 'hidden' : 'visible';
    if (p >= END) return;
    m.clearRect(0, 0, mask.width, mask.height); m.fillStyle = m.strokeStyle = '#000';
    if (s < 1) wiping(s); else if (p <= RISE) m.fillRect(0, 0, mask.width, mask.height); else if (!pull) rising((p - RISE) / (COVERED - RISE)); else pulling((p - COVERED) / (END - COVERED));
    gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
    gl.uniform1f(U('t'), p); gl.uniform1f(U('say'), 1 - clamp((s - .02) / .09)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  img.onload = () => clearTimeout(late) || document.fonts.load('40px "Gochi Hand"').catch(() => {}).then(() => {
    gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    draw = glass; draw.glass = true; size(); new ResizeObserver(size).observe(pin); sec.classList.replace('soapy', 'ready');
  });
  cv.addEventListener('webglcontextlost', () => { draw = () => {}; plain(); });   // a phone short of memory
  img.onerror = plain;
  img.src = matchMedia('(max-width:700px)').matches ? 'img/suds-s.webp' : 'img/suds.webp';
})();
