const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const base=path.resolve(__dirname,'../app/src/main/assets/game');
const bank=fs.readFileSync(path.join(base,'questions.js'),'utf8');
const code=fs.readFileSync(path.join(base,'game.js'),'utf8');
new vm.Script(bank);new vm.Script(code);
const sets=vm.runInNewContext(bank+'\nQUESTION_SETS');
const pool=JSON.parse(fs.readFileSync(path.join(base,'question_pool.json')));
const meta=new Map(pool.questions.map(q=>[q.row[0],q]));
assert.equal(sets.length,300);
for(const s of sets){assert.equal(s.length,15);assert.equal(new Set(s.map(q=>q[0])).size,15);for(const q of s){assert.equal(q.length,5);assert.equal(new Set(q.slice(1)).size,4);assert.ok(meta.has(q[0]));}assert.equal(s.filter(q=>meta.get(q[0]).category==='Current affairs').length,2);assert.equal(s.filter(q=>meta.get(q[0]).category==='Riddle').length,2);assert.ok(s.filter(q=>meta.get(q[0]).science).length<=1);for(let i=1;i<s.length;i++)assert.ok(meta.get(s[i-1][0]).level<=meta.get(s[i][0]).level);}
assert.equal(new Set(sets.map(JSON.stringify)).size,300);
const fn=code.slice(code.indexOf('function friendAdvice'),code.indexOf('function showLifeline'));
const ctx=vm.createContext({shuffle:a=>[...a]});vm.runInContext(fn,ctx);
const q={a:['A1','A2','A3','A4'],correct:'A2'};
for(let i=0;i<10000;i++){const ci=i%4;const hidden=i%2?[...Array(4).keys()].filter(x=>x!==ci).slice(0,2):[];const pct=ctx.pollPercent(ci,hidden);assert.equal(pct.reduce((a,b)=>a+b,0),100);for(let j=0;j<4;j++)if(j!==ci)assert.ok(pct[ci]>pct[j]);for(const j of hidden)assert.equal(pct[j],0);}
const counts={};for(let i=0;i<10000;i++){const a=ctx.friendAdvice(q,[],(i+.5)/10000);counts[a.type]=(counts[a.type]||0)+1;if(a.type==='correct')assert.equal(q.a[a.choice],q.correct);if(a.type==='wrong')assert.notEqual(q.a[a.choice],q.correct);if(a.eliminated)assert.ok(a.eliminated.every(j=>q.a[j]!==q.correct));}
assert.deepEqual(counts,{correct:5000,two:1000,one:500,unknown:2500,wrong:1000});
const profile={wealth:0,history:[]};const payCtx=vm.createContext({profile,Number,Date,get:()=>profile,put:()=>{}});vm.runInContext(code.slice(code.indexOf('function settlePayout'),code.indexOf('// Recover a completed match')),payCtx);const result={id:1,status:'walk',i:2,payout:5000,mode:'classic'};payCtx.settlePayout(result);payCtx.settlePayout(result);assert.equal(profile.wealth,5000);assert.equal(profile.history.length,1);
const html=fs.readFileSync(path.join(base,'online.html'),'utf8');for(const id of ['lock-in-btn','kbc-timer-num','ladder-tier-11','active-choice-label','lock-btn-text','clock-state-text','walkaway-btn','lifeline-5050','lifeline-poll','lifeline-expert','lifeline-friend','host-speech-bubble','reset-choice','kbc-quit-btn','sound-label','sound-icon','sound-toggle-btn'])assert.ok(html.includes(`id="${id}"`),id);assert.equal((html.match(/class="[^"]*\banswer-btn\b[^"]*"/g)||[]).length,4);assert.ok(!html.includes('AUDIENCE SENTIMENT'));
for(const name of ['media/intro.mp4','sounds/correct.wav','sounds/wrong.wav','sounds/victory.wav'])assert.ok(fs.statSync(path.join(base,name)).size>0);
console.log('PASS: JS syntax, 300 unique sets / 4,500 slots, category and difficulty ordering, 10,000 poll checks, exact CR7 probability bands, idempotent payout, required mobile DOM controls and media presence.');
