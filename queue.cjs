const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=name=>fs.readFileSync(__dirname+'/../app/src/main/assets/game/'+name,'utf8');
let time=0,id=0,events=new Map(),matches=[],idle=0,elapsed,calls=[];
function timer(f,t,period=0){events.set(++id,{f,due:time+t,period});return id}
async function advance(ms){
 const end=time+ms;
 for(;;){
   await new Promise(setImmediate);
   const pair=[...events].sort((a,b)=>a[1].due-b[1].due)[0];
   if(!pair||pair[1].due>end)break;
   const [key,x]=pair;time=x.due;if(x.period)x.due+=x.period;else events.delete(key);x.f();
 }
 time=end;
}
const ctx=vm.createContext({performance:{now:()=>time},AbortController,setTimeout:timer,setInterval:(f,t)=>timer(f,t,t),clearTimeout:k=>events.delete(k),clearInterval:k=>events.delete(k),fetch:async()=>{throw Error('network offline')}});
vm.runInContext(source('questions.js')+'\n'+source('queue.js'),ctx);
const q=ctx.createQueue({onMatch:(t,s)=>matches.push([t,s]),onIdle:()=>idle++,onTime:n=>elapsed=n,onNetwork:()=>{}});
(async()=>{
 q.start('missing');await advance(3100);assert.equal(elapsed,3);q.cancel();await advance(16000);assert.equal(matches.length,0);assert.equal(idle,1);
 q.start('missing');await advance(14999);assert.equal(matches.length,0);await advance(1);assert.equal(matches.length,1);assert.equal(matches[0][0],null);
 let respond;ctx.fetch=async(url,o)=>{const d=JSON.parse(o.body);calls.push(d);if(d.action==='join')return new Promise(r=>respond=r);return {ok:true,json:async()=>({phase:'waiting'})}};
 q.start('server');await advance(200);q.cancel();q.start('');respond({ok:true,json:async()=>({token:'old'})});await advance(1000);assert(calls.some(d=>d.action==='quit'&&d.token==='old'));q.cancel();await advance(20000);assert.equal(matches.length,1);
 ctx.fetch=async(url,o)=>{const d=JSON.parse(o.body);calls.push(d);return {ok:true,json:async()=>d.action==='join'?{token:'new'}:{phase:'waiting'}}};
 q.start('server');await advance(1000);q.cancel();assert(calls.some(d=>d.action==='quit'&&d.token==='new'));await advance(16000);assert.equal(matches.length,1);
 const bot=ctx.localMatch({money:Array(15).fill(100),shuffle:x=>x.slice(),pollPercent:()=>[60,10,10,20],friendAdvice:()=>({text:'hint'}),expertAdvice:()=>({text:'hint'})});
 assert.equal(bot('status').phase,'intro');bot('ready');
 for(let index=0;index<15;index++){
  if(!index)for(const kind of ['50','poll','friend','expert'])assert(bot('life',{index,kind}).used.includes(kind));
  const result=bot('answer',{index,choice:0});assert.equal(result.phase,'reveal');time+=2501;bot('status')
 }
 assert.equal(bot('status').correctCount,15);assert.equal(bot('status').payout,1500);assert.equal(bot('status').result,'win');console.log('PASS: queued timer, failed requests, cancel/restart, late token cleanup, 15-round local match')
})().catch(e=>{console.error(e);process.exitCode=1});
