// Build one static page per profile view (/fde/, /frontend-architect/, /ai-engineer/) from the
// staged home page, so each view has its own shareable URL, title, description and link preview.
// Run on staged output after stage-analytics.mjs. The view list lives in js/site-theme.js.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {join} from 'node:path';
import vm from 'node:vm';

const root = process.argv[2];
assert.ok(root, 'Usage: stage-profile-views.mjs <staged-site>');
const base = 'https://ankit-parekh.org';
const theme = readFileSync(join(root, 'js/site-theme.js'), 'utf8');
const source = theme.match(/const views = (\[[\s\S]*?\n {2}\]);/);
assert.ok(source, 'views list not found in js/site-theme.js');
const views = vm.runInNewContext(source[1]);
const home = readFileSync(join(root, 'index.html'), 'utf8');
const esc = text => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function swap(html, regex, value, label) {
  assert.match(html, regex, 'index.html: missing ' + label);
  return html.replace(regex, (_, before, after) => before + value + after);
}

const classic = views.find(v => v.id === 'classic');
assert.equal(classic.path, '/');
assert.ok(home.includes('<title>' + esc(classic.title) + '</title>'), 'home title must match the Detailed view title in js/site-theme.js');

let count = 0;
for (const view of views.filter(v => v.path !== '/')) {
  assert.match(view.path, /^\/[a-z-]+\/$/);
  assert.ok(view.title.length > 25 && view.title.length < 75, view.id + ': title length');
  assert.ok(view.description.length > 90 && view.description.length < 185, view.id + ': description length');
  const url = base + view.path;
  let html = home;
  html = swap(html, /(<title>)[^<]*(<\/title>)/, esc(view.title), 'title');
  html = swap(html, /(<meta name="description" content=")[^"]*(")/, esc(view.description), 'description');
  html = swap(html, /(<meta property="og:title" content=")[^"]*(")/, esc(view.title), 'og:title');
  html = swap(html, /(<meta property="og:description" content=")[^"]*(")/, esc(view.description), 'og:description');
  html = swap(html, /(<link rel="canonical" href=")[^"]*(")/, url, 'canonical');
  html = swap(html, /(<meta property="og:url" content=")[^"]*(")/, url, 'og:url');
  for (const tag of ['twitter:title', 'twitter:description']) {
    const value = tag.endsWith('title') ? view.title : view.description;
    html = html.replace(new RegExp('(<meta name="' + tag + '" content=")[^"]*(")'), (_, a, b) => a + esc(value) + b);
  }
  // The page lives one folder down, so make the home page's relative asset paths root-absolute.
  html = html.replace(/(\s(?:href|src)=")(?![a-z][a-z0-9+.-]*:|\/|#)([^"]+\.(?:css|js|json|png|webp|svg|jpg|ico|html)(?:\?[^"]*)?)"/gi, '$1/$2"');
  // Mark this view's link as the current page, for readers without scripting too.
  html = html.replace(/(<a href="[^"]*" data-view-link="[a-z]+") aria-current="page"/g, '$1');
  const link = new RegExp('(<a href="' + view.path.replace(/\//g, '\\/') + '" data-view-link="' + view.id + '")');
  assert.match(html, link, view.id + ': visible view link missing');
  html = html.replace(link, '$1 aria-current="page"');
  assert.ok(!/(?:href|src)="(?:css|js|favicons)\//.test(html), view.id + ': relative asset path left');
  mkdirSync(join(root, view.path), {recursive: true});
  writeFileSync(join(root, view.path, 'index.html'), html);
  count++;
}

// Let search engines find the view pages.
const sitemapFile = join(root, 'sitemap.xml');
let sitemap = readFileSync(sitemapFile, 'utf8');
for (const view of views.filter(v => v.path !== '/')) {
  const loc = '<loc>' + base + view.path + '</loc>';
  if (!sitemap.includes(loc)) sitemap = sitemap.replace('</urlset>', '  <url>' + loc + '</url>\n</urlset>');
}
writeFileSync(sitemapFile, sitemap);
console.log('PASS ' + count + ' profile view pages staged with their own URL, title and description');
