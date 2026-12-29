// The job videos: they play only while on screen, and the button pauses both halves of a job.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = new IntersectionObserver(es => es.forEach(e => { const d = e.target; d.seen = e.isIntersecting; run(d); }), { threshold: .3 });
  const run = d => d.querySelectorAll('video').forEach(v => d.seen && !d.paused ? v.play().catch(() => {}) : v.pause());
  document.querySelectorAll('.clip').forEach(d => {
    const b = d.querySelector('button'), set = p => { d.paused = p; b.setAttribute('aria-pressed', p); run(d); };
    b.addEventListener('click', () => set(!d.paused)); set(calm); io.observe(d);
  });
})();
