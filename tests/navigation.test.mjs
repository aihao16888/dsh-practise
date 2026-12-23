import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = ['topics.js','lessons.js','site.js'].map(file =>
  readFileSync(new URL('../frontend/learn/'+file, import.meta.url), 'utf8')).join('\n');

// Exercise routing and generated markup without a browser or a model.
function loadSite() {
  const items = new Map();
  function element(key) {
    if (!items.has(key)) items.set(key, {
      dataset:{},classList:{toggle(){}, remove(){}}, setAttribute(){}, focus(){},
      scrollIntoView(){}, innerHTML:'', scrollTop:0
    });
    return items.get(key);
  }
  const location = {hash:'#path',protocol:'file:',pathname:'/index.html'};
  const document = {documentElement:{scrollHeight:1000},
    addEventListener(){}, querySelector:element,
    querySelectorAll(key){
      const count = {'#global a':3, '#tracks a':2, '#switch button':2,'[data-choice]':2}[key] || 0;
      return Array.from({length:count}, (_,i)=>element(key+i));
    }
  };
  const context = vm.createContext({document,location,window:{addEventListener(){},innerHeight:900,scrollY:0},clearInterval});
  element('[data-choice]0').dataset.choice='0';
  element('[data-choice]1').dataset.choice='1';
  vm.runInContext(source,context);
  function visit(route) {
    location.hash = '#'+route;
    vm.runInContext('render()',context);
    return element('#main').innerHTML;
  }
  return {visit,element,context,topics:vm.runInContext('topics',context)};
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
      if(view!=='read') assert.ok(body.includes(t.path+'#L'+t.start+'-L'+t.end));
      if(view!=='read') assert.ok(body.includes('class="line hit"><i>'+t.focus+'</i>'));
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

test('Each topic has a worked example, evidence for each step and two independently checked answers',()=>{
  const {visit,element,context}=loadSite();
  const lessons=vm.runInContext('lessons',context);
  const expected=['0 条','第 394 行','同一次调用在第 267 行提前返回','调用编号','拒绝这次写入','0 条','报告技能不可用','已启动子任务','内存日志已追加','清空后重新整理','按字面保留','通过非空检查','2 项','交还后续逻辑','保留原信号','预约已经登记','按普通依赖处理','查询工具清单','不会','普通提示入口'];
  assert.equal(lessons.length,expected.length);
  for(const [i,c] of lessons.entries()){
    const page=visit('read/s'+String(i+1).padStart(2,'0'));
    assert.ok(c.parts.length>=3);
    assert.ok(page.includes(c.title));
    assert.ok(page.replace(/<\/?code>/g,'').includes(c.q));
    assert.equal(c.examples.length,2);
    for(const branch of c.examples) assert.equal(branch.length,5);
    for(const p of c.parts){
      assert.equal(p.end-p.start+1,p.code.length);
      assert.ok(p.code[p.focus-p.start].trim());
      assert.ok(page.includes(p.path+'#L'+p.start+'-L'+p.end));
      assert.ok(page.includes('class="line hit"><i>'+p.focus+'</i>'));
    }
    const right = c.options.indexOf(expected[i]);
    assert.notEqual(right,-1);
    for(const option of [1-right,right]){
      element('[data-choice]'+option).onclick();
      assert.ok(element('#feedback').innerHTML.includes(option===right?'答对了':'再想一步'));
    }
    element('[data-back]').onclick();
    assert.equal(element('#scrub').value,2);
    element('[data-next]').onclick();
    assert.equal(element('#scrub').value,3);
  }
});
test('Controls change the computed result',()=>{
  const {visit,element}=loadSite();
  visit('read/s13');
  for (const checked of [true,false]){
    element('#serial').onchange({target:{checked}});
    assert.equal(element('#pool').innerHTML.match(/<b>第 /g).length,checked?5:3);
  }
  visit('read/s14');
  element('#delay').oninput({target:{value:5}});
  assert.ok(element('#calc').textContent.includes('实际等待 3 秒'));
  visit('read/s05');
  element('#todo').oninput({target:{value:' 收集岗位 '}});
  assert.ok(element('#verdict').textContent.includes('重复'));
  visit('read/s20');
  element('#prompt').oninput({target:{value:'/unknown'}});
  assert.ok(element('#verdict').textContent.includes('未识别'));
});
