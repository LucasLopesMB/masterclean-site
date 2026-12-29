// Made by tools/build_site.py from services.js. Change that file, or tools/lang.py.
// The picture beside the list changes to the service you are reading and gets wiped clean.
(() => {
  const w = document.querySelector('.side>.wipe'), [clean, dirty] = w.querySelectorAll('img'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let cur = '', want = 'kidsroom';
  async function show(pic) {
    want = pic; if (pic === cur || !w.offsetWidth) return; cur = pic;                // narrow screens show a picture inside each service instead
    const a = new Image(), b = new Image(); a.src = `img/work-${pic}-after.webp`; const job = document.querySelector(`[data-pic=${pic}] .dirty`); b.src = job ? `img/work-${pic}-before.webp` : a.src;   // no before picture: shown as it is
    await Promise.all([a.decode(), b.decode()]).catch(() => {}); if (pic !== cur) return;
    clean.src = a.src; dirty.src = b.src;
    w.style.transition = 'none'; w.style.setProperty('--x', !job ? '108%' : calm ? '50%' : '0%'); w.offsetWidth; w.style.transition = '';
    if (!calm) setTimeout(() => pic === cur && w.style.setProperty('--x', '108%'), 350);   // past the edge, so the blade leaves the picture
  }
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && show(e.target.dataset.pic)), { rootMargin: '-30% 0px -66% 0px' });
  document.querySelectorAll('.list>li').forEach(li => io.observe(li)); show(want); addEventListener('resize', () => show(want));
})();
// Do we clean near you: the same ZIP list as the estimate, which opens with this ZIP filled in.
(() => {
  const form = document.querySelector('.near'), zip = form.querySelector('input'), say = form.querySelector('.ok'), go = form.querySelector('.btn');
  const check = () => {
    const v = zip.value.trim(), full = /^\d{5}$/.test(v); go.hidden = !full; if (full) go.href = `index.pt.html#zip-${v}`;
    say.textContent = !full ? '' : window.ZIPS.includes(v) ? `Sim, limpamos em ${v}.` : `${v} não está na nossa lista habitual. Pergunte mesmo assim e a gente diz se atende.`;
  };
  zip.addEventListener('input', check);
  form.addEventListener('submit', e => { e.preventDefault(); check(); if (go.hidden) say.textContent = 'O ZIP code tem cinco números.'; else go.click(); });
})();
