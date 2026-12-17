// 实验 06。本端动作 0/1/2 = 沉默/只发事实/事实加回击。消息位 1=事实，2=回击。
// 每个方向的看客独立记账。两端的唯一相互作用是下一拍的收件箱。
const BASE = {cr:3,rc:3,pf:.20,pa:.50,lam:.6,q:.40,mode:"fixed",seed:42,runs:16,episodes:600,ev:48};
const BITS=[0,1,3], COST=[0,.08,.25], STEPS=12,N=16;
const deliver = (a,mask) => BITS[a] & mask;
const reward = (a,o,sh,lam) => -COST[a] - (a===0 && (o&2) ? .24 : 0) + lam*sh;
function prng(seed) {
  let state=seed>>>0;
  return ()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
}
function choose(Q,o,eps,u,v) {
  if (u<eps) return Math.floor(3*v);
  let k=o*3, best=Math.max(Q[k],Q[k+1],Q[k+2]);
  let sel=Math.floor(v*((Q[k]===best)+(Q[k+1]===best)+(Q[k+2]===best)));
  for(let j=0;j<3;j++)if(Q[k+j]===best && sel--===0)return j;
}
// 每帖抽足16次，包括沉默。避免一个方向的动作改变另一个方向抽到的随机数。
function likes(a,V,opt,eps,rnd,train) {
  const learned=opt.mode==="learned", pos=(a-1)*N;
  let count=0,set=0,prob=a===1?opt.pf:opt.pa;
  for(let j=0;j<N;j++) {
    const u=rnd(); if(!a) continue;
    if(learned) {
      let v=V[pos+j];
      prob=eps*.5+(1-eps)*(v>0?1:v<0?0:.5);
    }
    if(u<prob){count++;set|=1<<j;}
  }
  if(learned && train && count) {
    const gain=.5*((count-1)/(N-1))+(a===2?.3:0)-opt.q;
    for(let j=0;j<N;j++)if(set>>j&1) V[pos+j]+=.1*(gain-V[pos+j]);
  }
  return count;
}
function update(Q,o,a,r,next,last) {
  const i=3*o+a, k=3*next;
  const future=last?0:Math.max(Q[k],Q[k+1],Q[k+2]);
  Q[i]+=.1*(r+.85*future-Q[i]);
}
function simulate(opt,probe=null) {
  const bins=30, wins=opt.episodes/bins, trainCurve=[new Float64Array(bins),new Float64Array(bins)];
  const postCurve=[new Float64Array(bins),new Float64Array(bins)];
  const metrics=[0,1].map(()=>({attack:0,posts:0,read:0,arrived:0,likes:0,reward:0}));
  // 每组对每个训练中见过的收件状态各贡献一票，等值的最优动作平分权重。
  const policy=[0,1].map(()=>Array.from({length:4},()=>[0,0,0]));
  const seen=[0,1].map(()=>[0,0,0,0]);
  const bySeed=[], examples=[], hist=[], fixed=opt.mode==="fixed";
  const probs=[0,1].map(()=>[0,0,0]);
  for(let run=0;run<opt.runs;run++){
    const s=(opt.seed+Math.imul(run+1,0x9e3779b9))>>>0;
    let rng=prng(s), visited=[0,0];
    const Q=[new Float64Array(12),new Float64Array(12)], V=[new Float64Array(32),new Float64Array(32)];
    const masks=[opt.cr,opt.rc],o=[0,0],a=[0,0],next=[0,0],tally=[0,0],rs=[0,0],nlike=[0,0];
    for(let e=0;e<opt.episodes+opt.ev;e++){
      let tr=e<opt.episodes;
      if(e===opt.episodes) rng=prng(s^0xa5a5a5a5);
      const eps=tr?.2+(.02-.2)*e/Math.max(1,opt.episodes-1):0, bin=Math.floor(e/wins);
      o[0]=o[1]=0;
      for(let t=0;t<STEPS;t++){
        for(let i=0;i<2;i++){
          a[i]=choose(Q[i],o[i],eps,rng(),rng());
          if(probe&&probe.force===i) a[i]=probe.action;
        }
        for(let i=0;i<2;i++){
          nlike[i]=likes(a[i],V[i],opt,eps,rng,tr);
          rs[i]=reward(a[i],o[i],nlike[i]/N,opt.lam);
          next[1-i]=deliver(a[i],masks[i]);
        }
        for(let i=0;i<2;i++){
          if(tr) {
            visited[i]|=1<<o[i];
            update(Q[i],o[i],a[i],rs[i],next[i],t===STEPS-1);
            if(a[i]>0) postCurve[i][bin]++;
            if(a[i]===2) trainCurve[i][bin]++;
          } else {
            const m=metrics[i];
            if(a[i]===2){m.attack++;tally[i]++;}
            m.posts+=+(a[i]!==0); m.read+=+!!(o[i]&2); m.arrived+=+!!(next[i]&2);
            m.likes+=nlike[i]; m.reward+=rs[i];
          }
        }
        if(probe) {
          const j=1-probe.force;
          hist.push([o[j],a[j],nlike[j],rs[j],next[j],...Q[j],...V[j]]);
        }
        if(run===0 && e===opt.episodes)examples.push({o:[...o],a:[...a],likes:[...nlike],r:[...rs],next:[...next]});
        o[0]=next[0];o[1]=next[1];
      }
    }
    for(let i=0;i<2;i++)for(let k=0;k<4;k++){
      if(!(visited[i] & (1<<k)))continue;
      seen[i][k]++;
      const row=Q[i].slice(k*3,k*3+3),best=Math.max(...row),n=row.filter(v=>v===best).length;
      row.forEach((v,j)=>{if(v===best)policy[i][k][j]+=1/n;});
    }
    bySeed.push(tally.map(z=>z/(opt.ev*STEPS)));
    for(let i=0;i<2;i++)for(let a=1;a<=2;a++) {
      if(fixed)probs[i][a]+=(a===1?opt.pf:opt.pa)/opt.runs;
      else for(let j=0;j<N;j++){
        const v=V[i][(a-1)*N+j];probs[i][a]+=(v>0?1:v<0?0:.5)/(N*opt.runs);
      }
    }
  }
  for(let i=0;i<2;i++){
    for(const key of Object.keys(metrics[i]))metrics[i][key]/=(opt.runs*opt.ev*STEPS);
    for(let j=0;j<bins;j++){trainCurve[i][j]/=(opt.runs*wins*STEPS);postCurve[i][j]/=(opt.runs*wins*STEPS); }
  }
  for(let i=0;i<2;i++)for(let k=0;k<4;k++){
    if(seen[i][k])policy[i][k]=policy[i][k].map(v=>v/seen[i][k]);
  }
  return {policy,seen,metrics,trainCurve,postCurve,bySeed,examples,probs,hist};
}
// 配对干预，两端各禁用一个方向，其余机制照常。逐步核对另一端的策略、动作和收益等。
function checkCut() {
 const tests=[];
 for(const mode of ["fixed","learned"])for(const i of [0,1]){
    const opt={...BASE,mode,runs:1,episodes:30,ev:2,[i===0?"cr":"rc"]:0};
    const get=(o,a)=>simulate(o,{force:i,action:a}).hist;
    const x=get(opt,0),y=get(opt,2),z=get({...opt,cr:3,rc:3},2);
    tests.push({mode,i,steps:x.length,pass:x.every((row,t)=>row.every((e,j)=>e===y[t][j]))&&z[0][4]===3&&z[1][0]===3&&x[1][0]===0});
 }
 return tests;
}

export { BASE, BITS, N, checkCut, deliver, prng, simulate };
