/* FDE Engineer view: Courses as a stamped training passport, Education as a
   boarding pass, and Skills as a stack that one request travels through. All
   names, counts and links are read from the original sections, which stay in the
   DOM for the other views, for print and for visitors without scripting. */
(() => {
  'use strict';
  const root = document.documentElement;
  const courses = document.getElementById('courses');
  const education = document.getElementById('education');
  const stack = document.getElementById('stack');
  if (!courses || !education || !stack) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canObserve = 'IntersectionObserver' in window;
  const text = (el, selector) => (selector ? el.querySelector(selector) : el)?.textContent.replace(/\s+/g, ' ').trim() || '';
  const safe = value => value.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const icon = (id, size = 18) => `<svg class="ic" width="${size}" height="${size}" aria-hidden="true"><use href="#${id}"></use></svg>`;
  const make = (tag, className, html) => {
    const el = document.createElement(tag);
    el.className = className;
    el.innerHTML = html;
    return el;
  };

  /* ---------- Courses: the training passport ---------- */
  const tiles = [...courses.querySelectorAll('.cs-tile')];
  const source = key => courses.querySelector(`.cs-src[data-cs-src="${key}"]`);
  const keyOf = tile => tile.dataset.csOpen.split(':')[1];
  const mark = tile => tile.querySelector('.cr-mark').outerHTML;
  const opens = tile => `data-fc-open="${tile.dataset.csOpen}" aria-haspopup="dialog" aria-label="${safe(tile.getAttribute('aria-label'))}"`;

  const stamps = tiles.filter(t => t.matches('.cs-rowc')).map((tile, i) => {
    const kinds = [...source(keyOf(tile)).querySelectorAll('li')].map(li => li.dataset.kind);
    const earned = kinds.filter(k => k !== 'completed').length;
    return `<li style="--i:${i};--r:${[-3, 2.2, 1.6, -2.4, -1.4][i % 5]}deg"><button type="button" class="fc-stamp fc-${keyOf(tile)}" ${opens(tile)}>
      <span class="fc-stamp-head">${mark(tile)}<strong>${safe(text(tile, '.cs-name'))}</strong></span>
      <span class="fc-stamp-count"><b>${text(tile, '.cs-num b')}</b><span>${text(tile, '.cs-num span')}</span></span>
      <span class="fc-dots" aria-hidden="true">${kinds.map((_, n) => `<i${n < earned ? ' class="on"' : ''}></i>`).join('')}</span>
      <span class="fc-sub">${text(tile, '.cs-sub')}</span></button></li>`;
  });

  const profiles = tiles.filter(t => t.matches('.cs-codec')).map(tile => {
    const minis = [...tile.querySelectorAll('.cs-minis')].flatMap(m => [...m.querySelectorAll(':scope > span')]);
    const mini = name => text(minis.find(m => m.textContent.startsWith(name)) || document.createElement('i'), 'b');
    const big = tile.querySelector('.cs-big');
    const label = text(big, 'small');
    const headline = text(big).slice(0, -label.length).trim();
    const solved = mini('Solved') || headline;
    const facts = [...tile.querySelectorAll('.cs-legend > span')].map(s => text(s));
    if (solved !== headline) facts.push(`${headline} ${label}`);
    if (mini('Points')) facts.push(`${mini('Points')} points`);
    return { tile, solved: +solved, facts, mix: [...tile.querySelectorAll('.cs-mix i')].map(i => [i.className, i.style.width]) };
  });
  const most = Math.max(...profiles.map(p => p.solved));
  const next = courses.querySelector('.cr-next');
  const shelfNote = id => text(courses, `#${id} small`);

  const passport = make('div', 'fc-passport', `
    <div class="fc-cover">
      <p class="fc-cover-title">${icon('i-globe', 34)}<strong>Training passport</strong></p>
      <ul>${[...courses.querySelectorAll('.cs-kpis button')].map(b => `<li><button type="button" data-fc-open="${b.dataset.csOpen}" aria-haspopup="dialog"><b>${text(b, 'b')}</b> <span>${text(b, 'span')}</span></button></li>`).join('')}</ul>
    </div>
    <div class="fc-page fc-academies">
      <div class="fc-page-head"><h3>Academies</h3><p>${shelfNote('csLearn')}</p></div>
      <ul class="fc-stamps">${stamps.join('')}
        ${next ? `<li style="--i:${stamps.length};--r:1.4deg"><p class="fc-stamp fc-next"><span>${text(next, 'b')}</span><strong>${safe(text(next, ':scope > span'))}</strong></p></li>` : ''}</ul>
      <p class="fc-key" aria-hidden="true"><span><i class="on"></i>Badge or certificate</span><span><i></i>Completed</span></p>
    </div>
    <div class="fc-page fc-practice">
      <div class="fc-page-head"><h3>Problem solving</h3><p>${shelfNote('csCode')}</p></div>
      <ul class="fc-profiles">${profiles.map(({ tile, solved, facts, mix }, i) => `<li style="--i:${i}"><button type="button" ${opens(tile)}>
        <span class="fc-profile-head">${mark(tile)}<strong>${safe(text(tile, '.cs-name'))}</strong><b>${solved}</b><span>solved</span></span>
        <span class="fc-bar" aria-hidden="true"><span style="width:${(solved / most * 100).toFixed(1)}%">${mix.length ? mix.map(([c, w]) => `<i class="${c}" style="width:${w}"></i>`).join('') : '<i style="width:100%"></i>'}</span></span>
        ${facts.length ? `<span class="fc-facts">${facts.map(f => `<span>${safe(f)}</span>`).join('')}</span>` : ''}</button></li>`).join('')}</ul>
    </div>`);
  courses.querySelector('.cs-kpis').before(passport);

  // The existing drawer does the listing; focus comes back to the stamp that opened it.
  let opener = null;
  passport.addEventListener('click', event => {
    const button = event.target.closest('[data-fc-open]');
    if (!button) return;
    opener = button;
    [...courses.querySelectorAll('[data-cs-open]')].find(b => b.dataset.csOpen === button.dataset.fcOpen)?.click();
    // The drawer writes the dial's colours inline; match them to the passport's bars.
    document.querySelectorAll('#csDrawer .cs-ring').forEach(ring => ring.style.setProperty('--ring-bg', ring.style.getPropertyValue('--ring-bg').replaceAll('#16a34a', 'var(--easy)').replaceAll('#f59e0b', 'var(--med)').replaceAll('#dc2626', 'var(--hard)')));
  });
  document.getElementById('csDrawer')?.addEventListener('close', () => {
    opener?.focus({ preventScroll: true });
    opener = null;
  });

  /* ---------- Education: the boarding pass ---------- */
  const pass = make('article', 'fc-pass', `
    <div class="fc-pass-main">
      <p class="fc-pass-head"><span>${icon('i-graduation-cap', 18)}Boarding pass</span><span>${safe(text(education, '.edu-degree .edu-label'))}</span></p>
      <div class="fc-ends">
        <p><small>College</small><strong>${safe(text(education, '.edu-college'))}</strong><span>${safe(text(education, '.edu-location'))}</span></p>
        <svg viewBox="0 0 220 76" aria-hidden="true"><path class="fc-arc" d="M10 62C60 6 160 6 210 62"/><path class="fc-arc-on" pathLength="1" d="M10 62C60 6 160 6 210 62"/><circle cx="10" cy="62" r="5"/><circle cx="210" cy="62" r="5"/><g class="fc-plane"><use href="#i-plane" x="-11" y="-11" width="22" height="22"/></g></svg>
        <div class="fc-to"><small>Degree</small><h3>${safe(text(education, '.edu-degree h3'))}</h3><span>${safe(text(education, '.edu-university h3'))}</span></div>
      </div>
    </div>
    <p class="fc-stub"><strong>${text(education, '.edu-year h3')}</strong><span>${text(education, '.edu-year .edu-label')}</span><i aria-hidden="true"></i></p>`);
  education.querySelector('.edu-bento').after(pass);

  /* ---------- Skills: field-ready status, then one request through the stack ---------- */
  const domains = [...stack.querySelectorAll('.tech-domain')].map(d => ({
    name: text(d, 'h5'), count: text(d, '.tech-count'), icon: d.querySelector('.tech-domain-icon').innerHTML, items: [...d.querySelectorAll('.tech-domain-grid > li')]
  }));
  const ai = stack.querySelector('.tech-ai');
  domains.push({ name: text(ai, 'h4'), count: text(ai, '.tech-count'), note: text(ai, '.tech-ai-head p'), icon: ai.querySelector('.tech-ai-mark').innerHTML, items: [...ai.querySelectorAll('.tech-ai-grid > li')], main: true });
  // From what the user sees down to what it runs on; anything new goes last.
  const ORDER = ['Frontend', 'UI & web', 'Backend & APIs', 'AI & agents', 'Data & storage', 'Platform & tooling', 'Infrastructure & DevOps'];
  const rank = d => (ORDER.indexOf(d.name) + 1) || 99;
  domains.sort((a, b) => rank(a) - rank(b));

  const kit = make('div', 'fc-kit', `
    <div class="fc-ready-row">
      <div class="fc-tag"><h3>Work status</h3><p class="fc-live"><i aria-hidden="true"></i>${text(stack, '.s-live')}</p>
        <dl>${[...stack.querySelectorAll('.s-rows > div')].map(r => `<div><dt>${r.querySelector('dt').innerHTML}</dt><dd>${safe(text(r, 'dd'))}</dd></div>`).join('')}</dl></div>
      <div class="fc-list"><h3>How I work</h3><ul>${[...stack.querySelectorAll('.ways > li')].map((li, i) => `<li style="--i:${i}"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><path pathLength="1" d="m7 12.5 3.4 3.4L17.5 8.5"/></svg>${safe(text(li))}</li>`).join('')}</ul></div>
    </div>
    <div class="fc-stack-head"><h3>Technology stack</h3><p>${text(stack, '.tech-stack-heading span')}</p></div>
    <div class="fc-stack"><span class="fc-line" aria-hidden="true"><i></i></span><span class="fc-packet" aria-hidden="true"></span>
      <ol>${domains.map(d => `<li class="fc-layer${d.main ? ' fc-main' : ''}"><span class="fc-node" aria-hidden="true">${d.icon}</span>
        <div class="fc-layer-head"><h4>${safe(d.name)}</h4><p>${d.count}</p>${d.note ? `<p class="fc-layer-note">${safe(d.note)}</p>` : ''}</div>
        <ul>${d.items.map((li, i) => `<li style="--i:${i}">${li.innerHTML.replace(/ class="tech-ai-credential"/, '')}</li>`).join('')}</ul></li>`).join('')}</ol></div>`);
  stack.querySelector('.skills-grid').after(kit);
  const track = kit.querySelector('.fc-stack');
  const layers = [...kit.querySelectorAll('.fc-layer')];
  const nodes = layers.map(l => l.querySelector('.fc-node'));

  /* ---------- Motion ---------- */
  const isOn = () => root.dataset.profileView === 'detailed';
  let frame = 0;
  function travel() {
    frame = 0;
    if (!isOn()) return;
    const top = track.getBoundingClientRect().top;
    const centers = nodes.map(n => { const r = n.getBoundingClientRect(); return r.top + r.height / 2 - top; });
    const first = centers[0], end = centers[centers.length - 1];
    const still = reduced.matches;
    const y = still ? end : Math.min(end, Math.max(first, innerHeight * .6 - top));
    track.style.setProperty('--from', first.toFixed(1) + 'px');
    track.style.setProperty('--span', (end - first).toFixed(1) + 'px');
    track.style.setProperty('--y', y.toFixed(1) + 'px');
    track.style.setProperty('--p', ((y - first) / Math.max(1, end - first)).toFixed(4));
    let now = -1;
    centers.forEach((c, i) => { if (y >= c - 1 && innerHeight * .6 - top >= first) now = i; });
    layers.forEach((l, i) => {
      l.classList.toggle('is-lit', still || i <= now);
      l.classList.toggle('is-now', !still && i === now);
    });
  }
  const queue = () => { if (!frame && isOn()) frame = requestAnimationFrame(travel); };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(track);

  const seen = canObserve ? new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-in');
    seen.unobserve(entry.target);
  }), { rootMargin: '0px 0px -18% 0px' }) : null;

  function sync() {
    seen?.disconnect();
    root.classList.toggle('fc-ready', isOn());
    if (!isOn()) return;
    const animate = canObserve && !reduced.matches;
    [passport, pass, kit].forEach(el => el.classList.toggle('is-animated', animate));
    if (animate) [...passport.children, pass, ...kit.querySelectorAll('.fc-tag,.fc-list')].forEach(el => seen.observe(el));
    travel();
  }
  document.addEventListener('portfolio:viewchange', sync);
  reduced.addEventListener('change', sync);
  document.fonts?.ready.then(queue);
  sync();
})();
