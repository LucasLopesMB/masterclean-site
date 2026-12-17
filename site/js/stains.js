// Stain rescue: each step the visitor ticks fades the stain. It never fades fully, because real ones don't always.
// Advice follows the Carpet and Rug Institute, University of Illinois Extension and Cornell Cooperative Extension. The page lists the safety sources.
(() => {
  const SOAP = 'Mix ¼ teaspoon of clear dish soap into 1 cup of lukewarm water. Dab it on and blot, then dab with plain water and blot dry.';
  // a step can be [text, minutes to wait]
  const STAINS = [
    ['wine', 'Red wine', ['Blot with a dry white cloth, from the edge to the middle.', 'Dab with cool water and blot again. Repeat until the cloth comes up clean.', SOAP], "Don't rub. It pushes the wine deeper."],
    ['coffee', 'Coffee', ['Blot up everything you can with a dry white cloth.', 'Dab with cool water and blot again.', SOAP], "Don't pour water on it. Dabbing is enough."],
    ['grease', 'Grease', [['Cover it with cornstarch and let it drink up the oil.', 15], 'Vacuum up the cornstarch. Repeat if it still feels oily.', SOAP], "Don't start with water. Grease has to come up dry first."],
    ['pet', 'Pet accident', ['Press down with a thick dry towel until no more comes up.', 'Dab with cool water and blot dry.', 'Use an enzyme cleaner made for pets and follow its label. That is what removes the smell.'], "Don't steam it or use ammonia. Heat can set the stain, and ammonia smells like a place to go again."],
    ['mud', 'Mud', ['Leave it alone until it is completely dry.', 'Break it up gently and vacuum slowly from every side.', SOAP], "Don't wipe wet mud. It spreads."],
    ['blood', 'Blood', ['Blot with a dry white cloth.', 'Dab with the coldest water you have and blot. Keep changing to a clean part of the cloth.', 'Mix a few drops of clear dish soap into cold water. Dab, blot, then dab with plain cold water and blot dry.'], "Don't use warm water. Heat sets blood."],
    ['ink', 'Pen ink', ['Press a dry white cloth on it and lift. Use a clean part each time.', 'Put a little rubbing alcohol on the cloth, never on the fabric. Dab from the edge to the middle.', SOAP], "Don't drag the cloth. Ink travels. Permanent marker usually needs a professional."],
    ['wax', 'Candle wax', [['Lay a bag of ice on the wax until it is hard.', 10], 'Crack it, lift the pieces off and vacuum the crumbs.', SOAP], "Don't scrape it while it's soft. It smears into the fibers."]];
  const sec = document.querySelector('.stains'), $ = s => sec.querySelector(s), img = $('.spill');
  $('.pick').innerHTML = STAINS.map(([k, n]) => `<button type="button" data-s="${k}" aria-pressed="false">${n}</button>`).join('');
  const kept = {}; let cur, me, auto;                                   // ticks and timer of every stain, so looking at another one loses nothing
  const paint = () => { const n = me.ticks.filter(Boolean).length; img.style.opacity = [1, .62, .34, .13][n]; $('.left').hidden = n < 3; };
  function show(k) {
    if (cur?.[0] === k) return; cur = STAINS.find(s => s[0] === k); me = kept[k] ||= { ticks: [], end: 0 };
    sec.querySelectorAll('.pick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === k));
    $('.todo').innerHTML = cur[2].map((t, i) => `<li><label for="st-${i}"><input type="checkbox" id="st-${i}"${me.ticks[i] ? ' checked' : ''}>${[].concat(t)[0]}</label>${t[1] > 0 ? `<button class="btn plain wait" type="button" data-min="${t[1]}" data-box="st-${i}">Start ${t[1]} minutes</button>` : ''}</li>`).join('');
    $('.dont').textContent = cur[3]; img.style.transition = 'none'; img.src = `img/stain-${k}.webp`; paint(); tick();
  }
  $('.pick').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) show(b.dataset.s); });
  $('.todo').addEventListener('change', () => { me.ticks = [...sec.querySelectorAll('.todo input')].map(i => i.checked); img.style.transition = ''; paint(); });
  function tick() {                                                    // the waiting steps have a timer that ticks the box by itself
    const b = $('.wait'); if (!b || !me.end) return; const left = Math.max(0, Math.ceil((me.end - Date.now()) / 1000));
    b.textContent = left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left` : "Time's up"; b.setAttribute('aria-label', left ? `Timer running, ${b.dataset.min} minutes` : "Time's up");
    if (!left && !me.rung) { me.rung = true; const box = document.getElementById(b.dataset.box); if (!box.checked) box.click(); }
  }
  $('.todo').addEventListener('click', e => { const b = e.target.closest('.wait'); if (!b || me.end > Date.now()) return; me.end = Date.now() + b.dataset.min * 60000; me.rung = false; tick(); });
  setInterval(tick, 500);
  $('.left a').addEventListener('click', () => { const n = document.getElementById('question-note'); if (!n.value || n.value === auto) n.value = auto = `${cur[1]} stain. I did the three steps and I can still see it. `; });
  show('wine');
})();

// Blot or rub: the same cloth, two habits. Tapping lifts wine out of the layer, dragging smears it around.
(() => {
  const box = document.querySelector('.try'), cv = box.querySelector('canvas'), c = cv.getContext('2d', { willReadFrequently: true }), cloth = box.querySelector('.hand'), say = box.querySelector('.verdict'), N = 640, R = 62, wine = new Image();
  const tmp = Object.assign(document.createElement('canvas'), { width: R * 2, height: R * 2 }), t = tmp.getContext('2d'); let start = 1, from = null, moved = 0, dabs = 0, busy = false;
  const measure = () => { const d = c.getImageData(0, 0, N, N).data; let sum = 0, area = 0; for (let i = 3; i < d.length; i += 64) { sum += d[i]; area += d[i] > 26; } return { sum, area }; };
  function soft(x, y, a) { const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.7, `rgba(0,0,0,${a * .8})`); g.addColorStop(1, 'rgba(0,0,0,0)'); return g; }
  function blot(x, y, a = .5) { c.globalCompositeOperation = 'destination-out'; c.fillStyle = soft(x, y, a); c.fillRect(x - R, y - R, R * 2, R * 2); c.globalCompositeOperation = 'source-over'; dabs++; }
  function rub(a, b) {                                                 // pick the wine up at a, put most of it down at b
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 7));
    for (let i = 1; i <= n; i++) {
      const x0 = a.x + (b.x - a.x) * (i - 1) / n, y0 = a.y + (b.y - a.y) * (i - 1) / n, x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n;
      t.globalCompositeOperation = 'copy'; t.drawImage(cv, x0 - R, y0 - R, R * 2, R * 2, 0, 0, R * 2, R * 2); t.globalCompositeOperation = 'destination-in';
      const g = t.createRadialGradient(R, R, 0, R, R, R); g.addColorStop(0, '#000'); g.addColorStop(.6, '#000c'); g.addColorStop(1, '#0000'); t.fillStyle = g; t.fillRect(0, 0, R * 2, R * 2);
      c.globalAlpha = .34; c.drawImage(tmp, x - R, y - R); c.globalAlpha = 1;
    }
    dye();
  }
  const dye = () => { c.globalCompositeOperation = 'source-in'; c.fillStyle = '#8f1c48'; c.fillRect(0, 0, N, N); c.globalCompositeOperation = 'source-over'; };   // repeated copying drifts towards black, so keep it wine
  function verdict() {
    const m = measure(), up = Math.round((1 - m.sum / start.sum) * 100), big = m.area / start.area; box.dataset.lifted = up; box.dataset.grown = big.toFixed(2);
    say.textContent = big > 1.12 ? `Rubbing made it ${big.toFixed(1)} times bigger. Press and lift instead.` : up > 80 ? `${up}% of it is in the cloth now. That's the whole trick.` : up > 4 ? `${up}% lifted. Keep pressing, and move to the edges.` : 'Press on the stain, then try dragging across it.';
  }
  const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * N, y: (e.clientY - r.top) / r.height * N }; };
  const hand = p => { cloth.style.left = p.x / N * 100 + '%'; cloth.style.top = p.y / N * 100 + '%'; };
  function spill() { c.clearRect(0, 0, N, N); c.drawImage(wine, 0, 0, N, N); dye(); start = measure(); dabs = 0; verdict(); }
  cv.addEventListener('pointerdown', e => { if (busy) return; from = at(e); moved = 0; cv.setPointerCapture(e.pointerId); hand(from); box.classList.add('down'); });
  cv.addEventListener('pointermove', e => { const p = at(e); if (!busy) hand(p); if (!from) return; const d = Math.hypot(p.x - from.x, p.y - from.y); moved += d; if (moved > 14) { rub(from, p); from = p; } });
  const up = e => { if (!from) return; if (moved <= 14 && e.type === 'pointerup') blot(from.x, from.y); from = null; box.classList.remove('down'); verdict(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const wait = ms => new Promise(ok => setTimeout(ok, ms));
  async function show(kind) {                                          // the buttons do it for you: keyboard, or just to watch
    if (busy) return; busy = true; spill(); box.classList.add('auto');
    if (kind === 'blot') for (const [x, y] of [[320, 320], [270, 300], [370, 300], [320, 250], [320, 385], [235, 350], [405, 345], [230, 245], [400, 235], [185, 290], [455, 290], [250, 420], [400, 420], [320, 320], [270, 340], [370, 340], [320, 200]]) { hand({ x, y }); await wait(130); box.classList.add('down'); blot(x, y, .8); await wait(120); box.classList.remove('down'); verdict(); }
    else { box.classList.add('down'); let p = { x: 200, y: 260 }; for (let i = 1; i <= 90; i++) { const q = { x: 320 + Math.cos(i * .42) * 190, y: 230 + i * 2.1 }; rub(p, q); p = q; hand(p); if (i % 6 === 0) verdict(); await wait(16); } box.classList.remove('down'); verdict(); }
    hand({ x: 545, y: 520 }); box.classList.remove('auto'); busy = false;
  }
  box.querySelectorAll('[data-do]').forEach(b => b.addEventListener('click', () => b.dataset.do === 'again' ? !busy && spill() : show(b.dataset.do)));
  wine.onload = spill; wine.src = 'img/wine-layer.webp';
})();

