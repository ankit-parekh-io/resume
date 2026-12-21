/* The homepage's alternate views reuse the existing sections and interactive DOM.
   No clones, duplicate IDs, independent resumes, or additional network requests. */
(() => {
  'use strict';
  const root = document.documentElement;
  const content = document.querySelector('#resume-view > .wrap');
  const original = content ? [...content.children] : [];
  const first = ['selected','work','oss','focus','approach'];
  let lastView = 'classic';
  function sync() {
    if (!content) return;
    const view = root.dataset.profileView || 'classic';
    if (view === lastView) return;
    lastView = view;
    const ordered = view === 'classic' ? original :
      [...first.map(id=>original.find(node=>node.id===id)).filter(Boolean),
       ...original.filter(node=>!first.includes(node.id))];
    // Reuse the actual nodes, including their expanded state and handlers.
    ordered.forEach(node=>content.append(node));
  }
  document.addEventListener('portfolio:viewchange',sync);
  sync();
})();
