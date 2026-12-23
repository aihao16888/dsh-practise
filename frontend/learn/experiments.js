// Small deterministic case studies. Each result points into the pinned lesson excerpts.
// Result format: exact line, conclusion, named observations, explanation.
const experiments = [
  ['说完「我会搜索」，下一步是什么？','这次响应正常结束。假设没有取消，工具批次也没有要求结束。',[
    ['回复内容','只有文字','文字和指令'],['停止前的收件箱','没有消息','追加经验要求']
  ],(call,queued)=>{
    const blocks=call?['text','tool-call']:['text'];
    const calls=blocks.filter(t=>t==='tool-call');
    const completed=!calls.length;
    return [call?579:382,completed&&!queued?'本轮退出':call?'执行搜索后继续':'带着补充条件继续',
      [['指令数量',calls.length+' 条'],['本步返回',completed?'completed':'null'],['停止前队列',queued?'1 条待处理':'空']],
      call?'本步没有提出结束要求。工具结果写回后，外层还要准备下一步。':queued?'没有工具指令也可能继续。外层在退出前重查队列，刚收到的「只查 3–5 年」需要处理。':'没有任何工具指令，且停止前两次检查队列都为空。屏幕上的承诺不会自行触发搜索。'];
  }],
  ['怎样证明搜索函数真的跑了？','固定同一条搜索深圳岗位的指令。只改变工具准备结果和进入函数后的返回方式。',[
    ['准备阶段','放行','拒绝'],['工具实现','读缓存','请求网站']
  ],(refuse,network)=>[refuse?267:394,refuse?'拒绝比缓存或联网更早发生':network?'进入函数并尝试联网':'进入函数，直接用缓存回答',
    [['工具指令','1 条'],['函数入口',refuse?'0 次':'1 次'],['网络请求',!refuse&&network?'1 次':'0 次']],
    refuse?'即使把实现切成联网，本次也到不了工具体。排查时先查拒绝原因。':'执行次数只能说明函数被调用。这里假定的两种工具实现都经过相同入口，是否真正访问招聘站点要查请求端的记录。']],
  ['报告「访问失败」就能断定权限被拒绝吗？','读取岗位附件时，准备阶段和文件系统都可能产生错误。',[
    ['权限检查','拒绝','通过'],['附件','存在','已删除']
  ],(ok,missing)=>[ok?258:267,ok?(missing?'进入读取后才失败':'拿到文件内容'):'准备阶段拦截',
    [['进入读取',ok?'1 次':'0 次'],['错误标记',String(!ok||!!missing)],['首先检查',ok?'文件路径与返回值':'拒绝记录']],
    !ok?'文件是否存在不影响结果。框架已经提前返回，排查路径错误解决不了权限拒绝。':missing?'权限通过与文件存在是独立条件。本例用缺失文件模拟工具执行错误，错误标记和提前拒绝时完全一样。':'本例用正常文件模拟成功返回。对比两种失败条件，看哪一处证据可以把它们区分开。']],
  ['广州先返回，会不会被写到深圳名下？','模型的请求顺序固定为 A 深圳、B 广州。分别返回 2 条和 5 条。切换到错误的按位置配对算法看看。',[
    ['假设到达顺序','广州先到','深圳先到'],['匹配规则','按调用编号','按位置']
  ],(normal,byPosition)=>{
    const req=['A','B'],items=[['A',2],['B',5]];
    if(!normal)items.reverse();
    const [sz,gz]=req.map((key,i)=>(byPosition?items[i]:items.find(([id])=>id===key))[1]);
    return [258,sz===2?'两座城市配对正确':'两座城市的结果对调了',[['深圳 A',sz+' 条'],['广州 B',gz+' 条'],['匹配错误',sz===2?'0 项':'2 项']],
      byPosition?'这是故意写错的对照算法。把到达顺序换回来，它也能通过一次测试，说明只测顺序返回发现不了问题。':'真实回写保留 block.id。这里仅打乱示例数据验证配对原则，实际批处理还有提交顺序控制。'];
  }],
  ['清单为什么没有保存？','已有一项正在进行的「收集岗位」。再写入一项，假设已有归属会话。',[
    ['新增项目','筛选岗位',' 收集岗位 '],['同时进行','只允许一项','允许多项']
  ],(same,parallel)=>{
    const titles=['收集岗位',same?' 收集岗位 ':'筛选岗位'].map(x=>x.trim());
    const duplicate=new Set(titles).size<titles.length;
    return [duplicate?129:parallel?238:136,duplicate?'第二项与第一项重名':parallel?'通过校验，写入新清单':'有两项正在进行',
      [['去重后标题',new Set(titles).size+' 个'],['状态检查',duplicate?'未到达':parallel?'通过':'失败'],['写入事件',parallel&&!duplicate?'1 条':'0 条']],
      duplicate?'查重发生在检查并行数量之前。只修改并行开关无法修复重名。':'两项都标为进行中。清单的并行设置约束任务状态，工具能否并发还要单独判定。'];
  }],
  ['刚选了计划模式，会新增几条事件？','用户希望开启计划模式，待处理意图已登记。假设变更时需要向模型附上提示。',[
    ['已有模式','普通','计划'],['步骤检查','通过','拒绝']
  ],(active,blocked)=>[blocked?241:active?509:513,blocked?'暂不处理这次切换':active?'模式相同，清掉重复意图':'写入模式变化',
    [['原有状态',active?'已开启':'未开启'],['新增模式事件',!blocked&&!active?'1 条':'0 条'],['待处理意图',blocked?'暂时保留':'移除']],
    blocked?'本次在调用 onBoundary 之前返回。没有新事件和用户没有点过开关是两回事。':active?'第 509 行在相同状态下清理待处理项。没有再次通知，避免重复提示。':'先写入事件再删除意图。若顺序颠倒，写入失败时就丢掉了重试所需的信息。']],
  ['看得见「筛选规范」，为什么读不到正文？','目录中已有同名技能，读取时可能遇到权限变化或资源丢失。',[
    ['目录资格','可调用','仅可见'],['详情资源','可读取','已被移除']
  ],(blocked,gone)=>[blocked?179:gone?183:193,blocked?'在读取前被拦截':gone?'读过目录，取不到详情':'获得规范正文',
    [['清单命中','1 项'],['读取详情',blocked?'0 次':'1 次'],['正文',blocked||gone?'没有取得':'经验范围 1–5 年']],
    blocked?'只读到摘要并不意味着模型可主动调用。即使恢复文件，仍会卡在资格检查。':gone?'目录和详情是两次读取，期间资源可能变化。要检查实际读取发生时的资源状态。':'规则内容已经可用。接下来还需要取岗位数据并逐条验证工作年限。']],
  ['子助手回了名字，调查是否完成？','父任务要求子助手核实三家公司招聘原文。先检查能否启动，再判断有无后续交付证据。',[
    ['准备后提供方','未改变','已被替换'],['后续记录','只有启动回执','收到调查报告']
  ],(changed,delivered)=>[changed?333:358,changed?'本次启动中断':delivered?'已收到一份报告':'只能证明任务已启动',
    [['启动',changed?'未成功':'成功'],['父级收到',changed?'错误':delivered?'回执和报告':'启动回执'],['来源可信度','仍需核查']],
    changed?'启动前发现提供方变了。此时即使有其他调查报告也不能归给本次未启动的任务。':'第 358 行返回的是激活信息。报告是示例额外提供的后续证据，不能从启动对象里推断调查完毕。']],
  ['为什么面板与内存日志条数不一样？','开始时有 7 条记录。假设观察者已注册，向会话提交一条新事件。',[
    ['顺序校验','通过','异常'],['数据追加','正常','抛出异常']
  ],(bad,throws)=>[bad?482:throws?491:493,bad?'在任何写入前停止':throws?'内存已追加，通知未发生':'观察者能读取新记录',
    [['到达第 490 行',bad?'否':'是'],['此路径内存条数',bad?'7':'8'],['本次通知',!bad&&!throws?'已发出':'未发出']],
    bad?'验证先于收集回调和追加。此时调整面板监听方式没有作用。':throws?'只看这个函数内抛错的瞬间。内存追加已经完成，后面的数据操作出错，不能假定后续观察者已经收到通知或磁盘写入成功。':'先拿到监听者名单，再追加数据，最后才调用观察者。这里只说明提交顺序。']],
  ['下一次请求究竟读了哪些消息？','第一次请求整理过用户问题。现在追加助手调用和工具结果，或者先把旧问题换成一条摘要，再追加这两条。',[
    ['历史','仅追加','替换为摘要'],['工具结果','成功','拒绝']
  ],(replace,refused)=>{
    const old=['用户问题'],newNodes=['助手指令',refused?'权限错误':'岗位结果'];
    const nodes=replace?['历史摘要',...newNodes]:old.concat(newNodes);
    const retained=replace?[]:old;
    const fresh=nodes.slice(retained.length);
    return [replace?577:582,retained.concat(fresh).join(' → '),[['复用旧消息',retained.length+' 条'],['重新转换',fresh.length+' 条'],['本次消息',nodes.length+' 条']],
      replace?'示例显式替换可见历史。版本已改变，两边消息总数相同，但替换后必须从第一个位置重建，调用和结果仍成对保留。':'追加时复用用户问题，只处理新增位置。错误结果也能让模型知道上一次搜索失败，因此成功和拒绝未必改变消息数。'];
  }],
  ['规则消失在排序还是过滤？','两段非空文本，地区限制的顺序值为 10 或 30，格式要求固定为 20。',[
    ['地区规则','启用','停用'],['地区顺序','10','30']
  ],(retire,late)=>{
    const sorted=[{text:'仅深圳',rank:late?30:10,retire},{text:'表格输出',rank:20}].sort((a,b)=>a.rank-b.rank);
    const kept=sorted.filter(x=>!x.retire);
    return [retire?355:308,kept.map(x=>x.text).join(' → '),[['配置段','2 段'],['被过滤',retire+' 段'],['最终文本',kept.length+' 段']],
      retire?'排序不能把一条已停用的规则找回来。先查退役标记，再检查替换变量后是否变成空白。':'调换顺序只改变排列，两段信息都还在。最终渲染用空行连接有效段落。'];
  }],
  ['有摘要，就能保住岗位条件吗？','原话包含两项约束，地区为深圳，经验不超过五年。假设模型正常结束。',[
    ['摘要保留地区','保留','遗漏'],['摘要保留经验','保留','遗漏']
  ],(omitCity,omitYears)=>{
    const parts=[omitCity?'':'深圳',omitYears?'':'经验不超过五年'].filter(Boolean);
    return [146,parts.join(' · ')||'空摘要被拦下',[['非空校验',parts.length?'通过':'失败'],['保存条件',parts.length+' / 2'],['遗漏',2-parts.length+' 项']],
      parts.length===1?'试验中额外统计了原始条件。源码的非空检查会放过这份不完整的摘要，应用需要另做关键约束核对。':'试着只遗漏一个条件，观察文本检查和事实完整性为什么会给出不同结论。'];
  }],
  ['并发能节省多少时间？','读取 A、B、C 各 1 秒，写入 2 秒且独占，最后读取 D 需 1 秒。固定并发上限为 3，忽略开销。',[
    ['读取 B','安全','独占'],['读取 C','安全','独占']
  ],(b,c)=>{
    let batch=0,total=0,max=0;
    const schedule=[];
    for(const [name,solo,duration] of [['A',false,1],['B',b,1],['C',c,1],['写',true,2],['D',false,1]]){
      if(solo||!batch){total+=duration;batch=0;schedule.push(name)}
      else schedule[schedule.length-1]+='+'+name;
      batch=solo?0:batch+1;max=Math.max(max,batch);
    }
    return [192,schedule.join(' → '),[['示例用时',total+' 秒'],['重叠峰值',max+' 项'],['比串行少',6-total+' 秒']],
      '加号表示可以重叠。这里的时间来自给定的等时读取假设，实际工具池会在有空位时继续调度。只有等待上游写完，D 才能读到新值。'];
  }],
  ['遇到限流，能不能立刻重发？','普通重试模式。最多重试 2 次，等待上限 3 秒。假设错误类型允许重试。',[
    ['已经重试','1 次','2 次'],['服务端建议','2 秒','5 秒']
  ],(used,long)=>{
    const prior=used+1,seconds=long?5:2;
    const retry=prior<2&&seconds<=3;
    return [used?221:long?229:232,retry?'两秒后再试':'本策略交还处理权',[['已用次数',prior+' / 2'],['服务端要求',seconds+' 秒'],['新安排',retry?'1 次':'0 次']],
      used?'次数检查在时间判断之前。即使服务端建议等待两秒，也不能重置已经用完的次数。':long?'五秒超过策略上限，普通模式不会擅自改为三秒后再试。':'建议值有效且在上限以内，因此直接取两秒。只有某些条件下才使用本地退避计算。'];
  }],
  ['标了 5 秒超时，为什么第 8 秒才返回？','没有上游取消。原操作需要 8 秒，工具能否响应取消信号由实现决定。',[
    ['时间预算','5 秒','不设置'],['工具行为','立即响应取消','等操作结束']
  ],(free,slow)=>[free?59:slow?73:66,free?'正常完成':slow?'预算到期后仍等了 3 秒':'及时收到取消',
    [['本地期限',free?'无':'5 秒'],['示例返回',free||slow?'第 8 秒':'第 5 秒'],['本层结果',free?'正常':'超时']],
    free?'未设置额外预算，执行原操作。示例中没有其他取消来源。':'这里假定工具最终都会返回。插件要等待下游收尾后才检查自己的超时标记。计时器不能强行打断任意同步工作。']],
  ['明早的任务会知道“还是按上次的条件”吗？','上次条件仅写在当前会话中。新会话在这个例子里不继承旧对话。',[
    ['投递到','当前会话','新会话'],['提示词','同上次','明确写出条件']
  ],(fresh,explicit)=>[337,fresh&&!explicit?'新任务缺少筛选依据':explicit?'新提示已经写清约束':'需确认旧记录仍然可见',
    [['目标',fresh?'新建会话':'原会话编号'],['地区',explicit?'深圳':'依赖历史'],['经验',explicit?'不超过五年':'依赖历史']],
    '调度服务保存的是规则、目标与提示。跨会话复用工作目录或角色预设，并不会自动把用户前一条消息写进新提示。']],
  ['包已经安装，重启就一定能用吗？','假设新依赖已经下载，原扩展列表为空。这里只推演配置更新。',[
    ['扩展声明','具备','缺失'],['运行平台','支持','不支持']
  ],(missing,bad)=>[missing?109:bad?113:126,missing?'只保留普通依赖':bad?'平台检查拦下更新':'写入新的扩展清单',
    [['包已安装','是'],['配置新增',missing||bad?'0 项':'1 项'],['运行时激活','未验证']],
    missing?'缺失声明时会跳过这个新增依赖，平台检查甚至还未执行。':'配置更新只能证明清单上出现了它。要确认一个工具能用，还要验证插件是否激活、是否注册了工具和当前步骤是否可见。']],
  ['两个同名的 search 会发给谁？','招聘和文档服务都把工具命名为 search。假设名称合法且未超长，选中后立即调用。',[
    ['连接','jobs','docs'],['对端工具能力','已声明','缺失']
  ],(docs,missing)=>{
    const server=docs?'docs':'jobs';
    return [missing?205:237,missing?'清单为空':'mcp__'+server+'__search',[['目标服务',server],['公开工具数',missing?'0':'1'],['远端收到',missing?'未调用':'search']],
      missing?'连接存在也可以没有工具。没有能力声明时根本不会发送工具发现请求。':'切换服务后，公开名字和连接都变了，发送给远端的原始方法名却不变。只按方法名汇总日志会把两个来源混在一起。'];
  }],
  ['为什么就绪列表少了一项任务？','查询只看已就绪任务，页大小为 1。A 永远就绪，B 已有负责人。',[
    ['任务 B','已就绪','被阻塞'],['页码','第一页','第二页']
  ],(blocked,second)=>{
    const available=[{id:'A',ready:true},{id:'B',ready:!blocked}].filter(t=>t.ready);
    const page=available.slice(second,second+1);
    return [197,page.length?'本页显示任务 '+page[0].id:'本页为空',[['全部任务','2 项'],['满足筛选',available.length+' 项'],['页偏移',String(second)]],
      blocked?'B 虽有负责人，仍未通过就绪过滤。翻到第二页也不会看到它。':'B 通过了过滤，但在第一页看不到。先过滤后分页，仅凭第一页缺少 B 推断任务被删除会误判。'];
  }],
  ['输入框会把这行文字当命令吗？','假设当前配置只注册内置 compact 命令，支持普通文本。',[
    ['输入前缀','/compact','compact'],['附加参数','无','深圳']
  ],(plain,args)=>{
    const line=(plain?'':'/')+'compact'+(args?' 深圳':'');
    const command=line==='/compact';
    return [plain?16:args?23:412,command?'进入命令执行器':'交给普通提示入口',[['用户输入',line],['命令匹配',command?'成功':'未命中'],['处理方式',command?'command':'prompt']],
      args&&!plain?'这个内置命令还限定没有分隔符。即使名称正确，多写一个参数也会使当前命令判断不成立。':'这里区分的是分流入口。普通提示随后如何被模型解释，还需要跟进请求和回复。'];
  }]
];

