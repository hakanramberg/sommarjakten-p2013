const PREFIX = "sommarjakten-p2013-v";
const CACHE = PREFIX + "12";
const SHELL = ["./","./index.html","./styles.css?v=12","./app.js?v=12","./manifest.json","./assets/hk-ankaret-logo.png"];
self.addEventListener("install", e => e.waitUntil((async () => {
  const cache=await caches.open(CACHE);
  await cache.addAll(SHELL.map(url=>new Request(new URL(url,self.registration.scope),{cache:"reload"})));
  await self.skipWaiting();
})()));
self.addEventListener("activate", e => e.waitUntil((async () => {
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url), root=new URL(self.registration.scope);
  if(u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return;
  const home=new URL("./index.html",root).href;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(e.request.mode==="navigate"){
      try{
        const response=await fetch(e.request,{cache:"no-cache"});
        if(response.ok&&(u.pathname===root.pathname||u.pathname===new URL(home).pathname)){
          try{await cache.put(home,response.clone());}catch{}
        }
        return response;
      }catch{return (await cache.match(home))||Response.error();}
    }
    return (await cache.match(e.request))||fetch(e.request);
  })());
});
