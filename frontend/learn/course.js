// The server loads one chapter at a time. The standalone export embeds the same inputs.
const lessons=[],teaching=[],traces=[];
function installChapter(n,markdown,sim,parts){
  // Directory imports accept only plain repository paths and numeric coordinates.
  for(const part of parts){
    if(!/^packages\/[a-zA-Z0-9_/-]+\.ts$/.test(part.path) ||
       !Number.isInteger(part.start) || !Number.isInteger(part.end) ||
       Object.keys(part.notes).some(key=>!/^\d+$/.test(key)))throw Error('源码定位无效');
  }
  if(Object.values(sim.operations).some(op=>!Number.isInteger(op.line)))throw Error('步骤行号无效');
  // Named boundaries keep authoring order independent of paragraph and heading counts.
  const blocks={learn:[]};
  let area='learn';
  for(const line of markdown.replace(/\r/g,'').split('\n')){
    const mark=line.match(/^<!-- (explore|challenge|quiz|sources) -->$/);
    if(mark){area=mark[1];blocks[area]=[]}
    else blocks[area].push(line);
  }
  const prose=k=>(blocks[k]||[]).join('\n').trim().replace(/^# [^\n]*\n+/,'');
  const quiz=prose('quiz').replace(/^## [^\n]*\n+/,'').split(/\n\n+/);
  const at=quiz.findIndex(x=>x.startsWith('- ['));
  if(at<1||!prose('learn')||!prose('explore')||!parts.length)throw Error('课程数据不完整');
  const choices=quiz[at].split('\n'),correct=choices.findIndex(x=>x.startsWith('- [x] '));
  if(correct<0||choices.filter(x=>x.startsWith('- [x] ')).length!==1)throw Error('自测需一个答案');
  lessons[n-1]={parts,q:quiz.slice(0,at).join('\n'),options:choices.map(x=>x.slice(6)),correct,why:quiz.slice(at+1).join('\n')};
  teaching[n-1]={learn:prose('learn'),explore:prose('explore'),challenge:prose('challenge'),
    examples:sim.scenarios.map(c=>[c.input,c.result])};
  traces[n-1]=sim;
}
// Render the small set of Markdown constructs authored by this course. Never accept raw HTML.
function rich(s){
  return esc(s).replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(\.\.\/s(\d\d)\/README.md\)/g,(_,label,num)=>topicLink(+num,label))
    .replace(/\[([^\]]+)\]\((https:\/\/github\.com\/[\w./#-]+)\)/g,(_,label,url)=>link(url,label))
    .replace('[教学模型](loop.js)',()=>link('https://github.com/aihao16888/learn-deepseek-harness/blob/test/course/s01/loop.js','教学模型'));
}
function articleText(n,s){
  return s.trim().split(/\n\n+/).map(t=>{
    if(t==='<!-- graphic -->')return chapterPicture(n);
    if(t==='<!-- loop -->')return overview(1);
    if(t.startsWith('## '))return '<h2>'+rich(t.slice(3))+'</h2>';
    if(t.startsWith('### '))return '<h3>'+rich(t.slice(4))+'</h3>';
    if(t.startsWith('> '))return '<blockquote>'+rich(t.slice(2))+'</blockquote>';
    if(t.startsWith('- '))return '<ul>'+t.split('\n').map(x=>'<li>'+rich(x.replace(/^- /,''))+'</li>').join('')+'</ul>';
    return '<p>'+rich(t)+'</p>';
  }).join('');
}
const localFiles=new Map();
async function loadChapter(n){
  if(lessons[n-1])return;
  async function read(name){
    const path=id(n)+'/'+name;
    if(location.protocol==='file:'){
      if(!localFiles.has(path))throw Error('请选择仓库的 course 目录，或打开已导出的离线版。');
      return localFiles.get(path).text();
    }
    const response=await fetch('../../course/'+path);
    if(!response.ok)throw Error('缺少 '+path);
    return response.text();
  }
  const [doc,sim,src]=await Promise.all(['README.md','simulation.json','source.json'].map(read));
  installChapter(n,doc,JSON.parse(sim),JSON.parse(src));
}
