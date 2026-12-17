// Header, phone menu and the before/after wipes. On every page.
(() => {
  const top = document.querySelector('.top'), btn = top.querySelector('.menu'); let last = scrollY;
  const bar = () => {                                                   // out of the way going down, back as soon as you scroll up
    const y = scrollY; top.classList.toggle('down', y > 30);
    if (Math.abs(y - last) > 5 || y < 30) { top.classList.toggle('away', y > last && y > 90); last = y; }
  };
  addEventListener('scroll', bar, { passive: true }); bar();
  let from = 0; const menu = open => { from = scrollY; top.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); };
  btn.addEventListener('click', () => menu(!top.classList.contains('open')));
  top.querySelector('.links').addEventListener('click', () => menu(false));
  addEventListener('pointerdown', e => { if (!top.contains(e.target)) menu(false); }); addEventListener('scroll', () => { if (Math.abs(scrollY - from) > 60) menu(false); }, { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Escape' && top.classList.contains('open')) { menu(false); btn.focus(); } });

  // Language: keep the place on the page when switching, close on a click elsewhere, and offer Portuguese or Spanish once to browsers set to it
  const lang = top.querySelector('.lang'), store = f => { try { return f(); } catch {} };                  // storage can be switched off
  const ok = () => store(() => localStorage.cookies) === 'yes', kept = { get: () => store(() => localStorage.lang || sessionStorage.lang), set: v => store(() => { (ok() ? localStorage : sessionStorage).lang = v; }) };   // without a yes, the choice ends with the visit
  if (location.pathname === '/' && ok() && /^(pt|es)$/.test(kept.get())) { location.replace(`index.${kept.get()}.html` + location.hash); return; }
  document.querySelectorAll('[data-to]').forEach(a => a.addEventListener('click', () => { kept.set(a.dataset.to); a.href = a.href.split('#')[0] + (/^#(pick|zip)-|^#[\w-]+$/.test(location.hash) ? location.hash : ''); }));
  addEventListener('pointerdown', e => { if (!lang.contains(e.target)) lang.open = false; });
  lang.addEventListener('keydown', e => { if (e.key === 'Escape' && lang.open) { lang.open = false; lang.firstElementChild.focus(); } });
  lang.addEventListener('toggle', () => { if (lang.open) { menu(false); lang.querySelector('.offer')?.remove(); } });
  const offer = { pt: 'Ver em português', es: 'Ver en español' }[navigator.language.slice(0, 2)];
  if (offer && document.documentElement.lang === 'en' && !kept.get()) {
    const p = document.createElement('p'); p.className = 'offer'; p.lang = navigator.language.slice(0, 2); p.innerHTML = `<a>${offer}</a><button type="button" aria-label="${p.lang === 'pt' ? 'Fechar' : 'Cerrar'}">×</button>`;
    const go = p.firstChild; go.href = lang.querySelector(`[data-to=${p.lang}]`).href; go.onclick = () => kept.set(p.lang); p.lastChild.onclick = () => { kept.set('en'); p.remove(); }; lang.after(p);
  }

  // Cookies: ask once, and again from the footer. Only the language choice depends on the answer
  const ask = document.querySelector('.cookies'), again = document.querySelector('.cookie-choices');
  ask.hidden = !!store(() => localStorage.cookies);
  ask.addEventListener('click', e => {
    const say = e.target.closest('button')?.value; if (!say) return;
    store(() => { const was = kept.get(); localStorage.cookies = say; localStorage.removeItem('lang'); if (was) kept.set(was); });
    const back = ask.contains(document.activeElement) && ask.again; ask.hidden = true; if (back) again.focus();
  });
  again.addEventListener('click', () => { ask.hidden = false; ask.again = true; ask.querySelector('button').focus(); });

  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); e.target.style.setProperty('--x', e.target.querySelector('input').value + '%'); } }), { threshold: .45 });
  document.querySelectorAll('.wipe:has(input)').forEach(w => {
    const r = w.querySelector('input'), set = v => { seen.unobserve(w); w.classList.add('live'); r.value = v; w.style.setProperty('--x', v + '%'); };
    r.addEventListener('input', () => set(r.value));
    r.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const b = w.getBoundingClientRect(); set(Math.max(0, Math.min(100, (e.clientX - b.left) / b.width * 100))); } });   // no need to press
    w.style.setProperty('--x', '4%'); seen.observe(w);
  });
})();
