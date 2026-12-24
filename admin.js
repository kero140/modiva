import {initializeApp,deleteApp} from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,signInWithRedirect,getRedirectResult,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js';
import {getFirestore,collection,getDocs,getDoc,doc,setDoc,deleteDoc,updateDoc,query,where,orderBy,limit,serverTimestamp} from 'https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js';

const CFG=window.FIREBASE_CONFIG,OWNER=window.OWNER_EMAIL;
const OWNERS=[String(window.OWNER_EMAIL||'').toLowerCase(),'kero140@modiva.local'];
const isOwnerEmail=e=>OWNERS.indexOf(String(e||'').toLowerCase())>=0;
const app=initializeApp(CFG),auth=getAuth(app),db=getFirestore(app);
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const im=x=>!x?'':/^(data:|https?:|\/)/.test(x)?x:x+'.jpg';
const fmt=n=>Number(n||0).toLocaleString('en-US');
const S={user:null,tab:'list',products:[],site:null,orders:[],staff:false,users:[],staffIds:[],codes:[],of:'',oq:'',f:{q:'',cat:'',st:''},sel:new Set(),ed:null,step:1,busy:false};
const DEF_CATS=(window.CATS||[]).map(c=>({id:c.id,ar:c.ar,en:c.en}));
const PRESETS=[['ملابس XS-XXL',['XS','S','M','L','XL','XXL']],['ملابس S-XL',['S','M','L','XL']],['أحذية 38-45',['38','39','40','41','42','43','44','45']],['أحذية 36-41 (حريمي)',['36','37','38','39','40','41']],['بنطلون 28-38',['28','30','32','34','36','38']],['حزام 85-100',['85','90','95','100']],['مقاس واحد',['One size']]];
const SWATCH=['#111111','#ffffff','#f1ece4','#9a9a9a','#2f4a66','#3f5a3a','#6d0f1e','#b5793b','#d9cbb0','#e8a2b4'];
const TAGS=[['','بدون'],['new','جديد'],['best','الأكثر مبيعاً'],['limited','محدود']];

function toast(m,bad){const e=$('#ts');e.textContent=m;e.className='toast on'+(bad?' bad':'');clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='toast',2600)}
function modal(html){const o=document.createElement('div');o.className='ov';o.innerHTML='<div class="box">'+html+'</div>';document.body.appendChild(o);return o}
function ask(msg,ok='تأكيد',danger){return new Promise(r=>{const o=modal(`<p style="margin:0 0 18px;font-size:16px">${msg}</p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-n>إلغاء</button><button class="btn ${danger?'r':'d'}" data-y>${ok}</button></div>`);o.onclick=e=>{if(e.target.dataset.y!==undefined){o.remove();r(true)}else if(e.target.dataset.n!==undefined||e.target===o){o.remove();r(false)}}})}
function busy(on,msg){let b=$('#busy');if(on){if(!b){b=document.createElement('div');b.id='busy';b.className='ov';b.style.zIndex=99;document.body.appendChild(b)}b.innerHTML=`<div class="box" style="text-align:center">${esc(msg||'جاري الحفظ...')}</div>`}else if(b)b.remove()}

/* ---------- image helpers ---------- */
function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src})}
async function shrink(file,max,q){const url=URL.createObjectURL(file);try{const i=await loadImg(url);const k=Math.min(1,max/Math.max(i.width,i.height)),w=Math.round(i.width*k),h=Math.round(i.height*k),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(i,0,0,w,h);return c.toDataURL('image/jpeg',q)}finally{URL.revokeObjectURL(url)}}
async function shrinkData(d,max,q){const i=await loadImg(d),k=Math.min(1,max/Math.max(i.width,i.height)),w=Math.round(i.width*k),h=Math.round(i.height*k),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(i,0,0,w,h);return c.toDataURL('image/jpeg',q)}
const kb=d=>Math.round(d.length*.75/1024);

/* ---------- data ---------- */
const colToMap=c=>Array.isArray(c)?{h:c[0],a:c[1]||'',e:c[2]||'',i:c[3]||''}:c;
async function loadAll(){
  const [ps,sd]=await Promise.all([getDocs(collection(db,'products')),getDoc(doc(db,'settings','site'))]);
  S.products=ps.docs.map(d=>d.data()).sort((a,b)=>(a.order||0)-(b.order||0));
  S.site=sd.exists()?sd.data():null;
  try{const os=await getDocs(query(collection(db,'orders'),orderBy('createdAt','desc'),limit(200)));S.orders=os.docs.map(d=>Object.assign({id:d.id},d.data()))}catch(e){S.orders=S.orders||[]}
  S.staff=false;S.users=[];S.staffIds=[];S.logins=[];S.role=(S.user&&isOwnerEmail(S.user.email))?'owner':'none';
  if(S.user){
    try{const me=await getDoc(doc(db,'staff',S.user.uid));if(me.exists()&&!isOwnerEmail(S.user.email)){S.staff=true;S.role=((me.data()||{}).role==='moderator')?'moderator':'staff'}}catch(e){}
    if(isOwnerEmail(S.user.email)){
      try{const us=await getDocs(collection(db,'users'));S.users=us.docs.map(d=>d.data())}catch(e){}
      try{const st=await getDocs(collection(db,'staff'));S.staffIds=st.docs.map(d=>d.id);S.staffRoles={};st.docs.forEach(d=>{S.staffRoles[d.id]=((d.data()||{}).role)||'staff'})}catch(e){}
      try{const lg=await getDocs(collection(db,'logins'));S.logins=lg.docs.map(d=>Object.assign({login:d.id},d.data()))}catch(e){S.logins=[]}
      try{const cd=await getDocs(collection(db,'discounts'));S.codes=cd.docs.map(d=>Object.assign({id:d.id},d.data()))}catch(e){S.codes=[]}
    }
  }
}
const live=()=>S.products.filter(p=>!p.trash);
const trashed=()=>S.products.filter(p=>p.trash);
const cats=()=>(S.site&&S.site.cats)||DEF_CATS;
const catName=id=>(cats().find(c=>c.id===id)||{}).ar||id;
const nextId=()=>S.products.reduce((m,p)=>Math.max(m,+p.id||0),0)+1;
const clean=o=>JSON.parse(JSON.stringify(o,(k,v)=>v===undefined?null:v));
const bumpRev=()=>setDoc(doc(db,'settings','site'),{rev:Date.now()},{merge:true}).catch(()=>{});
const saveProduct=p=>setDoc(doc(db,'products',String(p.id)),clean(p)).then(()=>bumpRev());
const saveSite=async patch=>{S.site=Object.assign({},S.site||{},patch);S.site.rev=Date.now();await setDoc(doc(db,'settings','site'),clean(S.site))};
function dispPrice(p){if(p.disc&&p.disc.pct>0&&(!p.disc.end||new Date(p.disc.end)>new Date()))return{price:Math.round(p.price*(1-p.disc.pct/100)),old:p.price,tmp:true};return{price:p.price,old:p.old}}

async function seed(){
  busy(true,'جاري نسخ منتجات العرض...');
  try{
    const st=window.STORE,ps=window.PRODUCTS;
    for(let i=0;i<ps.length;i++){const p=ps[i],o={id:p.id,ar:p.ar,en:p.en,cat:p.cat,tag:p.tag||'',featured:p.featured||0,price:p.price,sizes:p.sizes,out:p.out||[],img:p.img,colors:p.colors.map(colToMap),pair:p.pair||[],order:(i+1)*10,sample:true,hidden:false,draft:false,trash:false,ng:0};if(p.old)o.old=p.old;await saveProduct(o)}
    await saveSite({seeded:true,cats:DEF_CATS,wa:st.wa,drop:st.drop,dropAr:st.dropAr,dropEn:st.dropEn,dropOn:true,sampleReviews:true,msgAr:'طلب جديد من موديفا:',msgEn:'New MODIVA order:',tx:{ar:{},en:{}}});
    await loadAll();toast('تم. منتجات العرض اتنسخت.');
  }catch(e){console.error(e);toast('حصل خطأ: '+e.message,true)}
  busy(false);render();
}

/* ---------- shell ---------- */
function render(){
  const a=$('#app');
  if(!S.user){a.innerHTML=`<div class="login"><div class="card"><h1>MODIVA</h1><p style="color:var(--mut);margin:0 0 22px">لوحة إدارة المتجر</p>
  <label class="f"><span>اسم الدخول</span><input id="lem" dir="ltr" autocomplete="username" placeholder="staff1"></label>
  <label class="f"><span>الباسورد</span><input id="lpw" type="password" dir="ltr" autocomplete="current-password"></label>
  <button class="btn d" id="ll" style="width:100%">دخول</button>
  <p class="hint" style="margin:14px 0 0">الدخول بالاسم والباسورد اللي المالك عملهولك من صفحة «الفريق».</p>
  <button class="btn" id="gl" style="width:100%;margin-top:12px">الدخول بحساب جوجل (للمالك)</button>
      <button class="btn s" id="gl2" style="width:100%;margin-top:8px;font-size:13px">لو الزرار ده مش بيفتح، ادخل من هنا</button>
  <p class="hint" id="lerr" style="color:var(--bad);margin-top:12px">${esc(S.err||'')}</p></div></div>`;return}
  if(!S.site||!S.site.seeded){a.innerHTML=shell(`<div class="card" style="text-align:center;padding:34px 20px"><h3>أهلاً بيك في لوحة موديفا</h3><p class="hint">المتجر دلوقتي شغال بمنتجات العرض. اضغط الزر لنقلها للوحة، وتقدر تعدّل عليها أو تمسحها وتضيف منتجاتك.</p><button class="btn d" id="seed">انقل منتجات العرض (${(window.PRODUCTS||[]).length})</button></div>`);return}
  /* a staff login can never land on an owner-only screen, even if a tab was left over */
  if(S.role!=='owner'&&['staff','trash','bk'].includes(S.tab))S.tab='list';
  if(S.role==='staff'&&['dash','set','codes','th'].includes(S.tab))S.tab='list';
  a.innerHTML=shell(S.tab==='dash'?vDash():S.tab==='list'?vList():S.tab==='ord'?vOrders():S.tab==='staff'?vStaff():S.tab==='set'?vSettings():S.tab==='th'?vThemes():S.tab==='trash'?vTrash():S.tab==='codes'?vCodes():vBackup());
  if(S.ed)drawEditor();
  if(S.tab==='set'&&!S.ed)pageFill();
}
function tabsFor(nw,tr){
  const ord=['ord','الطلبات'+(nw?' ('+nw+')':'')];
  if(S.role==='owner')return [['dash','لوحة المبيعات'],['list','المنتجات'],ord,['add','+ منتج جديد'],['th','الثيمات'],['set','الإعدادات'],['codes','الكوبونات'],['staff','الفريق'],['trash','المحذوفات'+(tr?' ('+tr+')':'')],['bk','النسخ الاحتياطي']];
  if(S.role==='moderator')return [['dash','لوحة المبيعات'],['list','المنتجات'],ord,['add','+ منتج جديد'],['th','الثيمات'],['set','الإعدادات'],['codes','الكوبونات']];
  return [['list','المنتجات'],ord,['add','+ منتج جديد']];
}
function shell(body){
  const tr=trashed().length,nw=(S.orders||[]).filter(o=>o.status==='new').length;
  return `<div class="top"><b class="lg">MODIVA</b><span class="sp"></span><small>${esc(S.user.email)}</small><a class="btn s" href="/" target="_blank" rel="noopener">عرض المتجر</a><button class="btn s" id="out">خروج</button></div>
<div class="nav">${tabsFor(nw,tr).map(t=>`<button data-tab="${t[0]}" class="${S.tab===t[0]?'on':''}">${t[1]}</button>`).join('')}</div><main>${body}</main>`;
}

