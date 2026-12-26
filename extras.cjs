const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const src=f=>fs.readFileSync(__dirname+'/../app/src/main/assets/game/'+f,'utf8');
const ctx=vm.createContext({performance,crypto:require('crypto').webcrypto,location:{reload(){}}});
vm.runInContext(src('questions.js')+'\n'+src('queue.js')+'\n'+src('extras.js')+'\nthis.shop=Extras.shop;',ctx);
const profile={wealth:1e9},buttons=[];
const node=()=>({append(){}});
function shop(){
 buttons.length=0;
 ctx.shop(node(),{node,profile,get:()=>profile,put(){},fmt:String,button:(label,click)=>{let b={click};buttons.push(b);return b},modal:(a,b,actions)=>actions[1][1]()})
}
shop();buttons[0].click();assert.equal(profile.wealth,5e8);shop();assert(buttons[0].disabled);buttons[1].click();assert.equal(profile.wealth,0);
const match=ctx.localMatch({tickets:profile.extras,money:[1000],shuffle:a=>a,expertAdvice:()=>({text:'hint'})});
match('ready');const use=kind=>match('life',{index:0,kind,target:'expert'});
assert.equal(use('steal').stock.expert,2);assert(use('expert').advice);assert(use('expert').advice);assert(!use('expert').advice);
use('dip');assert.equal(match('answer',{index:0,choice:1}).dip,2);assert.equal(match('answer',{index:0,choice:0}).correctCount,1);
console.log('PASS: pricing, duplicates, extra charges, local second chance')
