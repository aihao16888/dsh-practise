import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';

const root=new URL('../frontend/learn/',import.meta.url);
const read=file=>readFileSync(new URL(file,root),'utf8');
const page=read('index.html');
import {assemble} from '../frontend/learn/assemble.mjs';
const source=assemble(page).join('\n');
const {home,path,lesson,steps,traces,topics,lessons,sidebar,id,traceView}=vm.runInNewContext(source+'\n;({home,path,lesson,steps,traces,topics,lessons,sidebar,id,traceView})');
const banned=/岗位|深圳|搜索|求职|招聘|广州|实战|#practice|jobs\.web/;
test('Home, directory, and lessons are separate theory views',()=>{
  assert.doesNotMatch(page+source,banned);
  assert.match(page,/class="brand" href="#home"/);
  assert.match(home(),/href="#path">进入学习路径/);
  assert.doesNotMatch(home(),/class="lesson"|class="trace"|Agent Loop|class="band /);
  assert.equal((home().match(/href="#read\//g)||[]).length,5);
  assert.equal((home().match(/href="#group-/g)||[]).length,5);
  assert.doesNotMatch(path(),/class="trace"|class="hero"|class="pager"/);
  assert.match(path(),/id="compare"/);assert.match(path(),/id="layers"/);
  assert.equal(topics.length,20);assert.equal(lessons.length,20);assert.equal(traces.length,20);
});
test('Every topic opens from the path and sidebar, with adjacent lessons only',()=>{
  for(let n=1;n<=20;n++){
    const ref='href="#read/'+id(n)+'"';
    assert.ok(path().includes(ref+'><small>'));
    assert.ok(sidebar(n).includes(ref+' aria-current="page"'));
    const body=lesson(n,true),nav=body.split('class="pager"')[1].split('</div>')[0];
    const {buildSteps,buildUrl,buildIndex}=vm.runInNewContext(source+'\n;({buildSteps,buildUrl,buildIndex})');
    const pos=buildIndex(n);
    assert.equal(nav.includes('上一篇'),pos>0);
    assert.equal(nav.includes('下一篇'),pos+1<buildSteps.length);
    for(const row of [buildSteps[pos-1],buildSteps[pos+1]])if(row)assert.ok(nav.includes(buildUrl(row[0])));
    assert.ok(body.indexOf('<svg')>0&&body.indexOf('<svg')<body.indexOf('<figure'));
    assert.ok(body.includes(lessons[n-1].options[lessons[n-1].correct]));
    for(const p of lessons[n-1].parts){
      assert.equal(p.end-p.start+1,p.code.length);assert.ok(body.includes(p.path));
    }
  }
});
test('Every arrow points to a nonempty source line and both endpoints exist',()=>{
  let count=0;
  traces.forEach(({scenarios:branches},j)=>{
    const used=new Set();
    const pictures=new Set();
    Object.keys(branches).forEach((key,v)=>{
      count++;
      const items=steps(j+1,v),out=traceView(j+1,v);
      assert.equal(items.length,(out.match(/data-row="/g)||[]).length);
      assert.doesNotMatch(out,/="undefined"|NaN/);
      pictures.add(out.split('class="sequence">')[1].split('class="stepbar"')[0]);
      for(const r of items){
        assert.ok(r.owners[r.from]&&r.owners[r.to]);assert.ok(r.part.code[r.line-r.part.start].trim());
        assert.ok(out.includes('L'+r.line));used.add(r.idx);
      }
    });
    assert.equal(pictures.size,Object.keys(branches).length);
    assert.equal(used.size,lessons[j].parts.length,'source coverage in '+id(j+1));
  });
  assert.equal(count,67);
});
test('Control paths change the actual calls and returns',()=>{
  const lines=(n,v)=>Array.from(steps(n,v),s=>s.line);
  assert.deepEqual(lines(1,5),[335,338]);
  assert.equal(lines(1,0).filter(line=>line===710).length,2);
  assert.equal(lines(1,4).filter(line=>line===710).length,1);
  assert.ok(lines(2,0).includes(394));assert.ok(!lines(2,1).includes(394));
  assert.ok(lines(2,1).includes(267));assert.ok(lines(10,1).includes(578));
  assert.ok(!lines(10,2).includes(590));assert.ok(lines(10,2).includes(592));
  assert.ok(!lines(9,1).includes(493));assert.ok(lines(15,0).includes(78));
  assert.ok(lines(20,2).includes(432));assert.ok(!lines(20,2).includes(412));
});
test('Offline export preserves the landing page, all chapters and source with scripts removed',t=>{
  const dir=mkdtempSync(join(tmpdir(),'learn-export-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'course.html');
  execFileSync(process.execPath,[fileURLToPath(new URL('export.mjs',root)),file]);
  const html=readFileSync(file,'utf8');
  assert.doesNotMatch(html,banned);
  assert.doesNotMatch(html,/<script src=|<link rel="stylesheet"/);
  const plain=html.split('<script>')[0];
  assert.ok(plain.includes('id="route"')&&plain.includes('final_response'));
  assert.ok(plain.includes('id="home"')&&plain.includes('id="path"'));
  const parts=plain.split('<section class="plain" id="read/').slice(1);
  assert.equal(parts.length,21);
  assert.ok(parts.pop().startsWith('s03/hooks'));
  parts.forEach((part,i)=>{
    assert.ok(part.startsWith(id(i+1)+'"'));
    assert.ok(part.indexOf('<svg')>0 && part.indexOf('<figure ')>part.indexOf('<svg'));
  });
  const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
  assert.equal(vm.runInNewContext(js+'\n;home()'),home());
});

test('A design question, examples and trade-offs precede the TS reader in every lesson',()=>{
  const guide=vm.runInNewContext(source+'\n;teaching');
  assert.equal(guide.length,lessons.length);
  for(const [i,g] of guide.entries()){
    const body=lesson(i+1,true);
    let last=0;
    const [intro,explain]=g.learn.split('<!-- graphic -->');
    assert.ok(intro.includes('？')&&intro.includes('\n\n')&&explain?.trim(),id(i+1));
    const article=vm.runInNewContext(source+'\n;articleText');
    for(const item of [article(i+1,intro),'<svg',article(i+1,explain),'class="trace"','class="basics"','class="translation"','class="excerpt"']){
      const at=body.indexOf(item);
      assert.ok(at>last,id(i+1)+' '+item);last=at;
    }
    assert.equal(g.examples.length,traces[i].scenarios.length);

    for(const [j,[input,effect]] of g.examples.entries()){
      const diagram=traceView(i+1,j);
      assert.ok(input&&effect&&diagram.includes(input)&&diagram.includes(effect));
      for(const step of steps(i+1,j))assert.ok(step.action&&diagram.includes(step.action));
    }
  }
});
test('Quoted expressions occur verbatim on the annotated line of every excerpt',()=>{
  const guide=vm.runInNewContext(source+'\n;teaching');
  for(const [i,g] of guide.entries()){
    const parts=lessons[i].parts;
    const covered=new Set();
    for(const part of parts)for(const [line,[token,meaning]] of Object.entries(part.notes)){
      const matches=parts.filter(p=>p.path===part.path&&line>=p.start&&line<=p.end);
      assert.equal(matches.length,1);
      const p=matches[0];covered.add(p);
      assert.ok(token&&meaning&&p.code[line-p.start].includes(token),id(i+1)+' '+line+' '+token);
      assert.ok(lesson(i+1,true).includes('data-file="'+p.path+'" data-gloss="'+line+'"'));
    }
    assert.equal(covered.size,parts.length);
  }
});
test('Chinese and source labels describe the same steps and edges across all branches',()=>{
  const get=vm.runInNewContext(source+'\n; (n,v,s)=>{useSymbols=s;return sequence(n,v,0)}');
  const wires=s=>s.match(/<path class="wire[^>]+>/g);
  for(let n=1;n<=20;n++)for(const v of traces[n-1].scenarios.keys()){
    const prose=get(n,v,false),names=get(n,v,true);
    assert.notEqual(prose,names);assert.deepEqual(wires(prose),wires(names));
    assert.deepEqual(prose.match(/>L\d+</g),names.match(/>L\d+</g));
  }
});

test('Each chapter supports four separate activities, including a new counterfactual',()=>{
  for(let n=1;n<=20;n++){
    const [learn,simulate,src,explore]=['learn','simulate','source','explore'].map(mode=>lesson(n,false,mode));
    for(const body of [learn,simulate,src,explore]){
      for(const title of ['学习','模拟','源码分析','深入探索'])assert.ok(body.includes('>'+title+'</a>'));
    }
    assert.ok(!learn.includes('<figure')&&!learn.includes('class="trace"')&&learn.includes('<svg'));
    assert.ok(simulate.includes('class="trace"')&&src.includes('<figure')&&!src.includes('class="trace"'));
    assert.ok(explore.includes('查看推导')&&explore.includes('data-answer'));
  }
});
test('Fixed flow wins for a known field. A loop can follow references but needs a bound',()=>{
  const run=vm.runInNewContext(source+'\n;loopLab.run');
  assert.ok(run(0,0).done);
  assert.equal(run(1,1).events.at(-1).requests,0);
  assert.equal(run(1,2).events.at(-1).requests,2);
  assert.equal(run(2,0).done,false);
  assert.equal(run(2,1).done,false);
  const extended=run(2,1,2,true);
  assert.equal(extended.events.at(-1).text,'已发布第 3 版');
  assert.equal(extended.events.at(-1).requests,0);
  assert.equal(run(2,2,1).done,false);
  assert.equal(run(2,2,2).events.at(-1).text,'已发布第 3 版');
  for(const limit of [1,2,3]){
    const result=run(3,2,limit);assert.ok(!result.done);
    assert.equal(result.events.at(-1).reads,limit);
  }
});
test('Web reader fetches only the requested lesson, caches it and matches the export',async()=>{
  const seen=[];
  const browser=[...page.matchAll(/<script src="([^"]+)"/g)].map(m=>read(m[1])).join('\n');
  const get=vm.runInNewContext(browser+'\n;async n=>{await loadChapter(n);return lesson(n)}',{
    location:{protocol:'http:'},fetch:async path=>{seen.push(path);return {ok:true,text:()=>read(path)}}
  });
  assert.equal(seen.length,0);
  for(let n=1;n<=20;n++){
    assert.equal(await get(n),lesson(n));
    assert.equal(await get(n),lesson(n));
    assert.equal(seen.length,n*3);
  }
});

test('A single Session.run carries the same question and only committed results into the next request',()=>{
  const {walkthrough,routeView,trailSources,trailCases}=vm.runInNewContext(source+'\n;({walkthrough,routeView,trailSources,trailCases})');
  const refs=new Set();
  for(const [key,req,reads] of [['lookup',2,1],['pair',2,2],['denied',2,0],['given',1,0]]){
    const frames=walkthrough(key),last=frames.at(-1),get=k=>frames.find(f=>f.key===k);
    assert.equal(last.requests,req);assert.equal(last.reads,reads);assert.equal(last.key,'return');
    assert.equal(get('first').requestsData.length,1);
    assert.equal(get('first').requestsData[0].length,1);
    assert.equal(get('first').requestsData[0][0][1],trailCases[key].question);
    assert.equal(get('sdk').requests,0);
    assert.equal(last.data[1][1],'completed');
    for(const [i,f] of frames.entries()){
      const rendered=routeView(key,i);
      assert.ok(rendered.includes(f.title)&&rendered.includes('aria-current="step"'));
      assert.equal((rendered.match(/class="arrowTap"/g)||[]).length,frames.length);
      assert.ok(f.refs.length&&f.owner);
      for(const ref of f.refs){
        const {path,start,code,focus}=trailSources[ref];refs.add(ref);
        assert.ok(code[focus-start]?.trim()&&rendered.includes(path+'#L'+start+'-L'));
      }
    }
    if(req===1){assert.equal(get('calls'),undefined);assert.equal(get('derive'),undefined);continue}
    assert.equal(frames.map(f=>f.chapter).filter((n,i,a)=>!i||n!==a[i-1]).join(','),'20,1,2,4,9,10,1,20');
    assert.equal(get('derive').requests,1);
    assert.deepEqual(get('derive').data,last.requestsData[1]);
    assert.deepEqual(last.requestsData[1][0],last.requestsData[0][0]);
    if(key==='pair'){
      assert.equal(get('pending').data[2][1],'0 项');
      assert.equal(last.requestsData[1].slice(2).map(x=>x[1]).join(','),'甲 · 第 3 版,乙 · 第 7 版');
    }else if(key==='denied'){
      assert.ok(frames.every(f=>!f.refs.includes('invoke')&&f.to!==3));
      assert.match(last.requestsData[1][2][1],/拒绝/);assert.match(last.data[2][1],/未解决/);
    }else assert.match(last.requestsData[1][2][1],/第 3 版/);
  }
  assert.equal(refs.size,Object.keys(trailSources).length);
});
test('Missing guards and early returns do not visit the next operation',()=>{
  const lines=(n,v)=>Array.from(steps(n,v),s=>s.line);
  assert.ok(!lines(3,2).includes(199));
  assert.ok(lines(4,0).indexOf(142)<lines(4,0).indexOf(258));
  assert.deepEqual(lines(5,3),[238,166,168,167]);
  assert.deepEqual(lines(6,1),[484]);
  assert.deepEqual(lines(6,3),[484,485,497,500]);
  assert.ok(lines(6,4).includes(510)&&!lines(6,4).includes(513));
  assert.ok(!lines(13,2).includes(174)&&lines(13,2).includes(173));
  assert.ok(lines(13,3).includes(175)&&lines(13,4).includes(178));
  for(const v of [0,1])assert.equal(lines(16,v)[0],390);
  assert.deepEqual(lines(20,2),[398,432,437]);
});
test('An added explanation and section survive import without displacing the quiz',()=>{
  const ctx=vm.runInNewContext(source+'\n;({installChapter,lesson,lessons})');
  const book=read('../../course/s02/README.md'),before=ctx.lessons[1].q;
  ctx.installChapter(2,book.replace('<!-- explore -->','新增一段\n\n## 额外条件\n\n增加的边界情况。\n\n<!-- explore -->'),traces[1],lessons[1].parts);
  const result=ctx.lesson(2);
  assert.ok(result.includes('<p>新增一段</p>')&&result.includes('<h2>额外条件</h2>')&&result.includes('增加的边界情况。'));
  assert.equal(ctx.lessons[1].q,before);
});

test('The directory stays available from the path, the SDK tour, and every lesson',()=>{
  const {showContents,sidebar}=vm.runInNewContext(source+'\n;({showContents,sidebar})');
  assert.equal(showContents('#home'),false);
  for(const hash of ['#path','#group-1','#compare','#layers','#route','#read'])assert.ok(showContents(hash));
  const menu=sidebar(0);
  for(const [i,topic] of topics.entries()){
    assert.ok(menu.includes('href="#read/'+id(i+1)+'"'));
    assert.ok(menu.includes('</small>'+topic.cn+'</a>'));
  }
  assert.equal((menu.match(/class="item"/g)||[]).length,20);
  assert.match(page,/aria-controls="contents"/);
  assert.match(page,/aside id="contents"/);
  assert.match(path(),/aria-label="初次阅读"/);
});
test('The introduction keeps tool output separate until the learner sends it',()=>{
  const handoff=vm.runInNewContext(source+'\n;handoff');
  const model=stage=>handoff(stage).split('<strong>文档系统')[0];
  assert.ok(lesson(1).includes(handoff()));
  assert.doesNotMatch(handoff(),/第 3 版/);
  for(const stage of ['read','skip','direct']){
    assert.match(handoff(stage),/第 3 版/);
    assert.doesNotMatch(model(stage),/第 3 版/);
  }
  assert.match(model('sent'),/第 3 版/);
  assert.match(handoff('sent'),/第二次请求/);
  assert.match(handoff('direct'),/省去第二次请求/);
  assert.match(handoff('skip'),/data-handoff="sent"/);
});

test('版本查询从无证据到受限读取，执行后拦截不能抹去读取',()=>{
  const {buildCase,buildSteps,buildBoard,buildUrl}=vm.runInNewContext(source+'\n;({buildCase,buildSteps,buildBoard,buildUrl})');
  assert.equal(buildSteps.slice(0,5).map(row=>row[0]).join(','),'1,2,3,hooks,4');
  assert.equal(new Set(buildSteps.map(row=>row[0])).size,21);
  assert.equal(buildCase(0,'甲').read,false);
  assert.equal(buildCase(1,'乙').read,true);
  assert.equal(buildCase(2,'乙').read,false);
  assert.equal(buildCase(3,'乙').audit,'乙 · 拒绝');
  assert.equal(buildCase(3,'乙','post').read,true);
  assert.equal(buildCase(3,'乙','post').evidence,'结果已拦截');
  assert.equal(buildCase(3,'甲').evidence,'第 3 版');
  assert.match(buildBoard(3,'乙','post'),/tools\/post-execute/);
  assert.match(buildBoard(4,'乙'),/A · 无法确认乙的版本.*B · 甲 · 第 3 版/);
  const overview=path();
  for(const [i,[key]] of buildSteps.entries()){
    assert.ok(overview.includes('href="'+buildUrl(key)+'"'),String(key));
    const html=key==='hooks'?lesson(3,false,'hooks'):lesson(key);
    if(i+1<buildSteps.length)assert.ok(html.includes('href="'+buildUrl(buildSteps[i+1][0])+'"'),String(key));
  }
});
