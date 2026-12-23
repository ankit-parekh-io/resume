/* The homepage's alternate views reuse the existing sections and interactive DOM.
   No clones, duplicate IDs, independent resumes, or additional network requests. */
(() => {
  'use strict';
  const root = document.documentElement;
  const content = document.querySelector('#resume-view > .wrap');
  const original = content ? [...content.children] : [];
  // Each reading path has a different emphasis; the default view keeps source order.
  const paths = {
    detailed: ['selected','focus','approach','work','sectors','oss','education','courses','stack','ask'],
    cozy: ['selected','focus','approach','work','stack','oss','sectors','courses','education','ask'],
    minimalist: ['work','selected','focus','stack','education','courses','sectors','oss','approach','ask']
  };
  let lastView = 'classic';
  function sync() {
    if (!content) return;
    const view = root.dataset.profileView || 'classic';
    if (view === lastView) return;
    lastView = view;
    const first = paths[view];
    const ordered = !first ? original :
      [...first.map(id=>original.find(node=>node.id===id)).filter(Boolean),
       ...original.filter(node=>!first.includes(node.id))];
    // Reuse the actual nodes, including their expanded state and handlers.
    ordered.forEach(node=>content.append(node));
  }
  document.addEventListener('portfolio:viewchange',sync);
  sync();
})();

// A single illustrative map follows the active hero. Keep the static panels
// as fallbacks when scripting is unavailable and for the print resume.
(() => {
  const classic = document.querySelector('.hero .wrap');
  const alternate = document.querySelector('.profile-intro-grid');
  if (!classic || !alternate) return;

  const cards = [
    ['code-xml', 'Full Stack Engineering', ['React', 'Node.js', 'FastAPI'], 'UI · API · DB',
      'React renders the interface, Node.js routes requests and FastAPI runs the service logic.'],
    ['cloud', 'Cloud Infrastructure', ['Azure', 'AWS', 'SQS'], 'Async messaging',
      'A queue lets workers process requests in the background and retry failed jobs.'],
    ['bot', 'AI Agents & RAG', ['LangGraph', 'Azure AI Foundry', 'Vector DBs'], 'Plan · Tool · Memory',
      'An agent retrieves relevant passages before choosing a tool or drafting an answer.'],
    ['activity', 'Data & Observability', ['PostgreSQL', 'LangSmith', 'Langfuse'], 'Traces',
      'Traces connect each request to its retrieval steps, model calls and tool results.']
  ];
  const map = document.createElement('figure');
  map.className = 'system-map';
  map.setAttribute('aria-label', 'Engineering system map');
  map.innerHTML = `
    <div class="sm-board">
      <svg class="sm-lines" aria-hidden="true" width="100%" height="100%">
        ${cards.map(() => '<g><path/><path pathLength="100"/><circle r="3"/></g>').join('')}
      </svg>
      <div class="sm-core"><strong>Product system</strong>Build · ship · observe</div>
      ${cards.map(([icon,title,tags,caption],i) => `
        <button class="sm-node" type="button" aria-pressed="false">
          <span class="sm-index">0${i+1}<svg class="ic" width="18" height="18" aria-hidden="true"><use href="#i-${icon}"></use></svg></span>
          <strong>${title}</strong>
          <span class="sm-tags">${tags.map(tag => `<span>${tag}</span>`).join('')}</span>
          <span class="sm-caption">${caption}</span>
        </button>`).join('')}
    </div>
    <div class="sm-detail" aria-live="polite" aria-atomic="true"></div>`;

  const nodes = [...map.querySelectorAll('button')];
  const lines = [...map.querySelectorAll('g')];
  const detail = map.querySelector('.sm-detail');
  const core = map.querySelector('.sm-core');
  function select(index) {
    nodes.forEach((node,i) => {
      node.setAttribute('aria-pressed', String(index === i));
      lines[i].classList.toggle('sm-active', index === i);
    });
    detail.innerHTML = `<strong>0${index+1} · ${cards[index][1]}</strong>${cards[index][4]}`;
  }
  nodes.forEach((node,i) => {
    node.addEventListener('click', () => select(i));
    node.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') select(i);
    });
  });
  select(0);

  // Measure after font, theme or layout changes so wires meet the card edges.
  function route() {
    if (!core.offsetWidth) return;
    nodes.forEach((node,i) => {
      const side = i % 2 ? 1 : -1;
      const vertical = i < 2 ? 1 : -1;
      const x = node.offsetLeft + (side < 0 ? node.offsetWidth : 0);
      const y = node.offsetTop + node.offsetHeight * .45;
      const tx = core.offsetLeft + core.offsetWidth / 2 + side * 8;
      const ty = core.offsetTop + (i < 2 ? 0 : core.offsetHeight);
      const r = Math.max(0, Math.min(10, Math.abs(tx - x) - 1));
      const d = `M${x} ${y} H${tx+side*r} Q${tx} ${y} ${tx} ${y+vertical*r} V${ty}`;
      lines[i].querySelectorAll('path').forEach(path => path.setAttribute('d',d));
      const port = lines[i].querySelector('circle');
      port.setAttribute('cx',x);
      port.setAttribute('cy',y);
    });
  }
  // In the FDE view, customer outcomes come before the technology panel.
  const outcomes = document.getElementById('selected');
  function mount() {
    const view = document.documentElement.dataset.profileView || 'classic';
    if (view === 'detailed' && outcomes) outcomes.after(map);
    else (view === 'classic' ? classic : alternate).append(map);
    route();
  }
  mount();
  document.addEventListener('portfolio:viewchange',mount);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(route);
    [map,core,...nodes].forEach(el => observer.observe(el));
  } else window.addEventListener('resize',route);
})();

/* FDE view: reveal later sections as they enter view and show scroll progress
   in the header. The story hero and its stats render immediately. */
(() => {
  const root = document.documentElement;
  const targets = [document.querySelector('.system-map'),
    ...document.querySelectorAll('#resume-view > .wrap > .row > h2'),
    ...document.querySelectorAll('#selected .stories .alt'),
    ...document.querySelectorAll('#work .c-item')].filter(Boolean);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('fde-in');
        observer.unobserve(entry.target);
      }
    });
  }, {threshold:.12}) : null;
  function sync() {
    observer?.disconnect();
    targets.forEach(el => el.classList.remove('fde-reveal', 'fde-in'));
    if (root.dataset.profileView !== 'detailed' || reduced.matches || !observer) return;
    targets.forEach(el => { el.classList.add('fde-reveal'); observer.observe(el); });
  }
  document.addEventListener('portfolio:viewchange', () => requestAnimationFrame(sync));
  reduced.addEventListener('change', sync);
  sync();
  let progressFrame = 0;
  function updateProgress() {
    progressFrame = 0;
    const distance = document.documentElement.scrollHeight - innerHeight;
    root.style.setProperty('--fde-scroll-progress', `${distance > 0 ? Math.min(100, Math.max(0, scrollY / distance * 100)) : 0}%`);
  }
  window.addEventListener('scroll', () => {
    if (progressFrame || root.dataset.profileView !== 'detailed') return;
    progressFrame = requestAnimationFrame(updateProgress);
  }, {passive:true});
  window.addEventListener('resize', updateProgress);
  document.addEventListener('portfolio:viewchange', () => requestAnimationFrame(updateProgress));
  updateProgress();
})();
