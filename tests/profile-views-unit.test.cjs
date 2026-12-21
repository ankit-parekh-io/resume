const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const script = fs.readFileSync('js/site-theme.js','utf8');
function theme(enabled, initial, failStorage=false){
  const events = {}, calls = [];
  const root = {dataset:{},style:{}};
  const data = {...initial};
  const sandbox={
    document:{documentElement:root,currentScript:{hasAttribute:()=>enabled},readyState:'loading',
      addEventListener(){},dispatchEvent(e){calls.push(e)}},
    window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener:(name,fn)=>events[name]=fn},
    localStorage:{getItem(k){if(failStorage)throw Error('blocked'); return data[k]??null}},
    CustomEvent:class {constructor(type,options){this.type=type;this.detail=options.detail;}}
  };
  vm.runInNewContext(script,sandbox);
  return {root,data,events,calls};
}
for(const view of ['classic','detailed','cozy','minimalist']){
  const t=theme(true,{'portfolio.view':view,theme:'dark','portfolio.palette':'forest'});
  assert.equal(t.root.dataset.profileView,view);
  assert.equal(t.root.dataset.theme,'dark');
  assert.equal(t.root.dataset.palette,'forest');
  t.data['portfolio.view']='minimalist';
  t.events.storage({key:'portfolio.view'});
  assert.equal(t.root.dataset.profileView,'minimalist');
  t.data.theme='light';
  t.events.storage({key:'theme'});
  assert.equal(t.root.dataset.theme,'light');
  assert.equal(t.root.dataset.profileView,'minimalist');
}
assert.equal(theme(true,{'portfolio.view':'bad'}).root.dataset.profileView,'classic');
assert.equal(theme(true,{},true).root.dataset.profileView,'classic');
assert.equal(theme(false,{'portfolio.view':'cozy'}).root.dataset.profileView,undefined);
const ids=['focus','approach','work','selected','sectors','oss','education','courses','stack','ask'];
const nodes=ids.map(id=>({id}));
const children=[...nodes];
const handlers={};
const root={dataset:{profileView:'classic'}};
const content={children,append(node){children.splice(children.indexOf(node),1);children.push(node)}};
vm.runInNewContext(fs.readFileSync('js/profile-views.js','utf8'),{document:{documentElement:root,querySelector:()=>content,addEventListener:(name,fn)=>handlers[name]=fn}});
assert.deepEqual(children,nodes);
for(const view of ['cozy','detailed','minimalist']){
  root.dataset.profileView=view;
  handlers['portfolio:viewchange']();
  assert.deepEqual(children.map(n=>n.id).slice(0,5),['selected','work','oss','focus','approach']);
  assert.equal(new Set(children).size,nodes.length);
  assert(children.every(n=>nodes.includes(n)));
}
root.dataset.profileView='classic';
handlers['portfolio:viewchange']();
assert.deepEqual(children,nodes);
console.log('PASS: theme/view independence, valid/default/invalid/storage-blocked preferences, cross-tab changes, homepage isolation, original node order and identity');
