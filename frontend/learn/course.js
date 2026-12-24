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
  const blocks=markdown.replace(/\r/g,'').split(/^## /m).slice(1).map(section=>{
    const [title,...paragraphs]=section.trim().split(/\n\n+/);
    return {title,paragraphs};
  });
  const [start,design,deep,change,quiz]=blocks;
  const [q,answers,why]=quiz.paragraphs,choices=answers.split('\n');
  const options=choices.map(x=>x.slice(6)),correct=choices.findIndex(x=>x.startsWith('- [x]'));
  if(correct<0||!start.paragraphs[0]||!parts.length)throw Error('课程数据不完整');
  const g={question:start.title,hook:start.paragraphs[0],title:design.title,
    risk:design.paragraphs[0],choice:design.paragraphs[1],deep,change,extra:blocks.slice(5),
    examples:sim.scenarios.map(c=>[c.input,c.result])};
  lessons[n-1]={parts,q,options,correct,why};
  teaching[n-1]=g;
  traces[n-1]=sim;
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
