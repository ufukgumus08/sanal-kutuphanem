/* Sanal Kütüphanem — uygulama katmanı: çevrimdışı çalışma, dosya olarak yedek, otomatik yedekler */
(function(){
'use strict';
var KEY='sanal-kutuphane.v1',KEYS=[KEY,KEY+'.col',KEY+'.room',KEY+'.del',KEY+'.q'];
var AY=['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
var NATIVE=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
if(!NATIVE&&'serviceWorker'in navigator)addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})});
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}

/* yedek dosyası: paylaş menüsü (Dosyalar'a kaydet) ya da indirme */
window.__appDL={save:async function(o){if(NATIVE){var P=Capacitor.Plugins;var w=await P.Filesystem.writeFile({path:o.filename,data:o.data,directory:'CACHE',encoding:'utf8'});
    try{await P.Share.share({title:o.filename,files:[w.uri],dialogTitle:'Yedeği kaydet'})}catch(e){if(/cancel/i.test(String(e&&e.message||''))){var er0=new Error('cancel');er0.code='cancelled';throw er0}throw e}return}
  var f=new File([o.data],o.filename,{type:'application/json'});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:o.filename});return}catch(e){if(e&&e.name==='AbortError'){var er=new Error('cancel');er.code='cancelled';throw er}}}
  var u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=o.filename;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},5000)}};

if(NATIVE)window.__nativeImg=async function(url){var r=await Capacitor.Plugins.CapacitorHttp.get({url:url,responseType:'blob'});if(r.status>=400||!r.data)return null;var h=r.headers||{};return 'data:'+(h['Content-Type']||h['content-type']||'image/jpeg')+';base64,'+r.data};
/* otomatik yedekler (IndexedDB, kapaklar hariç) */
var dbp=null;function db(){return dbp||(dbp=new Promise(function(res,rej){var r=indexedDB.open('sanal-kutuphanem-yedekler',1);r.onupgradeneeded=function(){r.result.createObjectStore('snaps',{keyPath:'t'})};r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}}))}
function all(){return db().then(function(d){return new Promise(function(res){var q=d.transaction('snaps').objectStore('snaps').getAll();q.onsuccess=function(){res((q.result||[]).sort(function(a,b){return b.t-a.t}))};q.onerror=function(){res([])}})}).catch(function(){return[]})}
var MAX=40,lastSnap=0;
function parse(v,d){try{return v==null?d:JSON.parse(v)}catch(e){return d}}
function state(over){var g=function(k){return over&&k in over?over[k]:localStorage.getItem(k)};
  return{app:'sanal-kutuphane',v:1,date:new Date().toISOString(),books:parse(g(KEY),[]),collections:parse(g(KEY+'.col'),[]),room:parse(g(KEY+'.room'),null),del:parse(g(KEY+'.del'),[]),quality:g(KEY+'.q')||undefined}}
function snap(reason,data){data=data||state();if(!data.books.length&&!data.collections.length)return Promise.resolve();lastSnap=Date.now();
  var rec={t:Date.now()+Math.random(),reason:reason,n:data.books.length,c:data.collections.length,data:data};
  return db().then(function(d){var tx=d.transaction('snaps','readwrite'),st=tx.objectStore('snaps');st.put(rec);
    var q=st.getAllKeys();q.onsuccess=function(){var k=(q.result||[]).sort(function(a,b){return a-b});for(var i=0;i<k.length-MAX;i++)st.delete(k[i])};return new Promise(function(ok){tx.oncomplete=ok;tx.onerror=ok;tx.onabort=ok})}).catch(function(){})}
var orig=Storage.prototype.setItem;
Storage.prototype.setItem=function(k,v){
  if(this===localStorage&&(k===KEY||k===KEY+'.col')){var old=localStorage.getItem(k);
    if(old!==null&&old!==v){var o=parse(old,[]),n=parse(v,[]),ids={};(n||[]).forEach(function(x){if(x&&x.id)ids[x.id]=1});
      var lost=(o||[]).some(function(x){return x&&x.id&&!ids[x.id]});
      if(lost)snap(k===KEY?'Kitap silinmeden önce':'Koleksiyon silinmeden önce');
      else if(Date.now()-lastSnap>10*60*1000)snap('Değişiklikten önce')}}
  return orig.apply(this,arguments)};
all().then(function(l){if(l[0])lastSnap=Math.floor(l[0].t);if(!l[0]||Date.now()-l[0].t>12*3600*1000)setTimeout(function(){snap('Günlük yedek')},4000);
  var cur=parse(localStorage.getItem(KEY),[]);var best=l.find(function(s){return s.n>0});
  if((!cur||!cur.length)&&best)whenReady(function(){banner(best)})});

