// Made by tools/build_site.py from stains.js. Change that file, or tools/lang.py.
// Stain rescue: each step the visitor ticks fades the stain. It never fades fully, because real ones don't always.
// Advice follows the Carpet and Rug Institute, University of Illinois Extension and Cornell Cooperative Extension. The page lists the safety sources.
(() => {
  const SOAP = 'Mezcla ¼ de cucharadita de jabón transparente para platos en 1 taza de agua tibia. Aplica con toques suaves y absorbe; luego da toques con agua sola y absorbe hasta secar.';
  // a step can be [text, minutes to wait]
  const STAINS = [
    ['wine', 'Vino tinto', ['Absorbe con un paño blanco seco, del borde hacia el centro.', 'Da toques con agua fría y absorbe otra vez. Repite hasta que el paño salga limpio.', SOAP], "No frotes. Eso empuja el vino más adentro."],
    ['coffee', 'Café', ['Absorbe todo lo que puedas con un paño blanco seco.', 'Da toques con agua fría y absorbe otra vez.', SOAP], "No le eches agua encima. Bastan toques suaves."],
    ['grease', 'Grasa', [['Cúbrela con maicena y deja que absorba el aceite.', 15], 'Aspira la maicena. Repite si todavía se siente grasosa.', SOAP], "No empieces con agua. Primero la grasa sale en seco."],
    ['pet', 'Pipí de mascota', ['Presiona con una toalla gruesa y seca hasta que no salga más.', 'Da toques con agua fría y absorbe hasta secar.', 'Usa un limpiador enzimático para mascotas y sigue su etiqueta. Eso es lo que quita el olor.'], "No uses vapor ni amoníaco. El calor puede fijar la mancha, y el olor del amoníaco invita a la mascota a volver."],
    ['mud', 'Lodo', ['No lo toques hasta que se seque por completo.', 'Desmorónalo con cuidado y aspira despacio por todos lados.', SOAP], "No limpies el lodo mojado. Se extiende."],
    ['blood', 'Sangre', ['Absorbe con un paño blanco seco.', 'Da toques con el agua más fría que tengas y absorbe. Ve cambiando a una parte limpia del paño.', 'Mezcla unas gotas de jabón transparente para platos en agua fría. Da toques suaves y absorbe; luego da toques con agua fría sola y absorbe hasta secar.'], "No uses agua tibia ni caliente. El calor fija la sangre."],
    ['ink', 'Tinta de bolígrafo', ['Presiona la mancha con un paño blanco seco y levántalo. Usa una parte limpia cada vez.', 'Pon un poco de alcohol de frotar en el paño, nunca en la tela. Da toques del borde hacia el centro.', SOAP], "No arrastres el paño. La tinta se corre. El marcador permanente suele necesitar un profesional."],
    ['wax', 'Cera de vela', [['Pon una bolsa de hielo sobre la cera hasta que se endurezca.', 10], 'Quiébrala, retira los pedazos y aspira las migas.', SOAP], "No la raspes mientras esté blanda. Se mete en las fibras."]];
  const sec = document.querySelector('.stains'), $ = s => sec.querySelector(s), img = $('.spill');
  $('.pick').innerHTML = STAINS.map(([k, n]) => `<button type="button" data-s="${k}" aria-pressed="false">${n}</button>`).join('');
  const kept = {}; let cur, me, auto;                                   // ticks and timer of every stain, so looking at another one loses nothing
  const paint = () => { const n = me.ticks.filter(Boolean).length; img.style.opacity = [1, .62, .34, .13][n]; $('.left').hidden = n < 3; };
  function show(k) {
    if (cur?.[0] === k) return; cur = STAINS.find(s => s[0] === k); me = kept[k] ||= { ticks: [], end: 0 };
    sec.querySelectorAll('.pick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === k));
    $('.todo').innerHTML = cur[2].map((t, i) => `<li><label for="st-${i}"><input type="checkbox" id="st-${i}"${me.ticks[i] ? ' checked' : ''}>${[].concat(t)[0]}</label>${t[1] > 0 ? `<button class="btn plain wait" type="button" data-min="${t[1]}" data-box="st-${i}">Iniciar ${t[1]} minutos</button>` : ''}</li>`).join('');
    $('.dont').textContent = cur[3]; img.style.transition = 'none'; img.src = `img/stain-${k}.webp`; paint(); tick();
  }
  $('.pick').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) show(b.dataset.s); });
  $('.todo').addEventListener('change', () => { me.ticks = [...sec.querySelectorAll('.todo input')].map(i => i.checked); img.style.transition = ''; paint(); });
  function tick() {                                                    // the waiting steps have a timer that ticks the box by itself
    const b = $('.wait'); if (!b || !me.end) return; const left = Math.max(0, Math.ceil((me.end - Date.now()) / 1000));
    b.textContent = left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} restantes` : "Se acabó el tiempo"; b.setAttribute('aria-label', left ? `Cronómetro en marcha, ${b.dataset.min} minutos` : "Se acabó el tiempo");
    if (!left && !me.rung) { me.rung = true; const box = document.getElementById(b.dataset.box); if (!box.checked) box.click(); }
  }
  $('.todo').addEventListener('click', e => { const b = e.target.closest('.wait'); if (!b || me.end > Date.now()) return; me.end = Date.now() + b.dataset.min * 60000; me.rung = false; tick(); });
  setInterval(tick, 500);
  $('.left a').addEventListener('click', () => { const n = document.getElementById('question-note'); if (!n.value || n.value === auto) n.value = auto = `Mancha de ${cur[1].toLowerCase()}. Hice los tres pasos y todavía se ve. `; });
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
    say.textContent = big > 1.12 ? `Al frotar, la mancha creció ${big.toFixed(1)} veces. Mejor presiona y levanta.` : up > 80 ? `El ${up}% ya está en el paño. Ese es todo el truco.` : up > 4 ? `Salió el ${up}%. Sigue presionando y ve hacia los bordes.` : 'Presiona la mancha y luego intenta arrastrar por encima.';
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
  const TAG = { W: ['Se puede usar agua', 'Usa productos a base de agua, como la mezcla de jabón de arriba. Humedece con toques suaves, sin empapar.'], S: ['Sin agua', 'Solo solvente de limpieza en seco. El agua puede dejar marcas o encoger la tela, así que sáltate los pasos de arriba y pregúntanos.'], WS: ['Sirven los dos', 'Se pueden usar productos a base de agua o solventes. Empieza con la mezcla de jabón.'], X: ['Solo aspiradora', 'Sin agua, sin solvente, sin espuma. Aspira o cepilla suavemente. Una mancha aquí es trabajo para un profesional.'], '?': ['¿Sin etiqueta?', 'Trátalo como "sin agua" hasta estar seguro. Prueba en un lugar escondido y espera a que seque antes de seguir.'] };
  const box = document.querySelector('.tag'), card = box.querySelector('.label b'), h = box.querySelector('.means h3'), p = box.querySelector('.means p');
  box.addEventListener('change', e => { const k = e.target.value; card.textContent = k; h.textContent = TAG[k][0]; p.textContent = TAG[k][1]; box.querySelector('.label').animate?.([{ transform: 'rotate(-9deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(-3deg)' }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500, easing: 'ease-out' }); });
})();

// Never mix: pick two bottles or more; every pair is checked. Anything not on the list gets caution, never a green light.
(() => {
  const BAD = { 'ammonia+bleach': 'Forma gas cloramina. Lastima el pecho y corta la respiración.', 'bleach+vinegar': 'Forma un gas tóxico (gas cloro) que quema los ojos y los pulmones.', 'alcohol+bleach': 'Forma cloroformo y otras sustancias tóxicas.', 'bleach+peroxide': 'Reaccionan entre sí. Los departamentos de salud dicen que nunca los mezcles.', 'peroxide+vinegar': 'Forma ácido peracético, que puede quemar la piel, los ojos y los pulmones.', 'bleach+soap': 'Algunos jabones para platos contienen amoníaco, y eso forma un gas tóxico con el cloro (blanqueador). No te arriesgues.' };
  const box = document.querySelector('.mix'), out = box.querySelector('.result');
  box.addEventListener('change', () => {
    const on = [...box.querySelectorAll(':checked')], name = i => i.parentNode.textContent.toLowerCase(), pairs = on.flatMap((a, i) => on.slice(i + 1).map(b => [[a.value, b.value].sort().join('+'), `${name(a)} y ${name(b)}`]));
    const bad = pairs.filter(([k]) => BAD[k]), fizz = pairs.length === 1 && pairs[0][0] === 'soda+vinegar'; out.dataset.state = !pairs.length ? '' : bad.length ? 'bad' : 'care';
    out.querySelector('h3').textContent = !pairs.length ? 'Elige dos' : bad.length ? 'Nunca mezcles estos' : fizz ? 'No es peligroso, solo inútil' : 'No está en la lista de peligro';
    out.querySelector('p').textContent = !pairs.length ? 'Mira lo que pasa cuando se juntan.' : bad.length ? bad.map(([k, n]) => pairs.length > 1 ? `${n[0].toUpperCase() + n.slice(1)}: ${BAD[k][0].toLowerCase() + BAD[k].slice(1)}` : BAD[k]).join('\n') : fizz ? 'Burbujean y se anulan entre sí. Nunca los guardes juntos en una botella cerrada.' : 'Eso no es luz verde. Usa un producto a la vez, enjuaga entre uno y otro y lee las dos etiquetas.';
  });
})();
