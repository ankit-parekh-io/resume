/* Header menus: groups the section links under "Work" and "About me". Every link stays the
   original element, so its behaviour is kept, and without JavaScript the plain links remain. */
(() => {
  'use strict';
  const header = document.querySelector('header.top'), nav = document.getElementById('siteNav');
  if (!header || !nav) return;
  const wide = matchMedia('(min-width: 1280px)');
  const link = href => nav.querySelector(`a[href="${href}"]`);
  const el = (tag, cls, html = '') => { const n = document.createElement(tag); n.className = cls; n.innerHTML = html; return n; };
  const chevron = '<svg class="hv-chev" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const L = { work:link('#work'), selected:link('#selected'), about:link('/about/'), oss:link('/open-source-projects/'), blog:link('/blog/'), skills:link('#stack'), contact:link('#contact') };
  const NOTE = new Map([[L.work,'Roles, teams and timeline'],[L.selected,'Case studies in detail'],[L.oss,'Code and side projects'],[L.skills,'Tools and practices'],[L.about,'Background and story'],[L.blog,'Articles and notes'],[L.contact,'Start a conversation']]);
  const note = a => { if (!a.querySelector('.hv-note')) a.append(el('small', 'hv-note', NOTE.get(a))); return a; };
  document.documentElement.dataset.header = 'menus';

  function disclosure(btn, panel) {
    const set = open => { panel.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); };
    btn.type = 'button'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', panel.id);
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    panel.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    document.addEventListener('click', e => { if (!panel.contains(e.target) && !btn.contains(e.target)) set(false); });
    document.addEventListener('focusin', e => { if (wide.matches && !panel.contains(e.target) && !btn.contains(e.target)) set(false); });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !wide.matches || btn.getAttribute('aria-expanded') !== 'true') return;
      e.preventDefault(); set(false); btn.focus();
    });
  }

  const make = (id, name, items) => {
    const box = el('div', 'hv-group'), btn = el('button', 'hv-btn', `<span>${name}</span>${chevron}`), panel = el('div', 'hv-panel');
    panel.id = id; items.forEach(a => panel.append(note(a)));
    box.append(btn, panel); disclosure(btn, panel); return box;
  };
  nav.prepend(make('hv-work', 'Work', [L.work, L.selected, L.oss, L.skills]), make('hv-me', 'About me', [L.about, L.blog]), L.contact);

  // Show where the reader is, using the contents list the page already keeps up to date.
  const toc = document.getElementById('toc');
  if (toc) {
    const mark = () => {
      const now = toc.querySelector('a[aria-current]'), href = now && now.getAttribute('href');
      Object.values(L).forEach(a => a.getAttribute('href') === href ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
      nav.querySelectorAll('.hv-group').forEach(g => g.classList.toggle('has-current', !!g.querySelector('[aria-current]')));
    };
    new MutationObserver(mark).observe(toc, { subtree:true, attributes:true, attributeFilter:['aria-current'] });
    mark();
  }
})();
