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
const source=[...page.matchAll(/<script src="([^"]+)"/g)].map(m=>read(m[1])).join('\n');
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
    const body=lesson(n),nav=body.split('class="pager"')[1].split('</div>')[0];
    assert.equal(nav.includes('上一篇'),n>1);
    assert.equal(nav.includes('下一篇'),n<20);
    assert.ok(body.indexOf('<svg')>0&&body.indexOf('<svg')<body.indexOf('<figure'));
    assert.ok(body.includes(lessons[n-1].options[lessons[n-1].correct]));
    for(const p of lessons[n-1].parts){
      assert.equal(p.end-p.start+1,p.code.length);assert.ok(body.includes(p.path));
    }
  }
});
test('Every arrow points to a nonempty source line and both endpoints exist',()=>{
  let count=0;
  traces.forEach(([,names,rows,branches],j)=>{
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
  assert.equal(count,58);
});
test('Control paths change the actual calls and returns',()=>{
  const lines=(n,v)=>Array.from(steps(n,v),s=>s.line);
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
  assert.ok(plain.includes('id="home"')&&plain.includes('id="path"'));
  const parts=plain.split('<section class="plain" id="read/').slice(1);
  assert.equal(parts.length,20);
  parts.forEach((part,i)=>{
    assert.ok(part.startsWith(id(i+1)+'"'));
    assert.ok(part.indexOf('<svg')>0 && part.indexOf('<figure ')>part.indexOf('<svg'));
  });
  const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
  assert.equal(vm.runInNewContext(js+'\n;home()'),home());
});
