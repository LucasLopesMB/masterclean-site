// Made by tools/build_site.py from stains.js. Change that file, or tools/lang.py.
// Stain rescue: each step the visitor ticks fades the stain. It never fades fully, because real ones don't always.
// Advice follows the Carpet and Rug Institute, University of Illinois Extension and Cornell Cooperative Extension. The page lists the safety sources.
(() => {
  const SOAP = 'Misture ¼ de colher de chá de detergente de louça transparente em 1 xícara de água morna. Aplique com toques leves e absorva; depois, dê toques com água pura e pressione um pano seco até secar.';
  // a step can be [text, minutes to wait]
  const STAINS = [
    ['wine', 'Vinho tinto', ['Absorva com um pano branco seco, da borda para o meio.', 'Dê toques com água fria e absorva de novo. Repita até o pano sair limpo.', SOAP], "Não esfregue. Isso empurra o vinho mais para dentro."],
    ['coffee', 'Café', ['Absorva tudo o que puder com um pano branco seco.', 'Dê toques com água fria e absorva de novo.', SOAP], "Não jogue água em cima. Toques leves bastam."],
    ['grease', 'Gordura', [['Cubra com amido de milho (Maizena) e deixe puxar o óleo.', 15], 'Aspire o amido. Repita se ainda estiver oleoso.', SOAP], "Não comece com água. Primeiro a gordura sai a seco."],
    ['pet', 'Xixi de pet', ['Pressione com uma toalha grossa e seca até não sair mais nada.', 'Dê toques com água fria e pressione um pano seco até secar.', 'Use um limpador enzimático para pets e siga o rótulo. É ele que tira o cheiro.'], "Não use vapor nem amônia. O calor pode fixar a mancha, e o cheiro da amônia convida o pet a voltar ali."],
    ['mud', 'Lama', ['Não mexa até secar por completo.', 'Quebre com cuidado e aspire devagar por todos os lados.', SOAP], "Não passe pano em lama molhada. Ela espalha."],
    ['blood', 'Sangue', ['Absorva com um pano branco seco.', 'Dê toques com a água mais fria que tiver e absorva. Vá trocando para uma parte limpa do pano.', 'Misture algumas gotas de detergente de louça transparente em água fria. Dê toques leves e absorva; depois, dê toques com água fria pura e pressione um pano seco até secar.'], "Não use água morna nem quente. O calor fixa o sangue."],
    ['ink', 'Tinta de caneta', ['Pressione um pano branco seco e levante. Use uma parte limpa a cada vez.', 'Ponha um pouco de álcool no pano, nunca no tecido. Dê toques da borda para o meio.', SOAP], "Não arraste o pano. A tinta se espalha. Caneta permanente geralmente precisa de um profissional."],
    ['wax', 'Cera de vela', [['Coloque um saco de gelo sobre a cera até endurecer.', 10], 'Quebre, retire os pedaços e aspire os farelos.', SOAP], "Não raspe enquanto estiver mole. Ela entra nas fibras."]];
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
    b.textContent = left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} restantes` : "Tempo esgotado"; b.setAttribute('aria-label', left ? `Cronômetro ligado, ${b.dataset.min} minutos` : "Tempo esgotado");
    if (!left && !me.rung) { me.rung = true; const box = document.getElementById(b.dataset.box); if (!box.checked) box.click(); }
  }
  $('.todo').addEventListener('click', e => { const b = e.target.closest('.wait'); if (!b || me.end > Date.now()) return; me.end = Date.now() + b.dataset.min * 60000; me.rung = false; tick(); });
  setInterval(tick, 500);
  $('.left a').addEventListener('click', () => { const n = document.getElementById('question-note'); if (!n.value || n.value === auto) n.value = auto = `Mancha de ${cur[1].toLowerCase()}. Fiz os três passos e ela ainda aparece. `; });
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
    say.textContent = big > 1.12 ? `Esfregar deixou a mancha ${big.toFixed(1).replace('.', ',')} vezes maior. Pressione e levante.` : up > 80 ? `${up}% já está no pano. O segredo é só esse.` : up > 4 ? `${up}% saiu. Continue pressionando e vá para as bordas.` : 'Pressione a mancha, depois tente arrastar por cima.';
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
  const TAG = { W: ['Pode usar água', 'Use produtos à base de água, como a mistura de detergente acima. Umedeça de leve, sem encharcar.'], S: ['Sem água', 'Só solvente de limpeza a seco. A água pode deixar marcas ou encolher o tecido, então pule os passos acima e pergunte para nós.'], WS: ['Os dois servem', 'Pode usar produto à base de água ou solvente. Comece com a mistura de detergente.'], X: ['Só aspirador', 'Sem água, sem solvente, sem espuma. Aspire ou escove de leve. Mancha aqui é trabalho para um profissional.'], '?': ['Sem etiqueta?', 'Trate como "sem água" até ter certeza. Teste em um lugar escondido e espere secar antes de continuar.'] };
  const box = document.querySelector('.tag'), card = box.querySelector('.label b'), h = box.querySelector('.means h3'), p = box.querySelector('.means p');
  box.addEventListener('change', e => { const k = e.target.value; card.textContent = k; h.textContent = TAG[k][0]; p.textContent = TAG[k][1]; box.querySelector('.label').animate?.([{ transform: 'rotate(-9deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(-3deg)' }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500, easing: 'ease-out' }); });
})();

// Never mix: pick two bottles or more; every pair is checked. Anything not on the list gets caution, never a green light.
(() => {
  const BAD = { 'ammonia+bleach': 'Forma gás cloramina. Ele causa dor no peito e falta de ar.', 'bleach+vinegar': 'Forma gás cloro, que queima os olhos e os pulmões.', 'alcohol+bleach': 'Forma clorofórmio e outros produtos tóxicos.', 'bleach+peroxide': 'Eles reagem entre si. Os departamentos de saúde dizem para nunca combinar os dois.', 'peroxide+vinegar': 'Forma ácido peracético, que pode queimar a pele, os olhos e os pulmões.', 'bleach+soap': 'Alguns detergentes de louça contêm amônia, e ela forma gás tóxico com água sanitária. Não arrisque.' };
  const box = document.querySelector('.mix'), out = box.querySelector('.result');
  box.addEventListener('change', () => {
    const on = [...box.querySelectorAll(':checked')], name = i => i.parentNode.textContent.toLowerCase(), pairs = on.flatMap((a, i) => on.slice(i + 1).map(b => [[a.value, b.value].sort().join('+'), `${name(a)} e ${name(b)}`]));
    const bad = pairs.filter(([k]) => BAD[k]), fizz = pairs.length === 1 && pairs[0][0] === 'soda+vinegar'; out.dataset.state = !pairs.length ? '' : bad.length ? 'bad' : 'care';
    out.querySelector('h3').textContent = !pairs.length ? 'Escolha dois' : bad.length ? 'Nunca misture estes' : fizz ? 'Não é perigoso, só não adianta' : 'Não está na lista de perigo';
    out.querySelector('p').textContent = !pairs.length ? 'Veja o que acontece quando eles se encontram.' : bad.length ? bad.map(([k, n]) => pairs.length > 1 ? `${n[0].toUpperCase() + n.slice(1)}: ${BAD[k][0].toLowerCase() + BAD[k].slice(1)}` : BAD[k]).join('\n') : fizz ? 'Eles borbulham e um anula o outro. Nunca feche os dois juntos em um frasco.' : 'Isso não é sinal verde. Use um produto de cada vez, enxágue entre um e outro e leia os dois rótulos.';
  });
})();
