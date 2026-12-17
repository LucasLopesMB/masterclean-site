// Made by tools/build_site.py from estimate.js. Change that file, or tools/lang.py.
// Three-step estimate: the service, the size, then the day and who is asking. It ends up in the owners' Master Clean Flow app (send.js).
(() => {
  // label and the app's own word for it
  const EXTRAS = [['Interior del horno', 'oven'], ['Interior del refrigerador', 'fridge'], ['Interior de los gabinetes', 'cabinets'], ['Limpieza de ventanas', 'windows'], ['Zócalos y puertas a mano', 'baseboards'], ['Ventiladores de techo', 'fans'], ['Garaje', 'garage']];
  const $ = id => document.getElementById(id), num = { bd: 3, ba: 2 }, form = document.querySelector('.est form'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, slug = s => s.toLowerCase().replace(/\W+/g, '-');
  const q = s => form.querySelector(s), panels = [...form.querySelectorAll('.panel')], bars = form.querySelectorAll('.prog i'), next = q('.next'); let at = 0, since = -1e3;
  q('.kinds').innerHTML = window.KINDS.map(([n, d, label], i) => `<label for="k-${slug(n)}"><input type="radio" name="kind" id="k-${slug(n)}" value="${n}"${i ? '' : ' checked'}><b>${label}</b><span>${d}</span></label>`).join('');
  q('.extras div').innerHTML = EXTRAS.map(([x, k]) => `<label for="x-${k}"><input type="checkbox" name="extra" id="x-${k}" value="${k}">${x}</label>`).join('');
  // the next two weeks, starting tomorrow
  const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() + i + 1); const f = o => d.toLocaleDateString('es-US', o); return { iso: d.toLocaleDateString('en-CA'), long: f({ weekday: 'long', month: 'long', day: 'numeric' }), wd: f({ weekday: 'short' }), mo: f({ month: 'short' }), n: d.getDate() }; });
  q('.days').innerHTML = '<label for="d-any"><input type="radio" name="day" id="d-any" value="" checked><b>Cualquier día</b></label>' + days.map((d, i) => `<label for="d-${i}"><input type="radio" name="day" id="d-${i}" value="${d.iso}"><small>${d.wd}</small><b>${d.n}</b><small>${d.mo}</small></label>`).join('');

  function show(n, focus = true) {
    const way = n > at ? 1 : -1; at = n; form.dataset.at = n; panels.forEach((p, i) => p.hidden = i !== n); bars.forEach((b, i) => b.classList.toggle('on', i <= n));
    q('.prog span').textContent = `${n + 1} de 3`; q('.back').hidden = !n; next.textContent = n < 2 ? 'Siguiente' : 'Enviar mi solicitud'; q('.err').textContent = '';
    if (!calm) panels[n].animate([{ transform: `translateX(${way * 34}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.23,1,.32,1)' });
    if (focus) { since = performance.now(); panels[n].querySelector('h2').focus({ preventScroll: true }); const top = form.getBoundingClientRect().top; if (top < 0) scrollTo({ top: scrollY + top - 104, behavior: calm ? 'instant' : 'smooth' }); }
  }
  function fromLink() { const z = location.hash.match(/^#zip-(\d{5})$/); if (z) { $('area').value = z[1]; write(); $('estimate').scrollIntoView({ behavior: 'instant' }); }   // from the ZIP box on Services
    const k = $(location.hash.replace('#pick-', 'k-')); if (k?.name === 'kind') { k.checked = true; write(); show(1, false); $('estimate').scrollIntoView({ behavior: 'instant' }); } }   // index.es.html#pick-deep opens with Deep picked
  function write() {
    const k = form.kind.value, zip = $('area').value.trim(), office = k === 'Office', s = n => n === 1 ? '' : 's', day = days.find(d => d.iso === form.day.value), often = q('[name=often]:checked');
    q('.times').hidden = !day; q('.steps').hidden = office; q('.often').hidden = k !== 'Regular'; $('est-2').textContent = office ? '¿Algo extra en la oficina?' : '¿De qué tamaño es la casa?'; $('note').placeholder = office ? '¿De qué tamaño es, cuántos baños y con qué frecuencia?' : 'Mascotas, estacionamiento, el cuarto que más te preocupa';
    q('.extras legend').hidden = office;
    for (const x of ['oven', 'garage']) { $('x-' + x).parentNode.hidden = office; if (office) $('x-' + x).checked = false; }
    const ex = [...form.querySelectorAll('[name=extra]:checked')], note = $('note').value.trim();
    $('msg').textContent = [`Presupuesto gratis de ${window.KINDS.find(x => x[0] === k)[3]}${k === 'Regular' ? `, ${often.parentNode.textContent.toLowerCase()}` : ''}`,
      office || !at ? '' : `${num.bd ? `${num.bd} ${num.bd === 1 ? 'habitación' : 'habitaciones'}` : 'Estudio'}, ${num.ba} baño${s(num.ba)}`, ex.length ? `Extras: ${ex.map(e => e.parentNode.textContent.toLowerCase()).join(', ')}` : '', day ? `Mejor día: ${day.long}${form.time.value && `, ${q('[name=time]:checked').parentNode.textContent.toLowerCase()}`}` : '', zip ? `ZIP: ${zip}` : '', note].filter(Boolean).join('\n');
    $('zip-ok').textContent = !/^\d{5}$/.test(zip) ? '' : window.ZIPS.includes(zip) ? `Sí, limpiamos en ${zip}.` : `${zip} no está en nuestra lista habitual. Envíalo de todos modos y te respondemos.`;
    $('sms').href = 'sms:+19045542941?&body=' + encodeURIComponent(`¡Hola, Master Clean! ${$('msg').textContent}`);
  }
  form.addEventListener('input', write);
  form.addEventListener('submit', e => {
    e.preventDefault(); if (performance.now() - since < 350) return;   // the second half of a double click
    if (at < 2) { show(at + 1); return write(); }
    const kind = slug(form.kind.value), office = kind === 'office', zip = $('area').value.trim();
    flowSend(form, { kind: 'estimate', service: kind, frequency: kind === 'regular' ? form.often.value : 'once', bedrooms: office ? null : num.bd, bathrooms: office ? null : num.ba, day: form.day.value, time: form.day.value ? form.time.value : '', zip: /^\d{5}$/.test(zip) ? zip : '', extras: [...form.querySelectorAll('[name=extra]:checked')].map(x => x.value), preferences: $('note').value }, `¡Hola, Master Clean! ${$('msg').textContent}`);
  });
  form.addEventListener('click', e => {
    if (e.target.closest('.back')) { if (performance.now() - since < 350) return; show(at - 1); return write(); }
    const b = e.target.closest('[data-n]'); if (!b) return;
    const n = b.dataset.n; num[n] = Math.max(n === 'ba' ? 1 : 0, Math.min(12, num[n] + +b.dataset.d)); $(n).textContent = n === 'bd' && !num[n] ? 'Estudio' : num[n];
    if (!calm) $(n).animate([{ transform: `translateY(${-9 * b.dataset.d}px)`, opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.23,1,.32,1)' });
    write();
  });
  write(); fromLink(); addEventListener('hashchange', fromLink);
})();