function evaluateLab(index,values){
  const lesson=lessons[index-1], lab=experiments[index-1];
  const [line,title,facts,note]=lab[3](...values);
  const part=lesson.parts.findIndex(p=>line>=p.start && line<=p.end);
  if(part<0)throw Error('Missing evidence: '+index+' / '+line);
  return {line,title,facts,note,part};
}

function labOutput(index,values){
  const {line,title,facts,note,part}=evaluateLab(index,values);
  const file=lessons[index-1].parts[part].path.split('/').at(-1);
  return '<div class="observations">'+facts.map(([label,value])=>'<div><small>'+esc(label)+'</small><b>'+esc(value)+'</b></div>').join('')+
    '</div><h4>'+esc(title)+'</h4><p>'+esc(note)+'</p><button class="revealLine" data-part="'+part+'" data-line="'+line+'">定位到 '+file+' 第 '+line+' 行 ↓</button>';
}
const labChoices=new Map();
function labView(index){
  const params=labChoices.get(index)||[0,0];
  const [title,note,inputs]=experiments[index-1];
  return '<section class="labBox"><div class="labHeader"><h3>'+title+'</h3><small>本地推演</small></div><p>'+note+'</p>'+
    inputs.map(([label,...options],i)=>'<div class="labRow"><b>'+label+'</b><div role="group" aria-label="'+label+'">'+options.map((opt,j)=>'<button type="button" aria-pressed="'+(j===params[i])+'" data-param="'+i+'" data-val="'+j+'">'+opt+'</button>').join('')+'</div></div>').join('')+
    '<div class="labResult" aria-live="polite">'+labOutput(index,params)+'</div></section>';
}
function bindLab(index){
  const params=labChoices.get(index)||[0,0];
  labChoices.set(index,params);
  $('.labBox').onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-param')){
      params[+b.dataset.param]=+b.dataset.val;
      for(const opt of $$('[data-param]'))opt.setAttribute('aria-pressed',String(params[+opt.dataset.param]===+opt.dataset.val));
      $('.labResult').innerHTML=labOutput(index,params);
    }else if(b.hasAttribute('data-line')){
      const part=$('#part'+b.dataset.part);
      for(const row of part.querySelectorAll('.line'))row.classList.toggle('hit',row.querySelector('i').textContent===b.dataset.line);
      part.scrollIntoView({block:'start'});
    }
  };
}
