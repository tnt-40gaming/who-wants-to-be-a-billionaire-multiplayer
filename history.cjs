const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const read=f=>fs.readFileSync(__dirname+'/../app/src/main/assets/game/'+f,'utf8');
const js=read('game.js'),c=vm.createContext({});
vm.runInContext(js.slice(js.indexOf('function migrateHistory'),js.indexOf('if(migrateHistory')),c);
const profile={wealth:1644186000,history:[{mode:'bot practice',score:0,payout:1644186000},{mode:'online',score:0},{mode:'Match',score:0},{mode:'Match',score:6}]};
assert(c.migrateHistory(profile));assert(!c.migrateHistory(profile));
assert.equal(profile.wealth,1644186000);assert.equal(profile.history[0].payout,1644186000);
assert.equal(c.countLabel(profile.history[0]),'');assert.equal(c.countLabel(profile.history[1]),'');
assert.equal(c.countLabel(profile.history[2]),'0 correct • ');assert.equal(c.countLabel(profile.history[3]),'6 correct • ');
assert(!/bot/i.test(JSON.stringify(profile)));
const ui=read('online.js');assert(!/server connection|bot practice|'BOT'|score:0/.test(ui));
const results=ui.slice(ui.indexOf('function finish(s)'));
assert.equal((results.match(/button\('/g)||[]).length,4);
assert(results.includes("button('Home Page',()=>location.replace('online.html'))"));
console.log('PASS: migrated history, preserved balance, new zero and nonzero scores, four result actions');
const data={history:[{score:7,payout:1644186000,reason:'win'}],wealth:0};
const saveResult=vm.runInNewContext('(s)=>{'+results.slice(results.indexOf('const p=get('),results.indexOf("$$('[data-real-balance]"))+'}',{rounds:[],profile:data,get:()=>data,put(){}});
for(const [id,own] of [['first',1000],['second',500000000],['second',500000000]]){
 saveResult({id,scores:[own,1644186000-own],correctCount:1,payout:1644186000,result:'win'});
}
assert.equal(data.wealth,3288372000);
const node=(tag,text,cls)=>({tag,text,cls,children:[],append(...xs){this.children.push(...xs)},setAttribute(){}});
const root=node('main');
vm.runInNewContext(js.slice(js.indexOf(' const history=vault?'),js.indexOf(' mount(p);',js.indexOf(' const history=vault?'))),
 {vault:false,profile:data,node,p:root,fmt:n=>'$'+n,Extras:{board(){}},button(){},get(){}});
const rows=root.children.at(-1).children;
assert.deepEqual(rows.map(r=>r.children.at(-1).children[0].text),['Scored $500000000','Scored $1000','Score unavailable']);
assert(rows.every(r=>r.children.at(-1).children[1].text==='Vault credit $1644186000'));
console.log('PASS: equal payouts, distinct personal scores, ranking and legacy fallback');