/* ---------- product list ---------- */
function filtered(){
  const f=S.f,q=f.q.trim().toLowerCase();
  return live().filter(p=>(!q||((p.ar||'')+(p.en||'')).toLowerCase().includes(q))&&(!f.cat||p.cat===f.cat)&&(!f.st||(f.st==='shown'&&!p.hidden&&!p.draft)||(f.st==='hidden'&&p.hidden)||(f.st==='draft'&&p.draft)||(f.st==='out'&&(p.out||[]).length)||(f.st==='sale'&&((p.disc&&p.disc.pct)||p.old))||(f.st==='sample'&&p.sample)||(f.st==='low'&&p.stock!=null&&+p.stock<=3)));
}
function vList(){
  const all=live(),l=filtered(),smp=all.filter(p=>p.sample).length;
  const stat=`<div class="stats"><div><b>${all.length}</b><span>كل المنتجات</span></div><div><b>${all.filter(p=>!p.hidden&&!p.draft).length}</b><span>ظاهرة في المتجر</span></div><div><b>${all.filter(p=>p.hidden).length}</b><span>مخفية</span></div><div><b>${all.filter(p=>p.draft).length}</b><span>مسودات</span></div></div>`;
  const sm=smp?`<div class="warn">في ${smp} منتج عرض (تجريبي) لسه موجود. هيفضلوا ظاهرين لحد ما تمسحهم. <button class="btn s r" id="delsample" style="margin-inline-start:8px">امسح كل منتجات العرض</button></div>`:'';
  const tool=`<div class="tool"><input id="fq" type="search" placeholder="ابحث بالاسم..." value="${esc(S.f.q)}"><select id="fc"><option value="">كل الأقسام</option>${cats().map(c=>`<option value="${c.id}" ${S.f.cat===c.id?'selected':''}>${esc(c.ar)}</option>`).join('')}</select><select id="fs">${[['','كل الحالات'],['shown','ظاهر'],['hidden','مخفي'],['draft','مسودة'],['out','فيه مقاس خلصان'],['sale','عليه خصم'],['low','مخزون قليل'],['sample','منتج عرض']].map(o=>`<option value="${o[0]}" ${S.f.st===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></div>`;
  const bulk=S.sel.size?`<div class="bulk"><b>${S.sel.size} محدد</b><button class="btn s" data-b="price">تعديل الأسعار</button><button class="btn s" data-b="hide">إخفاء</button><button class="btn s" data-b="show">إظهار</button><button class="btn s" data-b="del">حذف</button><button class="btn s" data-b="clr">إلغاء التحديد</button></div>`:`<div class="hint" style="display:flex;gap:10px;align-items:center"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="selall"> تحديد الكل</label><span>اسحب ⋮⋮ أو استخدم الأسهم لترتيب المنتجات${S.f.q||S.f.cat||S.f.st?' (الترتيب بالسحب بيشتغل بدون فلتر)':''}</span></div>`;
  const rows=l.map(p=>{const d=dispPrice(p),th=im(p.img),flt=!!(S.f.q||S.f.cat||S.f.st);
    return `<div class="row ${p.hidden||p.draft?'off':''}" data-id="${p.id}" ${flt?'':'draggable="true"'}><span class="hd" title="اسحب للترتيب">⋮⋮</span><input type="checkbox" data-sel="${p.id}" ${S.sel.has(p.id)?'checked':''}><img class="th" src="${esc(th)}" alt="" loading="lazy"><div><h4>${esc(p.ar||p.en)}</h4><div class="m">${esc(catName(p.cat))} · ${(p.sizes||[]).length} مقاس · ${(p.colors||[]).length} لون</div><div class="pr"><b>${fmt(d.price)} ج.م</b>${d.old?`<s>${fmt(d.old)}</s>`:''}</div><div>${p.draft?'<span class="ch dr">مسودة</span>':''}${p.hidden?'<span class="ch hd2">مخفي</span>':''}${(p.out||[]).length?`<span class="ch sl">خلصان: ${esc(p.out.join(' ،'))}</span>`:''}${p.sample?'<span class="ch sm">عرض</span>':''}${p.stock!=null?(+p.stock<=0?'<span class="ch so">خلص</span>':(+p.stock<=3?`<span class="ch low">مخزون ${p.stock}</span>`:`<span class="ch stk">${p.stock} متاح</span>`)):''}${d.tmp?'<span class="ch ok">خصم مؤقت</span>':''}</div></div><div class="acts"><button class="btn s" data-a="edit" data-id="${p.id}">تعديل</button><button class="btn s" data-a="dup" data-id="${p.id}">نسخ</button><button class="btn s" data-a="vis" data-id="${p.id}">${p.hidden?'إظهار':'إخفاء'}</button><button class="ib" title="فوق" data-a="up" data-id="${p.id}">↑</button><button class="ib" title="تحت" data-a="dn" data-id="${p.id}">↓</button>${S.staff?"":`<button class="btn s r" data-a="del" data-id="${p.id}">حذف</button>`}</div></div>`}).join('');
  return stat+sm+tool+bulk+(rows||`<div class="empty">${all.length?'مفيش نتائج':'لسه مفيش منتجات. اضغط "+ منتج جديد".'}</div>`);
}

/* ---------- editor ---------- */
function blank(){return{stock:'',stk:{},id:nextId(),isNew:true,ar:'',en:'',cat:(cats()[0]||{}).id||'',tag:'',featured:0,type:'clothes',specs:'',warranty:'',price:'',old:'',discPct:'',discEnd:'',sizes:[],out:[],colors:[{h:'#111111',a:'أسود',e:'Black',i:''}],imgs:[],hidden:false,draft:false,sample:false,order:(S.products.reduce((m,p)=>Math.min(m,p.order||0),0))-10,pair:[]}}
async function openEditor(id,dup){
  let E;
  if(!id){E=blank()}
  else{
    const p=S.products.find(x=>x.id===id);
    E={...p,stock:(p.stock==null?'':p.stock),stk:Object.assign({},p.stk||{}),isNew:false,type:p.type||'clothes',specs:(p.specs||[]).map(x=>x.k+': '+x.v).join('\n'),warranty:p.warranty||'',price:p.price,old:p.old||'',discPct:(p.disc&&p.disc.pct)||'',discEnd:(p.disc&&p.disc.end)?toLocal(p.disc.end):'',sizes:[...(p.sizes||[])],out:[...(p.out||[])],colors:(p.colors||[]).map(c=>({...colToMap(c)})),imgs:[]};
    let gal=[];
    if(p.ng>0){busy(true,'جاري تحميل الصور...');try{const g=await getDoc(doc(db,'gal',String(p.id)));if(g.exists())gal=g.data().imgs||[]}catch(e){}busy(false)}
    if(gal.length)E.imgs=gal.map(g=>mkImg(g,p));else if(p.img)E.imgs=[mkImg(p.img,p)];
    if(dup){E.id=nextId();E.isNew=true;E.ar=(p.ar||'')+' (نسخة)';E.en=p.en?p.en+' (copy)':'';E.draft=true;E.sample=false;E.order=(p.order||0)+1;E.pair=[]}
  }
  S.ed=E;S.step=1;drawEditor();
}
function mkImg(v,p){
  if(/^data:/.test(v))return{k:'file',full:v};
  if(/^https?:/.test(v))return{k:'url',url:v};
  return{k:'repo',name:v.replace(/\.jpg$/,'')}
}
const imgSrc=i=>i.k==='file'?i.full:i.k==='url'?i.url:i.name+'.jpg';
const toLocal=iso=>{const d=new Date(iso);if(isNaN(d))return '';const p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())};
const STEPS=['الأساسيات','السعر','المقاسات والألوان','الصور','المعاينة والنشر'];
function drawEditor(){
  let ed=$('#ed');if(!ed){ed=document.createElement('div');ed.id='ed';ed.className='ed';document.body.appendChild(ed);document.body.style.overflow='hidden'}
  const E=S.ed,st=S.step,keep=ed.scrollTop;
  ed.innerHTML=`<div class="in"><div style="display:flex;align-items:center;gap:10px;margin-bottom:8px"><button class="ib" id="edx" aria-label="إغلاق">✕</button><h2 style="margin:0;font-size:19px">${E.isNew?'منتج جديد':'تعديل: '+esc(E.ar)}</h2></div><div class="steps">${STEPS.map((s,i)=>`<button data-step="${i+1}" class="${st===i+1?'on':st>i+1?'dn':''}">${i+1}. ${s}</button>`).join('')}</div>${[0,s1,s2,function(E){return s3(E)+s3b(E)},s4,s5][st](E)}</div><div class="foot"><div class="w">${st>1?'<button class="btn" id="eb">رجوع</button>':''}<span class="sp"></span>${st<5?'<button class="btn" id="sd">حفظ كمسودة</button><button class="btn d" id="en">التالي</button>':`<button class="btn" id="sd">حفظ كمسودة</button><button class="btn d" id="sp">نشر في المتجر</button>`}</div></div>`;
  ed.scrollTop=keep;
}
const s1=E=>`<div class="card"><label class="f"><span>اسم المنتج بالعربي *</span><input id="f_ar" value="${esc(E.ar)}" placeholder="مثال: تيشيرت قطن أوفر سايز"></label><label class="f"><span>الاسم بالإنجليزي (اختياري، لو سبته فاضي هيستخدم العربي)</span><input id="f_en" dir="ltr" value="${esc(E.en)}"></label><div class="g2"><label class="f"><span>القسم *</span><select id="f_cat">${cats().map(c=>`<option value="${c.id}" ${E.cat===c.id?'selected':''}>${esc(c.ar)}</option>`).join('')}</select></label><label class="f"><span>شارة على الصورة</span><select id="f_tag">${TAGS.map(t=>`<option value="${t[0]}" ${E.tag===t[0]?'selected':''}>${t[1]}</option>`).join('')}</select></label></div><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="f_feat" ${E.featured?'checked':''}> منتج مميز</label></div><div class="card"><h3>نوع المنتج</h3><p class="hint">الملابس بتاخد مقاسات وألوان. الإلكترونيات والإكسسوارات بتاخد مواصفات، وممكن تبقى من غير مقاسات ولا ألوان.</p><label class="f"><span>النوع</span><select id="f_type" onchange="document.getElementById('x_extra').hidden=(this.value==='clothes')"><option value="clothes" ${(E.type||'clothes')==='clothes'?'selected':''}>ملابس</option><option value="electronics" ${E.type==='electronics'?'selected':''}>إلكترونيات</option><option value="accessories" ${E.type==='accessories'?'selected':''}>إكسسوارات</option></select></label><div id="x_extra" ${(E.type||'clothes')==='clothes'?'hidden':''}><label class="f"><span>المواصفات (سطر لكل مواصفة، بالشكل: الاسم: القيمة)</span><textarea id="f_specs" rows="4" placeholder="الماركة: سامسونج&#10;السعة: 256 جيجا&#10;الشاشة: 6.7 بوصة">${esc(E.specs||'')}</textarea></label><label class="f"><span>الضمان (اختياري، لو سيبته فاضي مش هيظهر أي حاجة)</span><input id="f_warranty" value="${esc(E.warranty||'')}"></label></div></div>`;
function priceCalc(E){const p=+E.price||0,pc=+E.discPct||0;return pc>0&&p?Math.round(p*(1-pc/100)):0}
const s2=E=>`<div class="card"><div class="g2"><label class="f"><span>السعر (ج.م) *${S.staff?" — السعر بيتحدد من المالك":""}</span><input id="f_price" type="number" inputmode="numeric" min="0" value="${esc(E.price)}" ${S.staff?"disabled":""}></label><label class="f"><span>السعر القديم (اختياري، بيظهر مشطوب)</span><input id="f_old" type="number" inputmode="numeric" min="0" value="${esc(E.old)}" ${S.staff?"disabled":""}></label></div></div><div class="card"><h3>خصم مؤقت بنسبة (اختياري)</h3><p class="hint">السعر اللي فوق هو السعر قبل الخصم. الخصم بيشتغل لحد التاريخ، وبعدها السعر بيرجع لوحده.</p><div class="g2"><label class="f"><span>نسبة الخصم %</span><input id="f_dp" type="number" inputmode="numeric" min="0" max="90" value="${esc(E.discPct)}" ${S.staff?"disabled":""}></label><label class="f"><span>ينتهي في (اختياري)</span><input id="f_de" type="datetime-local" value="${esc(E.discEnd)}"></label></div><div id="dcalc" class="hint" style="font-size:15px">${priceCalc(E)?`السعر بعد الخصم: <b>${fmt(priceCalc(E))} ج.م</b>`:''}</div></div>`;
const s3=E=>`<div class="card"><h3>المقاسات</h3>${(E.type&&E.type!=='clothes')?'<p class="hint">النوع ده مش محتاج مقاسات. سيبها فاضية وخش على الصور.</p>':''}<p class="hint">اختار مجموعة جاهزة أو أضف مقاس. اضغط على المقاس لو خلصان (بيتشطب)، واضغط ✕ لحذفه.</p><div class="chips" style="margin-bottom:12px">${PRESETS.map((p,i)=>`<button class="chip" data-preset="${i}">${p[0]}</button>`).join('')}</div><div class="chips" id="szs" style="margin-bottom:12px">${E.sizes.length?E.sizes.map((s,i)=>`<span class="sz ${E.out.includes(s)?'x':''}" data-tog="${i}">${esc(s)} <i data-rm="${i}">✕</i></span>`).join(''):'<span class="hint">لسه مفيش مقاسات</span>'}</div><div style="display:flex;gap:8px"><input id="newsz" placeholder="مقاس جديد (مثال: XXXL)" style="flex:1"><button class="btn" id="addsz">إضافة</button></div></div>
<div class="card"><h3>الألوان</h3><p class="hint">اختار اللون من المربع أو من الألوان الجاهزة، واكتب اسمه. <b>مهم:</b> علشان الزبون لما يدوس على لون تتغيّر الصورة، لازم ترفع صورة لكل لون بزرار + اللي جنب اسم اللون. اللون اللي من غير صورة بيفضل يعرض الصورة الرئيسية بس.</p>${E.colors.length>1&&E.colors.some(c=>!c.i)?`<div class="hint" style="background:#fff4e0;border:1px solid #e8c98a;border-radius:10px;padding:10px 12px;color:#6b4a10">⚠ ${E.colors.filter(c=>!c.i).length} من ${E.colors.length} ألوان من غير صورة. الزبون هيشوف نفس الصورة عند اختيارها.</div>`:''}${E.colors.map((c,i)=>`<div class="cl"><input type="color" data-ch="${i}" value="${esc(c.h)}"><input data-ca="${i}" placeholder="اسم اللون" value="${esc(c.a)}"><input class="en" dir="ltr" data-ce="${i}" placeholder="English (اختياري)" value="${esc(c.e)}"><button class="ph" data-cp="${i}" title="صورة اللون">${c.i?`<img src="${esc(im(c.i))}" style="width:100%;height:100%;object-fit:cover">`:'+'}</button><button class="ib" data-cr="${i}">✕</button></div><div class="chips" style="margin:-2px 0 10px">${SWATCH.map(h=>`<button class="sw" style="background:${h}" data-cs="${i}|${h}" aria-label="${h}"></button>`).join('')}</div>`).join('')}<button class="btn" id="addcol">+ لون جديد</button><input type="file" id="cfile" accept="image/*" hidden></div>`;
const stkKeys=E=>{const cs=(E.colors&&E.colors.length)?E.colors:[{a:'أساسي'}];const szs=(E.sizes&&E.sizes.length)?E.sizes:[''];const o=[];cs.forEach((c,ci)=>szs.forEach(s=>o.push({k:ci+'|'+s,label:((c.a||('لون '+(ci+1)))+(s?' · '+s:''))})));return o};
const s3b=E=>{const ks=stkKeys(E);return `<div class="card"><h3>المخزون</h3><p class="hint">الكمية اللي عندك من كل مقاس/لون. سيب الخانات فاضية لو المنتج مش متتبع بالمخزون، وساعتها بيتباع من غير حد. لو مليت الجدول، الإجمالي بيتحسب لوحده.</p><label class="f"><span>الإجمالي المتاح</span><input id="st_tot" inputmode="numeric" value="${E.stock===''||E.stock==null?'':esc(String(E.stock))}" placeholder="مثال: 12"></label>${(E.type==='clothes')?`<div class="stgrid">${ks.map(x=>`<label><span>${esc(x.label)}</span><input data-sk="${esc(x.k)}" inputmode="numeric" value="${E.stk&&E.stk[x.k]!=null?esc(String(E.stk[x.k])):''}" placeholder="-"></label>`).join('')}</div>`:''}<p class="hint">لو الإجمالي صفر، المنتج بيظهر "خلص" ومحدش يقدر يطلبه.</p></div>`};
const s4=E=>`<div class="card"><h3>صور المنتج</h3><p class="hint">أول صورة هي الصورة الرئيسية. تقدر ترفع لحد 5 صور. الصور بتتصغّر تلقائياً وبتتحفظ في قاعدة البيانات المجانية (Firebase Storage مش مجاني، عشان كده مش مستخدمينه).</p><div class="imgs">${E.imgs.map((m,i)=>`<div class="im">${i===0?'<span class="mk">رئيسية</span>':''}<img src="${esc(imgSrc(m))}" alt=""><div class="b"><button data-il="${i}" title="قدّم">→</button><button data-ir="${i}" title="أخّر">←</button><button data-ix="${i}" title="حذف">✕</button></div></div>`).join('')}</div><div class="dz" id="dz" style="margin-top:12px">اضغط لاختيار صور من الموبايل أو الجهاز<br><small style="color:var(--mut)">أو اسحب الصور هنا</small></div><input type="file" id="ifile" accept="image/*" multiple hidden><div style="display:flex;gap:8px;margin-top:12px"><input id="iurl" dir="ltr" placeholder="أو الصق رابط صورة https://..." style="flex:1"><button class="btn" id="addurl">إضافة</button></div></div>`;
function s5(E){
  const d=priceCalc(E),pr=d||+E.price||0,old=d?+E.price:(+E.old||0),im0=E.imgs[0]?imgSrc(E.imgs[0]):'';
  const miss=check(E);
  return `<div class="card"><h3>معاينة الكارت</h3><div class="pv"><div style="position:relative"><img src="${esc(im0)}" alt="">${(E.tag||d||+E.old)?`<span class="bd">${d||+E.old?'خصم':esc((TAGS.find(t=>t[0]===E.tag)||[])[1])}</span>`:''}</div><div class="t"><div style="font-weight:600">${esc(E.ar||'اسم المنتج')}</div><div><b>${fmt(pr)} ج.م</b>${old?` <s style="color:var(--mut)">${fmt(old)}</s>`:''}</div><div class="chips" style="margin-top:8px">${E.colors.map(c=>`<span class="sw" style="background:${esc(c.h)}"></span>`).join('')}</div><div style="margin-top:8px;display:flex;gap:4px;flex-wrap:wrap">${E.sizes.map(s=>`<span class="sz ${E.out.includes(s)?'x':''}" style="min-height:28px;font-size:12px;padding:0 8px">${esc(s)}</span>`).join('')}</div></div></div></div>${miss.length?`<div class="warn"><b>ناقص قبل النشر:</b><br>${miss.map(esc).join('<br>')}</div>`:'<div class="warn" style="background:#e9f6ee;border-color:#b7dfc4">كل حاجة جاهزة. اضغط "نشر في المتجر" وهيظهر للزوار خلال دقائق.</div>'}<p class="hint">"حفظ كمسودة" بيحفظ المنتج من غير ما يظهر في المتجر.</p>`;
}
function check(E){const m=[];if(!E.ar.trim())m.push('اسم المنتج بالعربي');if(!(+E.price>0))m.push('السعر');const garm=(E.type||'clothes')==='clothes';if(garm&&!E.sizes.length)m.push('مقاس واحد على الأقل (أو "مقاس واحد")');if(E.colors.length&&E.colors.some(c=>!c.a.trim()))m.push('اسم لكل لون');if(!E.imgs.length)m.push('صورة واحدة على الأقل');return m}
function syncEditor(){
  const E=S.ed;if(!E)return;const g=id=>document.getElementById(id);
  if(S.step===1&&g('f_ar')){E.ar=g('f_ar').value;E.en=g('f_en').value;E.cat=g('f_cat').value;E.tag=g('f_tag').value;E.featured=g('f_feat').checked?1:0;if(g('f_type')){E.type=g('f_type').value;E.specs=g('f_specs').value;E.warranty=g('f_warranty').value}}
  if(S.step===2&&g('f_price')){E.price=g('f_price').value;E.old=g('f_old').value;E.discPct=g('f_dp').value;E.discEnd=g('f_de').value}
  if(S.step===3){const t=document.getElementById('st_tot');if(t){E.stock=t.value.trim()===''?'':Math.max(0,parseInt(t.value,10)||0);const m={};document.querySelectorAll('[data-sk]').forEach(i=>{const v=i.value.trim();if(v!=='')m[i.dataset.sk]=Math.max(0,parseInt(v,10)||0)});E.stk=m}document.querySelectorAll('[data-ch]').forEach(e=>E.colors[+e.dataset.ch].h=e.value);document.querySelectorAll('[data-ca]').forEach(e=>E.colors[+e.dataset.ca].a=e.value);document.querySelectorAll('[data-ce]').forEach(e=>E.colors[+e.dataset.ce].e=e.value)}
}
function parseSpecs(txt){return String(txt||'').split('\n').map(function(l){var i=l.indexOf(':');if(i<0)i=l.indexOf('\uFF1A');if(i<0)return null;var k=l.slice(0,i).trim(),v=l.slice(i+1).trim();return k&&v?{k:k,v:v}:null}).filter(Boolean)}
async function persist(E,draft){
  const miss=check(E);
  if(!draft&&miss.length){S.step=5;drawEditor();toast('ناقص: '+miss[0],true);return}
  if(draft&&!E.ar.trim()){S.step=1;drawEditor();toast('اكتب اسم المنتج الأول',true);return}
  busy(true,'جاري الحفظ...');
  try{
    const files=E.imgs.map(m=>m.k==='file'?m:null);
    let gal=E.imgs.map(m=>m.k==='file'?m.full:m.k==='url'?m.url:m.name+'.jpg');
    let main;const f0=E.imgs[0];
    if(!f0)main='';else if(f0.k==='file')main=await shrinkData(f0.full,500,.68);else if(f0.k==='url')main=f0.url;else main=f0.name;
    let tot=gal.filter(x=>/^data:/.test(x)).reduce((a,x)=>a+x.length,0);
    for(let q=.7;tot>880000&&q>.35;q-=.1){gal=await Promise.all(gal.map(x=>/^data:/.test(x)?shrinkData(x,900,q):x));tot=gal.filter(x=>/^data:/.test(x)).reduce((a,x)=>a+x.length,0)}
    if(tot>900000)throw new Error('الصور كبيرة. قلّل عددها.');
    const colors=await Promise.all(E.colors.map(async c=>{const o={h:c.h,a:c.a.trim(),e:(c.e||'').trim()||c.a.trim()};if(c.i)o.i=/^data:/.test(c.i)?await shrinkData(c.i,400,.66):c.i;return o}));
    const p={id:E.id,ar:E.ar.trim(),en:(E.en||'').trim()||E.ar.trim(),cat:E.cat,type:E.type||'clothes',specs:((E.type||'clothes')==='clothes'?[]:parseSpecs(E.specs)),warranty:((E.type||'clothes')==='clothes'?'':(E.warranty||'').trim()),tag:E.tag||'',featured:E.featured?1:0,price:+E.price||0,sizes:((E.type||'clothes')==='clothes'?E.sizes:[]),out:E.out.filter(s=>E.sizes.includes(s)),img:main,colors,pair:E.pair||[],order:E.order||0,sample:!!E.sample,hidden:!!E.hidden,draft:!!draft,trash:false,ng:gal.length>1?gal.length:0,stock:null,stk:null};
    {const ks=Object.keys(E.stk||{});const sum=ks.reduce((a,k)=>a+(+E.stk[k]||0),0);const tot=(E.stock===''||E.stock==null)?(ks.length?sum:null):Math.max(0,+E.stock);p.stock=tot;p.stk=ks.length?Object.assign({},E.stk):null;if(p.stk&&tot==null)p.stock=sum;}
    if(S.staff&&!E.isNew){const o0=S.products.find(x=>x.id===E.id)||{};p.price=o0.price;p.type=o0.type||p.type;if(o0.old)p.old=o0.old;else delete p.old;if(o0.disc)p.disc=o0.disc;else delete p.disc}
    else{if(+E.old>0)p.old=+E.old;
    if(+E.discPct>0)p.disc={pct:Math.min(90,+E.discPct),end:E.discEnd?new Date(E.discEnd).toISOString():''};}
    if(draft)p.hidden=!!E.hidden;
    await saveProduct(p);
    if(p.ng>0)await setDoc(doc(db,'gal',String(p.id)),{imgs:gal});else{try{await deleteDoc(doc(db,'gal',String(p.id)))}catch(e){}}
    await loadAll();
    S.tab='list';closeEditor();toast(draft?'اتحفظ كمسودة':'اتنشر. هيظهر في المتجر خلال دقائق.');
  }catch(e){console.error(e);toast('حصل خطأ: '+e.message,true)}
  busy(false);render();
}
function closeEditor(){S.ed=null;const e=$('#ed');if(e)e.remove();document.body.style.overflow=''}

/* ---------- settings ---------- */
function vSettings(){
  const s=S.site,tx=s.tx||{ar:{},en:{}},a=tx.ar||{},e=tx.en||{};
  const v=(o,k)=>esc((o&&o[k])||'');
  return `<div class="card"><h3>واتساب الطلبات</h3><label class="f"><span>رقم واتساب المتجر (الطلبات بتوصل عليه)</span><input id="s_wa" inputmode="tel" dir="ltr" value="${esc(s.wa||'')}" placeholder="01090885192"></label><p class="hint">اكتب الرقم زي ما هو (01xxxxxxxxx) وأنا هحوّله للصيغة الدولية تلقائياً. الحالي: ${esc(s.wa||'')}</p><div class="g2"><label class="f"><span>أول سطر في رسالة الطلب (عربي)</span><input id="s_ma" value="${esc(s.msgAr||'')}"></label><label class="f"><span>أول سطر (English)</span><input id="s_me" dir="ltr" value="${esc(s.msgEn||'')}"></label></div></div>
<div class="card"><h3>الشريط العلوي والبانر الرئيسي</h3><p class="hint">سيب أي خانة فاضية وهيستخدم الكلام الأصلي.</p><label class="f"><span>الشريط العلوي (عربي)</span><input id="t_aa" value="${v(a,'ann')}"></label><label class="f"><span>الشريط العلوي (English)</span><input id="t_ae" dir="ltr" value="${v(e,'ann')}"></label><div class="g2"><label class="f"><span>سطر صغير فوق العنوان (عربي)</span><input id="t_ea" value="${v(a,'eye')}"></label><label class="f"><span>Small line (English)</span><input id="t_ee" dir="ltr" value="${v(e,'eye')}"></label></div><div class="g2"><label class="f"><span>العنوان الكبير (عربي) - سطرين بـ Enter</span><textarea id="t_ha" rows="2">${v(a,'h1')}</textarea></label><label class="f"><span>Headline (English)</span><textarea id="t_he" dir="ltr" rows="2">${v(e,'h1')}</textarea></label></div><div class="g2"><label class="f"><span>الوصف (عربي)</span><textarea id="t_pa" rows="2">${v(a,'hp')}</textarea></label><label class="f"><span>Description (English)</span><textarea id="t_pe" dir="ltr" rows="2">${v(e,'hp')}</textarea></label></div>
<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><img id="heroprev" src="${esc(im(s.heroImg||'hero'))}" style="width:140px;height:88px;object-fit:cover;border-radius:10px;border:1px solid var(--line)"><button class="btn" id="heropick">تغيير صورة البانر</button><button class="btn" id="herorst">الصورة الأصلية</button><input type="file" id="herofile" accept="image/*" hidden></div></div>
<div class="card"><h3>الدروب (العد التنازلي)</h3><label style="display:flex;gap:8px;align-items:center;margin-bottom:12px"><input type="checkbox" id="d_on" ${s.dropOn===false?'':'checked'}> اعرض الدروب في الصفحة الرئيسية</label><div class="g2"><label class="f"><span>اسم الدروب (عربي)</span><input id="d_a" value="${esc(s.dropAr||'')}"></label><label class="f"><span>Drop name (English)</span><input id="d_e" dir="ltr" value="${esc(s.dropEn||'')}"></label></div><label class="f"><span>تاريخ ووقت النزول</span><input id="d_t" type="datetime-local" value="${esc(s.drop?toLocal(s.drop):'')}"></label></div>
<div class="card cats"><h3>الأقسام</h3><p class="hint">القسم الفاضي (من غير منتجات) مش بيظهر في المتجر. مينفعش تمسح قسم فيه منتجات.</p>${cats().map((c,i)=>{const tops=cats().filter((k,j)=>j!==i&&!k.parent);return `<div class="r" style="flex-wrap:wrap"><input data-ka="${i}" value="${esc(c.ar)}" placeholder="الاسم بالعربي"><input data-ke="${i}" dir="ltr" value="${esc(c.en)}" placeholder="English"><select data-kp="${i}" title="القسم الأب"><option value="">قسم رئيسي</option>${tops.map(k=>`<option value="${k.id}" ${c.parent===k.id?'selected':''}>داخل ${esc(k.ar)}</option>`).join('')}</select><label style="display:flex;gap:6px;align-items:center;font-size:12px"><input type="checkbox" data-kh="${i}" ${c.hidden?'checked':''}> مخفي</label><button class="ib" data-ku="${i}">↑</button><button class="ib" data-kd="${i}">↓</button><button class="ib" data-kx="${i}" title="${live().filter(p=>p.cat===c.id).length} منتج">✕</button></div>`}).join('')}<button class="btn" id="addcat">+ قسم جديد</button></div>
<div class="card"><h3>التقييمات التجريبية</h3><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="s_rv" ${s.sampleReviews===false?'':'checked'}> اعرض التقييمات التجريبية (عليها علامة "عينة")</label><p class="hint">قبل ما تفتح المتجر للناس، الأفضل تقفل ده عشان مفيش آراء مش حقيقية تظهر.</p></div>
<div class="card"><h3>صفحات المتجر</h3><p class="hint">نصوص صفحات السياسات ومن نحن واتصل بنا. سيب الخانة فاضية وهيستخدم النص الأصلي. في النص: سطر يبدأ بـ ## يبقى عنوان فرعي، وسطر يبدأ بـ - يبقى نقطة في قايمة، وسطر فاضي يبدأ فقرة جديدة.</p><label class="f"><span>الصفحة</span><select id="pg_sel">${(window.PAGES||[]).map(p=>`<option value="${p.key}">${esc(p.t)}</option>`).join('')}</select></label><label class="f"><span>عنوان الصفحة</span><input id="pg_t"></label><label class="f"><span>نص الصفحة</span><textarea id="pg_b" rows="14" style="font-size:13px;line-height:1.9"></textarea></label><div class="hint" id="pg_state" style="margin-bottom:10px"></div><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn d" id="pg_save">حفظ الصفحة</button><button class="btn" id="pg_reset">رجّع النص الأصلي</button></div></div>
<div class="card"><h3>الشحن</h3><p class="hint">الشحن سعر واحد لكل المحافظات. غيّر الرقم هنا في أي وقت، والباقي بيتماشى معاه لوحده: السلة، والشيك أوت، والفوتر، والمساعد اللي جوه المتجر.</p><div class="g2"><label class="f"><span>سعر الشحن (ج.م)</span><input id="s_ship" inputmode="numeric" value="${esc(String(s.ship==null?60:s.ship))}"></label><label class="f"><span>شحن مجاني فوق (ج.م) - 0 يعني مقفول</span><input id="s_free" inputmode="numeric" value="${esc(String(s.freeOver==null?0:s.freeOver))}"></label></div><p class="hint">المعروض دلوقتي في المتجر: شحن ${esc(String(s.ship==null?60:s.ship))} ج.م${(+s.freeOver>0)?'، ومجاني فوق '+esc(String(s.freeOver))+' ج.م':''}. لو خليت خانة المجاني 0، مفيش أي كلام عن شحن مجاني بيظهر للعميل.</p></div>
<div class="card"><h3>المتجر</h3><p class="hint">الاسم اللي بيظهر فوق في المتجر. سيب اللوجو فاضي وهو هيكتب الاسم زي ما هو.</p>
<label class="f"><span>اسم المتجر</span><input id="s_name" value="${esc(s.name||'MODIVA')}"></label>
<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><img id="logoprev" src="${esc(s.logoImg||'')}" alt="" style="width:120px;height:40px;object-fit:contain;border:1px solid var(--line);border-radius:10px;background:#fff;${s.logoImg?'':'display:none'}"><button class="btn" id="logopick">اختيار لوجو</button><button class="btn" id="logorst">شيل اللوجو</button><input type="file" id="logofile" accept="image/*" hidden></div></div>
<div class="card"><h3>الدفع</h3><p class="hint">الأرقام اللي بتظهر للعميل في خطوة الدفع (إنستاباي وأورنج كاش).</p>
<div class="g2"><label class="f"><span>رقم التحويل</span><input id="s_paynum" dir="ltr" value="${esc(s.payNum||'01090885192')}"></label><label class="f"><span>الاسم صاحب الرقم</span><input id="s_payname" value="${esc(s.payName||'كيرلس ميلاد')}"></label></div></div>
<button class="btn d" id="saveset" style="width:100%">حفظ الإعدادات</button>`;
}
function normWa(x){let d=String(x||'').replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.length===11&&d.startsWith('01'))d='20'+d.slice(1);return d}
async function saveSettings(){
  const g=id=>document.getElementById(id),wa=normWa(g('s_wa').value);
  if(wa.length<11){toast('رقم واتساب مش مظبوط',true);return}
  const old=S.site,sc=document.querySelectorAll('[data-ka]'),cs=[];
  sc.forEach(el=>{const i=+el.dataset.ka,c=cats()[i];const q=k=>document.querySelector(`[data-k${k}="${i}"]`);const pEl=q('p'),hEl=q('h');cs.push({id:c.id,ar:el.value.trim()||c.ar,en:(q('e')&&q('e').value.trim())||el.value.trim()||c.en,parent:(pEl&&pEl.value)||'',hidden:!!(hEl&&hEl.checked),order:i})});
  const tx={ar:{},en:{}};[['ann','aa','ae'],['eye','ea','ee'],['h1','ha','he'],['hp','pa','pe']].forEach(([k,a,e])=>{if(g('t_'+a).value.trim())tx.ar[k]=g('t_'+a).value.trim();if(g('t_'+e).value.trim())tx.en[k]=g('t_'+e).value.trim()});
  const patch={wa,msgAr:g('s_ma').value.trim(),msgEn:g('s_me').value.trim(),tx,dropOn:g('d_on').checked,dropAr:g('d_a').value.trim(),dropEn:g('d_e').value.trim(),cats:cs,sampleReviews:g('s_rv').checked,name:(g('s_name').value||'').trim()||'MODIVA',payNum:(g('s_paynum').value||'').replace(/[^0-9]/g,''),payName:(g('s_payname').value||'').trim(),ship:Math.max(0,parseInt(g('s_ship').value,10)||0),freeOver:Math.max(0,parseInt(g('s_free').value,10)||0)};
  if(g('d_t').value)patch.drop=new Date(g('d_t').value).toISOString();
  if(S.heroNew!==undefined)patch.heroImg=S.heroNew;
  if(S.logoNew!==undefined)patch.logoImg=S.logoNew;
  busy(true);try{await saveSite(patch);S.heroNew=undefined;toast('اتحفظت الإعدادات')}catch(e){toast('حصل خطأ: '+e.message,true)}busy(false);render();
}
/* ---------- store pages ---------- */
const pageCur=()=>(S.site&&S.site.pages)||{};
function pageDef(key){return (window.PAGES||[]).filter(p=>p.key===key)[0]||{t:'',b:''}}
function pageFill(){
  const sel=document.getElementById('pg_sel');if(!sel)return;
  const key=sel.value,ov=pageCur()[key],def=pageDef(key);
  document.getElementById('pg_t').value=(ov&&ov.t)||def.t;
  document.getElementById('pg_b').value=(ov&&ov.b)||def.b;
  const st=document.getElementById('pg_state');
  if(st)st.textContent=ov?'الصفحة شغالة بالنص المعدّل ده.':'الصفحة شغالة بالنص الأصلي.';
}
async function pageSave(){
  const sel=document.getElementById('pg_sel'),key=sel.value;
  const t=document.getElementById('pg_t').value.trim(),b=document.getElementById('pg_b').value;
  const def=pageDef(key),pages=Object.assign({},pageCur());
  if(!b.trim()&&!t.trim()){delete pages[key]}else{pages[key]={t:t||def.t,b:b}}
  busy(true);try{await saveSite({pages});toast('اتحفظت الصفحة')}catch(e){toast('حصل خطأ: '+e.message,true)}
  busy(false);pageFill();
}
async function pageReset(){
  const key=document.getElementById('pg_sel').value,pages=Object.assign({},pageCur());
  if(!pages[key]){toast('الصفحة دي أصلاً بالنص الأصلي');return}
  delete pages[key];busy(true);
  try{await saveSite({pages});toast('رجعت للنص الأصلي')}catch(e){toast('حصل خطأ: '+e.message,true)}
  busy(false);pageFill();
}
function syncCats(){document.querySelectorAll('[data-ka]').forEach(el=>{const i=+el.dataset.ka;const q=k=>document.querySelector(`[data-k${k}="${i}"]`);S.site.cats=cats().map((c,j)=>j===i?{...c,ar:el.value,en:(q('e')&&q('e').value)||c.en,parent:(q('p')&&q('p').value)||'',hidden:!!(q('h')&&q('h').checked)}:c)})}


/* ---------- orders ---------- */
const OST={new:'جديد',confirmed:'اتأكد',packing:'قيد التجهيز',shipped:'تم الشحن',delivered:'تم التسليم',cancelled:'ملغي'};
const NXT={new:'confirmed',confirmed:'packing',packing:'shipped',shipped:'delivered'};
const NXT_L={confirmed:'اتأكد',packing:'ابدأ التجهيز',shipped:'اتشحن',delivered:'اتسلّم'};
const CANCELLABLE=['new','confirmed','packing'];
const oDate=o=>o.createdAt&&o.createdAt.seconds?new Date(o.createdAt.seconds*1000).toLocaleString('en-GB',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
const oNum=o=>o.no||0;
function oPhone(p){let d=String(p||'').replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.length===11&&d.startsWith('01'))d='20'+d.slice(1);return d}
const PAYN={cod:'الدفع عند الاستلام',instapay:'إنستاباي',orange:'أورنج كاش'};
function payBlock(o){
  const p=o.pay; if(!p||!p.method) return '';
  const nm=PAYN[p.method]||p.method;
  if(p.method==='cod') return `<div class="ocpay"><b>الدفع:</b> ${nm}</div>`;
  return `<div class="ocpay"><b>الدفع:</b> ${nm}${p.ref?` · رقم العملية <span dir="ltr">${esc(p.ref)}</span>`:''}${p.shot?` · <a href="${esc(p.shot)}" target="_blank" rel="noopener">صورة التحويل</a>`:''}<div class="hint" style="margin-top:4px">راجع التحويل قبل ما تأكد الطلب.</div></div>`;
}
function vCodes(){
  const rows=(S.codes||[]).map(c=>`<tr><td dir="ltr"><b>${esc(c.id)}</b></td><td>${fmt(c.off)} ج.م</td><td>${c.min?fmt(c.min)+' ج.م':'-'}</td>
    <td>${c.first?'أول طلب':(c.once?'مرة واحدة':'مفتوح')}</td>
    <td><span class="st ${c.active?'s-delivered':'s-cancelled'}">${c.active?'شغال':'موقوف'}</span></td>
    <td><button class="btn s" data-ctog="${esc(c.id)}">${c.active?'وقفه':'شغّله'}</button>
        <button class="btn s r" data-cdel="${esc(c.id)}">حذف</button></td></tr>`).join('');
  return `<div class="card"><h3>كوبونات الخصم</h3>
    <p class="hint">الكود بيتحقق منه في قواعد قاعدة البيانات، مش في الشاشة بس: لازم يكون شغال، والخصم يساوي القيمة المسجلة هنا، والطلب يوصل الحد الأدنى.</p>
    <div class="cform">
      <label style="font-size:13px">الكود<input id="cc" maxlength="20" dir="ltr" style="width:100%;height:44px;border:1px solid var(--line);border-radius:10px;padding:0 12px;font:inherit;background:var(--cream2);text-transform:uppercase"></label>
      <label style="font-size:13px">الخصم (ج.م)<input id="co" type="number" min="1" style="width:100%;height:44px;border:1px solid var(--line);border-radius:10px;padding:0 12px;font:inherit;background:var(--cream2)"></label>
      <label style="font-size:13px">حد أدنى<input id="cm" type="number" min="0" value="0" style="width:100%;height:44px;border:1px solid var(--line);border-radius:10px;padding:0 12px;font:inherit;background:var(--cream2)"></label>
      <label style="font-size:13px;display:flex;gap:6px;align-items:center;height:22px"><input id="conce" type="checkbox"> مرة واحدة</label>
      <label style="font-size:13px;display:flex;gap:6px;align-items:center;height:22px"><input id="cfirst" type="checkbox"> خصم أول طلب</label>
      <button class="btn d" data-cadd>أضف الكود</button>
    </div>
    ${rows?`<table class="tb"><thead><tr><th>الكود</th><th>الخصم</th><th>الحد الأدنى</th><th>الاستخدام</th><th>الحالة</th><th></th></tr></thead><tbody>${rows}</tbody></table>`:'<div class="empty">مفيش كوبونات لسه</div>'}
  </div>`;
}
async function addCode(){
  const code=($('#cc').value||'').trim().toUpperCase(), off=parseInt($('#co').value,10), min=parseInt($('#cm').value,10)||0, once=$('#conce').checked;
  if(!/^[A-Z0-9_-]{3,20}$/.test(code)){toast('الكود لازم حروف أو أرقام إنجليزي، ٣ حروف على الأقل',1);return}
  if(!(off>0)){toast('اكتب قيمة خصم أكبر من صفر',1);return}
  const first=$('#cfirst').checked;
  busy(true,'جاري الحفظ...');
  try{await setDoc(doc(db,'discounts',code),{code,off,min,once,first,active:true,createdAt:serverTimestamp()});S.codes=S.codes.filter(c=>c.id!==code).concat([{id:code,off,min,once,first,active:true}]);toast('اتضاف الكود '+code);render()}catch(e){toast('مقدرتش أحفظ: '+e.message,1)}finally{busy(false)}
}
async function togCode(code){
  const c=(S.codes||[]).find(x=>x.id===code);if(!c)return;
  busy(true);try{await updateDoc(doc(db,'discounts',code),{active:!c.active});c.active=!c.active;render()}catch(e){toast(e.message,1)}finally{busy(false)}
}
async function delCode(code){
  if(!await ask('تحذف الكود '+code+'؟','احذف',1))return;
  busy(true);try{await deleteDoc(doc(db,'discounts',code));S.codes=S.codes.filter(c=>c.id!==code);toast('اتحذف');render()}catch(e){toast(e.message,1)}finally{busy(false)}
}

/* ---------- sales dashboard ---------- */
const oWhen=o=>{const t=o&&o.createdAt;if(!t)return null;let d;try{d=t.toDate?t.toDate():new Date(t)}catch(e){return null}return isNaN(d)?null:d};
function dayStart(d){return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()}
function vDash(){
  const all=S.orders||[];
  const live=all.filter(o=>o.status!=='cancelled');
  const now=new Date(),today=dayStart(now),D=864e5;
  const when=o=>{const d=oWhen(o);return d?d.getTime():0};
  const since=t0=>live.filter(o=>when(o)>=t0);
  const sum=a=>a.reduce((s,o)=>s+(+o.total||0),0);
  const money0=n=>fmt(Math.round(n))+' ج.م';
  const todayL=since(today),w7=since(today-6*D),m30=since(today-29*D);
  const aov=m30.length?Math.round(sum(m30)/m30.length):0;
  const newN=all.filter(o=>o.status==='new').length;
  const packN=all.filter(o=>o.status==='confirmed'||o.status==='packing').length;
  const days=[];
  for(let i=13;i>=0;i--){const t0=today-i*D;const l=live.filter(o=>{const w=when(o);return w>=t0&&w<t0+D});days.push({t0,rev:sum(l),n:l.length})}
  const maxRev=Math.max(1,...days.map(x=>x.rev));
  const sold={};
  live.forEach(o=>(o.items||[]).forEach(it=>{const k=String(it.id);const r=sold[k]||(sold[k]={ar:it.ar||('#'+k),q:0,rev:0});r.q+=(+it.q||0);r.rev+=(+it.price||0)*(+it.q||0)}));
  const top=Object.keys(sold).map(k=>sold[k]).sort((a,b)=>b.q-a.q).slice(0,5);
  const lowP=(S.products||[]).filter(p=>!p.trash&&p.stock!=null&&+p.stock>0&&+p.stock<=3);
  const outP=(S.products||[]).filter(p=>!p.trash&&p.stock!=null&&+p.stock<=0);
  const card=(b,l)=>`<div><b>${b}</b><span>${l}</span></div>`;
  const chart=`<div class="card"><h3>المبيعات آخر ١٤ يوم</h3><p class="hint">${days.some(d=>d.rev)?'الأعمدة بالإيراد اليومي (الطلبات الملغية مش محسوبة). أعلى يوم في الفترة = '+money0(maxRev)+'.':'لسه مفيش مبيعات في آخر ١٤ يوم. الأعمدة بتظهر أول ما أول طلب يدخل.'}</p>
    <div style="display:flex;align-items:flex-end;gap:6px;height:150px;margin-top:8px">${days.map(d=>{const h=Math.round((d.rev/maxRev)*100);return `<div title="${new Date(d.t0).toLocaleDateString('ar-EG')} · ${money0(d.rev)} · ${d.n} طلب" style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px;height:100%"><div style="width:100%;border-radius:6px 6px 0 0;background:${d.rev?'var(--acc)':'var(--sand)'};height:${d.rev?Math.max(h,3):3}%"></div><small style="font-size:10px;color:var(--mut)">${new Date(d.t0).getDate()}</small></div>`}).join('')}</div></div>`;
  const topHTML=top.length?`<div class="card"><h3>الأكثر مبيعاً</h3>${top.map((x,i)=>`<div class="r" style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)"><b style="min-width:22px;color:var(--mut)">${i+1}</b><span style="flex:1">${esc(x.ar)}</span><b>${x.q}</b><small style="color:var(--mut);min-width:90px;text-align:end">${money0(x.rev)}</small></div>`).join('')}</div>`:`<div class="card"><h3>الأكثر مبيعاً</h3><div class="empty">لسه مفيش طلبات</div></div>`;
  const stockHTML=`<div class="card"><h3>المخزون</h3>${outP.length?`<div class="warn">${outP.length} منتج خلص خالص: ${outP.map(p=>esc(p.ar)).slice(0,4).join('، ')}</div>`:''}${lowP.length?`<p class="hint">قرب يخلص (٣ أو أقل):</p>${lowP.slice(0,8).map(p=>`<div class="r" style="display:flex;gap:10px;padding:6px 0"><span style="flex:1">${esc(p.ar)}</span><b style="color:var(--bad)">${p.stock}</b></div>`).join('')}`:(outP.length?'':'<div class="empty">كل المنتجات متوفرة</div>')}</div>`;
  const recent=all.slice(0,6);
  const recentHTML=`<div class="card"><h3>آخر الطلبات</h3>${recent.length?recent.map(o=>`<div class="r" style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)"><b>#${oNum(o)}</b><span style="flex:1">${esc((o.cust&&o.cust.name)||'')}</span><span class="st s-${o.status}">${OST[o.status]||o.status}</span><b>${o.total?fmt(o.total)+' ج.م':''}</b></div>`).join(''):'<div class="empty">لسه مفيش طلبات</div>'}</div>`;
  return `<div class="stats">${card(money0(sum(todayL)),'إيراد النهاردة ('+todayL.length+' طلب)')}${card(money0(sum(w7)),'آخر ٧ أيام ('+w7.length+')')}${card(money0(sum(m30)),'آخر ٣٠ يوم ('+m30.length+')')}${card(money0(aov),'متوسط الطلب')}</div>
  <div class="stats">${card(String(newN),'طلبات جديدة محتاجة تأكيد')}${card(String(packN),'قيد التجهيز')}${card(String(all.length),'كل الطلبات')}${card(String(live.length?Math.round(sum(live)/live.length):0)+' ج.م','متوسط كل الطلبات')}</div>
  ${chart}${topHTML}${stockHTML}${recentHTML}`;
}

function vOrders(){
  const l=(S.orders||[]).filter(o=>(!S.of||S.of==='all'||o.status===S.of)&&(!S.oq||((o.cust&&(o.cust.name+' '+o.cust.phone))||'').toLowerCase().includes(S.oq.toLowerCase())||String(oNum(o)).includes(S.oq)));
  const cnt=k=>(S.orders||[]).filter(o=>o.status===k).length;
  const chips=['','new','confirmed','packing','shipped','delivered','cancelled'].map(k=>`<button class="chip ${S.of===k?'on':''}" data-of="${k}">${k?(OST[k]+(cnt(k)?' ('+cnt(k)+')':'')):'الكل ('+(S.orders||[]).length+')'}</button>`).join('');
  const rows=l.map(o=>{
    const nx=NXT[o.status],canC=CANCELLABLE.includes(o.status);
    const waTxt='أهلاً '+(o.cust&&o.cust.name||'')+'، طلبك #'+oNum(o)+' من موديفا حالته دلوقتي: '+(OST[o.status]||o.status)+'.'
      +(o.status==='shipped'?' الشحنة في الطريق ليك.':(o.status==='delivered'?' نورتنا، لو حابب تقيّم القطعة من صفحة المنتج.':(o.status==='confirmed'?' بنجهز طلبك.':' لو عندك أي سؤال ابعتلنا هنا.')));
    const wa=`https://wa.me/${oPhone(o.cust&&o.cust.phone)}?text=${encodeURIComponent(waTxt)}`;
    return `<div class="ocard st-${o.status}">
      <div class="och"><b>#${oNum(o)}</b><span class="st s-${o.status}">${OST[o.status]||o.status}</span><span class="osp"></span><small>${oDate(o)}</small></div>
      <div class="ocb">
        <div class="ocw"><div class="ocn">${esc((o.cust&&o.cust.name)||'')}</div><a class="ocp" href="tel:${esc((o.cust&&o.cust.phone)||'')}" dir="ltr">${esc((o.cust&&o.cust.phone)||'')}</a>
          <div class="oca">${esc((o.cust&&o.cust.city)||'')} — ${esc((o.cust&&o.cust.addr)||'')}</div>
          ${(o.cust&&o.cust.notes)?`<div class="ocno">ملاحظات: ${esc(o.cust.notes)}</div>`:''}
          ${payBlock(o)}</div>
        <div class="ocit">${(o.items||[]).map(x=>`<div><span>${esc(x.ar)}${x.cn?' · '+esc(x.cn):''}${x.s?' · '+esc(x.s):''}</span><span>×${x.q}</span><b>${fmt(x.price*x.q)}</b></div>`).join('')}</div>
      </div>
      <div class="ocf"><span class="oct">${o.total?fmt(o.total)+' ج.م':''}${o.ship?' <small>(شحن '+fmt(o.ship)+')</small>':''}</span><span class="sp"></span>
        <a class="btn s" href="${wa}" target="_blank" rel="noopener">بلّغ العميل على واتساب</a>
        ${canC?`<button class="btn s r" data-ost="cancelled" data-oid="${o.id}">إلغاء</button>`:''}
        ${nx?`<button class="btn s d" data-ost="${nx}" data-oid="${o.id}">${NXT_L[nx]}</button>`:''}
        <button class="btn s" data-odel="${o.id}" title="حذف الطلب نهائيًا" style="border-color:#E3BDB6;color:#B3261E">حذف</button>
      </div></div>`}).join('');
  return `<div class="card"><h3>الطلبات <button class="btn s" id="ox" style="margin-inline-start:10px">تنزيل CSV</button></h3><p class="hint">كل طلب جديد بيوصلك هنا. اضغط الزر الأخير لتغيير الحالة، والعميل بيشوفها في حسابه على طول.</p>
    <div class="chips" style="margin-bottom:12px">${chips}</div>
    <input id="oq" placeholder="ابحث برقم الطلب أو اسم العميل أو الموبايل" value="${esc(S.oq)}" style="width:100%;height:46px;border:1px solid var(--line);border-radius:12px;padding:0 14px;font:inherit;background:var(--cream2);margin-bottom:14px">
    ${l.length?rows:'<div class="empty">مفيش طلبات بالفلتر ده</div>'}</div>`;
}
function exportOrders(){
  const rows=[['no','date','status','name','phone','city','addr','items','subtotal','ship','total','pay','payState']];
  (S.orders||[]).forEach(o=>rows.push([oNum(o),oDate(o),o.status,(o.cust&&o.cust.name)||'',(o.cust&&o.cust.phone)||'',(o.cust&&o.cust.city)||'',(o.cust&&o.cust.addr)||'',(o.items||[]).map(x=>x.ar+(x.cn?' '+x.cn:'')+(x.s?' '+x.s:'')+' x'+x.q).join(' | '),o.subtotal||0,o.ship||0,o.total||0,(o.pay&&o.pay.method)||'',(o.pay&&o.pay.state)||'']));
  const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  a.download='modiva-orders-'+new Date().toISOString().slice(0,10)+'.csv';
  document.body.appendChild(a);a.click();a.remove();
  toast('اتنزل ملف الطلبات');
}
async function setOrderStatus(id,st){
  const o=(S.orders||[]).find(x=>x.id===id);if(!o)return;
  if(st==='cancelled'&&!await ask('تلغي الطلب #'+oNum(o)+'؟ العميل هيشوفه ملغي.','الغي الطلب',true))return;
  busy(true,'جاري التحديث...');
  try{await updateDoc(doc(db,'orders',id),{status:st,updatedAt:serverTimestamp()});await loadAll();toast('الطلب #'+oNum(o)+': '+(OST[st]||st))}
  catch(e){toast('حصل خطأ: '+e.message,true)}
  busy(false);render();
}

