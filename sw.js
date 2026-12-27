const prefix = 'billionaire-' + self.registration.scope + '-';
const version = prefix + 'pages-2';
const files = [
  './','index.html','online.html','ladder.html','vault.html','ranks.html','privacy.html',
  'game.css','arena-background.css','new-ui.css','finish.css','spotlight.css','controls.css',
  'questions.js','match-config.js','queue.js','online.js','extras.js','spotlight.js','game.js',
  'action.ttf','label.ttf','stage.svg','cup.svg','intro.mp4',
  'start.wav','wrong.wav','correct.wav','victory.wav',
  'manifest.json','install.js','icon-192.png','icon-180.png','icon-512.png','maskable-512.png'
].map(path=>new URL(path,self.registration.scope).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(c=>c.addAll(files))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k.startsWith(prefix)&&k!==version)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==location.origin)return;
  url.search='';
  if(!files.includes(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    const hit=await cache.match(url.href);
    if(!hit)return fetch(req);
    const header=req.headers.get('range');
    if(!header)return hit;
    const match=/^bytes=(\d+)-(\d*)$/.exec(header);
    if(!match)return fetch(req);
    const blob=await hit.blob(),start=Number(match[1]),end=Math.min(blob.size-1,Number(match[2]||blob.size-1));
    if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}});
    return new Response(blob.slice(start,end+1),{status:206,headers:{
      'Content-Type':blob.type,'Accept-Ranges':'bytes','Content-Length':String(end-start+1),
      'Content-Range':'bytes '+start+'-'+end+'/'+blob.size
    }});
  })());
});
