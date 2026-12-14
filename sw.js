const CACHE='novel-english-pwa-v8';
const ASSETS=['./','./index.html','./app.js','./manifest.webmanifest','./icon.svg','./icon-180.png','./books/catalog.json','./books/tiny-tales.json','./books/did-you-know.json','./books/five-minute-mysteries.json','./books/teen-life-usa.json','./books/two-sides.json','./books/office-quick-reads.json','./books/pip-and-me.json','./books/kai-next-move.json','./books/max-comes-home.json','./books/mina-dances.json','./books/go-club-mystery.json','./books/phone-free-week.json','./books/hello-lincoln-high.json','./books/night-market-detectives.json','./books/game-jam.json','./books/trainee.json','./books/ai-science-fair.json','./books/intern-brightwave.json','./books/everyday-science.json','./books/leo-channel.json','./books/new-kid-7b.json','./books/day-by-day.json','./books/tablet-deal.json','./books/summer-seattle.json','./books/story-bites.json','./books/checkmate-robot.json','./books/dance-cover-club.json','./books/ask-alex.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;
  e.respondWith(fetch(e.request).then(res=>{const copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return res;}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))));
});