function fmt(t){var d=new Date(t);return d.getDate()+' '+AY[d.getMonth()]+' '+d.getFullYear()+', '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
function whenReady(f){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',f);else f()}
function restoreNow(s){var d=s.data;try{orig.call(localStorage,KEY,JSON.stringify(d.books));orig.call(localStorage,KEY+'.col',JSON.stringify(d.collections||[]));if(d.room)orig.call(localStorage,KEY+'.room',JSON.stringify(d.room));orig.call(localStorage,KEY+'.del',JSON.stringify(d.del||[]));orig.call(localStorage,KEY+'.dv','5')}catch(e){alert('Geri yüklenemedi.');return}location.reload()}
function banner(s){var b=document.createElement('div');b.className='autobn';
  b.innerHTML='<p>Kütüphanen boş görünüyor. <b>'+fmt(s.t)+'</b> tarihli otomatik yedekte <b>'+s.n+' kitap</b> var.</p><div><button class="primary">Geri yükle</button><button>Kapat</button></div>';
  var bt=b.querySelectorAll('button');bt[0].onclick=function(){restoreNow(s)};bt[1].onclick=function(){b.remove()};document.body.appendChild(b)}


/* güncelleme: yeni sürüm varsa açılışta sor */
var APP_V='6edb1163',SITE='https://ufukgumus08.github.io/sanal-kutuphanem/',APK=SITE.replace('ufukgumus08.github.io/sanal-kutuphanem/','github.com/ufukgumus08/sanal-kutuphanem/releases/download/apk/SanalKutuphanem.apk');
var lastCheck=0,updShown=false;
function swReg(){return'serviceWorker'in navigator?navigator.serviceWorker.getRegistration():Promise.resolve(null)}
function checkUpdate(){if(updShown||Date.now()-lastCheck<20*60*1000)return;lastCheck=Date.now();
  fetch((NATIVE?SITE:'')+'version.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(j){
    if(!j||!j.v)return;if(j.v===APP_V){if(!NATIVE)swReg().then(function(g){if(g&&g.waiting)g.waiting.postMessage('skip')});return}
    if(sessionStorage.getItem('upd-later')===j.v)return;whenReady(function(){updBanner(j)})}).catch(function(){})}
function updBanner(j){if(updShown)return;updShown=true;var b=document.createElement('div');b.className='autobn';
  b.innerHTML='<p><b>Yeni sürüm hazır.</b> Şimdi güncellemek ister misin?'+(j.notes?'<br><small style="opacity:.8">Yenilikler: '+String(j.notes).replace(/[<>&]/g,'')+'</small>':'')+'<br><small style="opacity:.8">Kitapların ve düzenin silinmez; güncellemeden önce otomatik yedek alınır.</small></p><div><button class="primary">Güncelle</button><button>Sonra</button></div>';
  var bt=b.querySelectorAll('button');bt[1].onclick=function(){sessionStorage.setItem('upd-later',j.v);b.remove();updShown=false};
  bt[0].onclick=function(){bt[0].disabled=bt[1].disabled=true;bt[0].textContent='Yedek alınıyor…';
    snap('Güncellemeden önce').then(function(){if(NATIVE){bt[0].textContent='İndiriliyor…';b.querySelector('p').innerHTML='<b>Yeni sürüm indiriliyor.</b> İnince dosyayı aç ve <b>Güncelle</b>’ye dokun. Kitapların yerinde kalır.';
        var P=Capacitor.Plugins;(P.Browser?P.Browser.open({url:APK}):Promise.reject()).catch(function(){location.href=APK});setTimeout(function(){b.remove();updShown=false},9000);return}
      bt[0].textContent='Güncelleniyor…';var done=false,go=function(){if(!done){done=true;location.reload()}};
      navigator.serviceWorker.addEventListener('controllerchange',go);setTimeout(go,15000);
      swReg().then(function(g){if(!g)return go();var skip=function(w){w.postMessage('skip')};if(g.waiting)return skip(g.waiting);
        g.update().then(function(){var w=g.installing||g.waiting;if(!w)return go();if(w.state==='installed')return skip(w);w.addEventListener('statechange',function(){if(w.state==='installed')skip(w);else if(w.state==='redundant')go()})}).catch(go)})})};
  document.body.appendChild(b)}
setTimeout(checkUpdate,2500);document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')checkUpdate()});
var css=document.createElement('style');css.textContent='.autobn{position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 12px);z-index:99;background:rgba(28,18,12,.96);border:1px solid #c9a45a;border-radius:14px;padding:12px 14px;color:#f1e6d0;font:15px/1.4 "Source Sans 3",system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.5)}.autobn p{margin:0 0 10px}.autobn div{display:flex;gap:8px}.autobn button{flex:1}'
 +'.autolist{margin-top:8px;max-height:40vh;overflow:auto;border-top:1px solid rgba(255,255,255,.1)}.autolist .ar{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.08);font-size:14px}.autolist .ar span{flex:1}.autolist .ar small{display:block;opacity:.7}.autolist .ar button{flex:none;padding:6px 10px}#autoBtn{width:100%;margin-top:8px}';
whenReady(function(){document.head.appendChild(css);var foot=document.querySelector('.roomfoot');if(!foot)return;
  var btn=document.createElement('button');btn.id='autoBtn';btn.type='button';btn.textContent='Otomatik yedekler';var box=document.createElement('div');box.className='autolist';box.hidden=true;
  var bk2=foot.querySelector('.bk2');(bk2?bk2.parentNode:foot).insertBefore(box,bk2?bk2.nextSibling:null);box.parentNode.insertBefore(btn,box);
  btn.onclick=function(){if(!box.hidden){box.hidden=true;return}all().then(function(l){box.hidden=false;
    if(!l.length){box.innerHTML='<p style="font-size:14px;opacity:.8">Henüz otomatik yedek yok. Kitap ekleyip sildikçe, her gün ve her silme öncesinde burada bir kopya tutulur.</p>';return}
    box.innerHTML='<p style="font-size:13px;opacity:.75;margin:6px 0">Her gün, her değişiklikten ve silmeden önce kendiliğinden alınır (son '+MAX+' kopya, kapak fotoğrafları hariç).</p>';
    l.forEach(function(s){var r=document.createElement('div');r.className='ar';r.innerHTML='<span>'+fmt(s.t)+'<small>'+s.reason+' · '+s.n+' kitap · '+s.c+' koleksiyon</small></span><button type="button">Seç</button>';
      r.querySelector('button').onclick=function(){if(window.__checkBackup){window.__checkBackup(JSON.stringify(s.data));var n=document.getElementById('bkNote');n&&n.scrollIntoView({block:'center'})}};box.appendChild(r)})})}})
})();
