'use strict';
const Extras=(()=>{
 const cost=500000000;
 const basics={'50':'50:50',poll:'Audience Poll',expert:'Ask the Expert',friend:'Phone a Friend'};
 const names={steal:'Steal a Lifeline',dip:'Double Dip'};
 const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
 function identity(){
   let key=localStorage.getItem('billionaire.playerKey');
   if(!key){key=token();localStorage.setItem('billionaire.playerKey',key)}
   return key;
 }
 function shop(p,{node,button,modal,get,put,profile,fmt}){
   const section=node('section',undefined,'shop');
   section.append(node('h3','Included every match'));
   const base=node('div',undefined,'base-kit');
   for(const label of Object.values(basics))base.append(node('span',label));
   section.append(base,node('h3','Next-match extras'),node('p','Each costs 500 million virtual points. One use in your next match only. Unused extras expire when it ends.','muted'));
   const cards=node('div',undefined,'extras-cards');
   for(const [key,name] of Object.entries(names)){
     const card=node('article');
     const buy=button('Buy · '+fmt(cost),()=>modal('Buy '+name+'?',fmt(cost)+' virtual points for your next match only.',[['Cancel',()=>{}],['Buy',()=>{
       const current=get('profile',profile);
       current.extras=current.extras||{};
       if(current.extras[key]||!(current.wealth>=cost)){location.reload();return}
       current.extras[key]=token();current.wealth-=cost;put('profile',current);location.reload();
     }]]));
     const owned=profile.extras?.[key];
     if(owned){buy.textContent='✓ Ready for next match';buy.className='owned'}
     buy.disabled=!!owned||profile.wealth<cost;
     card.append(node('strong',name),node('p',key==='dip'?'Activate before locking in. If you miss, try once more while the clock and your opponent keep going.':'Choose one unused standard lifeline from your opponent. It becomes yours immediately, even if you already have one.'),buy);
     if(!owned&&profile.wealth<cost)card.append(node('small',fmt(cost-profile.wealth)+' more points needed'));
     cards.append(card);
   }
   section.append(cards);p.append(section);
 }
 async function syncName(get,playerName){
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),3500);
   try{
     const url=new URL(window.MATCH_ORIGIN||get('onlineServer','')||location.origin);
     await fetch(url.origin+'/api/multiplayer',{method:'POST',headers:{'Content-Type':'application/json'},
       body:JSON.stringify({action:'rename',player:identity(),playerName}),signal:ctrl.signal});
   }catch{} // Offline saves sync on the next join or standings request.
   finally{clearTimeout(timer)}
 }
 async function board(el,{node,button,get,fmt}){
   el.replaceChildren(node('p','Loading server standings…'));
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),5000);
   try{
     const url=new URL(window.MATCH_ORIGIN||get('onlineServer','')||location.origin);
     const res=await fetch(url.origin+'/api/multiplayer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'leaderboard',player:identity(),playerName:get('profile',{}).name}),signal:ctrl.signal});
     if(!res.ok)throw Error();
     const {top,me}=await res.json();
     el.replaceChildren(node('h3','All-time server earnings'),node('p','Ranked by total Vault credits from server matches, before purchases.','muted'));
     if(me&&!top.some(r=>r.mine))el.append(node('p','#'+me.rank+'  ·  '+me.name+' (you)  ·  '+fmt(me.points),'my-rank'));
     if(!top.length)el.append(node('p','No server matches recorded yet.'));
     for(const r of top){
       const line=node('div',undefined,'standing'+(r.mine?' mine':''));
       line.append(node('b','#'+r.rank),node('span',r.name+(r.mine?' (you)':'')),node('strong',fmt(r.points)));el.append(line);
     }
   }catch{el.replaceChildren(node('p','Server standings unavailable. Your local history is below.'),button('Retry',()=>board(el,{node,button,get,fmt})))}
   finally{clearTimeout(timer)}
 }
 return {identity,syncName,shop,board,basics,names};
})();
