/* Recruiter navigation: local search and single-source page translation. */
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
  // Translate the existing DOM, rather than maintaining a second portfolio.
  const primaryLanguages = [
    ['en','English'],['hi','हिन्दी'],['zh-CN','简体中文'],['ja','日本語'],['ms','Bahasa Melayu'],
    ['de','Deutsch'],['fr','Français'],['es','Español'],['it','Italiano'],['nl','Nederlands'],['sv','Svenska']
  ];
  const moreLanguages = [
    ['ta','தமிழ்'],['te','తెలుగు'],['mr','मराठी'],['gu','ગુજરાતી'],['bn','বাংলা'],['ko','한국어'],
    ['th','ไทย'],['vi','Tiếng Việt'],['id','Bahasa Indonesia'],['zh-TW','繁體中文'],['ar','العربية'],
    ['pt','Português'],['ru','Русский'],['tr','Türkçe'],['pl','Polski']
  ];
  const language = document.createElement('button');
  language.type = 'button';
  language.className = 'recruiter-language';
  language.setAttribute('aria-label','Choose portfolio language');
  language.setAttribute('aria-expanded','false');
  language.setAttribute('aria-controls','portfolio-language-panel');
  language.innerHTML = '<span aria-hidden="true">文</span> <b>EN</b>';
  const panel = document.createElement('div');
  panel.id = 'portfolio-language-panel';
  panel.className = 'portfolio-language-panel';
  panel.hidden = true;
  panel.setAttribute('translate','no');
  panel.setAttribute('aria-label','Portfolio languages');
  const note = document.createElement('p');
  note.className = 'portfolio-language-note';
  note.textContent = 'Machine translation · browser or Google Translate';
  const feedback = document.createElement('div');
  feedback.className = 'portfolio-language-feedback';
  feedback.setAttribute('role','status');
  feedback.setAttribute('translate','no');
  feedback.hidden = true;
  const stateText = document.createElement('span');
  const fallback = document.createElement('a');
  fallback.textContent = 'Open in Google Translate';
  fallback.hidden = true;
  feedback.append(stateText,fallback);
  const sourceOrigin = 'https://ankit-parekh.org';
  const isProxy = location.hostname.endsWith('.translate.goog');
  const currentSource = () => new URL(location.pathname+location.hash,sourceOrigin);
  function translateUrl(code) {
    const url = new URL('https://translate.google.com/translate');
    url.searchParams.set('sl','en'); url.searchParams.set('tl',code);
    url.searchParams.set('u',currentSource().href);
    return url.href;
  }
  let locale = 'en', generation = 0, translator = null, originals = [];
  const cache = new Map();
  function remember(code) {
    try { localStorage.setItem('portfolio.language',code); } catch {}
  }
  function stored() {
    try { return localStorage.getItem('portfolio.language') || 'en'; } catch { return 'en'; }
  }
  function reflect(code) {
    locale = code;
    language.querySelector('b').textContent = code.toUpperCase();
    panel.querySelectorAll('button[data-language]').forEach(button=>{
      const selected = button.dataset.language === code;
      button.setAttribute('aria-pressed',String(selected));
      button.querySelector('[data-check]').textContent = selected ? '✓' : '';
    });
  }
  function translationStatus(message, code='') {
    stateText.textContent = message;
    fallback.hidden = !code;
    if(code) fallback.href = translateUrl(code);
    feedback.hidden = !message;
  }
  const excluded = 'script,style,svg,code,pre,template,textarea,input,[contenteditable], [translate="no"],.recruiter-tools,.recruiter-dialog,.theme-picker-panel,.ask-log,.ask-result,.ask-form,.brand,.brand-mark';
  function capture() {
    const records = [];
    const walker = document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    let node;
    const meaningful = value => /\p{L}/u.test(value) && value.trim().length > 1;
    while((node=walker.nextNode())) {
      if(!node.parentElement || node.parentElement.closest(excluded) || !meaningful(node.nodeValue))continue;
      const textNode=node, original=textNode.nodeValue;
      records.push({original, get:()=>textNode.nodeValue, set:value=>{textNode.nodeValue=value;}});
    }
    for(const el of document.body.querySelectorAll('[aria-label],[title],[alt],[placeholder]')){
      if(el.closest(excluded))continue;
      for(const attr of ['aria-label','title','alt','placeholder']){
        const original=el.getAttribute(attr);
        if(original && meaningful(original))records.push({original,get:()=>el.getAttribute(attr),set:value=>el.setAttribute(attr,value)});
      }
    }
    return records;
  }
  function restore() {
    for(const record of originals){
      if(record.translated !== undefined && record.get()===record.translated)record.set(record.original);
    }
    originals=[]; document.documentElement.lang='en';
  }
  function cleanWords(text) { return text.trim(); }
  // Bounded translation batches retain the original text-node boundaries. If the
  // model changes separators, retry individually instead of risking corrupted DOM.
  async function translateBatch(engine,values) {
    const source=values.map((value,i)=>'⟦'+i+'⟧ '+value).join('\n');
    const output=await engine.translate(source);
    const markers=[...output.matchAll(/⟦(\d+)⟧\s*/g)];
    if(markers.length===values.length && markers.every((m,i)=>Number(m[1])===i)){
      const parts=markers.map((m,i)=>output.slice(m.index+m[0].length,markers[i+1]?.index??output.length).trim());
      if(parts.every(Boolean))return parts;
    }
    const parts=[];
    for(const value of values)parts.push((await engine.translate(value)).trim());
    if(parts.some(value=>!value))throw Error('Empty translation');
    return parts;
  }
  async function selectLanguage(code,automatic=false){
    closeLanguages();
    const turn=++generation;
    if(translator){try{translator.destroy();}catch{} translator=null;}
    restore(); reflect('en');
    if(code==='en'){
      remember('en');translationStatus('');
      if(isProxy)location.assign(currentSource().href);
      return;
    }
    if(!automatic)remember('en');
    const label=primaryLanguages.find(item=>item[0]===code)?.[1]||code;
    translationStatus('Preparing '+label+' translation…',code);
    try{
      const api=window.Translator;
      if(!api || isProxy)throw Error('On-device translation unavailable');
      const options={sourceLanguage:'en',targetLanguage:code==='zh-CN'?'zh-Hans':code};
      const available=await api.availability(options);
      if(turn!==generation)return;
      if(available==='unavailable'||(automatic&&available!=='available'))throw Error('Language model unavailable');
      const engine=await api.create(options);
      if(turn!==generation){engine.destroy();return;}
      translator=engine;
      const records=capture();
      const values=[...new Set(records.map(record=>cleanWords(record.original)))];
      const memory=cache.get(code)||new Map();
      cache.set(code,memory);
      const missing=values.filter(value=>!memory.has(value));
      for(let start=0;start<missing.length;){
        if(turn!==generation)return;
        const batch=[]; let length=0;
        while(start<missing.length&&batch.length<16&&(!batch.length||length+missing[start].length<1300)){
          const value=missing[start++];batch.push(value);length+=value.length;
        }
        const result=await translateBatch(engine,batch);
        if(turn!==generation)return;
        batch.forEach((value,i)=>memory.set(value,result[i]));
        translationStatus('Translating '+label+' · '+Math.round(100*(values.length-missing.length+start)/Math.max(values.length,1))+'%',code);
      }
      if(turn!==generation)return;
      originals=records;
      for(const record of records){
        if(record.get()!==record.original)continue;
        const leading=record.original.match(/^\s*/)[0],trailing=record.original.match(/\s*$/)[0];
        const value=memory.get(cleanWords(record.original));
        if(value){record.translated=leading+value+trailing;record.set(record.translated);}
      }
      document.documentElement.lang=code; reflect(code);remember(code);translationStatus('');
    }catch(error){
      if(turn!==generation)return;
      remember('en');translationStatus('In-page '+label+' translation is unavailable on this browser.',code);
      // A selection is a user request to translate; provide an explicit external
      // fallback rather than silently navigating or sending any private content.
    }finally{
      if(turn===generation&&translator){try{translator.destroy();}catch{}translator=null;}
    }
  }
  for(const [code,label] of primaryLanguages){
    const button=document.createElement('button');button.type='button';button.dataset.language=code;
    const name=document.createElement('span');name.textContent=label;name.lang=code;
    const check=document.createElement('span');check.dataset.check='';check.setAttribute('aria-hidden','true');
    button.append(name,check);button.addEventListener('click',()=>selectLanguage(code));panel.append(button);
  }
  const more=document.createElement('details');
  const summary=document.createElement('summary');summary.textContent='More languages (Google Translate)';
  const extra=document.createElement('div');extra.className='portfolio-language-more';
  for(const [code,label] of moreLanguages){
    const link=document.createElement('a');link.href=translateUrl(code);link.lang=code;link.textContent=label;extra.append(link);
  }
  // Explicit external option for every primary language, including unsupported browsers.
  const google=document.createElement('a');
  google.href='https://translate.google.com/?sl=en&op=websites';
  google.textContent='Other languages…';google.target='_blank';google.rel='noopener noreferrer';
  extra.append(google);more.append(summary,extra);panel.append(more,note);
  function positionLanguages(){
    const bounds=language.getBoundingClientRect(),width=panel.offsetWidth;
    panel.style.left=Math.max(8,Math.min(bounds.right-width,window.innerWidth-width-8))+'px';
    panel.style.top=(bounds.bottom+6)+'px';
    panel.style.maxHeight=Math.max(100,window.innerHeight-bounds.bottom-14)+'px';
  }
  function closeLanguages(focus=false){
    if(panel.hidden)return;
    panel.hidden=true;language.setAttribute('aria-expanded','false');
    if(focus)language.focus({preventScroll:true});
  }
  language.addEventListener('click',()=>{
    if(!panel.hidden){closeLanguages(true);return;}
    panel.hidden=false;language.setAttribute('aria-expanded','true');positionLanguages();
    panel.querySelector('button[aria-pressed="true"]')?.focus({preventScroll:true});
  });
  panel.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeLanguages(true);return;}
    const choices=[...panel.querySelectorAll('button,a,summary')].filter(el=>el.getClientRects().length);
    const i=choices.indexOf(document.activeElement);
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){
      event.preventDefault();choices[(i+(event.key==='ArrowDown'?1:-1)+choices.length)%choices.length]?.focus();
    }
  });
  document.addEventListener('pointerdown',event=>{
    if(!panel.hidden&&!panel.contains(event.target)&&!language.contains(event.target))closeLanguages();
  });
  window.addEventListener('resize',()=>{if(!panel.hidden)positionLanguages();});
  window.addEventListener('scroll',()=>{if(!panel.hidden)closeLanguages();},{passive:true});
  document.body.append(panel,feedback);
  reflect('en');
  const previousLocale=stored();
  if(previousLocale!=='en'&&primaryLanguages.some(([code])=>code===previousLocale))queueMicrotask(()=>selectLanguage(previousLocale,true));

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
    }
  }
  const paths=['/','/open-source-projects/','/blog/'];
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
