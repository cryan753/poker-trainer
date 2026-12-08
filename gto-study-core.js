/* River 90 GTO Lab — original exact-chance, two-player zero-sum CFR. Offline study only. */
(function(root){const G=(function makeSolver(){
"use strict";
const R="23456789TJQKA", S="cdhs", G=["♣","♦","♥","♠"];
const rank=c=>(c>>2)+2, suit=c=>c&3;
function card(s){s=String(s).trim().replace(/^10/i,"T");const r=R.indexOf(s[0]?.toUpperCase()),u=S.indexOf(s[1]?.toLowerCase());if(s.length!==2||r<0||u<0)throw Error("Invalid card: "+s+". Use As, Kd, Th, etc.");return r*4+u;}
const code=c=>R[c>>2]+S[c&3], pretty=c=>R[c>>2]+G[c&3];
function parseBoard(s){const b=String(s).trim().split(/[\s,]+/).filter(Boolean).map(card);if(![3,4,5].includes(b.length)||new Set(b).size!==b.length)throw Error("Enter a distinct flop, turn or river board (3–5 cards).");return b;}
function cls(a,b){let r=rank(a),q=rank(b);if(r<q)[r,q]=[q,r];return R[r-2]+R[q-2]+(r===q?"":suit(a)===suit(b)?"s":"o");}
function parseRange(s,board=[],limit=1326){
 const known=new Set(board), result=new Map();
 for(const token of String(s).trim().split(/[\s,;]+/).filter(Boolean)){
  const [raw,wraw,...extra]=token.split(":");const w=wraw===undefined?1:Number(wraw);
  if(extra.length||!Number.isFinite(w)||w<=0||w>1e6)throw Error("Weights must be positive finite values: "+token);
  let combos=[], m=raw.match(/^([2-9TJQKA])([cdhs])([2-9TJQKA])([cdhs])$/i);
  if(m){const a=card(m[1]+m[2]),b=card(m[3]+m[4]);if(a===b)throw Error("Duplicate card in "+raw);combos=[[a,b]];}
  else {
   m=raw.match(/^([2-9TJQKA])([2-9TJQKA])([so])?$/i);
   if(!m)throw Error("Use AA, AKs, AKo, AK, or AsKd; optional :weight. Not understood: "+raw);
   const ra=R.indexOf(m[1].toUpperCase()),rb=R.indexOf(m[2].toUpperCase()),flag=m[3]?.toLowerCase();
   if(ra===rb&&flag)throw Error("Pairs have no s/o suffix: "+raw);
   for(let a=0;a<52;a++)for(let b=a+1;b<52;b++){
    const rr=[a>>2,b>>2];
    if(!((rr[0]===ra&&rr[1]===rb)||(rr[0]===rb&&rr[1]===ra)))continue;
    if(flag==="s"&&suit(a)!==suit(b)||flag==="o"&&suit(a)===suit(b))continue;
    combos.push([a,b]);
   }
  }
  for(let [a,b] of combos){if(known.has(a)||known.has(b))continue;if(a>b)[a,b]=[b,a];const k=a*52+b;if(result.has(k))throw Error("Overlapping range entries at "+code(a)+code(b)+". Remove the duplicate.");result.set(k,{cards:[a,b],weight:w,key:code(a)+code(b),class:cls(a,b)});}
 }
 if(!result.size)throw Error("Range has no legal combinations after removing board cards.");
 if(result.size>limit)throw Error("Range has "+result.size+" combinations; narrow it to "+limit+" or fewer for this study solve.");
 return [...result.values()].sort((a,b)=>a.key.localeCompare(b.key));
}
function straight(rs){const s=new Set(rs);if(s.has(14))s.add(1);for(let h=14;h>=5;h--)if([0,1,2,3,4].every(d=>s.has(h-d)))return h;return 0;}
function evaluate(cs){
 const counts=Array(15).fill(0), suits=[[],[],[],[]];for(const c of cs){counts[rank(c)]++;suits[suit(c)].push(rank(c));}
 const ranks=[];for(let r=14;r>=2;r--)if(counts[r])ranks.push(r);
 const fl=suits.find(a=>a.length>=5),quad=ranks.find(r=>counts[r]===4),tr=ranks.filter(r=>counts[r]>=3),pa=ranks.filter(r=>counts[r]>=2);
 let k=[],cat=0;
 if(fl&&straight(fl)){cat=8;k=[straight(fl)];}
 else if(quad){cat=7;k=[quad,ranks.find(x=>x!==quad)];}
 else if(tr.length&&pa.some(x=>x!==tr[0])){cat=6;k=[tr[0],pa.find(x=>x!==tr[0])];}
 else if(fl){cat=5;k=fl.slice().sort((a,b)=>b-a).slice(0,5);}
 else if(straight(ranks)){cat=4;k=[straight(ranks)];}
 else if(tr.length){cat=3;k=[tr[0],...ranks.filter(x=>x!==tr[0]).slice(0,2)];}
 else if(pa.length>=2){cat=2;k=[pa[0],pa[1],ranks.find(x=>x!==pa[0]&&x!==pa[1])];}
 else if(pa.length){cat=1;k=[pa[0],...ranks.filter(x=>x!==pa[0]).slice(0,3)];}
 else k=ranks.slice(0,5);
 let val=cat;for(let j=0;j<5;j++)val=val*15+(k[j]||0);return val;
}
function share(a,b,board){
 const val=rest=>{const x=evaluate([...a,...board,...rest]),y=evaluate([...b,...board,...rest]);return x>y?1:x===y?.5:0;};
 if(board.length===5)return val([]);
 const known=new Set([...a,...b,...board]),left=Array.from({length:52},(_,i)=>i).filter(c=>!known.has(c));let sum=0,n=0;
 if(board.length===4){for(const c of left){sum+=val([c]);n++;}}
 else for(let i=0;i<left.length;i++)for(let j=i+1;j<left.length;j++){sum+=val([left[i],left[j]]);n++;}
 return sum/n;
}
const round=x=>Math.round(x*100)/100;
function buildTree(P,S,fracs,raises,oneSided){
 const nodes=[];
 function node(actor,c0,c1,parent,via){const n={id:nodes.length,actor,c:[c0,c1],parent,via,children:[],labels:[],actions:[]};nodes.push(n);return n;}
 function terminal(c0,c1,parent,via,winner){const n=node(-1,c0,c1,parent,via);n.winner=winner;return n.id;}
 const sizes=[...new Set(fracs.map(f=>round(Math.min(S,Math.max(1,P*f)))))].sort((a,b)=>a-b);
 function add(n,kind,total,child){n.actions.push({kind,total});n.labels.push(kind==="check"?"Check":kind==="fold"?"Fold":kind==="call"?"Call "+round(total-n.c[n.actor])+" BB":(kind==="bet"?"Bet ":"Raise to ")+total+" BB"+(Math.abs(total-S)<1e-8?" · all-in":""));n.children.push(child);}
 function face(actor,c,parent,via,canRaise){
  const n=node(actor,c[0],c[1],parent,via),opp=1-actor,b=c[opp];
  add(n,"fold",c[actor],terminal(...c,n.id,"Fold",opp));
  const matched=c.slice();matched[actor]=b;
  add(n,"call",b,terminal(...matched,n.id,"Call",null));
  if(canRaise&&b<S-1e-8){
   const t=round(Math.min(S,Math.max(b*3,b+(b-c[actor]))));
   if(t>b+1e-8){const newC=c.slice();newC[actor]=t;add(n,"raise",t,face(opp,newC,n.id,"Raise to "+t,false));}
  }
  return n.id;
 }
 function open(actor,parent,via,allowBet){
  const n=node(actor,0,0,parent,via);
  add(n,"check",0,actor===0?open(1,n.id,"Check",!oneSided):terminal(0,0,n.id,"Check",null));
  if(allowBet)for(const b of sizes){const c=[0,0];c[actor]=b;add(n,"bet",b,face(1-actor,c,n.id,"Bet "+b,raises));}
  return n.id;
 }
 open(0,null,"Start",true);return nodes;
}
function create(config){
 const board=parseBoard(config.board),P=Number(config.pot),S0=Number(config.stack),S=round(S0);
 if(!Number.isFinite(P)||P<=0||P>10000||!Number.isFinite(S)||S<=0||S>1000||Math.abs(S-S0)>1e-8)throw Error("Use a positive pot up to 10,000 BB and effective stack up to 1,000 BB, stack in 0.01 BB increments.");
 const fracs=[...new Set((config.sizes||[.5,1]).map(Number))].sort((a,b)=>a-b);
 if(!fracs.length||fracs.length>3||fracs.some(x=>!Number.isFinite(x)||x<=0||x>4))throw Error("Choose 1–3 positive pot fractions no larger than 4.");
 const limit=board.length===5?160:board.length===4?70:24;
 const ranges=[parseRange(config.oop,board,limit),parseRange(config.ip,board,limit)];
 const N=ranges.map(r=>r.length), n0=N[0],n1=N[1], W=new Float64Array(n0*n1), E=new Float64Array(n0*n1), pairs=[];let total=0;
 for(let i=0;i<n0;i++)for(let j=0;j<n1;j++){
  const a=ranges[0][i],b=ranges[1][j];
  if(a.cards.some(c=>b.cards.includes(c)))continue;
  const k=i*n1+j,w=a.weight*b.weight;W[k]=w;total+=w;E[k]=share(a.cards,b.cards,board);pairs.push([i,j,k]);
 }
 if(!total||!Number.isFinite(total))throw Error("No compatible joint deals, or invalid total range weight.");
 for(const p of pairs)W[p[2]]/=total;
 const nodes=buildTree(P,S,fracs,config.raises!==false,!!config.oneSided);
 const decisions=nodes.filter(n=>n.actor>=0),B=nodes.length;
 const locks=Array.isArray(config.locks)?config.locks:[];
 for(const n of decisions){
  n.K=n.children.length;n.reg=new Float64Array(N[n.actor]*n.K);n.str=new Float64Array(n.reg.length);n.avg=new Float64Array(n.reg.length);n.fixed=new Map();
 }
 for(const l of locks){
  const n=nodes[Number(l.node)];if(!n||n.actor<0||!Number.isInteger(Number(l.action))||Number(l.action)<0||Number(l.action)>=n.K)throw Error("Node lock does not match this betting tree.");
  const freq=Number(l.frequency);if(!Number.isFinite(freq)||freq<0||freq>1||n.K===1&&freq!==1)throw Error("Invalid fixed action frequency.");
  let selected;
  if(!l.range||l.range==="*")selected=ranges[n.actor].map((_,i)=>i);
  else {const keys=new Set(parseRange(l.range,board).map(c=>c.key));selected=ranges[n.actor].map((c,i)=>keys.has(c.key)?i:-1).filter(i=>i>=0);}
  if(!selected.length)throw Error("Node lock matches no combination in the acting range.");
  for(const i of selected){if(n.fixed.has(i))throw Error("Overlapping locks on the same hand and node.");const strategy=Array(n.K).fill(n.K===1?1:(1-freq)/(n.K-1));strategy[Number(l.action)]=freq;n.fixed.set(i,strategy);}
 }
 const V=new Float64Array(B),r0=new Float64Array(B),r1=new Float64Array(B);
 function terminal(n,k){
  if(n.winner===0)return P/2+n.c[1];
  if(n.winner===1)return -P/2-n.c[0];
  return E[k]*(P+n.c[0]+n.c[1])-n.c[0]-P/2;
 }
 function updateStrategies(){
  for(const n of decisions)for(let i=0;i<N[n.actor];i++){
   const off=i*n.K,locked=n.fixed.get(i);
   if(locked){for(let a=0;a<n.K;a++)n.str[off+a]=locked[a];continue;}
   let total=0;for(let a=0;a<n.K;a++)total+=Math.max(n.reg[off+a],0);
   for(let a=0;a<n.K;a++)n.str[off+a]=total?Math.max(n.reg[off+a],0)/total:1/n.K;
  }
 }
 function values(i,j,k,field){
  for(let z=B-1;z>=0;z--){const n=nodes[z];if(n.actor<0)V[z]=terminal(n,k);else {let value=0,off=(n.actor===0?i:j)*n.K;for(let a=0;a<n.K;a++)value+=n[field][off+a]*V[n.children[a]];V[z]=value;}}
 }
 let iterations=0;
 function step(count){
  const max=Math.min(20000,iterations+count);
  for(;iterations<max;iterations++){
   updateStrategies();
   for(const [i,j,k] of pairs){
    const w=W[k];values(i,j,k,"str");r0[0]=r1[0]=1;
    for(const n of decisions){
     const z=n.id,h=n.actor===0?i:j,off=h*n.K,own=n.actor===0?r0[z]:r1[z],other=n.actor===0?r1[z]:r0[z],sign=n.actor===0?1:-1;
     for(let a=0;a<n.K;a++){
      const idx=off+a,p=n.str[idx],child=n.children[a];r0[child]=r0[z]*(n.actor===0?p:1);r1[child]=r1[z]*(n.actor===1?p:1);
      if(!n.fixed.has(h))n.reg[idx]+=w*other*sign*(V[child]-V[z]);
      n.avg[idx]+=w*own*p;
     }
    }
   }
  }
  return iterations;
 }
 function averages(){
  for(const n of decisions){n.mean=new Float64Array(n.avg.length);for(let i=0;i<N[n.actor];i++){
   const off=i*n.K,locked=n.fixed.get(i);let mass=0;for(let a=0;a<n.K;a++)mass+=n.avg[off+a];
   for(let a=0;a<n.K;a++)n.mean[off+a]=locked?locked[a]:mass?n.avg[off+a]/mass:1/n.K;
  }}
 }
 function bestResponse(actor,constrained){
  let value=0;
  for(let i=0;i<N[actor];i++){
   const len=N[1-actor], weights=Float64Array.from({length:len},(_,j)=>W[actor===0?i*n1+j:j*n1+i]);if(!weights.some(w=>w>0))continue;
   function walk(id,ws){
    const n=nodes[id];if(n.actor<0){let t=0;for(let j=0;j<len;j++)if(ws[j])t+=ws[j]*terminal(n,actor===0?i*n1+j:j*n1+i);return actor===0?t:-t;}
    if(n.actor===actor){const vals=n.children.map(ch=>walk(ch,ws)),fixed=constrained?n.fixed.get(i):null;return fixed?vals.reduce((s,v,a)=>s+v*fixed[a],0):Math.max(...vals);}
    let out=0;for(let a=0;a<n.K;a++){const child=new Float64Array(len);let mass=0;for(let j=0;j<len;j++){child[j]=ws[j]*n.mean[j*n.K+a];mass+=child[j];}if(mass)out+=walk(n.children[a],child);}return out;
   }
   value+=walk(0,weights);
  }
  return value;
 }
 function report(){
  if(!iterations)throw Error("Run CFR before requesting a report.");
  averages();
  let ev=0;
  const results=decisions.map(n=>({id:n.id,actor:n.actor,path:[],labels:n.labels.slice(),actions:n.actions.slice(),rows:ranges[n.actor].map((c,i)=>({key:c.key,class:c.class,cards:c.cards.slice(),frequency:Array.from(n.mean.slice(i*n.K,(i+1)*n.K)),mass:0,conditional:0,ev:Array(n.K).fill(0),locked:n.fixed.has(i)})),reach:0,aggregate:Array(n.K).fill(0)}));
  const lookup=new Map(results.map(n=>[n.id,n]));
  for(const o of results){let n=nodes[o.id];while(n.parent!==null){o.path.unshift(n.via);n=nodes[n.parent];}}
  for(const [i,j,k] of pairs){
   const w=W[k];values(i,j,k,"mean");ev+=w*V[0];r0[0]=r1[0]=1;
   for(const n of decisions){
    const z=n.id, h=n.actor===0?i:j,off=h*n.K,own=n.actor===0?r0[z]:r1[z],opp=n.actor===0?r1[z]:r0[z],o=lookup.get(z),row=o.rows[h];
    row.mass+=w*own*opp;row.conditional+=w*opp;o.reach+=w*own*opp;
    for(let a=0;a<n.K;a++){
     const p=n.mean[off+a],child=n.children[a];r0[child]=r0[z]*(n.actor===0?p:1);r1[child]=r1[z]*(n.actor===1?p:1);
     row.ev[a]+=w*opp*((n.actor===0?V[child]:-V[child])+P/2+n.c[n.actor]);
     o.aggregate[a]+=w*own*opp*p;
    }
   }
  }
  for(const o of results){o.aggregate=o.aggregate.map(x=>o.reach?x/o.reach:0);for(const row of o.rows){row.ev=row.conditional>1e-15?row.ev.map(x=>x/row.conditional):row.ev.map(()=>null);row.weight=o.reach?row.mass/o.reach:0;delete row.mass;}}
  const br0=bestResponse(0,true),br1=bestResponse(1,true),gain0=Math.max(0,br0-ev),gain1=Math.max(0,br1+ev);
  return {version:"1.0.0",iterations,pot:P,stack:S,board,street:board.length===5?"river":board.length===4?"turn":"flop",scope:board.length===5?"River betting tree":"Single-street tree; later cards dealt with no further betting",ranges:N,pairs:pairs.length,nodes:results,treeNodes:B,rootEV:[ev+P/2,-ev+P/2],improvement:[gain0,gain1],nashConv:gain0+gain1,exploitability:(gain0+gain1)/2,locked:locks.length>0,locks,workPerIteration:pairs.length*B};
 }
 return {step,report,info:{board,ranges:N,pairs:pairs.length,nodes:B,workPerIteration:pairs.length*B,decisions:decisions.map(n=>({id:n.id,actor:n.actor,labels:n.labels,actions:n.actions}))}};
}
function tests(){
 const out=[];const check=(name,ok,detail)=>{if(!ok)throw Error(name+": "+JSON.stringify(detail));out.push({name,detail});};
 check("AA + AKs combination counts",parseRange("AA,AKs").length===10,parseRange("AA,AKs").length);
 check("Board blockers",parseRange("AA", [card("As")]).length===3,parseRange("AA",[card("As")]).length);
 check("Wheel beats pair",evaluate("As 2s 3c 4d 5h 9c Kd".split(" ").map(card))>evaluate("Ac Ad 2s 3c 4d 8h Kd".split(" ").map(card)),true);
 check("Board royal flush ties",share(["2c","3c"].map(card),["4d","5d"].map(card),"As Ks Qs Js Ts".split(" ").map(card))===.5,true);
 const base={board:"2c 7d 9h Js Kc",pot:10,stack:10,oop:"AsAh,3d4d",ip:"QdQs",sizes:[1],raises:false,oneSided:true};
 const solver=create(base);solver.step(6000);const r=solver.report(),root=r.nodes.find(n=>n.id===0),betNode=r.nodes.find(n=>n.actor===1&&n.labels[0]==="Fold");
 const value=root.rows.find(x=>x.class==="AA"),bluff=root.rows.find(x=>x.class==="43s");
 check("Analytic polar game: value bet frequency",value.frequency[1]>.97,value.frequency[1]);
 check("Analytic polar game: bluff frequency",Math.abs(bluff.frequency[1]-.5)<.055,bluff.frequency[1]);
 check("Analytic polar game: bluff-catch frequency",Math.abs(betNode.rows[0].frequency[1]-.5)<.055,betNode.rows[0].frequency[1]);
 check("Analytic polar game: equilibrium value",Math.abs(r.rootEV[0]-7.5)<.08,r.rootEV);
 check("Analytic polar game: exploitability",r.exploitability<.08,r.exploitability);
 const locked=create({...base,locks:[{node:betNode.id,action:1,frequency:1,range:"*"}]});locked.step(1000);const q=locked.report(),rr=q.nodes[0];
 check("Node-locked always-call: value bets, bluff checks",rr.rows.find(x=>x.class==="AA").frequency[1]>.99&&rr.rows.find(x=>x.class==="43s").frequency[0]>.99,rr.rows.map(x=>[x.class,x.frequency]));
 check("Node-locked constrained exploitability",q.exploitability<.02,q.exploitability);
 const tie=create({board:"As Ks Qs Js Ts",pot:9,stack:8,oop:"2c3c",ip:"4d5d",sizes:[.33,1],raises:true});tie.step(2500);const t=tie.report();
 check("Equal hands: both retain half pot in equilibrium",Math.abs(t.rootEV[0]-4.5)<.05&&t.exploitability<.05,[t.rootEV,t.exploitability]);
 const turn=share(["As","Qs"].map(card),["Jd","Jh"].map(card),"Js 8s 4d 2h".split(" ").map(card));
 check("Turn showdown: 7 clean flush cards against set",Math.abs(turn-7/44)<1e-10,turn);
 const blocked=create({board:base.board,pot:10,stack:10,oop:"AsAh,AsAd",ip:"AhKd",sizes:[1],raises:false,oneSided:true});
 check("Joint card removal",blocked.info.pairs===1,blocked.info.pairs);
 return out;
}
return {version:"1.0.0",create,tests,parseRange,parseBoard,card,code,pretty,cls,evaluate,share};
})();if(typeof module==='object'&&module.exports)module.exports=G;else root.GTOStudy=G;})(typeof globalThis!=='undefined'?globalThis:this);
