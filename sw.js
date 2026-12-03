const V='kutuphanem-7b9f00cf';
const CORE=['./','index.html','app.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','vendor/three/three.module.js',
'vendor/three/addons/environments/RoomEnvironment.js','vendor/three/addons/geometries/RoundedBoxGeometry.js','vendor/three/addons/math/SimplexNoise.js','vendor/three/addons/postprocessing/EffectComposer.js','vendor/three/addons/postprocessing/GTAOPass.js','vendor/three/addons/postprocessing/MaskPass.js','vendor/three/addons/postprocessing/OutputPass.js','vendor/three/addons/postprocessing/Pass.js','vendor/three/addons/postprocessing/RenderPass.js','vendor/three/addons/postprocessing/ShaderPass.js','vendor/three/addons/postprocessing/UnrealBloomPass.js','vendor/three/addons/shaders/CopyShader.js','vendor/three/addons/shaders/GTAOShader.js','vendor/three/addons/shaders/LuminosityHighPassShader.js','vendor/three/addons/shaders/OutputShader.js','vendor/three/addons/shaders/PoissonDenoiseShader.js'];
// Yeni sürüm kurulur ama kullanıcı "Güncelle" deyene kadar bekler.
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='kutuphanem-ek').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin===location.origin&&(u.pathname.endsWith('/version.json')||u.pathname.endsWith('/sw.js')))return;
  if(r.mode==='navigate'||(u.origin===location.origin&&u.pathname.endsWith('/index.html'))){
    e.respondWith(caches.open(V).then(c=>c.match('index.html')).then(hit=>hit||fetch(r)));return}
  if(u.origin===location.origin||/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){const same=u.origin===location.origin;
    e.respondWith(caches.match(r,{ignoreSearch:same}).then(hit=>{if(hit&&same)return hit;const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(same&&!u.pathname.includes('/ocr/')&&!u.pathname.includes('/views/')?V:'kutuphanem-ek').then(x=>x.put(r,c))}return res});
      if(hit){net.catch(()=>{});return hit}return net}))}});