async function delOrder(id){
  const o=(S.orders||[]).find(x=>x.id===id);if(!o)return;
  const nm=(o.cust&&o.cust.name)||'',ph=(o.cust&&o.cust.phone)||'';
  const ok=await ask('هتحذف الطلب <b>#'+esc(oNum(o))+'</b>'+(nm?' — '+esc(nm):'')+(ph?' · '+esc(ph):'')
    +'<br><small style="display:block;margin-top:10px;line-height:1.8">هيتشال نهائيًا من اللوحة ومن حساب العميل، ومش هيرجع في أي إحصائية. لو مفيش للعميل ده طلبات تانية، بروفايله (الاسم والموبايل والعنوان) هيتشال كمان.</small>','حذف الطلب',true);
  if(!ok)return;
  busy(true,'جاري حذف الطلب...');
  try{
    const uid=o.uid||'';
    await deleteDoc(doc(db,'orders',id));
    if(uid){
      try{
        const rest=await getDocs(query(collection(db,'orders'),where('uid','==',uid),limit(1)));
        if(rest.empty)await deleteDoc(doc(db,'users',uid));
      }catch(e){}
    }
    bumpRev();
    S.orders=(S.orders||[]).filter(x=>x.id!==id);
    toast('الطلب #'+oNum(o)+' اتحذف');
    await loadAll();
  }catch(e){toast('حصل خطأ: '+e.message,true)}
  busy(false);render();
}

