// Deterministic teaching model. No SDK, network or host filesystem.
const loopLab = (() => {
  const strategies = ['单次回答','固定流程','智能体循环'];
  const situations = [
    {label:'已给原文',start:'已发布第 2 版'},
    {label:'已知位置',start:'请查甲文档',app:'已发布第 2 版'},
    {label:'间接引用',start:'请查甲文档',app:'沿用主文档版本',parentDoc:'已发布第 3 版'},
    {label:'循环引用',start:'请查甲文档',app:'沿用主文档版本',parentDoc:'请查甲文档'}
  ];
  const names={app:'甲文档',parentDoc:'主文档'};
  // Stand-in for a model reading the latest observation.
  function decide(text){
    if(text.includes('已发布第'))return {answer:text};
    return {read:text.includes('主文档')?'parentDoc':'app'};
  }
  function run(caseIndex,policy,limit=2,knownParent=false){
    const files=situations[caseIndex],events=[];
    let context=files.start,reads=0,requests=0;
    const emit=(role,text)=>events.push({role,text,reads,requests});
    emit('输入',context);
    const read=key=>{
      reads++;
      context=files[key];
      emit('工具',names[key]+' → '+context);
    };
    // The fixed policy can be extended with one explicit rule.
    if(policy===1){
      if(context==='请查甲文档')read('app');
      if(knownParent && context==='沿用主文档版本')read('parentDoc');
      const done=context.includes('已发布第');
      emit('程序',done?context:'已用完固定规则，仍缺少版本号');
      return {events,done};
    }
    for(;;){
      requests++;
      const next=decide(context);
      if(next.answer){emit('模型',next.answer);return {events,done:true}}
      emit('模型','请求读取'+names[next.read]);
      if(policy===0){emit('框架','只允许回答一次，未执行读取');break}
      if(reads>=limit){emit('框架','已达读取上限，停止并报告证据不足');break}
      read(next.read);
      emit('框架','把刚取得的内容附到下一次请求');
    }
    return {events,done:false};
  }
  return {strategies,situations,run};
})();
if(typeof module!=='undefined' && module.exports){
  module.exports=loopLab;
  if(require.main===module){
    for(const [i,c] of loopLab.situations.entries()){
      for(const [j,name] of loopLab.strategies.entries()){
        const {events}=loopLab.run(i,j);
        console.log(c.label,name,events.at(-1));
      }
    }
  }
}
