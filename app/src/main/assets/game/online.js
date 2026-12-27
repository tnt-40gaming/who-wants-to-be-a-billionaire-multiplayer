window.onlineGame=({money,shuffle,friendAdvice,expertAdvice,pollPercent,videoIntro,modal,node,button,fmt,get,put,playCue,profile})=>{
 const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
 const rounds=[],previous=[0,0];
 const main=$('main'), bs=$$('.answer-btn'), lock=$('#lock-in-btn');let token=null,state=null,selected=-1,index=-1,busy=false,done=false,intro=false,ready=false,life=null,interval=null,lastReveal=-1,endpoint='',started=false;
 const native=location.hostname==='appassets.androidplatform.net';
 const lobby=node('section',undefined,'online-lobby'), status=node('p','Virtual points only');
 lobby.setAttribute('aria-label','Online matchmaking'); status.setAttribute('role','status');
 const configuredOrigin=String(window.MATCH_ORIGIN||get('onlineServer','')||'').trim();
 // A single request on entry gives a sleeping service a head start.
 // No player ID, no queue registration and no periodic keep-alive.
 if(native && configuredOrigin && !location.search.includes('queue=1')){
   try{
     const host=new URL(configuredOrigin);
     if(host.protocol==='https:'){
       const wake=new AbortController(),end=setTimeout(()=>wake.abort(),75000);
       fetch(host.origin+'/api/multiplayer',{method:'POST',headers:{'Content-Type':'application/json'},
         body:JSON.stringify({action:'wake'}),signal:wake.signal}).catch(()=>{}).finally(()=>clearTimeout(end));
     }
   }catch{}
 }
 let local=null,tickets={};
 const slot=node('div',undefined,'queue-slot'), controls=node('div',undefined,'queue-controls');
 const clock=node('output','00:00');clock.setAttribute('aria-label','Time in queue');clock.setAttribute('role','timer');
 const cancel=button('Cancel Queuing',()=>queue.cancel());
 cancel.className='online-cancel';
 controls.append(clock,cancel);controls.hidden=true;
 const join=button('Play Online with Someone',()=>{
   if(started||queue.active)return;
   endpoint='';
   try{
     const url=new URL(configuredOrigin||location.origin);
     if(url.protocol==='https:'||(!native&&url.protocol==='http:')){
       endpoint=url.origin+'/api/multiplayer';

     }
   }catch{}
   lobby.classList.add('searching');join.hidden=true; controls.hidden=false;
   status.textContent='Searching for an opponent…';
   queue.start(endpoint);
 });
 join.className='online-apply';slot.append(join,controls);
 const queue=createQueue({player:Extras.identity(),playerName:profile.name,
   onTime:seconds=>{clock.textContent='00:'+String(seconds).padStart(2,'0')},
   onNetwork:ok=>{status.textContent=ok?'Searching for an opponent…':'Online server unavailable. Queue is still active.'},
   onIdle:()=>{lobby.classList.remove("searching");join.hidden=false;controls.hidden=true;status.textContent='Virtual points only';join.focus()},
   onMatch:(key,snapshot)=>{
     Studio.closePolicy();
     started=true;slot.hidden=true;token=key;
     const wallet=get('profile',profile);
     tickets=wallet.extras||{};
     delete wallet.extras;
     Object.assign(profile,wallet);delete profile.extras;
     put('profile',wallet);
     if(!token){
       local=localMatch({tickets,money,shuffle,friendAdvice,expertAdvice,pollPercent});
       token='local';snapshot=local('status');
     }
     render(snapshot);
     if(!done)interval=setInterval(()=>send(ready&&state?.phase==='intro'?'ready':'status'),400);
   }
 });
 window.addEventListener('pagehide',()=>{
   queue.cancel();
   if(token&&!local&&!done)fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'quit',token}),keepalive:true}).catch(()=>{});
 });
 window.addEventListener('pageshow',event=>{if(event.persisted)location.replace('online.html')});
 const left=node('div',undefined,'lobby-copy'),right=node('div',undefined,'lobby-duel');
 const headline=node('h1','Race to ');headline.append(node('span','a billion.'));
 left.append(headline,node('p','15 questions. One opponent. Lock in first to win the round. A miss gives your rival the points.','lobby-description'));
 left.append(slot,status);
 lobby.append(left,right);Studio.stage(lobby,profile,modal);main.before(lobby);main.hidden=true;main.inert=true;
  async function api(action,extra={}){if(local)return local(action,extra);const controller=new AbortController(),t=setTimeout(()=>controller.abort(),5000);try{const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token,...extra,...(action==='ready'?{tickets}:{})}),signal:controller.signal});if(res.status===400)return {phase:'expired'};
 if(!res.ok)throw Error('Server unavailable');return await res.json()}finally{clearTimeout(t)}}
 let missed=0;
 const signal=node('div',undefined,'network-alert');
 signal.hidden=true;signal.setAttribute('role','status');
 main.before(signal);
 async function send(action,extra={}){
   if(done||!token)return;
   if(busy){
     if(action==='status'||action==='ready')return;
     await new Promise(r=>setTimeout(r,50));
     return send(action,extra);
   }
   busy=true;
   let s;
   try{s=await api(action,extra)}
   catch{
     missed++;
     signal.hidden=false;
     if(missed<=3)signal.textContent='Connection interrupted. Retrying…';
     $('#clock-state-text').textContent='RECONNECTING';
     lock.disabled=true;
     if(missed===3){
       const leave=button('Return home',()=>{
         modal('Leave match?','Leaving may forfeit this match.',[['Leave',()=>location.replace('online.html')],['Keep playing',()=>{}]]);
       });
       signal.append(leave);
     }
     return;
   }finally{busy=false}
   missed=0;signal.hidden=true;
   if(extra.kind==='steal'&&s.stock?.steal===0)gained=extra.target;
   render(s);
   return s;
 }
 function render(s){
   if(s.phase==='expired'){
     done=true;clearInterval(interval);life?.remove();
     modal('Match unavailable','The session has ended. Your saved Vault balance is unchanged.',[['Home Page',()=>location.replace('online.html')]]);
     return;
   }
   state=s;
   if(s.phase==='waiting')return;
   if(s.phase==='cancelled'){location.href='online.html';return}
   if(s.phase==='finished'){
     if(Array.isArray(s.rounds))rounds.splice(0,rounds.length,...s.rounds);
     finish(s);return;
   }
   if(s.phase==='intro'){
     if(ready)status.textContent='Waiting for opponent to finish intro…';
     if(!intro){
       intro=true;lobby.hidden=true;document.body.dataset.matchView='intro';
       main.hidden=true;main.inert=true;
       videoIntro(()=>{
         if(done)return;
         lobby.hidden=false;document.body.dataset.matchView='lobby';
         status.textContent='Waiting for opponent to finish intro…';
         ready=true;send('ready');
       });
     }
     return;
   }
   const fresh=index!==s.index;
   const reveal=s.phase==='reveal';
   if(fresh){
     lobby.remove();document.body.dataset.matchView='game';main.hidden=false;main.inert=false;
     submitted=-1;index=s.index;selected=-1;life?.remove();life=null;
     main.querySelector('h2').textContent=s.question;
     $('.match-top .meta').textContent='QUESTION '+(s.index+1);
     $('.score-rival span').textContent=s.opponentName||'Opponent';
     $('#question-value').textContent=fmt(money[s.index]);
     $$('.match-tier').forEach(t=>t.classList.toggle('online-tier-active',t.id==='ladder-tier-'+(s.index+1)));
     if(window.scrollY>0)window.scrollTo(0,0);
   }
   if(reveal){
     life?.remove();life=null;
     if(lastReveal!==s.index){
       lastReveal=s.index;
       Studio.capture(s,rounds,money[s.index]);
       playCue(s.last?.recipient===s.seat?'correct':'wrong');
     }
   }
   if(s.hidden.includes(selected))selected=-1;
   bs.forEach((b,i)=>{
     if(fresh)b.querySelector('.answer-text').textContent=s.options[i];
     b.disabled=s.phase!=='question'||s.hidden.includes(i);
     b.classList.toggle('chosen',selected===i);
     b.classList.toggle('correct',reveal&&s.last.correct===i);
     b.classList.toggle('wrong',reveal&&s.last.answered===s.seat&&!s.last.was_correct&&i===submitted);
     b.classList.toggle('eliminated',!reveal&&s.hidden.includes(i));
     b.setAttribute('aria-pressed',String(i===selected));
   });
   lock.disabled=!!missed||s.phase!=='question'||selected<0||submitting;
   $('#reset-choice').disabled=s.phase!=='question'||selected<0||submitting;
   $('#active-choice-label').textContent=selected<0?'NO OPTION SELECTED':'OPTION ['+'ABCD'[selected]+']';
   $('#kbc-timer-num').textContent=s.remaining;
   $('#timer-pod').style.setProperty('--arc',Math.min(360,s.remaining*8)+'deg');
   $('#timer-pod').classList.toggle('low-time',s.remaining<=10&&!reveal);
   main.dataset.phase=s.phase;
   $('#clock-state-text').textContent=missed?'RECONNECTING':reveal?'ANSWER REVEALED':'TIMER ACTIVE';
   Studio.update(main,rail,s,rounds,fresh,previous);
   showStock(s);
 }
 const amount=$('#question-value');
 amount.setAttribute('role','button');amount.tabIndex=0;
 amount.title='View money ladder';
 amount.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();amount.click()}};
 amount.onclick=()=>{
   if(done||state?.phase!=='question'||$('.game-modal'))return;
   modal('Money Ladder','The round timer is still running.',[['Return to question',()=>{}]]);
   life=$('.game-modal');
   const copy=$('.match-ladder').cloneNode(true);
   copy.querySelector('h3').remove();
   copy.querySelectorAll('[id]').forEach(t=>t.removeAttribute('id'));
   copy.classList.add('compact-ladder');
   life.querySelector('button').before(copy);
 };
 const rail=Studio.track(main);let submitted=-1,submitting=false;
 const score=node('div',undefined,'scoreboard');score.id='online-score';const you=node('div',undefined,'score-you'),opponent=node('div',undefined,'score-rival');you.append(node('span',profile.name||'You'),node('strong','$0'));opponent.append(node('span','OPPONENT'),node('strong','$0'));score.append(you,opponent);main.prepend(score);const safe=$$('span').find(x=>x.textContent.trim()==='BANKED SAFE NET:');if(safe)safe.parentElement.remove();$('#walkaway-btn').querySelector('div').textContent='QUIT MATCH';
 bs.forEach((b,i)=>b.onclick=()=>{if(!submitting&&state?.phase==='question'&&!state.hidden.includes(i)){selected=i;render(state)}});$('#reset-choice').onclick=()=>{if(submitting)return;selected=-1;if(state&&!submitting)render(state)};lock.onclick=async()=>{
   if(submitting||selected<0||state?.phase!=='question')return;
   submitted=selected;submitting=true;lock.disabled=true;
   $('#lock-btn-text').textContent='Locking…';
   try{await send('answer',{index,choice:submitted})}
   finally{submitting=false;$('#lock-btn-text').textContent='Lock in answer';if(!done&&state.phase==='question')render(state)}
 };
 document.addEventListener('keydown',e=>{
   if(e.repeat||e.altKey||e.metaKey||e.ctrlKey||done||submitting||state?.phase!=='question'||$('.game-modal')||main.hidden)return;
   const choice='abcd'.indexOf(e.key.toLowerCase());
   if(choice>=0){e.preventDefault();bs[choice].click();lock.focus({preventScroll:true})}
   else if(e.key==='Escape')$('#reset-choice').click();
   else if(e.key==='Enter'&&!e.target.closest('button,a')){e.preventDefault();lock.click()}
 });
 const tray=node('div',undefined,'extra-tray');
 $('#lifeline-group').after(tray);
 const message=node('p','','extra-message');message.setAttribute('role','status');tray.after(message);
 const dip=button('Double Dip',()=>send('life',{kind:'dip',index}));
 const steal=button('Steal a Lifeline',()=>{
   const round=index;
   modal('Steal a Lifeline','Choose one to use this match.',[
    ...state.targets.map(target=>[Extras.basics[target],()=>send('life',{kind:'steal',target,index:round})]),
    ['Cancel',()=>{}]]);
   life=$('.game-modal');
 });
 tray.append(steal,dip);
 let gained='',advicePending=false;
 function showStock(s){
   if(!s.stock){
     for(const [id,k] of [['5050','50'],['poll','poll'],['expert','expert'],['friend','friend']])$('#lifeline-'+id).disabled=s.phase!=='question'||s.used.includes(k);
     return;
   }
   const playing=s.phase==='question';
   dip.hidden=!s.stock.dip;steal.hidden=!s.stock.steal;tray.classList.toggle('active',!dip.hidden||!steal.hidden);
   dip.disabled=!playing;steal.disabled=!playing||!s.targets.length;
   for(const [key,label] of Object.entries(Extras.basics)){
     const b=$('#lifeline-'+(key==='50'?'5050':key));
     const count=s.stock[key];
     b.disabled=!playing||!count||(key==='50'&&s.hidden.length>=2);
     b.querySelector('span').textContent=label+(count>1?' ×'+count:'');
     b.classList.toggle('transferred',gained===key&&count>0);
   }
   const notes=[];
   if(playing&&s.dip)notes.push(s.dip===1?'Double Dip active':'Try again · one attempt left');
   if(gained&&s.stock[gained])notes.push('Stolen: '+Extras.basics[gained]);
   if(s.lost)notes.push('Opponent took your '+Extras.basics[s.lost]);
   if(s.stock.steal&&!s.targets.length)notes.push('No unused lifelines left to steal');
   message.textContent=notes.join('  ·  ');
 }
 function quit(){modal('Quit match?','Your opponent wins all accumulated virtual points.',[['Quit',()=>send('quit')],['Keep playing',()=>{}]])}$('#walkaway-btn').onclick=quit;$('#kbc-quit-btn').onclick=quit;
 for(const [id,k] of [['5050','50'],['poll','poll'],['expert','expert'],['friend','friend']])$('#lifeline-'+id).onclick=async()=>{if(life?.isConnected||advicePending||submitting)return;
 advicePending=true;
 let s;const current=index;
 try{s=await send('life',{index,kind:k})}finally{advicePending=false}
 if($('.game-modal')||life?.isConnected||!s?.advice||s.phase!=='question'||index!==current||state?.phase!=='question')return;life=node('div',undefined,'game-modal lifeline-overlay');const p=node('section',undefined,'gamepanel');p.append(node('h2',k==='poll'?'Audience Poll':k==='expert'?'Ask the Expert':'Phone a Friend'));if(s.advice.percent){const graph=node('div',undefined,'life-graph');s.advice.percent.forEach((v,i)=>{const col=node('div',undefined,'life-col'),track=node('div',undefined,'life-track'),bar=node('div',undefined,'life-bar');bar.style.setProperty('--percent',v+'%');track.append(bar);col.append(node('strong',v+'%'),track,node('strong','ABCD'[i]));graph.append(col)});p.append(graph)}else{
 const contact=node('div',undefined,'contact');
 contact.append(node('b',k==='friend'?'CR7':'Daredevil'));
 const wave=node('div',undefined,'wave');
 for(let i=0;i<16;i++){const bar=node('i');bar.style.animationDelay=(-i*.19)+'s';wave.append(bar)}
 contact.append(wave);p.append(contact,node('p',s.advice.text));
 }p.append(button('Return to question',()=>{life?.remove();life=null}));life.append(p);life.setAttribute('role','dialog');life.setAttribute('aria-modal','true');document.body.append(life);p.lastElementChild.focus()};
 function updateSound(){
 const toggle=$('#sound-toggle-btn');
 toggle.setAttribute('aria-pressed',String(profile.sound));toggle.title=profile.sound?'Mute audio':'Enable audio';
 toggle.setAttribute('aria-label',toggle.title);$('#sound-icon').textContent=profile.sound?'♫':'♪';
 $('#sound-label').textContent='AUDIO FX '+(profile.sound?'ON':'OFF'); }updateSound();$('#sound-toggle-btn').onclick=()=>{profile.sound=!profile.sound;put('profile',{...get('profile',profile),sound:profile.sound});updateSound()};
 // Navigation during an online match must forfeit rather than silently leave.
 $$('header nav a,header .brand').forEach(b=>b.onclick=e=>{e.preventDefault();if(queue.active)queue.cancel();if(started&&!done)quit();else location.href=({'Ladder':'ladder.html','Money Ladder':'ladder.html','Vault':'vault.html','Vault & Lifelines':'vault.html','Ranks':'ranks.html','Leaderboard':'ranks.html','Play Online':'online.html'}[b.textContent.trim()]||'online.html')});
 if(location.search==='?queue=1'){try{history.replaceState(null,'','online.html')}catch{}join.click()}
 function finish(s){if(done)return;done=true;$('.game-modal')?.remove();clearInterval(interval);life?.remove();lobby.remove();const p=get('profile',profile);p.history=Array.isArray(p.history)?p.history:[];if(!p.history.some(h=>h.id===s.id)){p.wealth=(Number(p.wealth)||0)+s.payout;for(const old of p.history.slice(49))delete old.rounds;p.history.unshift({id:s.id,date:new Date().toISOString(),mode:'Match',rounds,score:Number.isInteger(s.correctCount)?s.correctCount:null,earned:s.scores[0],opponentPoints:s.scores[1],payout:s.payout,reason:s.result});put('profile',p)}$$('[data-real-balance]').forEach(el=>el.textContent=fmt(p.wealth));if(s.result==='win')playCue('victory');const overlay=node('div',undefined,'game-modal'),panel=node('section',undefined,'gamepanel');panel.classList.add('result-panel');
 if(s.result==='win')panel.classList.add('online-winner');
 panel.append(node('h2',s.result==='win'?'You win!':s.result==='draw'?'Match drawn':'Match lost'));
 const totals=node('div',undefined,'totals');
 for(const [i,label] of [p.name||'You',s.opponentName||'Opponent'].entries()){
  const side=node('div');side.append(node('small',label),node('strong',fmt(s.scores[i])));totals.append(side);
 }
 panel.append(totals);
 if(s.reason==='opponent quit'||s.reason==='opponent disconnected')panel.append(node('p',s.result==='win'?'Opponent left the match.':'You left the match.'));
 if(Number.isInteger(s.correctCount))panel.append(node('p','Correct answers: '+s.correctCount));
 panel.append(node('p','Virtual points credited: '+fmt(s.payout),'credit'));
 const actions=node('div',undefined,'result-actions');panel.append(actions);
 actions.append(button('Play again',()=>location.replace('online.html?queue=1')),button('Vault',()=>location.href='vault.html'),button('Leaderboard',()=>location.href='ranks.html'),button('Home Page',()=>location.replace('online.html')));overlay.append(panel);document.body.append(overlay);
 overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');main.inert=true;
 Studio.results(panel,s,rounds);actions.firstElementChild.focus({preventScroll:true})}
};