/* ---------- staff roster ---------- */
function vStaff(){
  const lgs=(S.logins||[]).slice().sort((a,b)=>String(a.login).localeCompare(String(b.login)));
  const rows=lgs.map(x=>{
    const on=S.staffIds.includes(x.uid);
    return `<div class="row" style="grid-template-columns:1fr auto"><div><h4 dir="ltr">${esc(x.login)}</h4>
      <div class="m">${x.role==='moderator'?'مودريتور — الطلبات والمنتجات والأسعار والكوبونات والإعدادات':'موظف — الطلبات ويضيف منتجات'}${on?'':' · <span style="color:var(--bad)">متوقف</span>'}</div></div>
      <div class="acts"><button class="btn s" data-pw="${esc(x.login)}">تغيير الباسورد</button><button class="btn s r" data-del="${esc(x.login)}">إزالة</button></div></div>`}).join('');
  return `<div class="card"><h3>الفريق</h3>
    <p class="hint">انت المالك. تعمل هنا دخول لكل واحد باسم وباسورد من عندك، وتختار درجته. هو بيدخل صفحة الأدمن بالاسم والباسورد بس — مفيش إيميل ومفيش جوجل.</p>
    <p class="hint"><b>مودريتور</b> بيدير المتجر: الطلبات، المنتجات، الأسعار، الكوبونات، الإعدادات. <b>موظف</b> بيدير الطلبات ويضيف منتجات، من غير أسعار ولا مسح.</p>
    <div class="g2" style="align-items:end">
      <label class="f" style="margin:0"><span>اسم الدخول</span><input id="lg_nm" dir="ltr" placeholder="staff1" autocomplete="off"></label>
      <label class="f" style="margin:0"><span>الباسورد (6 حروف أو أكتر)</span><input id="lg_pw" dir="ltr" placeholder="••••••" autocomplete="new-password"></label>
    </div>
    <label class="f" style="margin:12px 0 0"><span>درجته</span><select id="lg_role"><option value="staff">موظف — طلبات ومنتجات</option><option value="moderator">مودريتور — كل حاجة ما عدا الفريق</option></select></label>
    <button class="btn d" id="lg_add" style="margin-top:12px">أضف دخول</button>
    <p class="hint" id="lg_msg" style="margin-top:10px;color:var(--ok)"></p>
    <h4 style="margin:18px 0 6px">الدخولات</h4>
    ${rows||'<div class="empty">لسه مفيش دخولات غير حسابك.</div>'}</div>`;
}
/* creates a login on a secondary app so the owner's own session is never touched */
function loginErr(er){
  const k=(er&&er.code)||'';
  if(k==='auth/email-already-in-use')return 'الاسم ده متاخد. اختار اسم تاني.';
  if(k==='auth/weak-password')return 'الباسورد ضعيف، خليه ٦ حروف أو أكتر.';
  if(k==='auth/network-request-failed')return 'الشبكة قطعت، جرّب تاني.';
  return 'حصل خطأ: '+(er.message||k);
}
async function makeLogin(nm,email,pw,role,oldUid){
  const sec=initializeApp(CFG,'mk'+Date.now()+Math.random().toString(36).slice(2,6));
  try{
    const secAuth=getAuth(sec);
    const cred=await createUserWithEmailAndPassword(secAuth,email,pw);
    const uid=cred.user.uid;
    await setDoc(doc(db,'staff',uid),{name:nm,login:nm,email:email,role:role,addedAt:serverTimestamp()});
    await setDoc(doc(db,'logins',nm),{email:email,role:role,uid:uid,at:serverTimestamp()});
    if(oldUid&&oldUid!==uid){try{await deleteDoc(doc(db,'staff',oldUid))}catch(e){}}
    return uid;
  }finally{
    try{await signOut(getAuth(sec))}catch(e){}
    try{await deleteApp(sec)}catch(e){}
  }
}
async function setStaff(uid,on,role){
  const u=(S.users||[]).find(x=>x.uid===uid)||{};
  busy(true,on?'جاري الإضافة...':'جاري الإزالة...');
  try{
    if(on)await setDoc(doc(db,'staff',uid),{name:u.name||'',email:u.email||'',role:role||'staff',addedAt:serverTimestamp()});
    else await deleteDoc(doc(db,'staff',uid));
    await loadAll();toast(on?'بقى موظف':'اتشال من الموظفين');
  }catch(e){toast('حصل خطأ: '+e.message,true)}
  busy(false);render();
}

