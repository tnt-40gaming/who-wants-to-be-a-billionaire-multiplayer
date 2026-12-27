(()=>{'use strict';const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], page=document.body.dataset.page, money=[1000,5000,10000,20000,50000,100000,500000,1000000,2500000,5000000,10000000,25000000,100000000,500000000,1000000000], fmt=n=>'$'+Number(n||0).toLocaleString('en-US'), shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}, get=(k,d)=>{try{return JSON.parse(localStorage.getItem('billionaire.'+k))??d}catch{return d}}, put=(k,v)=>localStorage.setItem('billionaire.'+k,JSON.stringify(v)), go=p=>location.href=(p==='home'?'index':p)+'.html';let run=get('run',null), profile=get('profile',{name:'Player',wealth:0,history:[],sound:true}), custom=get('custom',[]);const save=()=>put('run',run), saveProfile=()=>put('profile',profile), safe=()=>run.i>=10?money[9]:run.i>=5?money[4]:0, earned=()=>run.i?money[run.i-1]:0;// Settle completed matches using the persisted history as an idempotency ledger.
function migrateHistory(profile){
 let changed=false;
 for(const row of profile.history||[]){
   if(row.mode==='online'||/\bbot\b/i.test(row.mode||'')){
     if(row.score===0)row.score=null;
     row.mode='Match';
     changed=true;
   }
 }
 return changed;
}
function countLabel(row){
 return Number.isInteger(row.score)?row.score+' correct • ':'';
}
if(migrateHistory(profile))saveProfile();
function settlePayout(match){
 if(!match||!['wrong','timeout','walk','win'].includes(match.status)||!Number.isFinite(match.payout)||match.payout<0)return false;
 const latest=get('profile',profile);latest.history=Array.isArray(latest.history)?latest.history:[];
 if(!latest.history.some(h=>h.id===match.id)){
  latest.wealth=(Number(latest.wealth)||0)+match.payout;
  latest.history.unshift({id:match.id,date:new Date().toISOString(),mode:match.mode,score:match.i,payout:match.payout,reason:match.status});
  put('profile',latest);
 }
 profile=latest;return true;
}
// Recover a completed match even if the previous page was closed before crediting it.
run=null; localStorage.removeItem('billionaire.run');
function resultAction(action){settlePayout(run);action()}
function newGame(){go('online')}
function node(tag,txt,cls){let x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;if(cls)x.className=cls;return x}function button(t,f){let b=node('button',t);b.type='button';b.onclick=f;Studio.decorate(b,t);return b}function panel(title){let p=node('section',undefined,'gamepanel');p.append(node('h2',title));return p}function mount(p){let main=$('main');if(main)main.prepend(p);else document.body.append(p)}function modal(title,body,actions=[['Close',()=>{}]]){let old=$('.game-modal');if(old)old.remove();let wrap=node('div',undefined,'game-modal'),p=panel(title);wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');p.append(node('p',body));actions.forEach(([t,f])=>p.append(button(t,()=>{wrap.remove();f()})));wrap.append(p);document.body.append(wrap);p.querySelector('button')?.focus()}
function bind(pattern,f){$$('button,a').filter(x=>pattern.test(x.textContent.trim().replace(/\s+/g,' '))).forEach(x=>x.onclick=e=>{e.preventDefault();f(x)})}function textMatch(pattern,value){let x=$$('span,p,h1,h2,h3').find(x=>!x.children.length&&pattern.test(x.textContent.trim()));if(x)x.textContent=value}function navPlay(){go('online')}
if(!['play','home'].includes(page)){let main=$('main');main.replaceChildren();let outer=main.parentElement;if(outer!==document.body){document.body.querySelector(':scope > aside')?.remove();outer.className='';} }
// The exported UI includes fictional sample telemetry. Only the local game state is authoritative.
$$('a,button').forEach(el=>{if(/betting|prediction stake|spectator prediction|tokens shop/i.test(el.textContent)){el.disabled=true;el.textContent='Local practice only';el.setAttribute('aria-disabled','true');el.onclick=e=>e.preventDefault()}});
for(let [re,p] of [[/^Play online with someone$/i,'online'],[/^Money Ladder$/i,'ladder'],[/^Vault & Lifelines$|Player Vault/i,'vault'],[/^Leaderboard$/i,'ranks']])bind(re,()=>p==='play'?navPlay():go(p));
if(page==='home')$('#home-apply').onclick=e=>{e.preventDefault();navPlay()};
$$('[data-real-balance]').forEach(el=>el.textContent=fmt(profile.wealth));
function ladder(el){el.replaceChildren();money.forEach((v,i)=>{let row=node('div',undefined,'game-ladder-row'+(run?.i===i&&run.status==='playing'?' active':'')+(run&&i<run.i?' done':''));row.append(node('span',`${i+1}`),node('span',fmt(v)));el.prepend(row)})}
function finish(reason){if(run.status!=='playing')return;run.status=reason;run.payout=run.mode==='custom'?0:reason==='wrong'||reason==='timeout'?safe():earned();run.phase='finished';save();settlePayout(run);const destination=reason==='win'&&run.i===15&&run.mode!=='custom'?'victory':'result';if(currentCue&&!currentCue.paused&&!currentCue.ended){let moved=false;const move=()=>{if(!moved){moved=true;go(destination)}};currentCue.addEventListener('ended',move,{once:true});setTimeout(move,5500);return}go(reason==='win'&&run.i===15&&run.mode!=='custom'?'victory':'result')}
function beep(freq=440){if(!profile.sound)return;try{let a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.07,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.22);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.23);o.onended=()=>a.close()}catch{}}
const cues={start:'start',correct:'correct',wrong:'wrong',victory:'victory'};let currentCue=null;
function playCue(name){if(!profile.sound)return Promise.resolve(false);if(currentCue){currentCue.pause();currentCue=null}let a=new Audio('sounds/'+cues[name]+'.wav');currentCue=a;a.volume=.72;return a.play().then(()=>true).catch(()=>false)}
// Play the supplied opening film instead of the old intro audio cue.
function videoIntro(onDone){
 if(currentCue){currentCue.pause();currentCue=null}
 const old=[...document.body.children].filter(el=>!['SCRIPT','STYLE','LINK'].includes(el.tagName)).map(el=>[el,el.inert]);
 old.forEach(([el])=>el.inert=true);
 document.body.classList.add('music-locked','intro-locked','video-intro-active');
 const screen=node('div',undefined,'video-intro-screen'),video=node('video');
 screen.setAttribute('role','dialog');screen.setAttribute('aria-modal','true');screen.setAttribute('aria-label','Game opening video');
 video.src='media/intro.mp4';video.preload='auto';video.playsInline=true;video.controls=false;video.disablePictureInPicture=true;video.disableRemotePlayback=true;video.muted=!profile.sound;video.volume=1;
 screen.append(video);document.body.append(screen);
 let recovery=null,ended=false,starting=false;
 const block=e=>{if(!recovery||!recovery.contains(e.target)){e.preventDefault();e.stopImmediatePropagation()}};
 document.addEventListener('click',block,true);document.addEventListener('keydown',block,true);screen.addEventListener('contextmenu',e=>e.preventDefault());
 function clearRecovery(){recovery?.remove();recovery=null}
 function end(){if(ended)return;ended=true;video.pause();clearRecovery();screen.remove();document.removeEventListener('click',block,true);document.removeEventListener('keydown',block,true);old.forEach(([el,inert])=>el.inert=inert);document.body.classList.remove('music-locked','intro-locked','video-intro-active');onDone()}
 function offer(text,action){if(ended)return;clearRecovery();recovery=button(text,action);recovery.className='music-recovery';screen.append(recovery);recovery.focus()}
 function fail(){if(!ended)offer('Video unavailable — continue to game',end)}
 video.addEventListener('ended',end,{once:true});video.addEventListener('error',fail,{once:true});
 async function attempt(){if(ended||starting)return;starting=true;try{await video.play();if(!ended)clearRecovery()}catch(e){if(e.name==='NotAllowedError')offer('Play intro',attempt);else fail()}finally{starting=false}}
 attempt();
}
// Keep the arena visible while audio exclusively owns the game controls.
function musicGate(name,label,onDone){
 if(!profile.sound){onDone();return}
 if(currentCue){currentCue.pause();currentCue=null}
 const old=[...document.body.children].filter(el=>!['SCRIPT','STYLE','LINK'].includes(el.tagName)).map(el=>[el,el.inert]);
 old.forEach(([el])=>el.inert=true);
 document.body.classList.add('music-locked');
 if(name==='start')document.body.classList.add('intro-locked');
 let recovery=null,ended=false,started=false,a=new Audio('sounds/'+cues[name]+'.wav');currentCue=a;a.volume=.72;
 const block=e=>{if(!recovery||!recovery.contains(e.target)){e.preventDefault();e.stopImmediatePropagation()}};
 document.addEventListener('click',block,true);document.addEventListener('keydown',block,true);
 function clearRecovery(){recovery?.remove();recovery=null}
 function end(){if(ended)return;ended=true;clearRecovery();document.removeEventListener('click',block,true);document.removeEventListener('keydown',block,true);old.forEach(([el,inert])=>el.inert=inert);document.body.classList.remove('music-locked','intro-locked');onDone()}
 function offer(text,action){clearRecovery();recovery=button(text,action);recovery.className='music-recovery';document.body.append(recovery);recovery.focus()}
 function fail(){if(!ended)offer('Audio unavailable — continue',end)}
 a.addEventListener('ended',end,{once:true});a.addEventListener('error',fail,{once:true});
 async function attempt(){if(ended||started)return;try{await a.play();started=true;clearRecovery()}catch(e){if(e.name==='NotAllowedError')offer('Play music',attempt);else fail()}}
 attempt();
}
function friendAdvice(q,hidden,r=Math.random()){
 const ci=q.a.indexOf(q.correct),wrong=shuffle([0,1,2,3].filter(i=>i!==ci&&!hidden.includes(i)));
 if(r<.50)return {type:'correct',choice:ci,text:`I think the answer is option ${'ABCD'[ci]}: ${q.a[ci]}.`};
 if(r<.60&&wrong.length>=2){let eliminated=wrong.slice(0,2);return {type:'two',eliminated,text:`I'm not certain, but I'd rule out options ${'ABCD'[eliminated[0]]} and ${'ABCD'[eliminated[1]]}.`}}
 if(r<.65&&wrong.length){let eliminated=wrong.slice(0,1);return {type:'one',eliminated,text:`I can rule out option ${'ABCD'[eliminated[0]]}, but I'm not sure about the rest.`}}
 if(r<.90||!wrong.length)return {type:'unknown',text:"Sorry, I don't know the answer to this one."};
 let choice=wrong[0];return {type:'wrong',choice,text:`My guess is option ${'ABCD'[choice]}: ${q.a[choice]}.`};
}
function pollPercent(correct,hidden){
 const pct=[0,0,0,0], wrong=shuffle([0,1,2,3].filter(i=>i!==correct&&!hidden.includes(i)));
 if(!wrong.length){pct[correct]=100;return pct}
 pct[correct]=51+Math.floor(Math.random()*40);let left=100-pct[correct];
 wrong.forEach((i,j)=>{pct[i]=j===wrong.length-1?left:Math.floor(Math.random()*(left+1));left-=pct[i]});return pct;
}
function expertAdvice(q,hidden){const ci=q.a.indexOf(q.correct),wrong=shuffle([0,1,2,3].filter(i=>i!==ci&&!hidden.includes(i)));if(wrong.length>=2&&Math.random()<.35){const eliminated=wrong.slice(0,2);return {eliminated,text:`I would rule out options ${'ABCD'[eliminated[0]]} and ${'ABCD'[eliminated[1]]}. Focus on the remaining two options.`}}return {choice:ci,text:`My recommendation is option ${'ABCD'[ci]}: ${q.a[ci]}. I believe that is the correct answer.`}}
function showLifeline(kind,q,done,cancel){
 const wrap=node('div',undefined,'game-modal lifeline-overlay'),p=panel(kind==='poll'?'Audience Poll':kind==='friend'?'Phone a Friend':'Ask the Expert');wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');wrap.append(p);document.body.append(wrap);
 const stage=node('div',undefined,'life-stage'),banner=node('div',kind==='poll'?'AUDIENCE VOTING':kind==='friend'?'FRIEND CONNECTION':'EXPERT CONNECTION','life-banner');p.append(banner,stage);const key='lifeline.'+run.id+'.'+run.i+'.'+kind;let timers=[],closed=false,spoken=null;
 const later=(fn,ms)=>timers.push(setTimeout(()=>{if(!closed)fn()},ms));
 const close=()=>{if(closed)return;closed=true;timers.forEach(clearTimeout);if(spoken)window.speechSynthesis?.cancel();window.AndroidGame?.stopSpeech?.();wrap.remove();done()};
 // Consume on activation so reloads cannot grant a second lifeline.
 if(!run.used.includes(kind))run.used.push(kind);save();
 const finish=label=>{let b=button(label,close);p.append(b);b.focus()};
 if(kind==='poll'){
 const pct=pollPercent(q.a.indexOf(q.correct),run.hidden);put(key,{percent:pct,simulated:true});
 stage.append(node('p',q.q),node('div','Collecting audience responses…','life-count'),node('div',undefined,'life-loading'));beep(520);
 later(()=>{banner.textContent='AUDIENCE POLL RESULTS';stage.replaceChildren(node('p','Simulated audience results'));let graph=node('div',undefined,'life-graph');pct.forEach((v,i)=>{let col=node('div',undefined,'life-col'),track=node('div',undefined,'life-track'),bar=node('div',undefined,'life-bar'),number=node('strong','0%');bar.style.setProperty('--percent',v+'%');track.append(bar);col.append(number,track,node('strong','ABCD'[i]));graph.append(col);for(let step=1;step<=20;step++)later(()=>number.textContent=Math.round(v*step/20)+'%',step*60)});stage.append(graph);beep(680);later(()=>finish('Return to question'),1250)},1600);
 }else{
 const name=kind==='friend'?'CR7':'Daredevil',advice=kind==='friend'?friendAdvice(q,run.hidden):expertAdvice(q,run.hidden);put(key,{...advice,name,simulated:true});
 const screen=node('div',undefined,'expert-screen call-screen'),avatar=node('div',kind==='friend'?'CR7':'D','expert-avatar call-avatar'),status=node('p','Calling '+name+'…','life-count'),wave=node('div',undefined,'call-wave');for(let i=0;i<9;i++)wave.append(node('span'));screen.append(node('p',kind==='friend'?'SIMULATED FRIEND CALL':'SIMULATED EXPERT CALL','call-label'),avatar,node('h3',name),status,wave);stage.append(screen,node('p',q.q));beep(440);later(()=>beep(440),700);
 later(()=>{banner.textContent=(kind==='friend'?'FRIEND':'EXPERT')+' • CONNECTED';status.textContent='Connected • '+name;screen.classList.add('connected');beep(680);later(()=>{stage.append(node('div',advice.text,'call-advice'));status.textContent=name+' is advising you';if(profile.sound&&window.AndroidGame?.speak){window.AndroidGame.speak(advice.text)}else if(profile.sound&&window.speechSynthesis&&window.SpeechSynthesisUtterance){try{spoken=new SpeechSynthesisUtterance(advice.text);spoken.rate=.95;spoken.lang='en-IN';window.speechSynthesis.speak(spoken)}catch{}}finish('End call & return to question')},650)},1800);
 }
}

