/* Match illustrated portraits to the resolved palette, profile view, and mode. */
(() => {
  'use strict';
  const root = document.documentElement;
  const palettes = new Set(['aurora', 'graphite', 'forest']);
  const views = new Set(['classic', 'detailed', 'cozy', 'minimalist']);
  const darkMode = window.matchMedia('(prefers-color-scheme: dark)');

  function updateAvatars() {
    const palette = palettes.has(root.dataset.palette) ? root.dataset.palette : 'aurora';
    const view = views.has(root.dataset.profileView) ? root.dataset.profileView : 'classic';
    const mode = root.dataset.theme === 'dark' || (!root.dataset.theme && darkMode.matches) ? 'dark' : 'light';
    const name = palette === 'aurora' ? `aurora-${view}-${mode}` : `${palette}-${mode}`;
    const src = '/img/portfolio-avatars/' + name + '.webp';
    document.querySelectorAll('img[data-theme-avatar]').forEach(image => {
      if (image.getAttribute('src') !== src) image.setAttribute('src', src);
    });
  }

  updateAvatars();
  new MutationObserver(updateAvatars).observe(root, {
    attributes: true,
    attributeFilter: ['data-theme', 'data-palette', 'data-profile-view']
  });
  darkMode.addEventListener('change', updateAvatars);
  window.addEventListener('pageshow', updateAvatars);
})();