/* ---------- trash / backup ---------- */
function vTrash(){const l=trashed();return `<div class="card"><h3>المحذوفات</h3><p class="hint">المنتج المحذوف بيفضل هنا وتقدر ترجّعه.</p>${l.length?l.map(p=>`<div class="row" style="grid-template-columns:64px 1fr auto"><img class="th" src="${esc(im(p.img))}" alt=""><div><h4>${esc(p.ar)}</h4><div class="m">${fmt(p.price)} ج.م</div></div><div class="acts"><button class="btn s" data-a="restore" data-id="${p.id}">استرجاع</button><button class="btn s r" data-a="purge" data-id="${p.id}">حذف نهائي</button></div></div>`).join('')+`<button class="btn r" id="emptytrash">تفريغ المحذوفات</button>`:'<div class="empty">المحذوفات فاضية</div>'}</div>`}
function vBackup(){return `<div class="card"><h3>نسخة احتياطية</h3><p class="hint">بتنزّل ملف فيه كل المنتجات والصور والإعدادات. احتفظ بيه في مكان آمن. (النسخ التلقائي من Firebase مش مجاني.)</p><button class="btn d" id="export">تنزيل نسخة احتياطية</button></div><div class="card"><h3>نسخة الطوارئ للمتجر (products.js)</h3><p class="hint">لو قاعدة البيانات وقفت (مثلاً عدّت الحد المجاني اليومي)، الزائر الجديد بيشوف منتجات الملف ده. حدّثه بعد أي تغيير كبير في منتجاتك: نزّل الملف، وبعدين ارفعه مكان products.js في مستودع GitHub (kero140/modiva ← Add file ← Upload files ← Commit). الزائر اللي زار المتجر قبل كده بيشوف آخر نسخة شافها حتى لو القاعدة وقفت.</p><div class="warn">النسخة بتشمل المنتجات الظاهرة بس، بالسعر الحالي، وصورة واحدة لكل منتج.</div><button class="btn d" id="snap">تنزيل نسخة الطوارئ products.js</button></div><div class="card"><h3>استرجاع من نسخة</h3><p class="hint">هيستبدل المنتجات اللي ليها نفس الرقم، ومش هيمسح الباقي.</p><button class="btn" id="import">اختيار ملف النسخة</button><input type="file" id="impfile" accept=".json,application/json" hidden></div>`}
async function doExport(){
  busy(true,'جاري تجهيز النسخة...');
  try{const gs=await getDocs(collection(db,'gal')),gal={};gs.forEach(d=>gal[d.id]=d.data().imgs||[]);
  const blob=new Blob([JSON.stringify({app:'modiva',version:1,at:new Date().toISOString(),site:S.site,products:S.products,gal})],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='modiva-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();toast('تم تنزيل النسخة')}catch(e){toast('حصل خطأ: '+e.message,true)}busy(false)
}
function doSnapshot(){
  const st=S.site,now=new Date();
  const ps=live().filter(p=>!p.hidden&&!p.draft).sort((a,b)=>(a.order||0)-(b.order||0)).map(p=>{const d=dispPrice(p),q={id:p.id,cat:p.cat,ar:p.ar,en:p.en||p.ar,price:d.price,img:p.img,colors:(p.colors||[]).map(c=>{const m=colToMap(c),r=[m.h,m.a,m.e||m.a];if(m.i)r.push(m.i);return r}),sizes:(p.sizes&&p.sizes.length)?p.sizes:['One size'],out:p.out||[],featured:p.featured||0,tag:p.tag||(d.old?'sale':'')};if(d.old)q.old=d.old;return q});
  ps.forEach((p,i)=>{let o=ps.filter(x=>x.id!==p.id&&x.cat!==p.cat);if(o.length<3)o=ps.filter(x=>x.id!==p.id);p.pair=o.slice((i*2)%Math.max(o.length,1)).concat(o).slice(0,3).map(x=>x.id)});
  const cs=cats().filter(c=>ps.some(p=>p.cat===c.id)).map(c=>({id:c.id,ar:c.ar,en:c.en}));
  const store={name:'MODIVA',ar:'موديفا',wa:st.wa,sampleReviews:st.sampleReviews!==false,drop:st.drop,dropAr:st.dropAr,dropEn:st.dropEn,dropOn:st.dropOn!==false,msgAr:st.msgAr||'',msgEn:st.msgEn||'',tx:st.tx||{ar:{},en:{}}};
  if(st.heroImg)store.hero={img:st.heroImg};
  if(!ps.length){toast('مفيش منتجات ظاهرة لسه',true);return}
  const txt='// MODIVA emergency snapshot, made '+now.toISOString()+'. Used only if the live database is unreachable.\nwindow.CATS='+JSON.stringify(cs)+';\nwindow.PRODUCTS='+JSON.stringify(ps)+';\nwindow.STORE='+JSON.stringify(store)+';\nwindow.REVIEWS='+JSON.stringify(window.REVIEWS||[])+';\n';
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/javascript'}));a.download='products.js';document.body.appendChild(a);a.click();a.remove();toast('تم تنزيل products.js ('+Math.round(txt.length/1024)+' KB). ارفعه على GitHub.');
}
async function doImport(file){
  try{const j=JSON.parse(await file.text());if(j.app!=='modiva')throw new Error('الملف ده مش نسخة موديفا');
  if(!await ask(`هترجّع ${j.products.length} منتج والإعدادات من النسخة. متأكد؟`,'استرجاع'))return;
  busy(true,'جاري الاسترجاع...');
  for(const p of j.products){await saveProduct(p);const g=j.gal&&j.gal[p.id];if(g&&g.length)await setDoc(doc(db,'gal',String(p.id)),{imgs:g})}
  if(j.site)await saveSite(j.site);await loadAll();toast('تم الاسترجاع')}catch(e){toast('حصل خطأ: '+e.message,true)}busy(false);render()
}

/* ---------- bulk price ---------- */
function bulkPrice(){
  const ids=[...S.sel],o=modal(`<h3 style="margin:0 0 12px">تعديل الأسعار (${ids.length} منتج)</h3><label class="f"><span>نوع التعديل</span><select id="bp_m"><option value="pup">زيادة بنسبة %</option><option value="pdn">تخفيض بنسبة %</option><option value="aup">زيادة مبلغ</option><option value="adn">تخفيض مبلغ</option><option value="set">سعر ثابت للكل</option></select></label><label class="f"><span>القيمة</span><input id="bp_v" type="number" inputmode="decimal" min="0"></label><div id="bp_p" class="hint"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-n>إلغاء</button><button class="btn d" data-y>تطبيق</button></div>`);
  const calc=p=>{const m=o.querySelector('#bp_m').value,v=+o.querySelector('#bp_v').value||0,b=+p.price;return Math.max(0,Math.round(m==='pup'?b*(1+v/100):m==='pdn'?b*(1-v/100):m==='aup'?b+v:m==='adn'?b-v:v))};
  const prev=()=>{o.querySelector('#bp_p').innerHTML=ids.slice(0,4).map(i=>{const p=S.products.find(x=>x.id===i);return `${esc(p.ar)}: ${fmt(p.price)} ← <b>${fmt(calc(p))}</b>`}).join('<br>')};
  o.oninput=prev;prev();
  o.onclick=async e=>{if(e.target.dataset.n!==undefined||e.target===o){o.remove()}else if(e.target.dataset.y!==undefined){const v=+o.querySelector('#bp_v').value;if(!(v>=0)||o.querySelector('#bp_v').value===''){toast('اكتب القيمة',true);return}o.remove();busy(true);try{for(const i of ids){const p=S.products.find(x=>x.id===i);await saveProduct({...p,price:calc(p)})}await loadAll();S.sel.clear();toast('اتعدلت الأسعار')}catch(er){toast('حصل خطأ: '+er.message,true)}busy(false);render()}}
}

/* ---------- actions ---------- */
async function setFields(id,patch){const p=S.products.find(x=>x.id===id);await saveProduct({...p,...patch})}
async function reorder(ids){
  const all=live(),m=new Map(all.map(p=>[p.id,p]));busy(true);
  try{let i=0;for(const id of ids){const p=m.get(id);i++;if(p&&p.order!==i*10)await saveProduct({...p,order:i*10})}await loadAll()}catch(e){toast('حصل خطأ: '+e.message,true)}busy(false);render()
}
document.addEventListener('click',async e=>{
  const t=e.target,c=s=>t.closest(s);let x;
  if(c('#gl')){await googleIn(false);return}
  if(c('#gl2')){await googleIn(true);return}
async function googleIn(forceRedirect){
  S.err='';render();
  const p=new GoogleAuthProvider();
  p.setCustomParameters({prompt:'select_account'});
  if(forceRedirect){try{await signInWithRedirect(auth,p)}catch(er){S.err='تعذّر الدخول بجوجل: '+((er&&er.code)||'')+'. جرّب تاني.';render()}return}
  try{
    await Promise.race([signInWithPopup(auth,p),new Promise((_,rej)=>setTimeout(()=>rej({code:'popup-timeout'}),9000))]);
  }catch(er){
    const k=(er&&er.code)||'';
    const soft=(k==='popup-timeout'||k==='auth/popup-blocked'||k==='auth/popup-closed-by-user'||k==='auth/cancelled-popup-request'||k==='auth/operation-not-supported-in-this-environment'||k==='auth/web-storage-unsupported'||k==='auth/timeout'||!k);
    if(soft){try{await signInWithRedirect(auth,p);return}catch(e2){S.err='تعذّر الدخول بجوجل: '+((e2&&e2.code)||'')+'. جرّب تاني.';render();return}}
    S.err='تعذّر الدخول بجوجل. جرّب تاني، أو ادخل بالاسم والباسورد.';render();
  }
}
  if(c('#ll')){
    const nm=($('#lem').value||'').trim().toLowerCase(),pw=($('#lpw').value||'');
    if(!nm||!pw){S.err='اكتب اسم الدخول والباسورد';render();return}
    try{
      S.err='';
      const L=await getDoc(doc(db,'logins',nm));
      if(!L.exists()){S.err='مفيش دخول بالاسم «'+nm+'». اتأكد من الاسم أو اطلب من المالك يعملك واحد من صفحة الفريق.';render();return}
      await signInWithEmailAndPassword(auth,(L.data()||{}).email||'',pw);
    }catch(er){
      const k=(er&&er.code)||'';
      S.err=(k==='auth/invalid-credential'||k==='auth/wrong-password'||k==='auth/user-not-found')
        ? 'الباسورد مش مظبوط للاسم «'+nm+'». جرّب تاني أو اطلب من المالك يغيّره.'
        : (k==='auth/too-many-requests'?'محاولات كتير. استنى شوية وجرّب تاني.':'تعذّر الدخول. جرّب تاني.');
      render()}
    return}
  if(c('#out')){await signOut(auth);return}
  if(c('#seed')){seed();return}
  if(x=c('[data-cadd]')){addCode();return}
  if(x=c('[data-cdel]')){delCode(x.dataset.cdel);return}
  if(x=c('[data-ctog]')){togCode(x.dataset.ctog);return}
  if(x=c('[data-tab]')){const k=x.dataset.tab;if(k==='add'){openEditor();return}S.tab=k;S.sel.clear();render();return}
  if(x=c('#lg_add')){
    const nm=($('#lg_nm').value||'').trim().toLowerCase(),pw=($('#lg_pw').value||''),role=($('#lg_role').value||'staff');
    if(!/^[a-z0-9._-]{3,20}$/.test(nm)){toast('اسم الدخول: حروف إنجليزي وأرقام، من ٣ لـ ٢٠',true);return}
    if(pw.length<6){toast('الباسورد ٦ حروف أو أكتر',true);return}
    busy(true,'جاري عمل الدخول...');
    try{
      await makeLogin(nm,nm+'@modiva.local',pw,role);
      await loadAll();toast('اتعمل الدخول');
      render();
      const m=document.getElementById('lg_msg'); if(m)m.textContent='تم. '+nm+' يدخل دلوقتي باسم '+nm+' والباسورد اللي كتبته، ويلاقي اللوحة بصلاحيات '+(role==='moderator'?'المودريتور':'الموظف')+'.';
    }catch(er){toast(loginErr(er),true)}
    busy(false);
    return}
  if(x=c('[data-del]')){
    const nm=x.dataset.del;
    if(!await ask('تشيل دخول «'+nm+'»؟ هيتقفل في وشه على طول.','إزالة','r'))return;
    busy(true);
    try{
      const L=await getDoc(doc(db,'logins',nm));
      if(L.exists()&&L.data().uid)await deleteDoc(doc(db,'staff',L.data().uid));
      await deleteDoc(doc(db,'logins',nm));
      await loadAll();toast('اتشال الدخول');
    }catch(er){toast('حصل خطأ: '+er.message,true)}
    busy(false);render();return}
  if(x=c('[data-pw]')){
    const nm=x.dataset.pw;
    const o=modal(`<h3 style="margin:0 0 10px">باسورد جديد لـ ${esc(nm)}</h3><label class="f"><span>الباسورد الجديد (٦ حروف أو أكتر)</span><input id="npw" dir="ltr" autocomplete="new-password"></label><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-cancel>إلغاء</button><button class="btn d" data-save>حفظ</button></div>`);
    o.onclick=async ev=>{
      if(ev.target.dataset.cancel!==undefined||ev.target===o){o.remove();return}
      if(ev.target.dataset.save===undefined)return;
      const pw=(o.querySelector('#npw').value||'');
      if(pw.length<6){toast('الباسورد ٦ حروف أو أكتر',true);return}
      o.remove();busy(true,'جاري تغيير الباسورد...');
      try{
        const L=await getDoc(doc(db,'logins',nm));const d=L.data()||{};
        await makeLogin(nm,nm+'+'+Date.now().toString(36)+'@modiva.local',pw,d.role||'staff',d.uid);
        await loadAll();toast('اتغيّر الباسورد');
      }catch(er){toast(loginErr(er),true)}
      busy(false);render();
    };
    return}
  if(x=c('[data-staff]')){await setStaff(x.dataset.uid,x.dataset.staff==='1');return}
  if(c('#ox')){exportOrders();return}
  if(x=c('[data-ost]')){await setOrderStatus(x.dataset.oid,x.dataset.ost);return}
  if(x=c('[data-odel]')){await delOrder(x.dataset.odel);return}
  if(x=c('[data-of]')){S.of=x.dataset.of;render();return}
  if(x=c('[data-a]')){
    const a=x.dataset.a,id=+x.dataset.id,p=S.products.find(q=>q.id===id);
    if(a==='edit'){openEditor(id);return}
    if(a==='dup'){openEditor(id,true);return}
    if(a==='vis'){await setFields(id,{hidden:!p.hidden});await loadAll();toast(p.hidden?'اتخفى':'ظهر');render();return}
    if(a==='up'||a==='dn'){const ids=live().map(q=>q.id),i=ids.indexOf(id),j=a==='up'?i-1:i+1;if(j<0||j>=ids.length)return;[ids[i],ids[j]]=[ids[j],ids[i]];reorder(ids);return}
    if(a==='del'){if(S.staff){toast('مش مسموح للموظف يمسح منتج',true);return}if(await ask(`تمسح "${esc(p.ar)}"؟ هيروح للمحذوفات وتقدر ترجّعه.`,'احذف',true)){await setFields(id,{trash:true});await loadAll();S.sel.delete(id);toast('اتحذف');render()}return}
    if(a==='restore'){await setFields(id,{trash:false});await loadAll();toast('اترجّع');render();return}
    if(a==='purge'){if(await ask('حذف نهائي ومفيش رجوع. متأكد؟','احذف نهائياً',true)){await deleteDoc(doc(db,'products',String(id)));try{await deleteDoc(doc(db,'gal',String(id)))}catch(_){}await bumpRev();await loadAll();toast('اتحذف نهائياً');render()}return}
  }
  if(c('#emptytrash')){if(await ask('تفريغ كل المحذوفات نهائياً؟','تفريغ',true)){busy(true);for(const p of trashed()){await deleteDoc(doc(db,'products',String(p.id)));try{await deleteDoc(doc(db,'gal',String(p.id)))}catch(_){}}await bumpRev();await loadAll();busy(false);toast('اتفرغت');render()}return}
  if(c('#delsample')){const l=live().filter(p=>p.sample);if(await ask(`تمسح كل منتجات العرض (${l.length})؟ هتروح للمحذوفات.`,'امسحهم',true)){busy(true);for(const p of l)await saveProduct({...p,trash:true});await loadAll();busy(false);toast('اتمسحت منتجات العرض');render()}return}
  if(x=c('[data-b]')){const b=x.dataset.b,ids=[...S.sel];
    if(b==='clr'){S.sel.clear();render();return}
    if(b==='price'){bulkPrice();return}
    if(b==='del'){if(!await ask(`تمسح ${ids.length} منتج؟ هيروحوا للمحذوفات.`,'احذف',true))return}
    busy(true);try{for(const id of ids)await setFields(id,b==='hide'?{hidden:true}:b==='show'?{hidden:false}:{trash:true});await loadAll();S.sel.clear();toast('تم')}catch(er){toast('حصل خطأ: '+er.message,true)}busy(false);render();return}
  if(c('#export')){doExport();return}
  if(c('#snap')){doSnapshot();return}
  if(c('#import')){$('#impfile').click();return}
  if(c('#saveset')){saveSettings();return}
  if(c('#pg_save')){pageSave();return}
  if(c('#pg_reset')){pageReset();return}
  if(c('#logopick')){$('#logofile').click();return}
  if(c('#logorst')){S.logoNew='';$('#logoprev').style.display='none';toast('اضغط حفظ الإعدادات');return}
  if(c('#heropick')){$('#herofile').click();return}
  if(c('#herorst')){S.heroNew='';$('#heroprev').src='hero.jpg';toast('اضغط حفظ الإعدادات');return}
  if(c('#addcat')){syncCats();S.site.cats=[...cats(),{id:'c'+Date.now().toString(36),ar:'قسم جديد',en:'New'}];render();return}
  if(x=c('[data-ku],[data-kd],[data-kx]')){syncCats();const cs=[...cats()];const i=+(x.dataset.ku??x.dataset.kd??x.dataset.kx);
    if(x.dataset.kx!==undefined){if(live().some(p=>p.cat===cs[i].id)){toast('في منتجات في القسم ده. انقلها الأول.',true);return}cs.splice(i,1)}
    else{const j=x.dataset.ku!==undefined?i-1:i+1;if(j<0||j>=cs.length)return;[cs[i],cs[j]]=[cs[j],cs[i]]}
    S.site.cats=cs;render();return}
  /* editor */
  if(c('#edx')){if(await ask('تقفل من غير حفظ؟','اقفل',true)){closeEditor()}return}
  if(x=c('[data-step]')){syncEditor();S.step=+x.dataset.step;drawEditor();return}
  if(c('#eb')){syncEditor();S.step--;drawEditor();return}
  if(c('#en')){syncEditor();S.step++;drawEditor();return}
  if(c('#sd')){syncEditor();persist(S.ed,true);return}
  if(c('#sp')){syncEditor();persist(S.ed,false);return}
  const E=S.ed;if(!E)return;
  if(x=c('[data-preset]')){syncEditor();const p=PRESETS[+x.dataset.preset][1];E.sizes=[...p];E.out=[];drawEditor();return}
  if(x=c('[data-rm]')){syncEditor();const i=+x.dataset.rm,s=E.sizes[i];E.sizes.splice(i,1);E.out=E.out.filter(q=>q!==s);drawEditor();return}
  if(x=c('[data-tog]')){syncEditor();const s=E.sizes[+x.dataset.tog];E.out=E.out.includes(s)?E.out.filter(q=>q!==s):[...E.out,s];drawEditor();return}
  if(c('#addsz')){syncEditor();const v=$('#newsz').value.trim();if(v&&!E.sizes.includes(v))E.sizes.push(v);drawEditor();return}
  if(c('#addcol')){syncEditor();E.colors.push({h:'#d9cbb0',a:'',e:'',i:''});drawEditor();return}
  if(x=c('[data-cr]')){syncEditor();E.colors.splice(+x.dataset.cr,1);drawEditor();return}
  if(x=c('[data-cs]')){syncEditor();const [i,h]=x.dataset.cs.split('|');E.colors[+i].h=h;drawEditor();return}
  if(x=c('[data-cp]')){S.cpick=+x.dataset.cp;if(E.colors[S.cpick].i&&await ask('تشيل صورة اللون؟','شيل')){E.colors[S.cpick].i='';drawEditor();return}$('#cfile').click();return}
  if(c('#dz')){$('#ifile').click();return}
  if(x=c('[data-il],[data-ir],[data-ix]')){const i=+(x.dataset.il??x.dataset.ir??x.dataset.ix),a=E.imgs;
    if(x.dataset.ix!==undefined)a.splice(i,1);else{const j=x.dataset.il!==undefined?i-1:i+1;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]]}
    drawEditor();return}
  if(c('#addurl')){const v=$('#iurl').value.trim();if(!/^https:\/\//.test(v)){toast('الرابط لازم يبدأ بـ https://',true);return}if(E.imgs.length>=5){toast('أقصى حاجة 5 صور',true);return}E.imgs.push({k:'url',url:v});drawEditor();return}
});
async function addFiles(files){
  const E=S.ed;if(!E)return;busy(true,'جاري تجهيز الصور...');
  try{for(const f of files){if(E.imgs.length>=5){toast('أقصى حاجة 5 صور',true);break}if(!/^image\//.test(f.type))continue;E.imgs.push({k:'file',full:await shrink(f,800,.72)})}}catch(e){toast('الصورة دي مش مقبولة',true)}
  busy(false);drawEditor();
}
document.addEventListener('change',async e=>{
  const t=e.target;
  if(t.id==='ifile'){await addFiles([...t.files]);t.value='';return}
  if(t.id==='cfile'){const f=t.files[0];if(f&&S.ed){syncEditor();S.ed.colors[S.cpick].i=await shrink(f,400,.66);drawEditor()}t.value='';return}
  if(t.id==='herofile'){const f=t.files[0];if(f){busy(true,'جاري تجهيز الصورة...');S.heroNew=await shrink(f,1600,.7);$('#heroprev').src=S.heroNew;busy(false);toast('اضغط حفظ الإعدادات')}t.value='';return}
  if(t.id==='logofile'){const f=t.files[0];if(f){busy(true,'جاري تجهيز اللوجو...');S.logoNew=await shrink(f,600,.85);const p=$('#logoprev');p.src=S.logoNew;p.style.display='';busy(false);toast('اضغط حفظ الإعدادات')}t.value='';return}
  if(t.id==='impfile'){if(t.files[0])doImport(t.files[0]);t.value='';return}
  if(t.id==='fc'){S.f.cat=t.value;render();return}
  if(t.id==='fs'){S.f.st=t.value;render();return}
  if(t.dataset.sel){const id=+t.dataset.sel;t.checked?S.sel.add(id):S.sel.delete(id);render();return}
  if(t.id==='selall'){filtered().forEach(p=>S.sel.add(p.id));render();return}
});
let ft;document.addEventListener('input',e=>{if(e.target.id==='oq'){S.oq=e.target.value;const box=e.target.closest('.card');const sc=window.scrollY;render();const q=document.getElementById('oq');if(q){q.focus();q.setSelectionRange(q.value.length,q.value.length)}window.scrollTo(0,sc);return}
  const t=e.target;
  if(t.id==='fq'){S.f.q=t.value;clearTimeout(ft);ft=setTimeout(()=>{render();const q=$('#fq');if(q){q.focus();q.setSelectionRange(q.value.length,q.value.length)}},250);return}
  if(t.id==='f_price'||t.id==='f_dp'){const E=S.ed;E.price=$('#f_price').value;E.discPct=$('#f_dp').value;const d=priceCalc(E);$('#dcalc').innerHTML=d?`السعر بعد الخصم: <b>${fmt(d)} ج.م</b>`:''}
});
/* drag & drop reorder + image drop */
let dragId=null;
document.addEventListener('dragstart',e=>{const r=e.target.closest&&e.target.closest('.row[draggable]');if(!r)return;dragId=+r.dataset.id;r.classList.add('drag');e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',String(dragId))}catch(_){}});
document.addEventListener('dragend',()=>{dragId=null;document.querySelectorAll('.row').forEach(r=>r.classList.remove('drag','over'))});
document.addEventListener('dragover',e=>{const dz=e.target.closest&&e.target.closest('#dz');if(dz){e.preventDefault();dz.classList.add('o');return}const r=e.target.closest&&e.target.closest('.row[draggable]');if(!r||dragId==null)return;e.preventDefault();document.querySelectorAll('.row.over').forEach(x=>x.classList.remove('over'));r.classList.add('over')});
document.addEventListener('dragleave',e=>{const dz=e.target.closest&&e.target.closest('#dz');if(dz)dz.classList.remove('o')});
document.addEventListener('drop',e=>{
  const dz=e.target.closest&&e.target.closest('#dz');if(dz){e.preventDefault();dz.classList.remove('o');addFiles([...e.dataTransfer.files]);return}
  const r=e.target.closest&&e.target.closest('.row[draggable]');if(!r||dragId==null)return;e.preventDefault();
  const to=+r.dataset.id;if(to===dragId)return;const ids=live().map(p=>p.id).filter(i=>i!==dragId),k=ids.indexOf(to);ids.splice(k,0,dragId);reorder(ids)});

getRedirectResult(auth).catch(er=>{const k=(er&&er.code)||'';if(k&&k!=='auth/no-auth-event'){S.err='تعذّر الدخول بجوجل: '+k+'. جرّب تاني.';try{render()}catch(_){}}});
onAuthStateChanged(auth,async u=>{
  if(u&&(u.emailVerified||isOwnerEmail(u.email)||/@modiva\.local$/.test(u.email||''))){
    busy(true,'جاري التحميل...');
    let ok=isOwnerEmail(u.email),role='';
    if(!ok){try{const m=await getDoc(doc(db,'staff',u.uid));ok=m.exists();role=m.exists()?(((m.data()||{}).role)==='moderator'?'moderator':'staff'):''}catch(e){ok=false}}
    if(ok){S.user=u;S.err='';S.role=isOwnerEmail(u.email)?'owner':role;try{await loadAll()}catch(e){S.err='تعذّر تحميل البيانات: '+e.message}}
    else{S.user=null;S.err='الدخول ده مش على فريق المتجر دلوقتي. لو كان معاك صلاحية قبل كده، المالك شالك، اطلب منه يضيفك تاني.';try{await signOut(auth)}catch(_){}}
    busy(false);
  }
  else if(u){S.err='الحساب '+u.email+' لسه مش متأكد.';S.user=null;await signOut(auth);return}
  else S.user=null;
  render();
});
render();
window.__admin={S,openEditor,render,vThemes,thOpen};

document.addEventListener('change',e=>{if(e.target&&e.target.id==='pg_sel')pageFill()});

/* team role picker */
document.addEventListener('change',async e=>{const u=e.target&&e.target.dataset&&e.target.dataset.role;if(u&&e.target.value){await setStaff(u,true,e.target.value)}});

/* ---------- themes ---------- */
const TH=(window.MODIVA_THEMES||[]);
const thById=id=>TH.filter(t=>t.id===id)[0]||null;
const thCur=()=>(S.site&&S.site.themes)||{};
function thItem(id){const it=(thCur().items||{})[id];return Object.assign({bg:'default',dens:1,spd:1,gar:true,splash:true,splashMs:1200},it||{})}
function swatchRow(t){const v=t.vars||{};return [v.bg,v.acc,v.caramel||v.gold,v.gold].filter(Boolean).map(c=>`<span style="width:20px;height:20px;border-radius:50%;border:1px solid #0002;background:${esc(c)}"></span>`).join('')}
function vThemes(){
  const cur=thCur().active||'',c=thById(cur);
  const bgName=x=>x==='image'?'صورة من عندك':x==='none'?'بدون (بيضاء)':x==='season'?'صورة الموسم':'تدرّج الموسم';
  return `<div class="card"><h3>الثيمات</h3><p class="hint">الثيم بيغيّر ألوان المتجر وخطوطه وخلفيته وزخرفته. مفيش أي حاجة بتتغير في المتجر غير لما تفعّل ثيم.</p>
  <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="ch ${cur?'ok':''}">${cur?'الشغال دلوقتي: '+esc(c?c.name:cur):'المتجر على تصميمه الأصلي'}</span>
  ${cur?`<span class="ch">الخلفية: ${bgName(thItem(cur).bg)}</span><span class="ch">كثافة ${thItem(cur).dens}</span><span class="ch">سرعة ${thItem(cur).spd}</span>`:''}
  </div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn" id="thpreview">معاينة المتجر</button>${cur?'<button class="btn r" id="thoff">إلغاء الثيم (الأصلي)</button>':''}</div></div>
  <div class="card"><h3>كل الثيمات (${TH.length})</h3><p class="hint">اضغط «تعديل» على أي ثيم تظبط له لوحده: الخلفية، كثافة الزخرفة، والسرعة. الإعدادات بتتحفظ لكل ثيم مستقل.</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(155px,1fr));gap:10px">${TH.map(t=>{
    const on=t.id===cur;
    return `<div style="border:1px solid ${on?'var(--acc)':'var(--line)'};border-radius:12px;padding:10px;background:#fff;display:flex;flex-direction:column;gap:6px">
      <div style="display:flex;align-items:center;gap:8px"><b style="font-size:20px;line-height:1">${esc(t.num)}</b><span style="font-size:11px;color:var(--mut)" dir="ltr">${esc(t.id)}</span></div>
      <div style="font-size:13px;font-weight:600;min-height:34px">${esc(t.name)}</div>
      <div style="display:flex;gap:4px">${swatchRow(t)}</div>
      <div style="display:flex;gap:6px;margin-top:2px"><button class="btn s" data-thopen="${esc(t.id)}">تعديل</button>${on?'<span class="ch ok" style="align-self:center">شغال</span>':`<button class="btn s d" data-thact="${esc(t.id)}">تفعيل</button>`}</div>
    </div>`}).join('')}</div></div>`;
}
function thPreviewUrl(id,o){
  const q=['theme='+encodeURIComponent(id)];
  if(o){if(o.bg)q.push('bg='+encodeURIComponent(o.bg));if(o.dens!=null)q.push('dens='+o.dens);if(o.spd!=null)q.push('spd='+o.spd);if(o.op!=null)q.push('op='+o.op);if(o.on===false)q.push('dens=0')}
  return '/?'+q.join('&');
}
function thOpen(id){
  const t=thById(id);if(!t)return;
  const d=Object.assign({bg:'default',dens:1,spd:1,op:1,on:true,gar:true,splash:true,splashMs:1200},thItem(id));
  S.thDraft=Object.assign({id:id,img:''},d);
  const hasSeason=!!t.season;
  const seasonImg=(window.MODIVA_BG?window.MODIVA_BG(t):'');
  const o=modal(`<div style="display:flex;align-items:center;gap:10px;margin-bottom:4px"><b style="font-size:22px">${esc(t.num)}</b><div><div style="font-weight:700">${esc(t.name)}</div><div class="hint" style="margin:0">${esc(t.note||'')}</div></div></div>
  <div class="card" style="margin:14px 0 0;background:var(--bg)"><h3 style="font-size:15px">الخلفية</h3>
    <div class="chips" style="margin-bottom:10px">
      <button class="chip thbg" data-thbg="default">تدرّج الموسم</button>
      <button class="chip thbg" data-thbg="season">صورة الموسم</button>
      <button class="chip thbg" data-thbg="image">صورة من عندي</button>
      <button class="chip thbg" data-thbg="none">بدون (بيضاء)</button>
    </div>
    <div style="border-radius:10px;border:1px solid var(--line);overflow:hidden;background:#fff">
      <div id="thdefprev" style="height:86px;background:${esc(t.bgDefault)}"></div>
      <img id="thseasonprev" src="${esc(seasonImg)}" style="width:100%;height:86px;object-fit:cover;object-position:center bottom;display:none">
      <img id="thimgprev" style="width:100%;height:86px;object-fit:cover;display:none">
      <div id="thnoneprev" style="height:86px;background:#fff;display:none"></div>
    </div>
    <div id="thimgrow" style="display:none;margin-top:10px">
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="btn s" id="thpick">اختار صورة</button><button class="btn s r" id="thclear">شيل الصورة</button><input type="file" id="thfile" accept="image/jpeg,image/png,image/webp" hidden></div>
      <p class="hint" style="margin:8px 0 0">JPG أو PNG أو WebP، أقصى ١٠ ميجا. الصورة بتتصغّر تلقائياً قبل الحفظ.</p>
    </div>
  </div>
  <div class="card" style="margin:12px 0 0;background:var(--bg)"><h3 style="font-size:15px">الزخرفة</h3>
    ${hasSeason?`<label style="display:flex;gap:8px;align-items:center;margin-bottom:12px"><input type="checkbox" id="thon" ${d.on===false?'':'checked'}> شغّل الزخرفة (الورق اللي بينزل)</label>
    <label class="f"><span>الكمية: <b id="thdensv">${Math.round(d.dens*100)}%</b></span><input type="range" id="thdens" min="0" max="2" step="0.05" value="${d.dens}"></label>
    <label class="f"><span>الشفافية: <b id="thopv">${Math.round(d.op*100)}%</b></span><input type="range" id="thop" min="0.1" max="1" step="0.05" value="${d.op}"></label>
    <label class="f"><span>السرعة: <b id="thspdv">${d.spd}</b> (أكبر = أسرع)</span><input type="range" id="thspd" min="0.4" max="3" step="0.1" value="${d.spd}"></label>`:`<p class="hint" style="margin:0">الزخرفة المتحركة للثيم ده لسه مش جاهزة. الخلفية والألوان شغالين عادي، والإعدادات دي بتتحفظ وبتشتغل أول ما الزخرفة تتعمل.</p>
    <input type="hidden" id="thon" value="1"><input type="hidden" id="thdens" value="${d.dens}"><input type="hidden" id="thop" value="${d.op}"><input type="hidden" id="thspd" value="${d.spd}">`}
  </div>
  <div class="card" style="margin:12px 0 0;background:var(--bg)"><h3 style="font-size:15px">الزينة المعلقة والتحية</h3>
    <label style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><input type="checkbox" id="thgar" ${d.gar===false?'':'checked'}> الزينة المعلقة فوق الصفحة</label>
    <label style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><input type="checkbox" id="thsplash" ${d.splash===false?'':'checked'}> تحية عند دخول الموقع</label>
    <label class="f"><span>مدة التحية: <b id="thsplashv">${(d.splashMs/1000).toFixed(1)}</b> ثانية</span><input type="range" id="thsplashms" min="600" max="3000" step="100" value="${d.splashMs}"></label>
    <p class="hint" style="margin:6px 0 0">التحية بتظهر مرة واحدة في الزيارة، وبتختفي لوحدها.</p>
  </div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn d" id="thsave">حفظ إعدادات الثيم</button><button class="btn" id="thprev2">معاينة</button><button class="btn" id="thx">إغلاق</button></div>`);
  const upd=()=>{
    o.querySelectorAll('.thbg').forEach(b=>b.classList.toggle('on',b.dataset.thbg===S.thDraft.bg));
    o.querySelector('#thimgrow').style.display=S.thDraft.bg==='image'?'':'none';
    o.querySelector('#thdefprev').style.display=S.thDraft.bg==='default'?'':'none';
    o.querySelector('#thseasonprev').style.display=S.thDraft.bg==='season'?'':'none';
    o.querySelector('#thnoneprev').style.display=S.thDraft.bg==='none'?'':'none';
    const pv=o.querySelector('#thimgprev');
    if(S.thDraft.bg==='image'&&S.thDraft.img){pv.src=S.thDraft.img;pv.style.display=''}else{pv.style.display='none'}
    const dv=o.querySelector('#thdensv'),sv=o.querySelector('#thspdv'),ov=o.querySelector('#thopv');
    if(dv)dv.textContent=Math.round(S.thDraft.dens*100)+'%';
    if(sv)sv.textContent=S.thDraft.spd;
    if(ov)ov.textContent=Math.round(S.thDraft.op*100)+'%';
  };
  o.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.thbg){S.thDraft.bg=b.dataset.thbg;upd();return}
    if(b.id==='thpick'){o.querySelector('#thfile').click();return}
    if(b.id==='thclear'){S.thDraft.img='';upd();return}
    if(b.id==='thx'){o.remove();return}
    if(b.id==='thprev2'){window.open(thPreviewUrl(id,S.thDraft),'_blank');return}
    if(b.id==='thsave'){
      S.thDraft.dens=parseFloat(o.querySelector('#thdens').value);
      S.thDraft.spd=parseFloat(o.querySelector('#thspd').value);
      S.thDraft.op=parseFloat(o.querySelector('#thop').value);
      S.thDraft.on=!!(o.querySelector('#thon')&&o.querySelector('#thon').checked);
      S.thDraft.gar=!!(o.querySelector('#thgar')&&o.querySelector('#thgar').checked);
      S.thDraft.splash=!!(o.querySelector('#thsplash')&&o.querySelector('#thsplash').checked);
      S.thDraft.splashMs=parseInt(o.querySelector('#thsplashms').value,10)||1200;
      await thSave(id,S.thDraft);o.remove();return}
  });
  o.addEventListener('input',e=>{
    if(e.target.id==='thdens'){S.thDraft.dens=parseFloat(e.target.value);upd()}
    if(e.target.id==='thspd'){S.thDraft.spd=parseFloat(e.target.value);upd()}
    if(e.target.id==='thop'){S.thDraft.op=parseFloat(e.target.value);upd()}
    if(e.target.id==='thsplashms'){S.thDraft.splashMs=parseInt(e.target.value,10);const v=o.querySelector('#thsplashv');if(v)v.textContent=(S.thDraft.splashMs/1000).toFixed(1)}
  });
  o.addEventListener('change',async e=>{
    if(e.target.id==='thon'){S.thDraft.on=!!e.target.checked;return}
    if(e.target.id==='thgar'){S.thDraft.gar=!!e.target.checked;return}
    if(e.target.id==='thsplash'){S.thDraft.splash=!!e.target.checked;return}
    if(e.target.id!=='thfile')return;
    const f=e.target.files[0];e.target.value='';
    if(!f)return;
    const okType=/^image\/(jpeg|png|webp)$/.test(f.type);
    if(!okType){toast('نوع الصورة مش مقبول. JPG أو PNG أو WebP بس.',true);return}
    if(f.size>10*1024*1024){toast('الصورة أكبر من ١٠ ميجا',true);return}
    busy(true,'جاري تجهيز الصورة...');
    try{
      let durl=await shrink(f,1600,.72);
      if(durl.length>620000)durl=await shrink(f,1200,.6);
      if(durl.length>620000){toast('الصورة كبيرة جداً حتى بعد التصغير، جرّب صورة أبسط',true);busy(false);return}
      S.thDraft.img=durl;S.thDraft.bg='image';upd();toast('الصورة جاهزة، اضغط حفظ');
    }catch(err){toast('الصورة دي مش مقبولة',true)}
    busy(false);
  });
  upd();
}
async function thSave(id,d){
  busy(true,'جاري الحفظ...');
  try{
    const themes=JSON.parse(JSON.stringify(thCur()));
    themes.items=themes.items||{};
    const cur=themes.items[id]||{};
    cur.bg=d.bg;cur.dens=d.dens;cur.spd=d.spd;cur.op=(d.op==null?1:d.op);cur.on=(d.on===false?false:true);
    cur.gar=(d.gar===false?false:true);cur.splash=(d.splash===false?false:true);cur.splashMs=(parseInt(d.splashMs,10)||1200);
    let stored='';
    if(d.img&&d.img.length>1000){
      try{await setDoc(doc(db,'gal','theme-'+id),{imgs:[d.img]});stored='doc';delete cur.img}
      catch(e){cur.img=d.img;stored='inline'}
    }
    try{await deleteDoc(doc(db,'themeimg',id))}catch(e){}
    themes.items[id]=cur;
    const size=JSON.stringify(themes).length;
    if(size>700000){toast('حجم إعدادات الثيمات كبر أوي (صور كتير). شيل صورة من ثيم تاني.',true);busy(false);return}
    await saveSite({themes});
    toast(stored==='inline'?'اتحفظ (الصورة جوه الإعدادات)':'اتحفظت إعدادات الثيم');
    busy(false);render();
  }catch(e){busy(false);toast('حصل خطأ: '+e.message,true)}
}
async function thActivate(id){
  busy(true);
  try{
    const themes=JSON.parse(JSON.stringify(thCur()));
    themes.active=id;themes.items=themes.items||{};
    if(!themes.items[id])themes.items[id]={bg:'default',dens:1,spd:1};
    await saveSite({themes});
    toast('الثيم اتفعّل. المتجر هيظهر بيه خلال دقيقة.');
    busy(false);render();
  }catch(e){busy(false);toast('حصل خطأ: '+e.message,true)}
}
async function thOff(){
  busy(true);
  try{const themes=JSON.parse(JSON.stringify(thCur()));themes.active='';await saveSite({themes});toast('الثيم اتشال، المتجر رجع لتصميمه الأصلي');busy(false);render()}
  catch(e){busy(false);toast('حصل خطأ: '+e.message,true)}
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.dataset.thopen){thOpen(b.dataset.thopen);return}
  if(b.dataset.thact){thActivate(b.dataset.thact);return}
  if(b.id==='thoff'){thOff();return}
  if(b.id==='thpreview'){const cur=thCur().active;if(cur)window.open(thPreviewUrl(cur,null),'_blank');else window.open('/','_blank');return}
});
