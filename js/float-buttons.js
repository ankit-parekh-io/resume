/* Decides when the phone floating buttons step aside; css/float-buttons.css does the rest. */
(() => {
  'use strict';
  const root = document.documentElement;
  let last = scrollY, queued = false;
  const heroShowing = () => {
    const first = [...document.querySelectorAll('#resume-view > .wrap > section')].filter(s => s.getClientRects().length).map(s => s.getBoundingClientRect().top);
    return first.length > 0 && Math.min(...first) > 80;
  };
  const update = () => {
    queued = false;
    const y = scrollY, moved = y - last;
    if (heroShowing()) root.classList.add('fabs-away');
    else if (Math.abs(moved) > 6) root.classList.toggle('fabs-away', moved > 0);
    if (Math.abs(moved) > 6) last = y;
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive:true });
  addEventListener('resize', queue);
  document.addEventListener('portfolio:viewchange', queue);
  // Views build their opening screens after this runs, so look again whenever the page changes height.
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(document.body);
  update();
})();
