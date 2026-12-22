/* Recruiter navigation: local search and an independent German profile. */
(() => {
  'use strict';
  const root = document.documentElement;
  const german = root.lang === 'de';
  const t = (en, de) => german ? de : en;
  const header = document.querySelector('header.top, header.project-header, header.de-header');
  if (!header || header.querySelector('.recruiter-tools')) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = '/css/header-tools.css';
  document.head.append(css);
  const tools = document.createElement('div');
  tools.className = 'recruiter-tools';
  const platform = navigator.platform || '';
  const shortcut = /Mac|iPhone|iPad/.test(platform) ? '⌘ K' : 'Ctrl K';
  const trigger = document.createElement('button');
  trigger.type = 'button'; trigger.className = 'recruiter-search';
  trigger.setAttribute('aria-label', t('Search portfolio', 'Portfolio durchsuchen'));
  trigger.setAttribute('aria-keyshortcuts', 'Control+K Meta+K');
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/></svg><span></span><kbd></kbd>';
  trigger.querySelector('span').textContent = t('Search', 'Suche');
  trigger.querySelector('kbd').textContent = shortcut;
  const language = document.createElement('a');
  language.className = 'recruiter-language'; language.href = german ? '/' : '/de/';
  language.lang = german ? 'en' : 'de';
  language.hreflang = language.lang;
  language.textContent = german ? 'EN' : 'DE';
  language.setAttribute('aria-label', german ? 'English portfolio' : 'Deutsch – Berufsprofil');
  language.title = german ? 'English portfolio' : 'Deutsches Berufsprofil';
  tools.append(trigger, language);
  const theme = header.querySelector('[data-site-theme], #theme');
  if (theme) theme.before(tools);
  else (header.querySelector('nav') || header.firstElementChild || header).append(tools);

  const dialog = document.createElement('dialog');
  dialog.className = 'recruiter-dialog';
  dialog.setAttribute('aria-labelledby', 'recruiter-search-title');
  dialog.innerHTML = '<div class="recruiter-dialog-head"><h2 id="recruiter-search-title"></h2><button type="button" class="recruiter-close" aria-label="Close">×</button></div><label for="recruiter-query"></label><input type="search" id="recruiter-query" autocomplete="off" spellcheck="false"><p class="recruiter-status" role="status"></p><ul class="recruiter-results"></ul>';
  dialog.querySelector('h2').textContent = t('Find something in my portfolio', 'Portfolio durchsuchen');
  dialog.querySelector('label').textContent = t('Search experience, projects, skills and articles', 'Berufserfahrung, Projekte, Kenntnisse und Artikel suchen');
  dialog.querySelector('button').setAttribute('aria-label', t('Close search', 'Suche schließen'));
  const input = dialog.querySelector('input');
  input.placeholder = t('Try SOP Co-Pilot, Angular or Berlin', 'z. B. SOP Co-Pilot, Angular oder Berlin');
  const status = dialog.querySelector('.recruiter-status');
  const list = dialog.querySelector('.recruiter-results');
  document.body.append(dialog);
  const entries = new Map();
  const clean = value => value.replace(/\s+/g, ' ').trim();
  const norm = value => clean(value).toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/ß/g,'ss').replace(/[-‐‑‒–—−]/g,' ');
  function add(title, href, text, category) {
    const url = new URL(href, location.origin);
    if (url.origin !== location.origin || !title) return;
    const key = url.pathname + url.hash;
    // The curated aliases must survive extracting the same destination from HTML.
    // Keep one result per URL, but combine both sets of searchable terms.
    const previous = entries.get(key);
    const haystack = [previous?.haystack, norm(title+' '+text+' '+category)].filter(Boolean).join(' ');
    entries.set(key, {title:clean(title), href:key, text:clean(text), category, haystack});
  }
  [
    ['Experience / Berufserfahrung','/#work','Bluemeteor Forto Berlin Germany Deutschland Amazon Codifyd employment career'],
    ['Selected work / Fallstudien','/#selected','SOP Co-Pilot AI multi-agent assistant RAG SKU catalog mapping governance approvals'],
    ['Skills / Kenntnisse','/#stack','Angular React TypeScript Next.js Node.js NestJS Python AI MCP RAG'],
    ['Open-source projects','/open-source-projects/','Repositories software engineering projects'],
    ['Engineering blog','/blog/','Articles technical writing'],
    ['German profile / Deutsches Berufsprofil','/de/','Deutsch Germany Deutschland Berlin Lebenslauf'],
    ['Resume (PDF) / Lebenslauf','/AnkitParekh_Resume.pdf','CV resume PDF'],
    ['Contact / Kontakt','/#contact','Email LinkedIn availability relocation']
  ].forEach(([title,href,desc])=>add(title,href,desc,t('Quick link','Direktlink')));
  function indexPage(doc, path) {
    const textOf = node => clean(node?.textContent || '');
    if (path === '/') {
      doc.querySelectorAll('main section[id]').forEach(section => {
        if (section.id === 'ask') return;
        const heading = section.querySelector('h2');
        if (heading) add(textOf(heading), '/#'+section.id, textOf(section), 'Portfolio');
      });
    } else if (path === '/open-source-projects/') {
      doc.querySelectorAll('article.project[id]').forEach(card=>add(textOf(card.querySelector('h3')),path+'#'+card.id,textOf(card),'Open source'));
    } else if(path === '/blog/') {
      doc.querySelectorAll('article.card').forEach(card=>{
        const link=card.querySelector('h2 a');
        if(link) add(textOf(link),link.getAttribute('href'),textOf(card.querySelector('.card-summary')),'Blog');
      });
    } else if (path === '/de/') {
      doc.querySelectorAll('main section[id]').forEach(section=>add(textOf(section.querySelector('h2')),path+'#'+section.id,textOf(section),'Deutsch'));
    }
  }
  const paths=['/','/open-source-projects/','/blog/','/de/'];
  const current = location.pathname.replace(/index\.html$/, '');
  if(paths.includes(current)) indexPage(document,current);
  let pending, loading=false, incomplete=false;
  function loadIndex() {
    if (pending) return;
    loading=true;
    pending=Promise.allSettled(paths.filter(path=>path!==current).map(async path=>{
      const response=await fetch(path,{credentials:'same-origin'});
      if(!response.ok) throw Error('Index unavailable');
      indexPage(new DOMParser().parseFromString(await response.text(),'text/html'),path);
    })).then(results=>{
      loading=false; incomplete=results.some(r=>r.status==='rejected');
      if(dialog.open) render();
    });
  }
  function render() {
    const words=norm(input.value).split(' ').filter(Boolean);
    const matches=[...entries.values()].filter(x=>words.every(word=>x.haystack.includes(word)))
      .map(x=>({ ...x, score:words.reduce((n,w)=>n+(norm(x.title).includes(w)?5:1),0)}))
      .sort((a,b)=>b.score-a.score).slice(0,12);
    list.replaceChildren();
    for (const entry of matches) {
      const item=document.createElement('li'), link=document.createElement('a'), title=document.createElement('strong'), note=document.createElement('small');
      link.href=entry.href; title.textContent=entry.title; note.textContent=entry.category;
      link.append(title,note);item.append(link);list.append(item);
    }
    status.textContent = loading ? t('Loading additional results…','Weitere Ergebnisse werden geladen…') :
      matches.length ? t(matches.length+' results',matches.length+' Ergebnisse') :
      t('No matches. Try a different term.','Keine Treffer. Bitte einen anderen Suchbegriff eingeben.');
    if(incomplete&&!loading) status.textContent += t(' Some pages could not be indexed.',' Einige Seiten konnten nicht durchsucht werden.');
  }
  let previous;
  function show(){
    if(dialog.open)return;
    previous=document.activeElement;
    dialog.showModal(); input.value=''; loadIndex(); render(); input.focus();
  }
  trigger.addEventListener('click',show);
  dialog.querySelector('button').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>{if(previous instanceof HTMLElement)previous.focus({preventScroll:true});});
  input.addEventListener('input',render);
  list.addEventListener('click',event=>{if(event.target.closest('a'))dialog.close();});
  dialog.addEventListener('keydown',event=>{
    // Close before the page-level theme, mobile-nav or resume Escape handlers run.
    if(event.key==='Escape'){
      event.preventDefault(); event.stopPropagation(); dialog.close(); return;
    }
    const links=[...list.querySelectorAll('a')];
    if(!links.length)return;
    const i=links.indexOf(document.activeElement);
    if(event.key==='ArrowDown'){event.preventDefault();links[(i+1)%links.length].focus();}
    else if(event.key==='ArrowUp'){event.preventDefault();if(i<=0)input.focus();else links[i-1].focus();}
    else if(event.key==='Enter'&&document.activeElement===input){event.preventDefault();links[0].click();}
  });
  document.addEventListener('keydown',event=>{
    if((event.ctrlKey||event.metaKey)&&!event.altKey&&event.key.toLowerCase()==='k'){
      event.preventDefault();show();
    }
  });
})();
