'use strict';
function createQueue({player,playerName,onTime,onMatch,onIdle,onNetwork}){
  let current;
  function clear(q){
    clearInterval(q.clock);
    clearTimeout(q.deadline);
    clearTimeout(q.retry);
    q.controller?.abort();
    current=null;
  }
  function cancel(){
    const q=current;
    if(!q)return;
    clear(q);
    onIdle();
    if(q.token) release(q.url,q.token);
  }
  function release(url,token){
    fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:'quit',token}),keepalive:true}).catch(()=>{});
  }
  function complete(q,s){
    if(current!==q)return;
    clear(q);
    onMatch(q.token,s);
  }
  function fallback(q){
    if(current!==q)return;
    if(q.token)release(q.url,q.token);
    q.token=null;
    complete(q,null);
  }
  async function poll(q,final=false){
    if(q!==current||!q.url)return;
    const ctrl=new AbortController();
    q.controller=ctrl;
    const timeout=setTimeout(()=>ctrl.abort(),final?850:2300);
    try{
      const action=q.token?(final?'fallback':'status'):'join';
      const res=await fetch(q.url,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action,token:q.token,confirm:true,player,playerName}),signal:ctrl.signal});
      if(!res.ok)throw Error();
      const s=await res.json();
      if(q!==current||ctrl!==q.controller){
        if(action==='join'&&s.token)release(q.url,s.token);
        return;
      }
      if(action==='join'){
        if(!s.token)throw Error();
        q.token=s.token;
      }else if(['intro','question','reveal','finished'].includes(s.phase)){
        return complete(q,s);
      }else if(final||s.phase!=='waiting')throw Error();
      onNetwork(true);
      q.retry=setTimeout(()=>poll(q),action==='join'?0:350);
    }catch{
      if(q!==current||ctrl!==q.controller)return;
      onNetwork(false);
      if(final)return fallback(q);
      q.retry=setTimeout(()=>poll(q),1500);
    }finally{clearTimeout(timeout)}
  }
  function start(url){
    if(current)return;
    const q=current={url,token:null,start:performance.now()};
    onTime(0);
    q.clock=setInterval(()=>onTime(Math.min(15,Math.floor((performance.now()-q.start)/1000))),150);
    q.deadline=setTimeout(()=>{
      if(current!==q)return;
      onTime(15);
      clearTimeout(q.retry);
      q.controller?.abort();
      if(!q.token)return fallback(q);
      poll(q,true);
    },15000);
    if(url)poll(q);else onNetwork(false);
  }
  return {start,cancel,get active(){return !!current}};
}

// Use the packaged question bank and existing advice functions when offline.
function localMatch({tickets={},money,shuffle,friendAdvice,expertAdvice,pollPercent}){
  const rows=QUESTION_SETS[Math.floor(Math.random()*QUESTION_SETS.length)];
  const s={id:'local-'+Date.now()+'-'+Math.random(),seat:0,correctCount:0,index:0,
    phase:'intro',used:[],scores:[0,0],hidden:[],last:null};
  const basic=['50','expert','poll','friend'];
  s.stock=Object.fromEntries(basic.map(k=>[k,1]));
  for(const k of ['dip','steal'])if(tickets[k])s.stock[k]=1;
  s.targets=basic.slice();
  let deadline,botAt,ci,q;
  function start(){
    const row=rows[s.index];
    q={q:row[0],a:shuffle(row.slice(1)),correct:row[1]};
    ci=q.a.indexOf(q.correct);
    Object.assign(s,{phase:'question',dip:0,question:q.q,options:q.a,hidden:[]});
    deadline=performance.now()+45000;
    botAt=performance.now()+6000+Math.random()*12000;
  }
  function resolve(who,correct){
    const recipient=correct?who:1-who;
    if(who===0 && correct)s.correctCount++;
    s.scores[recipient]+=money[s.index];
    s.last={recipient,correct:ci,answered:who,was_correct:correct,index:s.index};
    s.phase='reveal';deadline=performance.now()+2500;
  }
  function finish(win){
    Object.assign(s,{phase:'finished',result:win?'win':'loss',payout:win?s.scores[0]+s.scores[1]:0});
  }
  return (action,d={})=>{
    let advice;
    const now=performance.now();
    if(s.phase==='intro'&&action==='ready')start();
    if(s.phase==='reveal'&&now>=deadline){
      if(++s.index===15)finish(true);else start();
    }
    if(s.phase==='question'&&now>=botAt)resolve(1,Math.random()<.5);
    if(action==='quit'&&s.phase!=='finished')finish(false);
    if(s.phase==='question'&&d.index===s.index){
      if(action==='answer'&&[0,1,2,3].includes(d.choice)&&!s.hidden.includes(d.choice)){
        if(s.dip===1&&d.choice!==ci){s.hidden.push(d.choice);s.dip=2}
        else resolve(0,d.choice===ci);
      }
      if(action==='life'&&s.stock[d.kind]===1&&d.kind==='dip'){
        s.stock.dip=0;s.dip=1;
      }else if(action==='life'&&d.kind==='steal'&&s.stock.steal&&s.targets.includes(d.target)){
        s.stock.steal=0;s.stock[d.target]++;s.targets=[];
        s.used=s.used.filter(x=>x!==d.target);
      }else if(action==='life'&&basic.includes(d.kind)&&s.stock[d.kind]&&(d.kind!=='50'||s.hidden.length<2)){
        if(--s.stock[d.kind]===0)s.used.push(d.kind);
        if(d.kind==='50')s.hidden.push(...shuffle([0,1,2,3].filter(i=>i!==ci&&!s.hidden.includes(i))).slice(0,2));
        if(d.kind==='poll')advice={percent:pollPercent(ci,s.hidden)};
        if(d.kind==='friend')advice=friendAdvice(q,s.hidden);
        if(d.kind==='expert')advice=expertAdvice(q,s.hidden);
      }
    }
    return {...s,advice,remaining:Math.max(0,Math.ceil(((deadline||now)-now)/1000))};
  };
}
