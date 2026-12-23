/* FDE Engineer view: the contact footer becomes the road ahead. The original
   heading, text, links and buttons stay in place and are only restyled; this adds
   the decorative scene, with the walker from the career timeline. */
(() => {
  'use strict';
  const root = document.documentElement;
  const contact = document.getElementById('contact');
  const legal = contact?.querySelector('.f-legal');
  if (!legal) return;
  let built = false;

  function build() {
    built = true;
    const scene = document.createElement('div');
    scene.className = 'fo-scene';
    scene.setAttribute('aria-hidden', 'true');
    scene.innerHTML = '<i class="fo-stars"></i><i class="fo-moon"></i><i class="fo-city"></i><div class="fo-stage"><div class="fo-him"></div><p class="fo-sign"><b>Next stop</b><span>The journey continues</span></p></div>';
    const walker = document.querySelector('.ft-race .ft-walker')?.cloneNode(true);
    if (walker) {
      walker.dataset.look = '4';
      scene.querySelector('.fo-him').append(walker);
    }
    legal.before(scene);
  }
  const sync = () => {
    const on = root.dataset.profileView === 'detailed';
    if (on && !built) build();
    root.classList.toggle('fo-ready', on);
  };
  document.addEventListener('portfolio:viewchange', sync);
  sync();
})();
