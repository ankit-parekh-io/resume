// Each profile view has its own address: a shared /fde/ link opens the FDE view, the home page
// keeps the saved view and moves the address to match, and pages without views are untouched.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const script = fs.readFileSync('js/site-theme.js', 'utf8');
function load(pathname, saved, enabled = true) {
  const root = {dataset: {}, style: {}}, moves = [];
  let title = '';
  vm.runInNewContext(script, {
    document: {documentElement: root, currentScript: {hasAttribute: () => enabled}, readyState: 'loading',
      addEventListener() {}, dispatchEvent() {}, querySelector: () => null, querySelectorAll: () => [],
      get title() { return title; }, set title(value) { title = value; }},
    window: {matchMedia: () => ({matches: false, addEventListener() {}}), addEventListener() {}},
    localStorage: {getItem: key => saved[key] ?? null, setItem() {}},
    location: {pathname, search: '', hash: '#work'},
    history: {state: null, replaceState: (s, t, url) => moves.push(url), pushState: (s, t, url) => moves.push('push ' + url)},
    CustomEvent: class { constructor(type, options) { this.detail = options.detail; } }
  });
  return {view: root.dataset.profileView, title, moves};
}
const fde = load('/fde/', {'portfolio.view': 'cozy'});
assert.equal(fde.view, 'detailed');
assert.equal(fde.title, 'Ankit Parekh | Principal Forward Deployed Engineer');
assert.deepEqual(fde.moves, []);
assert.equal(load('/frontend-architect/', {}).view, 'cozy');
assert.equal(load('/ai-engineer/index.html', {}).view, 'minimalist');
const home = load('/', {'portfolio.view': 'minimalist'});
assert.equal(home.view, 'minimalist');
assert.deepEqual(home.moves, ['/ai-engineer/#work']);
const fresh = load('/', {});
assert.equal(fresh.view, 'classic');
assert.deepEqual(fresh.moves, []);
const blog = load('/blog/', {'portfolio.view': 'cozy'}, false);
assert.equal(blog.view, undefined);
assert.deepEqual(blog.moves, []);
console.log('PASS: shared view links, saved view on the home page, address sync and pages without views');
