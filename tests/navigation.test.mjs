import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = ['topics.js','site.js'].map(file =>
  readFileSync(new URL('../frontend/learn/'+file, import.meta.url), 'utf8')).join('\n');

// Exercise routing and generated markup without a browser or a model.
function loadSite() {
  const items = new Map();
  function element(key) {
    if (!items.has(key)) items.set(key, {
      classList:{toggle(){}, remove(){}}, setAttribute(){}, focus(){},
      scrollIntoView(){}, innerHTML:'', scrollTop:0
    });
    return items.get(key);
  }
  const location = {hash:'#path',protocol:'file:'};
  const document = {
    addEventListener(){}, querySelector:element,
    querySelectorAll(key){
      const count = {'#global a':3, '#tracks a':2, '#switch button':2}[key] || 0;
      return Array.from({length:count}, (_,i)=>element(key+i));
    }
  };
  const context = vm.createContext({document,location,window:{addEventListener(){}}});
  vm.runInContext(source,context);
  function visit(route) {
    location.hash = '#'+route;
    vm.runInContext('render()',context);
    return element('#main').innerHTML;
  }
  return {visit,element,topics:vm.runInContext('topics',context)};
}

test('The site opens on the full map, with one persistent catalog across all three views',()=>{
  const {visit,element,topics}=loadSite();
  assert.equal(topics.length,20);
  const home=visit('path');
  assert.equal(home.match(/class="band /g).length,5);
  assert.equal(home.match(/href="#read\/s/g).length,20);
  const architecture=visit('layers');
  assert.equal(architecture.match(/href="#layers\/s/g).length,20);
  for(const [i,t] of topics.entries()){
    const id='s'+String(i+1).padStart(2,'0');
    assert.equal(t.end-t.start+1,t.code.length);
    assert.ok(t.code[t.focus-t.start].trim().length);
    assert.ok(architecture.includes('#layers/'+id+'"'));
    for (const view of ['read','compare','layers']) {
      const body=visit(view+'/'+id);
      const aside=element('aside').innerHTML;
      assert.equal(aside.match(/<a /g).length,20);
      assert.ok(aside.includes('#'+view+'/'+id+'" aria-current="page"'));
      assert.equal(element('#global a1').href,'#compare/'+id);
      assert.equal(element('#global a2').href,'#layers/'+id);
      assert.ok(body.includes(t.path+'#L'+t.start+'-L'+t.end));
      assert.ok(body.includes('class="line hit"><i>'+t.focus+'</i>'));
      assert.ok(!body.includes('<img'));
    }
  }
  assert.ok(visit('practice').includes('README.md'));
  assert.equal(visit('read/missing'),home);
});
test('Tool use changes both explanation and code on rejection',()=>{
  const {visit,element}=loadSite();
  assert.ok(visit('compare/s02').includes('<i>394</i>'));
  element('#switch button1').onclick();
  assert.match(element('#main').innerHTML,/进入函数 0 次/);
  assert.ok(element('#main').innerHTML.includes('<i>267</i>'));
  element('#switch button0').onclick();
  assert.match(element('#main').innerHTML,/进入函数 1 次/);
  assert.ok(element('#main').innerHTML.includes('<i>394</i>'));
});