// Sofa tag: what the letter on the care label allows.
(() => {
  const TAG = { W: ['Water is fine', 'Use water-based cleaners, like the soap mix above. Dab, don\'t soak.'], S: ['No water', 'Dry-cleaning solvent only. Water can leave rings or shrink it, so skip the steps above and ask us.'], WS: ['Either one works', 'Water-based or solvent cleaners are both allowed. Start with the soap mix.'], X: ['Vacuum only', 'No water, no solvent, no foam. Vacuum or brush it lightly. A stain here is a job for a professional.'], '?': ['No tag?', 'Treat it as "no water" until you know. Test a hidden spot and wait for it to dry before you go on.'] };
  const box = document.querySelector('.tag'), card = box.querySelector('.label b'), h = box.querySelector('.means h3'), p = box.querySelector('.means p');
  box.addEventListener('change', e => { const k = e.target.value; card.textContent = k; h.textContent = TAG[k][0]; p.textContent = TAG[k][1]; box.querySelector('.label').animate?.([{ transform: 'rotate(-9deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(-3deg)' }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500, easing: 'ease-out' }); });
})();

// Never mix: pick two bottles or more; every pair is checked. Anything not on the list gets caution, never a green light.
(() => {
  const BAD = { 'ammonia+bleach': 'Makes chloramine gas. It hurts your chest and takes your breath away.', 'bleach+vinegar': 'Makes chlorine gas, which burns eyes and lungs.', 'alcohol+bleach': 'Makes chloroform and other toxic chemicals.', 'bleach+peroxide': 'They react with each other. Health departments say never to combine them.', 'peroxide+vinegar': 'Makes peracetic acid, which can burn skin, eyes and lungs.', 'bleach+soap': "Some dish soaps contain ammonia, and that makes toxic gas with bleach. Don't risk it." };
  const box = document.querySelector('.mix'), out = box.querySelector('.result');
  box.addEventListener('change', () => {
    const on = [...box.querySelectorAll(':checked')], name = i => i.parentNode.textContent.toLowerCase(), pairs = on.flatMap((a, i) => on.slice(i + 1).map(b => [[a.value, b.value].sort().join('+'), `${name(a)} and ${name(b)}`]));
    const bad = pairs.filter(([k]) => BAD[k]), fizz = pairs.length === 1 && pairs[0][0] === 'soda+vinegar'; out.dataset.state = !pairs.length ? '' : bad.length ? 'bad' : 'care';
    out.querySelector('h3').textContent = !pairs.length ? 'Pick two' : bad.length ? 'Never mix these' : fizz ? 'Not dangerous, just pointless' : 'Not on the danger list';
    out.querySelector('p').textContent = !pairs.length ? 'See what happens when they meet.' : bad.length ? bad.map(([k, n]) => pairs.length > 1 ? `${n[0].toUpperCase() + n.slice(1)}: ${BAD[k][0].toLowerCase() + BAD[k].slice(1)}` : BAD[k]).join('\n') : fizz ? 'They fizz and cancel each other out. Never close them in a bottle.' : "That isn't a green light. Use one product at a time, rinse in between and read both labels.";
  });
})();