window.setAppBackgrounded=state=>{window.gameAppBackgrounded=!!state};
if(page==='play'){window.onlineGame({money,shuffle,friendAdvice,expertAdvice,pollPercent,videoIntro,modal,node,button,fmt,get,put,playCue,ladder,profile});return}
if(page==='ladder'){
 const p=panel('Money Ladder');
 p.append(node('p','Virtual points per question','muted'));
 const tiers=node('div',undefined,'tiers');
 ladder(tiers);p.append(tiers);mount(p);
}
if(page==='vault'||page==='ranks'){
 const vault=page==='vault', p=panel(vault?'Your Vault':'Leaderboard');
 const history=vault?profile.history:[...profile.history].sort((a,b)=>(b.earned??-1)-(a.earned??-1));
 const banner=node('div',undefined,'account-banner');
 const summary=node('div',undefined,'account-summary');
 summary.append(node('small',vault?'Total virtual points':'Best match · virtual points'),node('strong',fmt(vault?profile.wealth:history[0]?.earned)));
 const dial=node('div',undefined,'dial');dial.setAttribute('aria-hidden','true');
 dial.append(node('i'),node('b',vault?'B':'1'));
 banner.append(summary,dial);
 if(vault)p.append(banner);
 else{const table=node('section',undefined,'standings');p.append(table);Extras.board(table,{node,button,get,fmt})}
 if(vault){
   const form=node('div',undefined,'name-editor'), input=node('input');
   input.id='player-name';input.value=profile.name;input.maxLength=40;
   const label=node('label','Public player name');label.htmlFor=input.id;
   const save=button('Save name',async()=>{save.disabled=true;input.disabled=true;profile=get('profile',profile);profile.name=input.value.trim()||'Player';saveProfile();await Extras.syncName(get,profile.name);location.reload()});
   input.onkeydown=e=>{if(e.key==='Enter')save.click()};
   form.append(label,input,save,button('Export history',()=>{if(window.AndroidGame?.exportHistory){window.AndroidGame.exportHistory(JSON.stringify(profile,null,2));return}let a=node('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(profile,null,2)],{type:'application/json'}));a.download='player-history.json';a.click();URL.revokeObjectURL(a.href)}));p.append(form);Extras.shop(p,{node,button,modal,get,put,profile,fmt});
 }
 const heading=node('div',undefined,'history-heading');
 heading.append(node('h3',vault?'Match history':'Top matches on this device'),node('span',history.length===1?'1 match':history.length+' matches'));
 p.append(heading);
 if(history.length)p.append(node('p','Your score includes points from opponent misses. The winner receives both scores as Vault credit.'+(history.some(h=>!Number.isFinite(h.earned))?' Older matches only recorded the credit.':''),'muted'));
 if(history.length){
  const list=node('div',undefined,'history-list');
  for(const [i,h] of history.entries()){
   const row=node('div',undefined,'history-row');
   const outcome=({win:'Won',loss:'Lost',draw:'Draw'})[h.reason]||'Match';
   const amounts=node('div',undefined,'match-amounts');
   amounts.append(node('strong',Number.isFinite(h.earned)?'Scored '+fmt(h.earned):'Score unavailable'),
     node('small','Vault credit '+fmt(h.payout)));
   row.append(node('span',String(i+1).padStart(2,'0'),'rank-number'),
     node('span',new Date(h.date).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}),'played-date'),
     node('span',outcome,'outcome '+outcome.toLowerCase()),
     node('span',Number.isInteger(h.score)?h.score+' correct':'','accuracy'),
     amounts);
   list.append(row);
  }
  p.append(list);
 }else p.append(node('p','No completed matches yet.','empty-history'));
 mount(p);
}
$$('button,a').forEach(el=>{if(!el.onclick&&!el.closest('.gamepanel')&&!el.closest('header')){el.setAttribute('aria-disabled','true');el.addEventListener('click',e=>e.preventDefault());if(el.tagName==='BUTTON')el.disabled=true}});
})();
