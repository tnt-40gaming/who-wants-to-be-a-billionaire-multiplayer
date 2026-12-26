const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const file=path=>fs.readFileSync(__dirname+'/../app/src/main/assets/game/'+path,'utf8');
const ctx=vm.createContext({Element:class{},document:{querySelector(){return null},addEventListener(){},body:{classList:{contains(){return false}}}},window:{addEventListener(){},matchMedia(){return {matches:false}}},cancelAnimationFrame(){},requestAnimationFrame(cb){ctx.cb=cb}});
vm.runInContext(file('spotlight.js').replace('return {stage,','return {count,stage,')+';this.fx=Studio',ctx);
let label={};ctx.fx.count(label,0,1644186000);
ctx.cb(76000);ctx.cb(76300);assert.notEqual(label.textContent,'$0');ctx.cb(76700);
assert.equal(label.textContent,'$1,644,186,000');
ctx.window.matchMedia=()=>({matches:true});ctx.fx.count(label,0,500000000);assert.equal(label.textContent,'$500,000,000');
const rounds=[];
const s={phase:'reveal',seat:1,index:4,question:'Test',options:['One','Two'],last:{index:4,correct:0,recipient:1,answered:0,was_correct:false}};
ctx.fx.capture(s,rounds,50000);ctx.fx.capture(s,rounds,50000);
assert.equal(rounds.length,1);assert.equal(rounds[0].reason,'Opponent missed');assert.equal(rounds[0].answer,'One');assert.equal(rounds[0].side,'you');
for(const name of ['online','ranks','vault','ladder']){
 const page=file(name+'.html');assert(page.includes('spotlight.css'));assert(page.indexOf('spotlight.js')<page.indexOf('game.js'));
}
console.log('PASS: count-up, reduced motion, personalized recap, duplicate reveal protection, page wiring');
