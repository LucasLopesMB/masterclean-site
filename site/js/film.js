// Scroll film: after the opening (window.js), the page position picks the frame. Wide frames for desktop, a tall centre crop with half the frames for phones.
(() => {
  const sec = document.querySelector('.show'), pin = sec.querySelector('.pin'), cv = sec.querySelector('.reel canvas'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) return;
  const phone = matchMedia('(max-aspect-ratio: 4/5)').matches, N = window.FILM[phone ? 'phone' : 'wide'], dir = phone ? 'tall' : 'wide', c = cv.getContext('2d', { alpha: false });
  const beats = [...sec.querySelectorAll('[data-at]')].map(el => ({ el, at: el.dataset.at.split(' ').map(Number) })), img = [];
  const FROM = +sec.dataset.from, at = () => -sec.getBoundingClientRect().top / pin.clientHeight;   // in screens
  let pos = 0, shown = -1, raf = 0, on = false, was = 0;
  const target = () => Math.max(0, Math.min(1, (at() - FROM) / (sec.clientHeight / pin.clientHeight - 1 - FROM)));
  function nearest(i) { for (let d = 0; d < N; d++) { if (img[i - d]?.ok) return i - d; if (img[i + d]?.ok) return i + d; } return -1; }
  function frame(now) {
    raf = 0; const t = target(), gap = t - pos, dt = Math.min(.1, Math.max(.008, (now - was) / 1000)); was = now;
    pos = Math.abs(gap) < .0004 ? t : pos + gap * (1 - Math.exp(-10 * dt));   // the film eases towards the scroll, so a mouse wheel never jumps
    const i = nearest(Math.round(pos * (N - 1)));
    if (i >= 0 && i !== shown) {
      const m = img[i], s = Math.max(cv.width / m.naturalWidth, cv.height / m.naturalHeight), w = m.naturalWidth * s, h = m.naturalHeight * s;
      c.drawImage(m, (cv.width - w) / 2, (cv.height - h) / 2, w, h); const way = gap < 0 ? -1 : 1; shown = i; sec.dataset.frame = i; cv.style.opacity = 1;
      for (let k = 1; k < 4; k++) { const n = img[i + k * way]; if (n?.ok) n.decode?.().catch(() => {}); }   // have the next few ready
    }
    const begun = at() > FROM - .08; for (const b of beats) b.el.classList.toggle('on', begun && pos >= b.at[0] && pos <= b.at[1]);
    if (on && pos !== t) wake();
  }
  const wake = () => { raf = raf || requestAnimationFrame(frame); };
  function size() { const d = Math.min(devicePixelRatio || 1, phone ? 2 : 1.5); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; shown = -1; wake(); }
  async function load(packs) {                                        // pack k holds frames k, k+8, k+16...: the first pack already covers the whole film
    for (const k of packs) try {
      const pack = await (await fetch(`film/${dir}-${k}.json`)).json();
      await Promise.all(pack.map((b64, n) => new Promise(ok => {
        const i = k + n * 8, m = img[i] = new Image(); m.onload = () => { m.ok = true; if (Math.abs(i - pos * (N - 1)) < 9) wake(); ok(); }; m.onerror = ok;
        m.src = URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'image/webp' }));
      })));
    } catch (e) { console.warn('film pack', k, e); }                  // a missing pack only makes the film less smooth
  }
  const first = new Promise(ok => document.readyState === 'complete' ? ok() : addEventListener('load', ok)).then(() => load([0]));   // the light first pack waits for the page
  const more = () => { if (at() > .15) { removeEventListener('scroll', more); first.then(() => load(innerHeight < 500 ? [4, 2, 6] : [4, 2, 6, 1, 3, 5, 7])); } };         // the rest only for visitors who scroll; a phone on its side gets half the frames
  addEventListener('scroll', more, { passive: true }); more();
  new IntersectionObserver(es => { on = es[0].isIntersecting; wake(); }).observe(sec);
  addEventListener('scroll', () => on && wake(), { passive: true }); new ResizeObserver(size).observe(cv);
})();
