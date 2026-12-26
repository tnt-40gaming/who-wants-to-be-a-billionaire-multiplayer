const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const url=process.argv[2];
vm.runInThisContext(fs.readFileSync(__dirname+'/../app/src/main/assets/game/queue.js','utf8'));
const join=()=>new Promise(resolve=>createQueue({onTime(){},onNetwork(){},onIdle(){},onMatch:(token,state)=>resolve(state)}).start(url));
(async()=>{
 const [a,b]=await Promise.all([join(),join()]);
 assert(a&&b&&a.id===b.id&&!a.bot&&a.seat!==b.seat);
 const start=performance.now(),s=await join(),elapsed=performance.now()-start;
 assert(s?.bot&&elapsed>=14900&&elapsed<16500);
 console.log('PASS: HTTP player pairing and automatic fallback at '+Math.round(elapsed)+' ms')
})().catch(e=>{console.error(e);process.exitCode=1})
