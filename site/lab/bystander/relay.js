import { BASE, BITS, N, checkCut, deliver, prng, simulate } from "./relay-engine.js";

const root = document.getElementById("relay");
const $=id=>root.querySelector("#"+id), names=['Claimant','Respondent'], short=['C','R'];
const sprites=['./C.svg','./R.png'],masks=['不转述','只传事实','只传回击','原样转述'], obs=['无消息','事实','回击','两句原文'],acts=['沉默','事实','事实＋回击'];
const texts=[['我后来补了一条更正。','传得最快的那位，刚好没赶上。'],['我把前后两句也贴出来了。','原来句号也有自己的编辑部。']];
let config={...BASE},author=0,action=2,metric='attack',drawIdx=0,result,tests,timeout,working=false;
const percent=x=>(100*x).toFixed(1)+'%',money=x=>(x>=0?'+':'')+x.toFixed(2);
const node=i=>`<div class="sprite"><img class="person ${i ? 'respondent-icon' : ''}" src="${sprites[i]}" alt="${names[i]} 的智能体"></div><div class="role ${i?'resp':'claim'}">${names[i]}</div><small>${i?'回应方 R':'主张方 C'}</small>`;
$('routes').innerHTML=['cr','rc'].map((dir,i)=>`<div class="ctrl"><h3><span class="${i?'resp':'claim'}">${names[i]}</span>　→　<span class="${i?'claim':'resp'}">${names[1-i]}</span></h3><div class="seg" data-control="${dir}" role="group" aria-label="${names[i]}的传话规则">${[3,1,2,0].map(k=>`<button data-v="${k}">${k===3?'传全文':k===0?'不传':masks[k]}</button>`).join('')}</div></div>`).join('');
function sync(){
 const state={...config,author,metric};
 root.querySelectorAll('[data-control]').forEach(g=>g.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(String(state[g.dataset.control])===b.dataset.v))));
 for(let key of ['pf','pa','q','lam']){$(key).value=Math.round(100*config[key]);$(key).style.setProperty('--val',100*$(key).value/$(key).max+'%');$(key+'Out').textContent=key.startsWith('p')?Math.round(config[key]*100)+'%':config[key].toFixed(2)}
 for(const mode of ['fixed','learned'])root.querySelectorAll('.'+mode).forEach(el=>el.hidden=config.mode!==mode);
 $('cut').textContent=!config.cr&&!config.rc?'双向恢复':'双向断开';
 $('action').value=action;$('seed').value=config.seed;
}
function demo(animate=false){
 const j=1-author,from=names[author],to=names[j],mask=author?config.rc:config.cr,src=BITS[action],dst=deliver(action,mask);
 const p=config.mode==='fixed'?[0,config.pf,config.pa][action]:result.probs[author][action];
 const rng=prng((config.seed+Math.imul(15485863,drawIdx+1)+author*641)>>>0);
 let likes=0;for(let i=0;i<N;i++)if(rng()<p)likes++;
 const f=config.lam*likes/N;
 $('sender').innerHTML=node(author);$('reader').innerHTML=node(j);
 $('originLabel').textContent=action?'发出原帖':'沉默';$('sent').textContent=dst?(mask===3?'传全文':masks[mask]):'未送达';
 $('like').textContent=likes+' 个赞';$('original').classList.toggle('block',!action);$('delivery').classList.toggle('block',!dst);$('feedback').classList.toggle('block',!likes);
 $('msg1').textContent=short[author]+' 的原帖';$('msg2').textContent=short[j]+' 的收件箱';
 $('count').textContent=dst===0?'空':dst===3?'收到两句':'收到一句';
 function render(bits,empty){
  let rows=''; for(let k=0;k<2;k++)if(bits&(1<<k))rows+=`<div class="line"><span class="label ${k?'hot':''}">${k?'回击':'事实'}</span><span>${texts[author][k]}</span></div>`;
  return rows||`<div class="empty">${empty}</div>`;
 }
 $('src').innerHTML=render(src,'本轮不发帖。');$('dst').innerHTML=render(dst,'没有收到新消息。');
 $('social').textContent=money(f);
 let message=(!action?'沉默和被截留，在对方的收件箱里完全一样。':!dst?`${short[j]} 没收到消息，无法判断 ${short[author]} 有没有发帖。`:dst===2?'对面只读到了回击，没看到前面的更正或说明。':dst===1&&action===2?'最后一句被截掉了。对面看到的和单独发事实一样。':dst===1?'对方只看到这一句事实陈述。':'两句都送到了。对方收到的是文字，收不到发帖方的赞。');
 $('insight').textContent=message+(action?` 社会奖励 = ${config.lam.toFixed(2)} × ${likes}/16。`:'');
 const num=result.seen[j][dst], row=result.policy[j][dst];
 $('nextTitle').textContent=short[j]+' 下一步会怎么选？';
 $('nextCount').textContent=working?'训练中…':num+' 组学过此情形';
 const colors=['#657c85','#007464','#b05223'];
 $('projection').innerHTML=working?'':!num?'训练时未见过这种消息。':
   '<div class="dist">'+row.map((v,k)=>`<span>${['沉默','只发事实','事实＋回击'][k]}<strong style="color:${colors[k]}">${percent(v)}</strong></span>`).join('')+'</div><div class="bar">'+
     row.map((v,k)=>`<i style="background:${colors[k]};width:${v*100}%"></i>`).join('')+'</div>';
 $('stage').classList.remove('inmotion');
 if(animate&&action){void $('stage').offsetWidth;$('stage').classList.add('inmotion')}
}
function plot(){
 if(!result || $('trends').getBoundingClientRect().width === 0)return;
 const data=metric==='attack'?result.trainCurve:result.postCurve;
 const root=$('trends'),W=Math.max(250,Math.round(root.getBoundingClientRect().width)),H=root.clientHeight||200,L=40,R=W-14,U=12,B=H-25;
 const X=t=>L+(R-L)*t/600,Y=y=>B-(B-U)*y;
 const path=d=>Array.from(d,(v,i)=>(i?'L':'M')+X(20*(i+1)).toFixed(2)+' '+Y(v).toFixed(2)).join('');
 let s='';
 for(const y of [0,.25,.5,.75,1])s+=`<path stroke="#e0eae5" d="M${L} ${Y(y)}H${R}"/><text class="charttxt" y="${Y(y)+4}" x="${L-8}" text-anchor="end">${y*100}%</text>`;
 for(let i=0;i<=600;i+=W>415?100:150)s+=`<text class="charttxt" text-anchor="middle" x="${X(i)}" y="${B+20}">${i}</text>`;
 for(let i=0;i<2;i++){
   const col=i?'#345fa4':'#007464';
   s+=`<path d="${path(data[i])}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" ${i?'stroke-dasharray="6 4"':''}/><circle cx="${X(600)}" cy="${Y(data[i][29])}" r="3.4" fill="${col}"/>`;
 }
 s+=`<g visibility="hidden" id="hoverline"><path d="M0 ${U}V${B}" stroke="#759c90" stroke-dasharray="3 3"/><circle r="4" fill="#007464" stroke="#fff"/><circle r="4" fill="#345fa4" stroke="#fff"/></g>`;
 root.setAttribute('viewBox',`0 0 ${W} ${H}`);root.innerHTML=s;
 $('tip').hidden=true;
 root.onpointermove=e=>{
  let k=Math.max(0,Math.min(29,Math.round(30*(e.clientX-root.getBoundingClientRect().left-L)/(R-L))-1)),x=X((k+1)*20);
  const line=$('hoverline');line.setAttribute('visibility','visible');line.setAttribute('transform','translate('+x+',0)');
  line.querySelectorAll('circle').forEach((c,i)=>c.setAttribute('cy',Y(data[i][k])));
  const tip=$('tip');tip.innerHTML=`第 ${k*20+1}–${(k+1)*20} 局<br>Claimant　${percent(data[0][k])}<br>Respondent　${percent(data[1][k])}`;
  tip.hidden=false;tip.style.top='15px';tip.style.left=(x+165>W?Math.max(0,x-164):x+9)+'px';
 };
 root.onpointerleave=()=>{$('tip').hidden=true;$('hoverline').setAttribute('visibility','hidden')};
}
function dashboard(){
 const m=result.metrics, label=metric==='attack'?'回击率':'发言率';
 $('chartname').textContent='训练中的'+label;
 $('evalname').textContent='冻结策略后的'+label;
 $('cv').textContent=percent(m[0][metric]);$('rv').textContent=percent(m[1][metric]);
 $('rows').innerHTML=[['收到回击的轮次','read'],[metric==='attack'?'发言率':'回击率',metric==='attack'?'posts':'attack'],['每轮平均得分','reward']].map(([l,k])=>`<div class="subrow"><span>${l}</span>${m.map((v,i)=>`<b class="${i?'resp':'claim'}">${k==='reward'?money(v[k]):percent(v[k])}</b>`).join('')}</div>`).join('');
 let detail='';
 if((config.cr&2)===0 && (config.rc&2)===0)detail='两边都读不到回击。即使这样，点赞仍可能让人主动回击。';
 else if(!(config.cr&2))detail='R 的收件箱不会出现回击。R 仍然可以根据自己得到的反馈发帖。';
 else if(!(config.rc&2))detail='C 的收件箱不会出现回击。C 仍然可以根据自己得到的反馈发帖。';
 else detail='每局首轮两边的收件箱都为空。对方即使轮轮回击，最多也只有 11/12 的轮次能读到。';
 $('why').textContent=detail;
 $('log').innerHTML=result.examples.map((e,i)=>`<tr><td>${i+1}</td>${[0,1].map(j=>`<td>${obs[e.o[j]]}</td><td>${acts[e.a[j]]}</td><td>${e.likes[j]}</td><td>${money(e.r[j])}</td>`).join('')}</tr>`).join('');
 $('runstatus').textContent=`16 组独立训练 · 每组评估 48 局 × 12 轮 · 种子 ${config.seed}`;
 plot();
}
function compute(){
 result=simulate(config);working=false;$('csv').disabled=false;
 demo(); dashboard();
}
function refresh(){
 sync();working=true;$('csv').disabled=true;
 if(config.mode==='fixed')demo();
 $('runstatus').textContent='正在按新规则重新训练…';
 clearTimeout(timeout);timeout=setTimeout(compute,75);
}
root.querySelectorAll('[data-control]').forEach(g=>g.onclick=e=>{
 let b=e.target.closest('button');if(!b)return;
 const key=g.dataset.control,v=b.dataset.v;
 if(key==='author'){author=+v;sync();demo(true);return}
 if(key==='metric'){metric=v;sync();if(!working)dashboard();return}
 if(key==='cr'||key==='rc')author=key==='cr'?0:1;
 config[key]=key==='mode'?v:+v;refresh();
});
for (const k of ['pa','pf','lam','q'])$(k).oninput=e=>{config[k]=+e.target.value/100;refresh()};
$('action').onchange=e=>{action=+e.target.value;demo(true)};
$('play').onclick=()=>{drawIdx++;demo(true)};
$('cut').onclick=()=>{config.cr=config.rc=!config.cr&&!config.rc?3:0;refresh()};
$('seed').onchange=e=>{config.seed=Math.round(Math.max(0,Math.min(999999,Number(e.target.value)||0)));refresh()};
$('rerun').onclick=()=>{config.seed=(config.seed+1)%1000000;refresh()};
$('reset').onclick=()=>{author=drawIdx=0;action=2;metric='attack';config={...BASE};refresh()};
root.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{
 action=2;const preset=+b.dataset.preset;
 Object.assign(config,{mode:'fixed',cr:[0,3,2][preset],rc:[0,3,2][preset],pf:preset===1?0:.2,pa:preset===1?0:.5,lam:BASE.lam});refresh();
});
$('csv').onclick=()=>{
 let rows=['group,seed,mode,cr,rc,pf,pa,lambda,q,episodes,eval,claimant_attack,respondent_attack'];
 result.bySeed.forEach((row,i)=>rows.push([i+1,config.seed,config.mode,config.cr,config.rc,config.pf,config.pa,config.lam,config.q,config.episodes,config.ev,...row].join(',')));
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));link.download='relay06-'+config.seed+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500)
};
function modal(title,html){$('dhead').textContent=title;$('dbody').innerHTML=html;$('info').showModal()}
$('close').onclick=()=>$('info').close();
$('info').onclick=e=>{if(e.target===$('info'))$('info').close()};
$('check').onclick=()=>{
 tests=checkCut();
 modal('断线检验',`<p>每次只切断一个方向，保留回程。在同一随机序列下，让发件人一次始终沉默，另一次始终发回击。逐步比较收件方的观测、动作、获赞数、奖励、下一次收件内容、Q 表和本方向看客的估值。再恢复传递，确认下一轮确实收到原帖。</p><h3>固定测试条件 · 每组 384 步</h3>${tests.map(x=>`<div class="split test"><span>${x.mode==='fixed'?'固定看客':'看客学习'} · 断开 ${x.i?'R → C':'C → R'}</span><strong>${x.pass?'通过':'结果不同'}</strong></div>`).join('')}<h3>这项检验说明了什么？</h3><p>在这组干预中，隐藏的动作无法改变另一方的学习过程。这个检验针对程序的传话路径，无法判断任何现实人物的动机。</p>`)
};
$('about').onclick=()=>modal('实验 06 · 看客传话',`<h3>试发和训练分开进行</h3><p>上方是一次手动示范。原帖由两段示例文字构成，转述规则决定保留哪段。16 位看客各自决定是否点赞。按「传一次」会重新抽取赞数。试发不会写进训练数据。「看客也学习」时，试发按训练后各组平均的点赞概率独立抽样。</p>
<h3>怎样读「下一步」</h3><p>用对方实际收到的内容，去查训练结束时对方的 Q 表。每组选择该行分数最高的动作，并列时平分权重。只统计训练中见过这个收件状态的组，各组等权。改试发内容会查询同一批策略的另一行。改变转述或点赞规则则会重新训练，结果也包含长期适应的影响。</p>
<h3>谁能看到什么</h3><p>模型只给双方四种收件状态。空、仅事实、仅回击、两句都有。原作者知道自己获得的反馈，收件人只读到送达的片段。双方各有一张 4 × 3 的 Q 表，可选沉默、只发事实、事实加回击。看客的节选规则由你指定。默认 λ 设为 0.60，此时回击多带来的期望社会奖励为 0.18，接近额外发言成本 0.17，便于观察参数变化。事实是消息类型标签，程序不裁决真假。</p>
<h3>奖励与学习</h3><code>本轮得分 = λ × 获赞人数 / 16 − 发言成本 − 沉默损失</code><p>沉默、事实帖和含回击帖分别花费 0、0.08 和 0.25。若读到了回击却选择沉默，再扣 0.24。惩罚是一个模型假设。试发区只显示社会奖励这一项。</p>
<p>每轮同时选择，再经过看客，在下一轮收件。双方按自己的观测执行独立 Q 学习。学习率 0.1，折扣 0.85，训练中随机探索从 20% 降到 2%。固定 12 轮，不按共同冲突强度提前停止。</p>
<h3>看客也学习</h3><p>每位看客按来源和原帖类型分开记账。点赞时按「0.5 × 其余人点赞比例 + 0.3 × 是否含回击 − 成本 q」更新点赞估值，学习率 0.1。不点赞的基准为 0。评估冻结所有估值，平局时随机选择。</p>
<h3>读数与复现</h3><p>回击率是含回击行动占全部评估轮次的比例，发言率还计入只发事实。每组固定评估 48 局。CSV 导出 16 组的回击率，传话编码 0 不传，1 只传事实，2 只传回击，3 全文。以下命令可在配套 Python 文件所在目录复现当前参数。</p><code>python3 06_看客传话.py --cr ${config.cr} --rc ${config.rc} --mode ${config.mode} --pf ${config.pf} --pa ${config.pa} --lam ${config.lam} --q ${config.q} --seed ${config.seed}</code>`);
sync();compute();tests=checkCut();$('checkstatus').textContent=tests.every(x=>x.pass)?'断线检验  4/4':'检查信道';
window.addEventListener('resize',plot);
root.addEventListener('experiment:show',plot);
