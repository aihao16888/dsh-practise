import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = ['topics.js','lessons.js','experiments.js','diagrams.js','site.js'].map(file =>
  readFileSync(new URL('../frontend/learn/'+file, import.meta.url), 'utf8')).join('\n');

// Exercise routing and generated markup without a browser or a model.
function loadSite(program=source) {
  const items = new Map();
  function element(key) {
    if (!items.has(key)) items.set(key, {
      dataset:{},getBoundingClientRect(){return {top:999}},classList:{toggle(){}, remove(){}}, setAttribute(){}, focus(){},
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
  vm.runInContext(program,context);
  function visit(route) {
    location.hash = '#'+route;
    vm.runInContext('display(location.hash)',context);
    return element('#main').innerHTML;
  }
  return {visit,element,context,topics:vm.runInContext('topics',context)};
}

test('Home is one document. All groups and twenty topic links lead to lessons',()=>{
  const {visit,element,topics}=loadSite();
  const home=visit('path');
  assert.equal(topics.length,20);
  assert.ok(home.includes('id="compare"')&&home.includes('id="layers"'));
  assert.ok(!home.includes('endnav'));
  const path=home.split('id="compare"')[0];
  const groups=[...path.matchAll(/class="groupEntry" href="#read\/s(\d+)"/g)].map(m=>Number(m[1]));
  assert.deepEqual(groups,[1,5,9,13,17]);
  const cards=[...path.matchAll(/href="#read\/s(\d+)"><small>/g)].map(m=>Number(m[1]));
  assert.deepEqual(cards,Array.from({length:20},(_,i)=>i+1));
  assert.equal(home.match(/data-layer="/g).length,20);
  for(const num of cards){
    const id='s'+String(num).padStart(2,'0');
    const body=visit('read/'+id);
    const pager=body.split('class="endnav"')[1].split('</div>')[0];
    assert.equal(pager.includes('上一篇'),num>1);
    assert.equal(pager.includes('下一篇'),num<20);
    assert.doesNotMatch(pager,/#path|#layers|#compare|#practice/);
    assert.ok(body.includes('class="labBox"'));
    assert.ok(element('aside').innerHTML.includes('#read/'+id+'" aria-current="page"'));
    assert.ok(!body.includes('<img'));
    for (const section of ['compare','layers']){
      const doc=visit(section+'/'+id);
      assert.ok(doc.includes('id="path"')&&doc.includes('id="compare"')&&doc.includes('id="layers"'));
      assert.ok(doc.includes('data-layer="'+num+'" aria-pressed="true"'));
    }
  }
  assert.ok(visit('practice').includes('README.md'));
  assert.ok(visit('read/missing').includes('id="path"'));
});

test('Comparison updates in place and shows the right early return',()=>{
  const {visit,element}=loadSite();
  visit('compare/s02');
  for(const [i,line,count] of [[0,394,1],[1,267,0]]){
    const button=element('#switch button'+i);
    element('#comparisonBody').onclick({target:{closest:()=>button}});
    assert.ok(element('#comparisonBody').innerHTML.includes('<i>'+line+'</i>'));
    assert.ok(element('#comparisonBody').innerHTML.includes('进入函数 '+count+' 次'));
  }
});

test('All 80 teaching cases cite a visible line and respond to both controls',()=>{
  const {context,visit,element}=loadSite();
  for(let k=1;k<=20;k++){
    const results=new Set();
    for(const x of [0,1])for(const y of [0,1]){
      const r=vm.runInContext('evaluateLab('+k+',['+x+','+y+'])',context);
      assert.equal(r.facts.length,3);
      const p=vm.runInContext('lessons['+(k-1)+'].parts['+r.part+']',context);
      assert.ok(p.code[r.line-p.start].trim());
      results.add(JSON.stringify(r));
    }
    assert.ok(results.size>=3,'cases for s'+k);
  }
  visit('read/s10');
  const b={dataset:{param:'0',val:'1'},hasAttribute:name=>name==='data-param'};
  element('.labBox').onclick({target:{closest:()=>b}});
  visit('read/s11');
  assert.match(visit('read/s10'),/历史摘要 → 助手指令 → 岗位结果/);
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

test('Each chapter starts with a distinct working diagram and points into its own source',()=>{
  const {visit,context}=loadSite();
  const seen=new Set();
  assert.match(visit('path'),/class="mechanism overviewDiagram"/);
  for(let k=1;k<=20;k++){
    const body=visit('read/s'+String(k).padStart(2,'0'));
    assert.ok(body.indexOf('<svg')>0 && body.indexOf('<svg')<body.indexOf('<figure>'));
    assert.match(body,/<div id="learn"><section class="mechanism"/);
    const cases=vm.runInContext('scenes['+k+'][3]',context);
    const parts=vm.runInContext('lessons['+(k-1)+'].parts',context);
    assert.ok(cases.length>=2);
    const frames=new Set();
    for(const [i,[name,path,p]] of cases.entries()){
      const svg=vm.runInContext('drawing('+k+','+i+')',context);
      assert.ok(parts[p] && svg.includes('第 '+parts[p].focus+' 行'));
      assert.ok(svg.includes('data-source="'+p+'"'));
      assert.doesNotMatch(svg,/NaN|undefined/);
      assert.match(svg,/<path class="(wire|guide)/);
      const picture=svg.split('</desc>')[1].split('</svg>')[0];
      frames.add(picture);
      if(!i)seen.add(picture);
      const edges=vm.runInContext('scenes['+k+'][2]',context);
      for(const segment of path.split(' ')){
        for(let j=1;j<segment.length;j++)assert.ok(edges.some(e=>e.startsWith(segment.slice(j-1,j+1))));
      }
    }
    assert.equal(frames.size,cases.length,'paths for lesson '+k);
  }
  assert.equal(seen.size,20);
});
test('Lesson deep link survives unavailable experiments, diagrams or modern array helpers',()=>{
  for(const fault of ['labView=undefined;bindLab=undefined','diagram=undefined;overview=undefined','labView=()=>{throw Error("lab unavailable")}','Array.prototype.at=undefined']){
    const {visit}=loadSite(source+'\n'+fault);
    const body=visit('read/s01');
    assert.match(body,/<h1>Agent Loop<\/h1>/);
    assert.match(body,/我会搜索/);
    assert.match(body,/agent\.ts/);
  }
});

test('Single-file export ships readable diagrams and code before scripts run',async t=>{
  const {execFileSync}=await import('node:child_process');
  const {mkdtempSync,rmSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const {fileURLToPath}=await import('node:url');
  const dir=mkdtempSync(join(tmpdir(),'learn-export-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'course.html');
  execFileSync(process.execPath,[fileURLToPath(new URL('../frontend/learn/export.mjs',import.meta.url)),file]);
  const html=readFileSync(file,'utf8');
  assert.doesNotMatch(html,/<script src=|<link rel="stylesheet"/);
  const plain=html.split('<script>')[0];
  const parts=plain.split('<article class="plainLesson"').slice(1);
  assert.equal(parts.length,20);
  parts.forEach((part,i)=>{
    assert.ok(part.startsWith(' id="read/s'+String(i+1).padStart(2,'0')+'"'));
    assert.ok(part.indexOf('<svg')>0 && part.indexOf('<figure>')>part.indexOf('<svg'));
  });
  const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
  assert.match(loadSite(js).visit('read/s01'),/class="diagramCanvas"/);
});
