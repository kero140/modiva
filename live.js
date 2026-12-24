/* Live data: reads products and site settings from Firestore (public read, REST, no SDK).
   Falls back to products.js when Firebase is not configured, empty or unreachable. */
(function(){
var C=window.FIREBASE_CONFIG;if(!C){return}
var BASE='https://firestore.googleapis.com/v1/projects/'+C.projectId+'/databases/(default)/documents',K='?key='+C.apiKey;
var FALLBACK={products:window.PRODUCTS,cats:window.CATS,store:JSON.parse(JSON.stringify(window.STORE))};
var CK='modiva_live_v1',TTL=60*1000,applied='';
function dec(v){if('stringValue'in v)return v.stringValue;if('integerValue'in v)return +v.integerValue;if('doubleValue'in v)return v.doubleValue;if('booleanValue'in v)return v.booleanValue;if('nullValue'in v)return null;if('timestampValue'in v)return v.timestampValue;if('arrayValue'in v)return(v.arrayValue.values||[]).map(dec);if('mapValue'in v){var o={},f=v.mapValue.fields||{};for(var k in f)o[k]=dec(f[k]);return o}return null}
function doc(d){var o={},f=d.fields||{};for(var k in f)o[k]=dec(f[k]);return o}
function getJSON(u){return fetch(u).then(function(r){if(r.status===404)return null;if(!r.ok)throw new Error(r.status);return r.json()})}
function fetchAll(){
  return Promise.all([getJSON(BASE+'/products'+K+'&pageSize=300'),getJSON(BASE+'/settings/site'+K)]).then(function(a){
    var ps=((a[0]&&a[0].documents)||[]).map(doc),site=a[1]?doc(a[1]):null;
    return{products:ps,site:site,t:Date.now()}
  })}
function effPrice(p){var base=+p.price||0;if(p.disc&&p.disc.pct>0&&(!p.disc.end||new Date(p.disc.end)>new Date())){return{price:Math.round(base*(1-p.disc.pct/100)),old:base}}return{price:base,old:p.old||undefined}}
function build(raw){
  var site=raw.site;
  if(!site||!site.seeded){return null}
  var srcCats=site.cats||FALLBACK.cats,hidIds={};srcCats.forEach(function(c){if(c.hidden)hidIds[c.id]=1});
  var ps=raw.products.filter(function(p){return !p.hidden&&!p.draft&&!p.trash&&!hidIds[p.cat]}).sort(function(a,b){return(a.order||0)-(b.order||0)});
  ps=ps.map(function(p){var e=effPrice(p),q=Object.assign({},p);q.price=e.price;if(e.old)q.old=e.old;else delete q.old;
    q.type=q.type||'clothes';var garment=q.type==='clothes';
    if(!q.en)q.en=q.ar;if(!q.ar)q.ar=q.en;q.sizes=q.sizes&&q.sizes.length?q.sizes:(garment?['One size']:[]);q.out=q.out||[];
    q.colors=q.colors&&q.colors.length?q.colors.map(function(c){return Array.isArray(c)?c:(c.i?[c.h,c.a,c.e||c.a,c.i]:[c.h,c.a,c.e||c.a])}):(garment?[['#111','أساسي','Basic']]:[]);
    q.specs=Array.isArray(q.specs)?q.specs.filter(function(x){return x&&x.k&&x.v}):[];q.warranty=q.warranty||'';q.tag=q.tag||(e.old?'sale':'');
    if(q.disc&&e.old)q.tag='sale';return q});
  ps.forEach(function(p,i){if(!p.pair||!p.pair.length){var o=ps.filter(function(x){return x.id!==p.id&&x.cat!==p.cat});if(o.length<3)o=ps.filter(function(x){return x.id!==p.id});p.pair=o.slice((i*2)%Math.max(o.length,1)).concat(o).filter(function(x,j,a){return a.indexOf(x)===j}).slice(0,3).map(function(x){return x.id})}});
  var allCats=srcCats.filter(function(c){return !c.hidden});
  var hasP=function(id){return ps.some(function(p){return p.cat===id})};
  var cats=allCats.filter(function(c){return hasP(c.id)||allCats.some(function(k){return k.parent===c.id&&hasP(k.id)})})
    .map(function(c,i){return{id:c.id,ar:c.ar,en:c.en,parent:c.parent||'',order:(typeof c.order==='number'?c.order:i)}})
    .sort(function(a,b){return a.order-b.order});
  var st=Object.assign({},FALLBACK.store);
  if(site.wa)st.wa=String(site.wa);
  if(site.name)st.name=String(site.name);
  if(site.logoImg)st.logo=String(site.logoImg);
  if(site.payNum)st.payNum=String(site.payNum);
  if(site.payName)st.payName=String(site.payName);
  ['dropAr','dropEn','dropOn','msgAr','msgEn','sampleReviews','ship','freeOver'].forEach(function(k){if(site[k]!==undefined&&site[k]!==null)st[k]=site[k]});
  if(site.drop)st.drop=site.drop;
  if(site.heroImg)st.hero={img:site.heroImg};
  if(site.tx)st.tx=site.tx;
  if(site.themes)st.themes=site.themes;
  return{products:ps,cats:cats,store:st}
}
function apply(b){
  var key=JSON.stringify(b?[b.products.length,b.cats,b.store,b.products.map(function(p){return[p.id,p.price,p.img&&p.img.length,p.out,p.sizes,p.ar,p.en,p.old,p.tag,p.colors&&p.colors.length,p.stock,p.stk?JSON.stringify(p.stk):'']})]:0);
  if(key===applied)return false;applied=key;
  if(b){window.PRODUCTS=b.products;window.CATS=b.cats;window.STORE=b.store}
  else{window.PRODUCTS=FALLBACK.products;window.CATS=FALLBACK.cats;window.STORE=FALLBACK.store}
  var s=window.STORE;if(s.tx&&s.tx.ar&&s.tx.ar.h1)s.tx.ar.h1=esc(s.tx.ar.h1).replace(/\n/g,'<br>');if(s.tx&&s.tx.en&&s.tx.en.h1)s.tx.en.h1=esc(s.tx.en.h1).replace(/\n/g,'<br>');
  if(window.__themeSync){try{window.__themeSync()}catch(e){}}
  return true}
function esc(x){return String(x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
window.loadGal=function(p){return getJSON(BASE+'/gal/'+p.id+K).then(function(d){p.gal=d?(doc(d).imgs||[]):[]}).catch(function(){p.gal=[]})};
/* ---- reads: cache first, then one cheap freshness read --------------------
   Normal visit: paint from localStorage, then read ONLY settings/site (1 read).
   The settings doc carries `rev`, which the admin bumps on every change.
   rev unchanged  -> keep the cached catalogue (products stay from cache; 1 read)
   rev changed    -> re-read products + settings (N+1 reads, once)
   Window.LIVE_FRESH=1 or ?live=fresh bypasses the cache (admin / right after an order). */
var CK='modiva_live_v2',FRESH=5*60*1000,LEGACY_TTL=30*60*1000,HARD=6*60*60*1000;
function readCache(){try{var c=JSON.parse(localStorage.getItem(CK)||'null');if(c&&c.site&&c.products)return c}catch(e){}return null}
function writeCache(o){try{localStorage.setItem(CK,JSON.stringify(o))}catch(e){try{localStorage.removeItem(CK)}catch(_){}}}
function fetchProducts(){
  var out=[],token='',pages=0;
  function step(){
    var u=BASE+'/products'+K+'&pageSize=300'+(token?'&pageToken='+encodeURIComponent(token):'');
    return getJSON(u).then(function(r){
      if(!r)return out;
      out=out.concat((r.documents||[]).map(doc));
      token=r.nextPageToken||'';pages++;
      if(token&&pages<8)return step();
      return out;
    });
  }
  return step();
}
function fetchSite(){return getJSON(BASE+'/settings/site'+K).then(function(d){return d?doc(d):null})}
function revOf(site){return site&&site.rev!=null?String(site.rev):''}
window.LIVE_READY=new Promise(function(resolve){
  var resolved=false;function go(){if(!resolved){resolved=true;resolve()}}
  var cached=readCache(),bypass=false;
  try{bypass=!!window.LIVE_FRESH||/[?&]live=fresh/.test(location.search)}catch(e){}
  var pend=!cached;
  if(cached){apply(build(cached));go()}else{window.PRODUCTS=[];window.LIVE_PENDING=1;go()}
  function fin(){window.LIVE_PENDING=0}
  function fail(){if(pend&&window.LIVE_PENDING){apply(null);fin();if(window.__rerender)window.__rerender()}}
  var busy=false;
  function full(){
    if(busy)return;busy=true;
    var to=setTimeout(fail,12000);
    Promise.all([fetchProducts(),fetchSite()]).then(function(a){
      clearTimeout(to);busy=false;
      var site=a[1],raw={products:a[0],site:site,t:Date.now(),rev:revOf(site)};
      writeCache(raw);
      var ch=apply(build(raw));fin();
      if((ch||pend)&&window.__rerender)window.__rerender();
    }).catch(function(){clearTimeout(to);busy=false;fail()});
  }
  var age=cached?Date.now()-(cached.t||0):0;
  if(cached&&!bypass){                                          /* always 1 cheap read */

    fetchSite().then(function(site){                            /* 1 read */
      if(!site){fin();return}
      var rev=revOf(site),cr=revOf(cached);
      if(rev&&rev!==cr){full();return}
      if(!rev&&age>LEGACY_TTL){full();return}
      if(rev){cached.t=Date.now();writeCache(cached)}
      fin();
    }).catch(function(){fin()});
    return;
  }
  full();
});
})();
