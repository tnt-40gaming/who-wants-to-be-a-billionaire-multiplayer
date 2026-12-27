'use strict';
if(!Element.prototype.replaceChildren)Element.prototype.replaceChildren=function(...nodes){this.textContent="";this.append(...nodes)};
const Studio=(()=>{
 const $=s=>document.querySelector(s);
 const make=(tag,cls,text)=>{
   const e=document.createElement(tag);
   if(cls)e.className=cls;
   if(text!==undefined)e.textContent=text;
   return e;
 };
 const money=n=>'$'+n.toLocaleString('en-US');
 const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('still');
 const cup=()=>{const img=make('img','trophy');img.src='cup.svg';img.alt='';return img};
 const icons={
   privacy:'M12 2 3 6v5c0 5 4 9 9 11 5-2 9-6 9-11V6Z M8 12l3 3 5-6',
   lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
   home:'M2 11L12 3l10 8M5 9v12h5v-7h4v7h5V9',
   replay:'M4 11a8 8 0 1 1 2 7M4 4v7h7',
   save:'M4 12l5 5L20 6',
   export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
   exit:'M10 4H4v16h6M8 12h13l-5-5m5 5-5 5',
   cancel:'M6 6l12 12M6 18L18 6',
   back:'M4 12h16M11 5l-7 7 7 7',
   bag:'M5 8h14l2 13H3ZM9 10V6a3 3 0 0 1 6 0v4',
   half:'M4 19 20 5M8 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M20 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',

   play:'M6 4l14 8-14 8Z', ladder:'M3 20h18M5 16v-4h3v4M11 16V8h3v8M17 16V4h3v12',
   vault:'M3 3h18v18H3ZM12 8a4 4 0 1 0 .01 0M12 6v2m0 8v2M6 12h2m8 0h2',
   ranks:'M6 3h12v5q0 7-6 7T6 8ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10',
   motion:'M2 12h4l3-8 5 16 3-8h5',steal:'M3 7h17l-4-4m4 14H3l4 4',
   dip:'M5 5l7 7-7 7m8-14 7 7-7 7',
   poll:'M3 20h18M6 16V9m6 7V3m6 13v-5',
   expert:'M2 9l10-5 10 5-10 5ZM6 11v6q6 5 12 0v-6m4-2v7',
   friend:'M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4q-1 3-9-1T4 3Z',
   help:'M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3v.2'
 };
 function icon(k){
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
   svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
   svg.setAttribute('class','glyph');p.setAttribute('d',icons[k]);svg.append(p);return svg;
 }
 function decorate(btn,label){
   const keys={'Play again':'replay','Vault':'vault','Leaderboard':'ranks','Home Page':'home','Save name':'save','Export history':'export','Cancel Queuing':'cancel','Steal a Lifeline':'steal','Double Dip':'dip','Return to question':'back','Quit':'exit','Keep playing':'play','Buy':'bag','Got it':'save','Close':'cancel','Cancel':'cancel'};
   const key=keys[label]||(label.startsWith('Buy ·')?'bag':null);
   if(!key||!icons[key])return;
   btn.dataset.symbol=key;
   btn.prepend(icon(key));
 }
 function closePolicy(){
   const dialog=$('#privacy-sheet[open]');
   if(!dialog)return false;
   dialog.close();
   dialog.remove();
   return true;
 }
 async function showPolicy(){
   if($('#privacy-sheet'))return;
   const dialog=make('dialog','policy-sheet');
   dialog.id='privacy-sheet';
   dialog.setAttribute('aria-labelledby','policy-title');
   const head=make('div','policy-heading'),title=make('h2','','Privacy policy');
   title.id='policy-title';
   const close=make('button','small-button','Close');
   close.type='button';
   close.onclick=closePolicy;
   head.append(icon('privacy'),title,close);
   const body=make('div','policy-body','Loading policy…');
   body.tabIndex=0;
   dialog.append(head);
   if(document.body.dataset.matchView==='game'){
     dialog.append(make('p','policy-notice','Your match and timer continue while you read.'));
   }
   dialog.append(body);
   dialog.addEventListener('keydown',e=>{
     e.stopPropagation();
     if(e.key==='Escape'){e.preventDefault();closePolicy()}
   });
   dialog.oncancel=e=>{e.preventDefault();closePolicy()};
   dialog.onclose=()=>dialog.remove();
   document.body.append(dialog);
   dialog.showModal();
   close.focus();
   try{
     const res=await fetch('privacy.html');
     if(!res.ok)throw Error();
     const policy=new DOMParser().parseFromString(await res.text(),'text/html');
     const parts=policy.querySelectorAll('main > strong, main > small, main > h2, main > p');
     if(!parts.length)throw Error();
     body.replaceChildren(...Array.from(parts,el=>make(el.localName,'',el.textContent)));
   }catch{
     body.textContent='Could not open the policy. Close this window and try again.';
   }
 }
 function init(){
   const bar=$('.studio-header');
   if(!bar)return;
   bar.querySelectorAll('nav a').forEach((a,i)=>a.prepend(icon(['play','ladder','vault','ranks'][i])));
   const motion=make('button','motion small-button');motion.append(icon('motion'));
   function refresh(){
     const off=localStorage.getItem('billionaire.motion')==='off';
     document.body.classList.toggle('still',off);
     motion.title=off?'Enable animations':'Reduce animations';
     motion.setAttribute('aria-label',motion.title);
     motion.setAttribute('aria-pressed',String(off));
   }
   motion.onclick=()=>{localStorage.setItem('billionaire.motion',document.body.classList.contains('still')?'on':'off');refresh()};
   const privacy=make('button','motion small-button policy-shortcut');
   privacy.type='button';
   privacy.title='Privacy policy';
   privacy.setAttribute('aria-label','Privacy policy');
   privacy.setAttribute('aria-haspopup','dialog');
   privacy.append(icon('privacy'),make('span','','Privacy'));
   privacy.onclick=showPolicy;
   refresh();$('.header-end').append(motion,privacy);
   const style=make('style');
   style.textContent='body.still *,body.still *::before,body.still *::after{animation:none!important;transition:none!important}';
   document.head.append(style);
 }
 function stage(lobby,profile,modal){
   const start=lobby.querySelector('.online-apply');
   const title=make('span','play-text',start.textContent);
   const badge=make('span','play-badge');badge.append(icon('play'));
   start.replaceChildren(badge,title,icon('dip'));
   $('#lock-in-btn').prepend(icon('lock'));
   $('#walkaway-btn').prepend(icon('exit'));
   $('#lifeline-5050 b').replaceChildren(icon('half'));
   const left=lobby.querySelector('.lobby-copy'),right=lobby.querySelector('.lobby-duel');
   const eyebrow=make('div','eyebrow','1 vs 1   /   Trivia showdown');
   left.prepend(eyebrow);
   const rules=make('button','rules','How to play');rules.prepend(icon('help'));
   rules.onclick=()=>modal('How to play','Race through 15 questions. Pick an answer and lock it in. A correct first lock wins the round. A wrong one gives your opponent the points. The clock keeps running during lifelines. The winner takes both scores. Quitting forfeits the match.',[['Got it',()=>{}]]);
   const privacy=make("button","rules","Privacy policy");privacy.style.marginLeft="8px";privacy.onclick=showPolicy;left.append(rules,privacy);
   const plinth=make('div','plinth'),orbit=make('div','orbit'),object=make('div','prize');
   object.append(cup());
   for(let i=0;i<4;i++)object.append(make('i','glint'));
   const light=make('div','spot-rays');
   const dust=make('div','dust');
   for(let i=0;i<38;i++){
     const dot=make('i');dot.style.cssText='left:'+((i*37)%100)+'%;top:'+((i*59)%98)+'%;animation-delay:-'+(i%13)*.53+'s';dust.append(dot);
   }
   right.setAttribute('aria-hidden','true');right.replaceChildren(light,orbit,plinth,dust,object);
   const ready=Object.keys(profile.extras||{}).map(k=>Extras.names[k]).filter(Boolean);
   if(ready.length)left.append(make('div','equipped','Ready · '+ready.join(' + ')));
 }
 const amountFrames=new WeakMap();
 function count(el,from,to){
   cancelAnimationFrame(amountFrames.get(el));
   if(reduced()||from===to){el.textContent=money(to);return}
   let start;
   function frame(t){if(start===undefined)start=t;
     const progress=Math.min(1,Math.max(0,(t-start)/620));
     el.textContent=money(Math.round(from+(to-from)*(1-(1-progress)**3)));
     if(progress<1)amountFrames.set(el,requestAnimationFrame(frame));
   }
   el.textContent=money(from);amountFrames.set(el,requestAnimationFrame(frame));
 }
 function animate(el,frames,ms){
   if(el&&el.animate&&!reduced())el.animate(frames,{duration:ms,easing:'ease-out'});
 }
 function track(main){
   const rail=make('div','progress-rail');
   rail.setAttribute('aria-hidden','true');
   for(let i=0;i<15;i++)rail.append(make('i'));
   main.querySelector('.match-top').after(rail);
   for(const key of ['friend','expert','poll'])$('#lifeline-'+key+' b').replaceChildren(icon(key));
   return rail;
 }
 function capture(s,rounds,amount){
   if(!s.last||s.phase!=='reveal'||s.last.index!==s.index||rounds.some(r=>r.i===s.index))return;
   const a=s.last;
   rounds.push({i:s.index,q:s.question,answer:s.options[a.correct],amount,side:a.recipient==null?'none':a.recipient===s.seat?'you':'rival',
     reason:a.answered==null?'Time expired':(a.answered===s.seat?'You':'Opponent')+(a.was_correct?' answered correctly':' missed')});
 }
 function flyPoints(side,amount,rival){
   if(reduced()||!side.animate)return;
   const start=$('.answer-btn.correct')?.getBoundingClientRect();
   if(!start)return;
   const end=side.getBoundingClientRect(),el=make('b','point-flight','+'+money(amount));
   el.setAttribute('aria-hidden','true');
   el.style.color=rival?'var(--cyan)':'var(--gold)';
   document.body.append(el);
   const x=start.left+start.width/2-el.offsetWidth/2,y=start.top-el.offsetHeight/2;
   const dx=end.left+end.width/2-el.offsetWidth/2-x,dy=end.top+end.height/2-el.offsetHeight/2-y;
   el.style.left=x+'px';el.style.top=y+'px';
   const anim=el.animate([
     {opacity:0,transform:'scale(.65)'},
     {opacity:1,transform:'translateY(-10px)',offset:.18},
     {opacity:1,transform:'translate('+dx*.5+'px,'+dy*.74+'px)',offset:.68},
     {opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale(.8)'}
   ],{duration:730,easing:'ease-out'});
   anim.onfinish=anim.oncancel=()=>el.remove();
 }
 function update(main,rail,s,rounds,newQuestion,previous){
   if(newQuestion){
     animate(main.querySelector('.question-card'),[{opacity:.55,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],220);
     main.querySelectorAll('.answer-content').forEach((b,i)=>animate(b,[{opacity:.6,transform:'translateX('+(i%2?6:-6)+'px)'},{opacity:1,transform:'none'}],230+i*30));
   }
   const current=rounds.find(r=>r.i===s.index);
   Array.from(rail.children).forEach((el,i)=>{
     const r=rounds.find(x=>x.i===i);
     el.className=r?r.side:i===s.index?'current':'';
     $('#ladder-tier-'+(i+1)).dataset.award=r?r.side:'';
   });
   const note=$('#host-speech-bubble');
   const message=current?current.reason+'  ·  '+(current.side==='none'?'No points':(current.side==='you'?'You':'Opponent')+' +'+money(current.amount)):'First locked answer decides the points.';
   if(note.textContent!==message)note.textContent=message;
   note.dataset.side=current?.side||'';
   for(let i=0;i<2;i++){
     const side=$(i?'.score-rival':'.score-you');
     if(previous[i]!==s.scores[i]){
       if(current)flyPoints(side,current.amount,i===1);
       count(side.querySelector('strong'),previous[i],s.scores[i]);
       animate(side,[{boxShadow:'inset 0 0 34px '+(i?'#72efffa1':'#ffcf65ab')},{boxShadow:'inset 0 0 0 transparent'}],980);
       previous[i]=s.scores[i];
     }
   }
 }
 function review(rounds){
   const list=make('details','recap');
   list.append(make('summary',null,'Review rounds ('+rounds.length+')'));
   for(const r of rounds){
     const item=make('div','round '+r.side);
     item.append(make('b',null,'Q'+(r.i+1)),make('span',null,r.q),make('strong',null,r.side==='none'?'—':(r.side==='you'?'You':'Opponent')+' +'+money(r.amount)),make('small',null,r.reason+' · Answer: '+r.answer));
     list.append(item);
   }
   return list;
 }
 function results(panel,s,rounds){
   if(rounds.length){
     const sheet=review(rounds);
     const best=rounds.filter(r=>r.side==='you').sort((a,b)=>b.amount-a.amount)[0];
     if(best)sheet.firstElementChild.textContent+='  ·  Best round Q'+(best.i+1);
     sheet.addEventListener('toggle',()=>{if(sheet.open)sheet.scrollIntoView({block:'nearest'})});
     panel.append(sheet);
   }
   if(s.result!=='win')return;
   panel.prepend(cup());
   const credit=panel.querySelector('.credit'),value=make('strong');
   credit.replaceChildren('Vault credit ',value);count(value,0,s.payout);
   if(reduced())return;
   const burst=make('div','confetti');burst.setAttribute('aria-hidden','true');panel.parentNode.append(burst);
   for(let i=0;i<72;i++){
     const piece=make('i');piece.style.cssText='left:'+Math.random()*100+'%;animation-delay:'+Math.random()*1.4+'s;animation-duration:'+(2+Math.random()*2)+'s;--drift:'+(Math.random()*36-18)+'vw';burst.append(piece);
   }
   setTimeout(()=>burst.remove(),5600);
 }
 function records(){
   const p=$('.page-shell .gamepanel');
   if(!p)return;
   const page=document.body.dataset.page;
   const h=p.querySelector('h2');h.prepend(icon(page));
   let data={};try{data=JSON.parse(localStorage.getItem('billionaire.profile')||'{}')||{}}catch{}
   const rows=[...(data.history||[])];
   if(page==='ranks')rows.sort((a,b)=>(b.earned??-1)-(a.earned??-1));
   const items=Array.from(p.querySelectorAll('.history-row'));
   if(items.length){
     const list=p.querySelector('.history-list'),tools=make('div','filters');
     const more=make('button','more','Show more matches');
     let filter='all',limit=10;
     function refresh(){
       let count=0;
       for(let i=0;i<items.length;i++){
         const row=items[i],record=rows[i];
         const matches=filter==='all'||record.reason===filter;
         row.hidden=!matches||++count>limit;
         if(!row.hidden&&record.rounds?.length&&!row.querySelector('.recap'))row.append(review(record.rounds));
       }
       more.hidden=count<=limit;
       for(const btn of tools.children)btn.setAttribute('aria-pressed',String(btn.dataset.filter===filter));
     }
     more.onclick=()=>{limit+=10;refresh()};
     for(const [key,label] of [['all','All'],['win','Wins'],['loss','Losses'],['draw','Draws']]){
       const n=key==='all'?items.length:rows.filter(r=>r.reason===key).length;
       if(!n)continue;
       const btn=make('button',null,label+' · '+n);
       btn.dataset.filter=key;
       btn.onclick=()=>{filter=key;limit=10;refresh()};
       tools.append(btn);
     }
     if(tools.children.length>2)list.before(tools);
     list.after(more);refresh();
   }
   if(page==='vault'){
     const kit=p.querySelectorAll('.base-kit span');
     const hint=make('p','kit-hint','Select a lifeline to see how it works.');
     const descriptions=['Removes two wrong options for you. Your opponent still sees all four.',
       'Shows the audience vote for each remaining answer. The tallest bar is the most popular.',
       'Get a suggestion from the expert. You still choose which answer to lock in.',
       'Ask your friend for a hint. They may be unsure or suggest the wrong answer.'];
     p.querySelector('.base-kit').after(hint);
     ['half','poll','expert','friend'].forEach((k,i)=>{
       const btn=make('button','kit-item',kit[i].textContent);
       if(k)btn.prepend(icon(k));
       btn.setAttribute('aria-pressed','false');
       btn.onclick=()=>{
         p.querySelectorAll('.kit-item').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
         hint.textContent=descriptions[i];
       };
       kit[i].replaceWith(btn);
     });
     p.querySelectorAll('.extras-cards article strong').forEach((el,i)=>el.prepend(icon(i?'dip':'steal')));
     if(rows.length){
       const stats=make('div','stat-line');
       for(const [key,val] of [['Matches',rows.length],['Wins',rows.filter(r=>r.reason==='win').length],['Best score',rows.some(r=>Number.isFinite(r.earned))?money(rows.reduce((a,r)=>Math.max(a,r.earned||0),0)):'—']]){
         const cell=make('div');cell.append(make('small',null,key),make('strong',null,val));stats.append(cell);
       }
       p.querySelector('.account-banner').after(stats);
     }
   }
   if(page==='ladder'){
     const label=p.querySelector('.muted');
     label.textContent='Select a question to see how many points are available up to that round.';
     const box=make('div','ladder-readout'),up=make('strong'),total=make('b');
     box.append(up,total);label.after(box);
     const tiers=Array.from(p.querySelectorAll('.game-ladder-row')).reverse();
     let sum=0;
     tiers.forEach((row,i)=>{
       sum+=Number(row.lastElementChild.textContent.replace(/[^0-9]/g,''));
       const n=sum;
       const button=make('button','tier-choice');button.append(...row.childNodes);row.replaceWith(button);
       button.style.setProperty('--delay',i*26+'ms');
       button.onclick=()=>{
         box.dataset.round=i+1;
         up.textContent='Through question '+(i+1);
         count(total,Number(total.dataset.value||0),n);total.dataset.value=n;
         p.querySelectorAll('.tier-choice').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
       };
       if(i===14)button.click();
     });
   }
 }
 function back(){
   if(closePolicy())return true;
   const dialog=$('.game-modal');
   if(dialog){
     const cancel=Array.from(dialog.querySelectorAll('button')).find(b=>['Cancel','Keep playing','Return to question','Got it','Home Page','Close'].includes(b.textContent));
     if(cancel)cancel.click();
     return true;
   }
   if($('.video-intro-screen'))return true;
   if($('.online-lobby.searching')&&!$('.queue-slot').hidden){$('.online-cancel').click();return true}
   if(document.body.dataset.matchView==='game'){$('#walkaway-btn').click();return true}
   if($('.page-shell')){location.replace('online.html');return true}
   return false;
 }
 window.studioBack=back;
 document.addEventListener('keydown',e=>{
   const dlg=$('.game-modal');
   if(e.key==='Escape'&&(dlg||$('.online-lobby.searching'))){e.preventDefault();e.stopImmediatePropagation();back();return}
   if(e.key!=='Tab'||!dlg)return;
   const choices=Array.from(dlg.querySelectorAll('button:not(:disabled),summary'));
   const active=choices.indexOf(document.activeElement);
   if(!choices.length)return;
   if(active<0||(e.shiftKey?active===0:active===choices.length-1)){
     e.preventDefault();choices[e.shiftKey?choices.length-1:0].focus();
   }
 });
 init();
 window.addEventListener('DOMContentLoaded',records);
 return {stage,closePolicy,track,capture,update,results,review,decorate};
})();
