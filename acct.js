/* acct.js — accounts, checkout and orders for MODIVA.
   Loaded on demand by app.js. Uses Firebase Auth + Firestore (free tier). */
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const CFG = window.FIREBASE_CONFIG || {};
let FB = null, A = null, DB = null, user = null, inited = false, booting = null;

const S = { view: 'gate', after: '', err: '', busy: '', mode: 'in', promo: null, pcode: '', pmsg: '', firstTried: false, orders: [], prof: null, conf: null, phone: '', pend: null, loading: '' };

const TXT = {
  ar: {
    acc: 'حسابي', close: 'إغلاق',
    gateSub: 'سجّل دخولك تتابع طلباتك، وتحفظ عنوانك للمرة الجاية.',
    google: 'متابعة بجوجل', or: 'أو بالإيميل', email: 'الإيميل', pass: 'كلمة السر', name: 'اسمك',
    signin: 'دخول', signup: 'حساب جديد', create: 'إنشاء الحساب', forgot: 'نسيت كلمة السر؟',
    phone: 'الدخول برقم الموبايل', phoneNum: 'رقم الموبايل', sendCode: 'ابعت الكود',
    code: 'الكود اللي وصلك', verify: 'تأكيد', change: 'تغيير الرقم',
    myorders: 'طلباتي', noorders: 'لسه مفيش طلبات. أول ما تطلب هتلاقي الطلب هنا.', cancelO: 'إلغاء الطلب', cancelQ: 'تلغي الطلب؟', cancelDone: 'الطلب اتلغى والمخزون رجع.', cancelNo: 'الطلب ده مش بيتلغي من هنا. كلمنا على واتساب.', noStock: 'الكمية المطلوبة خلصت: ', firstUsed: 'خصم أول طلب اتحسب قبل كده على حسابك.',
    signout: 'خروج', items: 'قطعة', details: 'التفاصيل', total: 'الإجمالي', sub: 'المجموع الفرعي', ship: 'الشحن', freeship: 'مجاني',
    checkout: 'إتمام الطلب', coSub: 'هنكلمك على واتساب لتأكيد الطلب قبل الشحن.',
    custName: 'الاسم بالكامل', custPhone: 'رقم الموبايل', city: 'المحافظة', addr: 'العنوان بالتفصيل', notes: 'ملاحظات (اختياري)',
    guest: 'اشتري من غير حساب', guestNote: 'طلبك بيتسجل باسمك ورقمك زي أي طلب. تقدر تتابعه هنا في نفس الجلسة، ولو قفلت الصفحة الطلب موجود عند المتجر — كلّمنا على واتساب برقمك.', guestIn: 'داخل كضيف…', guestOn: 'أنت داخل كضيف. الطلب مسجل باسمك ورقمك، ولو قفلت الصفحة هيتلاقى عند المتجر. تحب تكلّمنا على واتساب؟', guestWa: 'كلّمنا على واتساب',
    payCod: 'الدفع عند الاستلام', payHow: 'طريقة الدفع', payInsta: 'إنستاباي', payOrange: 'أورنج كاش', payTo: 'التحويل على', payRef: 'رقم العملية / رقم التحويل', payRefPh: 'رقم العملية من التطبيق', payShot: 'أو ارفع صورة التحويل', payPick: 'اختار صورة من جهازك', payPicked: 'تم اختيار صورة التحويل', payChange: 'غيّر الصورة', payNote: 'الطلب بيتأكد بعد ما المتجر يراجع التحويل.', payNeed: 'اكتب رقم العملية أو ارفع صورة التحويل الأول.', promo: 'كود الخصم', firstHi: 'أول طلب ليك عليه خصم، واتحسب لوحده.', promoPh: 'لو معاك كود', promoApply: 'طبّق', promoOK: 'الكود اتطبق', promoBad: 'الكود مش صح أو مش شغال.', promoMin: 'الكود محتاج حد أدنى للطلب.', promoOnce: 'الكود ده اتستخدم قبل كده.', promoGuest: 'كود أول طلب بيشتغل على حساب مسجل. تقدر تعمل حساب وتستخدمه، أو تكمل من غير الكود.', disc: 'الخصم', submit: 'تأكيد الطلب', working: 'بنأكد طلبك…',
    doneT: 'وصلنا طلبك', doneNo: 'رقم الطلب', doneM: 'هنتواصل معاك على {p} لتأكيد التفاصيل قبل الشحن.',
    waSend: 'ابعت التفاصيل على واتساب', myordersB: 'شوف طلباتي', keep: 'كمّل تسوق',
    needSign: 'سجّل دخولك الأول عشان نربط الطلب بحسابك.',
    errMail: 'الإيميل أو كلمة السر غلط.', errExists: 'الإيميل ده معمول بيه حساب بالفعل. جرّب تدخل.',
    errWeak: 'كلمة السر لازم 6 حروف أو أرقام على الأقل.', errMailBad: 'اكتب إيميل صحيح.',
    errMany: 'محاولات كتير. استنى شوية وجرّب تاني.', errPhone: 'رقم الموبايل مش صح. اكتبه بالشكل 01xxxxxxxxx.',
    errCode: 'الكود غلط. جرّب تاني.', errExpired: 'الكود انتهى. ابعت كود جديد.',
    errNet: 'النت قطع. جرّب تاني.', errPop: 'المتصفح منع نافذة جوجل. افتح الموقع في تاب جديد وجرّب.',
    errFill: 'كمّل البيانات الناقصة.', errGen: 'حصل خطأ. جرّب تاني.', sent: 'بعتنالك كود على {p}',
    reset: 'بعتنالك لينك تغيير كلمة السر على إيميلك.', st: { new: 'جديد', confirmed: 'اتأكد', packing: 'قيد التجهيز', shipped: 'تم الشحن', delivered: 'تم التسليم', cancelled: 'ملغي' },
    order: 'طلب', qty: 'الكمية', cod: 'الدفع عند الاستلام'
  },
  en: {
    acc: 'My account', close: 'Close',
    gateSub: 'Sign in to follow your orders and keep your address for next time.',
    google: 'Continue with Google', or: 'or with email', email: 'Email', pass: 'Password', name: 'Your name',
    signin: 'Sign in', signup: 'New account', create: 'Create account', forgot: 'Forgot password?',
    phone: 'Sign in with your phone', phoneNum: 'Phone number', sendCode: 'Send code',
    code: 'The code you got', verify: 'Confirm', change: 'Change number',
    myorders: 'My orders', noorders: 'No orders yet. Your first one shows up here.', cancelO: 'Cancel order', cancelQ: 'Cancel this order?', cancelDone: 'Order cancelled and stock restored.', cancelNo: 'This order cannot be cancelled here. Message us on WhatsApp.', noStock: 'Not enough stock: ', firstUsed: 'The first-order discount was already used on your account.',
    signout: 'Sign out', items: 'items', details: 'Details', total: 'Total', sub: 'Subtotal', ship: 'Shipping', freeship: 'Free',
    checkout: 'Checkout', coSub: 'We will message you on WhatsApp to confirm before shipping.',
    custName: 'Full name', custPhone: 'Phone number', city: 'Governorate', addr: 'Street address', notes: 'Notes (optional)',
    guest: 'Buy without an account', guestNote: 'Your order is placed with your name and phone like any other. You can follow it here for this session; if you close the page the store still has it, so message us on WhatsApp with your number.', guestIn: 'Entering as a guest…', guestOn: 'You are shopping as a guest. Your order is saved with your name and phone; if you close the page, the store still has it. Want to message us on WhatsApp?', guestWa: 'Message us on WhatsApp',
    payCod: 'Cash on delivery', payHow: 'Payment method', payInsta: 'InstaPay', payOrange: 'Orange Cash', payTo: 'Transfer to', payRef: 'Transaction reference', payRefPh: 'Reference from the app', payShot: 'Or upload the transfer screenshot', payPick: 'Choose an image from your device', payPicked: 'Screenshot attached', payChange: 'Change image', payNote: 'The order is confirmed after the store checks the transfer.', payNeed: 'Add the reference or upload the transfer screenshot first.', promo: 'Discount code', firstHi: 'Your first order gets a discount, applied automatically.', promoPh: 'If you have one', promoApply: 'Apply', promoOK: 'Code applied', promoBad: 'That code is not valid.', promoMin: 'This code needs a higher order value.', promoOnce: 'This code was already used.', promoGuest: 'The first-order code needs a registered account. Create one to use it, or continue without the code.', disc: 'Discount', submit: 'Place order', working: 'Placing your order…',
    doneT: 'Order received', doneNo: 'Order number', doneM: 'We will message you on {p} to confirm the details before shipping.',
    waSend: 'Send details on WhatsApp', myordersB: 'See my orders', keep: 'Keep shopping',
    needSign: 'Sign in first so the order lands in your account.',
    errMail: 'Wrong email or password.', errExists: 'That email already has an account. Try signing in.',
    errWeak: 'Password needs at least 6 characters.', errMailBad: 'Enter a valid email.',
    errMany: 'Too many attempts. Wait a moment and try again.', errPhone: 'That phone number looks wrong. Use 01xxxxxxxxx.',
    errCode: 'Wrong code. Try again.', errExpired: 'Code expired. Send a new one.',
    errNet: 'Connection dropped. Try again.', errPop: 'The browser blocked Google. Open the site in a new tab and try again.',
    errFill: 'Fill in the missing fields.', errGen: 'Something went wrong. Try again.', sent: 'We sent a code to {p}',
    reset: 'A password reset link is on its way to your email.', st: { new: 'New', confirmed: 'Confirmed', packing: 'Packing', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' },
    order: 'Order', qty: 'Qty', cod: 'Cash on delivery'
  }
};
const L = k => (TXT[window.SHOP ? window.SHOP.lang() : 'ar'] || TXT.ar)[k] || TXT.ar[k];
const isAr = () => (window.SHOP ? window.SHOP.lang() : 'ar') === 'ar';
const money = n => isAr() ? Number(n).toLocaleString('en-US') + ' ج.م' : 'EGP ' + Number(n).toLocaleString('en-US');
/* ---- order status notices: a real browser notification, an in-app toast, and a "changed" mark in طلباتي ---- */
const SEEN_KEY = 'modiva_ost';
const seenMap = () => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') } catch (e) { return {} } };
const seenSave = m => { try { localStorage.setItem(SEEN_KEY, JSON.stringify(m)) } catch (e) { } };
const stSeen = o => seenMap()[o.id] === o.status;
const markSeen = () => { const m = seenMap(); (S.orders || []).forEach(o => { m[o.id] = o.status }); seenSave(m) };
let OSTOP = null;
function notifyStatus(o) {
  const label = stLabel(o.status);
  if (window.SHOP && window.SHOP.toast) window.SHOP.toast((isAr() ? 'طلبك #' : 'Order #') + (o.no || '') + ' — ' + label);
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      const n = new Notification((isAr() ? 'طلبك #' : 'Order #') + (o.no || '') + ' — MODIVA', { body: (isAr() ? 'الحالة الجديدة: ' : 'New status: ') + label, tag: 'modiva-' + o.id, icon: 'icon-192.png' });
      n.onclick = () => { try { window.focus() } catch (e) { } };
    }
  } catch (e) { }
}
function watchOrders() {
  if (!user || OSTOP) return;
  try {
    const { collection, query, where, limit, onSnapshot } = FB.fsM;
    const q = query(collection(DB, 'orders'), where('uid', '==', user.uid), limit(50));
    OSTOP = onSnapshot(q, snap => {
      const prev = {}; (S.orders || []).forEach(o => { prev[o.id] = o.status });
      const next = snap.docs.map(d => Object.assign({ id: d.id }, d.data()))
        .sort((a, b) => (b.createdAt && b.createdAt.seconds || 0) - (a.createdAt && a.createdAt.seconds || 0));
      const changed = next.filter(o => prev[o.id] && prev[o.id] !== o.status);
      S.orders = next;
      changed.forEach(notifyStatus);
      if (S.view === 'account') paint();
    }, () => { });
  } catch (e) { }
}

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const panel = () => document.getElementById('acc');
const SHIPF = () => { const v = +((window.STORE || {}).ship); return isFinite(v) && v >= 0 ? v : 60 };
const FREEO = () => { const v = +((window.STORE || {}).freeOver); return isFinite(v) && v > 0 ? v : 0 };

function errText(e) {
  const c = (e && e.code) || '';
  const map = {
    'auth/invalid-credential': 'errMail', 'auth/wrong-password': 'errMail', 'auth/user-not-found': 'errMail',
    'auth/invalid-email': 'errMailBad', 'auth/email-already-in-use': 'errExists', 'auth/weak-password': 'errWeak',
    'auth/too-many-requests': 'errMany', 'auth/invalid-phone-number': 'errPhone', 'auth/invalid-verification-code': 'errCode',
    'auth/code-expired': 'errExpired', 'auth/network-request-failed': 'errNet', 'auth/popup-blocked': 'errPop',
    'auth/popup-closed-by-user': 'errPop', 'auth/cancelled-popup-request': 'errPop', 'auth/operation-not-allowed': 'errGen'
  };
  return L(map[c] || 'errGen');
}

async function boot() {
  if (inited) return;
  if (booting) return booting;
  booting = (async () => {
    const [appM, authM, fsM] = await Promise.all([
      import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')
    ]);
    FB = { appM, authM, fsM };
    const app = appM.initializeApp(CFG);
    A = authM.getAuth(app);
    DB = fsM.getFirestore(app);
    await new Promise(res => {
      authM.onAuthStateChanged(A, u => {
        user = u;
        if (u) { loadAll().finally(() => { res(); paint(); }) } else { S.orders = []; S.prof = null; res(); paint(); }
      });
    });
    inited = true;
  })();
  return booting;
}

async function loadAll() {
  if (!user) return;
  try {
    const { doc, getDoc, collection, query, where, getDocs, limit } = FB.fsM;
    const snap = await getDoc(doc(DB, 'users', user.uid));
    S.prof = snap.exists() ? snap.data() : null;
    if (!snap.exists()) {
      const nm = user.displayName || '';
      await FB.fsM.setDoc(doc(DB, 'users', user.uid), { uid: user.uid, name: nm, phone: user.phoneNumber || '', city: '', addr: '', email: user.email || '', updatedAt: FB.fsM.serverTimestamp() });
      S.prof = { uid: user.uid, name: nm, phone: user.phoneNumber || '', city: '', addr: '' };
    }
    const q = query(collection(DB, 'orders'), where('uid', '==', user.uid), limit(50));
    const os = await getDocs(q);
    S.orders = os.docs.map(d => Object.assign({ id: d.id }, d.data()))
      .sort((a, b) => (b.createdAt && b.createdAt.seconds || 0) - (a.createdAt && a.createdAt.seconds || 0));
    watchOrders();
  } catch (e) { console.warn('load', e) }
}

/* ---------- painting ---------- */
function paint() {
  const p = panel(); if (!p) return;
  p.innerHTML = S.busy === 'boot' ? `<div class="dh"><b>${L('acc')}</b><button class="ib" data-x>✕</button></div><div class="db acp"><p class="acsub">${L('working')}</p></div>`
    : S.view === 'gate' ? gateHTML() : S.view === 'phone' ? phoneHTML() : S.view === 'account' ? accountHTML()
      : S.view === 'checkout' ? (tryFirst(), checkoutHTML()) : doneHTML();
  wire();
}

function gateHTML() {
  const up = S.mode === 'up';
  return `<div class="dh"><b>${L('acc')}</b><button class="ib" data-x aria-label="${L('close')}">✕</button></div>
  <div class="db acp">
    <p class="acsub">${L('gateSub')}</p>
    <button class="btn d acw" data-do="google"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#fff" d="M44.5 20H24v8.5h11.8C34.7 33.4 30.1 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.7 1.1 7.8 2.9l6.1-6.1C34.5 5.6 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c11 0 19.5-8 19.5-20 0-1.3-.1-2.7-.5-4z"/></svg>${L('google')}</button>
    <div class="orsep"><span>${L('or')}</span></div>
    <form id="ef" class="acf" autocomplete="on">
      ${up ? `<label>${L('name')}<input name="n" autocomplete="name" required></label>` : ''}
      <label>${L('email')}<input name="e" type="email" dir="ltr" autocomplete="email" required></label>
      <label>${L('pass')}<input name="p" type="password" dir="ltr" autocomplete="${up ? 'new-password' : 'current-password'}" minlength="6" required></label>
      <button class="btn d acw" data-do="${up ? 'create' : 'in'}">${up ? L('create') : L('signin')}</button>
    </form>
    <div class="acrow">
      <button class="lnk" data-do="mode">${up ? L('signin') : L('signup')}</button>
      <button class="lnk" data-do="reset">${L('forgot')}</button>
    </div>
    <button class="btn o acw" data-do="phone">${L('phone')}</button>
    <button class="btn o acw" data-do="guest" style="margin-top:8px">${L('guest')}</button>
    <p class="acsub" style="margin:10px 0 0">${L('guestNote')}</p>
    ${S.err ? `<div class="acerr">${esc(S.err)}</div>` : ''}
  </div>`;
}

function phoneHTML() {
  return `<div class="dh"><b>${L('acc')}</b><button class="ib" data-x aria-label="${L('close')}">✕</button></div>
  <div class="db acp">
    ${S.pend ? `<p class="acsub">${L('sent').replace('{p}', esc(S.phone))}</p>
      <form id="pf" class="acf"><label>${L('code')}<input name="c" inputmode="numeric" dir="ltr" autocomplete="one-time-code" required></label>
      <button class="btn d acw" data-do="verify">${L('verify')}</button></form>
      <button class="lnk" data-do="phone">${L('change')}</button>`
      : `<p class="acsub">${L('phone')}</p>
      <form id="pf" class="acf"><label>${L('phoneNum')}<input name="t" type="tel" dir="ltr" value="+20" autocomplete="tel" required></label>
      <button class="btn d acw" data-do="send">${L('sendCode')}</button></form>`}
    <div id="rc"></div>
    ${S.err ? `<div class="acerr">${esc(S.err)}</div>` : ''}
  </div>`;
}

function stLabel(s) { return (L('st') || {})[s] || s }

/* returns: the published policy gives 14 days, counted from the order date until a delivery date is stored */
const retOk = o => {
  if (!o || o.status !== 'delivered') return false;
  const t = o.createdAt && o.createdAt.seconds ? o.createdAt.seconds * 1000 : 0;
  return !!t && (Date.now() - t) <= 14 * 864e5;
};
const retLink = o => {
  const wa = (window.STORE && window.STORE.wa) || '';
  const txt = isAr()
    ? 'أهلاً موديفا، عايز أرجّع أو أستبدل طلب رقم #' + (o.no || '') + '. اسمي ' + ((o.cust && o.cust.name) || '') + '.'
    : 'Hello MODIVA, I would like to return or exchange order #' + (o.no || '') + '. My name is ' + ((o.cust && o.cust.name) || '') + '.';
  return 'https://wa.me/' + wa + '?text=' + encodeURIComponent(txt);
};

function orderHTML(o) {
  const when = o.createdAt && o.createdAt.seconds ? new Date(o.createdAt.seconds * 1000).toLocaleDateString('en-GB') : '';
  return `<div class="ord">
    <div class="ordh"><b dir="ltr">#${o.no || 0}</b><span class="st s-${esc(o.status)}">${esc(stLabel(o.status))}</span>${stSeen(o) ? '' : `<span class="st ndot">${isAr() ? 'اتغيرت' : 'updated'}</span>`}</div>
    <div class="ordm">${when} · ${(o.items || []).reduce((a, x) => a + (x.q || 0), 0)} ${L('items')} · <b>${money(o.total || 0)}</b></div>
    <details><summary>${L('details')}</summary>
      <div class="ordl">${(o.items || []).map(x => `<div class="ordi"><span>${esc(isAr() ? x.ar : (x.en || x.ar))}${x.cn ? ' · ' + esc(x.cn) : ''}${x.s ? ' · ' + esc(x.s) : ''}</span><span>×${x.q} — ${money(x.price * x.q)}</span></div>`).join('')}
      <div class="ordi tot2"><span>${L('total')}</span><b>${money(o.total || 0)}</b></div>
      <div class="orda">${esc((o.cust && o.cust.addr) || '')}${o.cust && o.cust.city ? ' · ' + esc(o.cust.city) : ''}<br>${esc((o.cust && o.cust.phone) || '')}</div></div>
    </details>${(o.status === 'new' || o.status === 'confirmed') ? `<button class="btn o acw" data-do="cancel" data-oid="${esc(o.id)}">${L('cancelO')}</button>` : ''}${retOk(o) ? `<a class="btn o acw" target="_blank" rel="noopener" href="${retLink(o)}">${isAr() ? 'اطلب استرجاع أو استبدال' : 'Request a return or exchange'}</a>` : ''}</div>`;
}

function accountHTML() {
  const nm = (S.prof && S.prof.name) || (user && user.displayName) || '';
  const sub = (user && (user.email || user.phoneNumber)) || '';
  return `<div class="dh"><b>${L('acc')}</b><button class="ib" data-x aria-label="${L('close')}">✕</button></div>
  <div class="db acp">
    <div class="acme"><div class="av">${esc((nm || sub || '?').trim().charAt(0).toUpperCase())}</div><div><b>${esc(nm || sub || L('guest'))}</b><small dir="ltr">${esc(sub)}</small></div></div>
    ${(user && user.isAnonymous) ? `<p class="acsub">${L('guestOn')}</p><a class="btn o acw" target="_blank" rel="noopener" href="https://wa.me/${(window.STORE && window.STORE.wa) || ''}?text=${encodeURIComponent('أهلاً موديفا، طلبت من غير حساب. رقمي: ' + (((S.orders[0] || {}).cust || {}).phone || '') + ' — رقم الطلب: ' + ((S.orders[0] || {}).no || ''))}">${L('guestWa')}</a>` : ''}
    <h4 class="ach">${L('myorders')}</h4>
    ${('Notification' in window && Notification.permission !== 'granted') ? `<button class="btn o acw" data-do="notify" style="margin:0 0 12px">${isAr() ? '🔔 فعّل إشعارات الطلبات' : '🔔 Turn on order notifications'}</button>` : ''}
    ${S.orders.length ? S.orders.map(orderHTML).join('') : `<p class="acsub">${L('noorders')}</p>`}
    <button class="btn o acw" data-do="out">${L('signout')}</button>
  </div>`;
}

async function shotData(file) {
  try {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url });
      const k = Math.min(1, 900 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', .72);
    } finally { URL.revokeObjectURL(url) }
  } catch (e) { return '' }
}

window.MREV = {
  async list(pid) {
    try {
      const url = 'https://firestore.googleapis.com/v1/projects/' + CFG.projectId + '/databases/(default)/documents:runQuery?key=' + CFG.apiKey;
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'reviews' }], where: { fieldFilter: { field: { fieldPath: 'pid' }, op: 'EQUAL', value: { stringValue: String(pid) } } }, limit: 40 } }) });
      const j = await r.json();
      return (Array.isArray(j) ? j : []).filter(x => x.document).map(x => {
        const f = x.document.fields || {};
        return { name: (f.name || {}).stringValue || 'عميل', r: +((f.r || {}).integerValue || 5), t: (f.t || {}).stringValue || '', at: { seconds: (Date.parse(x.document.createTime) || 0) / 1000 } };
      }).sort((a, b) => (b.at.seconds || 0) - (a.at.seconds || 0));
    } catch (e) { return [] }
  },
  async add(pid, r, t) {
    if (!user) { const err = new Error('signin'); err.code = 'signin'; throw err }
    const { doc, setDoc, serverTimestamp } = FB.fsM;
    const nm = (S.prof && S.prof.name) || user.displayName || 'عميل';
    await setDoc(doc(DB, 'reviews', String(pid) + '_' + user.uid), { pid: String(pid), uid: user.uid, name: nm, r: +r, t: String(t), at: serverTimestamp() }, { merge: true });
  },
  me() { return user ? { uid: user.uid, name: (S.prof && S.prof.name) || user.displayName || '' } : null },
  open() { S.view = 'gate'; S.err = L('needSign'); paint() }
};

async function tryFirst() {
  if (S.firstTried || !user || user.isAnonymous) return;
  S.firstTried = true;
  try {
    const { doc, getDoc } = FB.fsM;
    const snap = await getDoc(doc(DB, 'discounts', 'FIRST'));
    if (!snap.exists()) return;
    const d = snap.data();
    if (!d.active || !d.first) return;
    const claim = await getDoc(doc(DB, 'firstClaims', user.uid));
    if (claim.exists()) return;
    const sub = window.SHOP ? window.SHOP.total() : 0;
    if (sub < (+d.min || 0) || sub < (+d.off || 0)) return;
    S.promo = { code: 'FIRST', amount: +d.off || 0, first: true };
    S.pcode = 'FIRST';
    S.pmsg = L('firstHi');
    paint();
  } catch (e) { }
}

function checkoutHTML() {
  const c = window.SHOP ? window.SHOP.lines() : [];
  const sub = window.SHOP ? window.SHOP.total() : 0;
  const ship = (FREEO() && sub >= FREEO()) ? 0 : SHIPF();
  const pr = S.prof || {};
  const cities = ['القاهرة', 'الجيزة', 'الإسكندرية', 'القليوبية', 'الدقهلية', 'الشرقية', 'المنوفية', 'الغربية', 'كفر الشيخ', 'البحيرة', 'دمياط', 'بورسعيد', 'الإسماعيلية', 'السويس', 'شمال سيناء', 'جنوب سيناء', 'الفيوم', 'بني سويف', 'المنيا', 'أسيوط', 'سوهاج', 'قنا', 'الأقصر', 'أسوان', 'البحر الأحمر', 'الوادي الجديد', 'مطروح'];
  return `<div class="dh"><b>${L('checkout')}</b><button class="ib" data-x aria-label="${L('close')}">✕</button></div>
  <div class="db acp">
    <p class="acsub">${L('coSub')}</p>
    <div class="coitems">${c.map(x => `<div class="ordi"><span>${esc(isAr() ? x.ar : (x.en || x.ar))}${x.cn ? ' · ' + esc(x.cn) : ''}${x.s ? ' · ' + esc(x.s) : ''}</span><span>×${x.q} — ${money(x.price * x.q)}</span></div>`).join('')}</div>
    <div class="cotot"><span>${L('sub')}</span><span>${money(sub)}</span></div>
    <div class="cotot"><span>${L('ship')}</span><span>${ship ? money(ship) : L('freeship')}</span></div>
    ${S.promo ? `<div class="cotot"><span>${L('disc')} (${esc(S.promo.code)})</span><span>−${money(S.promo.amount)}</span></div>` : ''}
    <div class="cotot big"><span>${L('total')}</span><b>${money(sub + ship - (S.promo ? S.promo.amount : 0))}</b></div>
    <form id="cf" class="acf">
      <label>${L('custName')}<input name="nm" value="${esc(pr.name || (user && user.displayName) || '')}" required maxlength="60"></label>
      <label>${L('custPhone')}<input name="ph" type="tel" dir="ltr" value="${esc(pr.phone || (user && user.phoneNumber) || '')}" required></label>
      <label>${L('city')}<select name="cty" required>${['', ...cities].map(x => `<option value="${esc(x)}" ${pr.city === x ? 'selected' : ''}>${esc(x || '—')}</option>`).join('')}</select></label>
      <label>${L('addr')}<textarea name="ad" rows="3" required maxlength="300">${esc(pr.addr || '')}</textarea></label>
      <label>${L('notes')}<input name="nt" maxlength="200"></label>
      <div class="promorow">
        <input name="pc" maxlength="20" dir="ltr" placeholder="${L('promoPh')}" value="${esc(S.pcode)}">
        <button type="button" class="btn s" data-do="promo">${L('promoApply')}</button>
      </div>
      ${S.pmsg ? `<div class="acsub" style="margin:2px 0 8px">${esc(S.pmsg)}</div>` : ''}
      <div class="copay"><b>${L('payHow')}</b>
        <div class="payopts">
          <label class="payopt"><input type="radio" name="pm" value="cod" checked><span>${L('payCod')}</span></label>
          <label class="payopt"><input type="radio" name="pm" value="instapay"><span>${L('payInsta')}</span></label>
          <label class="payopt"><input type="radio" name="pm" value="orange"><span>${L('payOrange')}</span></label>
        </div>
        <div class="paybox" id="paybox" hidden>
          <div class="paywho">${L('payTo')}: <b>${esc((window.STORE&&window.STORE.payName)||'كيرلس ميلاد')}</b> · <b dir="ltr">${esc((window.STORE&&window.STORE.payNum)||'01090885192')}</b></div>
          <label>${L('payRef')}<input name="pr" maxlength="40" dir="ltr" placeholder="${L('payRefPh')}"></label>
          <div class="payfile">
            <span class="payfileh">${L('payShot')}</span>
            <label class="filebtn"><input type="file" name="ps" accept="image/*" hidden><span class="filetxt">${L('payPick')}</span></label>
          </div>
          <div class="acsub" style="margin:6px 0 0">${L('payNote')}</div>
        </div>
      </div>
      <button class="btn d acw" data-do="place">${L('submit')}</button>
    </form>
    ${S.err ? `<div class="acerr">${esc(S.err)}</div>` : ''}
  </div>`;
}

function doneHTML() {
  const o = S.conf || {};
  const msg = (window.STORE && window.STORE.msgAr) || 'طلب جديد من موديفا:';
  const lines = (o.items || []).map(x => `- ${x.ar}${x.cn ? ' (' + x.cn + ')' : ''}${x.s ? ' (' + x.s + ')' : ''} x${x.q} = ${x.price * x.q}`).join('\n');
  const txt = `${msg}\n#${o.no || 0}\n${lines}\n${L('total')}: ${o.total} EGP\n${o.cust ? o.cust.name + ' — ' + o.cust.phone + '\n' + o.cust.city + ' — ' + o.cust.addr : ''}`;
  const wa = `https://wa.me/${(window.STORE && window.STORE.wa) || ''}?text=${encodeURIComponent(txt)}`;
  return `<div class="dh"><b>${L('doneT')}</b><button class="ib" data-x aria-label="${L('close')}">✕</button></div>
  <div class="db acp">
    <div class="donec"><div class="okc">✓</div><h3>${L('doneT')}</h3>
    <div class="doneno">${L('doneNo')}: <b dir="ltr">#${o.no || 0}</b></div>
    <p>${L('doneM').replace('{p}', esc((o.cust && o.cust.phone) || ''))}</p></div>
    <a class="btn o acw" href="${wa}" target="_blank" rel="noopener">${L('waSend')}</a>
    <button class="btn d acw" data-do="orders">${L('myordersB')}</button>
    <button class="lnk acw" data-x>${L('keep')}</button>
  </div>`;
}

/* ---------- wiring ---------- */
function wire() {
  const p = panel(); if (!p) return;
  p.querySelectorAll('[data-x]').forEach(b => b.onclick = close);
  p.querySelectorAll('input[name="pm"]').forEach(r => r.onchange = () => { const bx = p.querySelector('#paybox'); if (bx) bx.hidden = r.value === 'cod'; });
  const pf = p.querySelector('input[name="ps"]');
  if (pf) pf.onchange = () => { const t = p.querySelector('.filetxt'); if (t) t.textContent = pf.files && pf.files.length ? L('payPicked') + ' · ' + L('payChange') : L('payPick'); };
  p.querySelectorAll('[data-do]').forEach(b => b.onclick = ev => {
    ev.preventDefault();
    const d = b.dataset.do;
    if (d === 'mode') { S.mode = S.mode === 'up' ? 'in' : 'up'; S.err = ''; paint() }
    else if (d === 'google') googleSignIn();
    else if (d === 'in' || d === 'create') emailSubmit(d);
    else if (d === 'reset') doReset();
    else if (d === 'phone') { S.pend = null; S.view = 'phone'; S.err = ''; paint() }
    else if (d === 'guest') guestIn();
    else if (d === 'send') sendCode();
    else if (d === 'verify') verifyCode();
    else if (d === 'out') signOut();
    else if (d === 'orders') { S.view = 'account'; paint(); setTimeout(markSeen, 2500) }
    else if (d === 'notify') { try { Notification.requestPermission().then(p => { if (p === 'granted' && window.SHOP) window.SHOP.toast(isAr() ? 'الإشعارات اتفعّلت' : 'Notifications on'); paint() }) } catch (e) { } }
    else if (d === 'place') placeOrder();
    else if (d === 'promo') applyPromo();
    else if (d === 'cancel') cancelOrder(b.dataset.oid);
  });
}

function needSignIn(after) {
  S.after = after; S.view = 'gate'; S.err = L('needSign'); paint();
}

async function googleSignIn() {
  S.err = '';
  try {
    const { GoogleAuthProvider, signInWithPopup } = FB.authM;
    await signInWithPopup(A, new GoogleAuthProvider());
    afterAuth();
  } catch (e) { S.err = errText(e); paint() }
}

async function emailSubmit(kind) {
  const f = document.getElementById('ef'); if (!f) return;
  const e = f.e.value.trim(), p = f.p.value;
  S.err = '';
  try {
    if (kind === 'create') {
      const nm = (f.n && f.n.value.trim()) || '';
      const cred = await FB.authM.createUserWithEmailAndPassword(A, e, p);
      if (nm) { try { await FB.authM.updateProfile(cred.user, { displayName: nm }) } catch (_) { } }
    } else {
      await FB.authM.signInWithEmailAndPassword(A, e, p);
    }
    afterAuth();
  } catch (er) { S.err = errText(er); paint() }
}

async function doReset() {
  const f = document.getElementById('ef');
  const e = f && f.e.value.trim();
  if (!e) { S.err = L('errMailBad'); paint(); return }
  try { await FB.authM.sendPasswordResetEmail(A, e); S.err = ''; S.busy = ''; paint(); window.SHOP && window.SHOP.toast(L('reset')) }
  catch (er) { S.err = errText(er); paint() }
}

async function sendCode() {
  const f = document.getElementById('pf'); if (!f) return;
  let raw = f.t.value.replace(/[^\d+]/g, '');
  if (/^01\d{9}$/.test(raw)) raw = '+20' + raw.slice(1);
  else if (/^1\d{9}$/.test(raw)) raw = '+20' + raw;
  if (!/^\+\d{8,15}$/.test(raw)) { S.err = L('errPhone'); paint(); return }
  S.err = ''; S.busy = 'send'; paint();
  try {
    const { RecaptchaVerifier, signInWithPhoneNumber } = FB.authM;
    if (!window.__rc) window.__rc = new RecaptchaVerifier(A, 'rc', { size: 'invisible' });
    const conf = await signInWithPhoneNumber(A, raw, window.__rc);
    S.pend = conf; S.phone = raw; S.busy = ''; paint();
  } catch (er) {
    try { window.__rc && window.__rc.clear(); window.__rc = null } catch (_) { }
    S.busy = ''; S.err = errText(er); paint();
  }
}

async function verifyCode() {
  const f = document.getElementById('pf'); if (!f || !S.pend) return;
  S.err = '';
  try { await S.pend.confirm(f.c.value.trim()); S.pend = null; afterAuth() }
  catch (er) { S.err = errText(er); paint() }
}

async function guestIn() {
  try {
    S.err = ''; S.busy = 'guest'; paint();
    await FB.authM.signInAnonymously(A);
    S.busy = ''; afterAuth();
  } catch (e) {
    S.busy = ''; S.err = errText(e); paint();
  }
}

async function signOut() {
  try { await FB.authM.signOut(A); } catch (e) { }
  S.view = 'gate'; S.orders = []; S.prof = null; paint();
}

function afterAuth() {
  if (S.after === 'checkout') { S.after = ''; S.view = 'checkout' } else S.view = 'account';
  S.err = ''; paint();
}

async function applyPromo() {
  const f = document.getElementById('cf'); if (!f) return;
  const code = (f.pc.value || '').trim().toUpperCase();
  S.pcode = code; S.pmsg = '';
  if (!code) { S.promo = null; paint(); return }
  S.err = '';
  try {
    const { doc, getDoc } = FB.fsM;
    const snap = await getDoc(doc(DB, 'discounts', code));
    if (!snap.exists()) { S.promo = null; S.pmsg = L('promoBad'); paint(); return }
    const d = snap.data();
    const sub = window.SHOP ? window.SHOP.total() : 0;
    if (!d.active) { S.promo = null; S.pmsg = L('promoBad'); paint(); return }
    if (sub < (+d.min || 0) || sub < (+d.off || 0)) { S.promo = null; S.pmsg = L('promoMin'); paint(); return }
    if (d.once && S.prof && S.prof.used && S.prof.used[code]) { S.promo = null; S.pmsg = L('promoOnce'); paint(); return }
    /* a first-order code is only usable while the account's one claim slot is free, and it must take the slot at submit */
    if (d.first && user && user.isAnonymous) { S.promo = null; S.pmsg = L('promoGuest'); paint(); return }
    if (d.first) {
      const cl = await getDoc(doc(DB, 'firstClaims', user.uid));
      if (cl.exists()) { S.promo = null; S.pmsg = L('promoOnce'); paint(); return }
    }
    S.promo = { code, amount: +d.off || 0, first: !!d.first };
    S.pmsg = L('promoOK');
  } catch (e) { S.promo = null; S.pmsg = L('promoBad') }
  paint();
}

async function placeOrder() {
  const f = document.getElementById('cf'); if (!f) return;
  const nm = f.nm.value.trim(), ph = f.ph.value.trim(), cty = f.cty.value, ad = f.ad.value.trim(), nt = f.nt.value.trim();
  const pm = (f.querySelector('input[name="pm"]:checked') || {}).value || 'cod';
  const pref = f.pr ? f.pr.value.trim() : '';
  const pfile = f.ps && f.ps.files ? f.ps.files[0] : null;
  if (nm.length < 2 || ph.length < 8 || !cty || ad.length < 5) { S.err = L('errFill'); paint(); return }
  if (pm !== 'cod' && !pref && !pfile) { S.err = L('payNeed'); paint(); return }
  const lines = window.SHOP.lines();
  if (!lines.length) { S.err = L('errGen'); paint(); return }
  for (const x of lines) {
    const pp = (window.PRODUCTS || []).filter(q => String(q.id) === String(x.id))[0];
    if (!pp) continue;
    const av = window.SHOP.avail ? window.SHOP.avail(pp, x.ci, x.s) : null;
    if (av !== null && x.q > av) { S.err = L('noStock') + (isAr() ? x.ar : (x.en || x.ar)); paint(); return }
  }
  const sub = window.SHOP.total(), ship = (FREEO() && sub >= FREEO()) ? 0 : SHIPF();
  const off = S.promo ? Math.min(S.promo.amount, sub) : 0;
  S.err = ''; S.busy = 'place'; paint();
  try {
    const { doc, runTransaction, setDoc, getDoc, deleteDoc, serverTimestamp } = FB.fsM;
    const id = (crypto.randomUUID ? crypto.randomUUID() : 'o' + Date.now() + Math.random().toString(36).slice(2));
    /* first-order discount: claim the account's single create-once slot before the order exists.
       The rules only accept a first-order order whose id matches the claim, so a second one can never validate. */
    const isFirst = !!(S.promo && S.promo.first);
    if (isFirst) {
      try {
        await setDoc(doc(DB, 'firstClaims', user.uid), { orderId: id, at: serverTimestamp() });
      } catch (ce) {
        S.busy = ''; S.promo = null; S.pcode = ''; S.err = L('firstUsed'); paint(); return;
      }
    }
    const order = {
      uid: user.uid, status: 'new', createdAt: serverTimestamp(),
      items: lines.map(x => ({ id: x.id, ar: x.ar, en: x.en, ci: x.ci || 0, cn: x.cn || '', s: x.s || '', vk: (x.ci || 0) + '|' + (x.s || ''), q: x.q, price: x.price })),
      subtotal: sub, ship, total: sub + ship - off,
      cust: { name: nm, phone: ph, city: cty, addr: ad, notes: nt },
      disc: off ? { code: S.promo.code, amount: off } : null,
      pay: { method: pm, ref: pref, shot: (pm !== 'cod' && pfile) ? await shotData(pfile) : '', state: pm === 'cod' ? 'cod' : 'pending' }
    };
    /* One atomic commit: order number, stock and the order itself.
       Firestore re-runs a transaction whose reads changed underneath it, so two customers
       buying the last piece cannot both pass the stock check: the second one re-reads,
       sees the new count and is refused. Nothing is left half-done if the stock runs out. */
    let short = false;
    try {
      await runTransaction(DB, async tx => {
        short = false;
        const cref = doc(DB, 'counters', 'orders');
        const csnap = await tx.get(cref);
        const no = (csnap.exists() ? +csnap.data().n : 1000) + 1;
        const byId = {};
        lines.forEach(l => {
          const k = String(l.id);
          byId[k] = byId[k] || { q: 0, vk: {} };
          byId[k].q += l.q;
          const vk = (l.ci || 0) + '|' + (l.s || '');
          byId[k].vk[vk] = (byId[k].vk[vk] || 0) + l.q;
        });
        const ids = Object.keys(byId);
        const refs = ids.map(i => doc(DB, 'products', i));
        const snaps = [];
        for (const r of refs) snaps.push(await tx.get(r));
        snaps.forEach((sn, i) => {
          if (!sn.exists()) { short = true; return }
          const d = sn.data(), take = byId[ids[i]];
          if (d.stock == null) return;
          if ((+d.stock || 0) < take.q) { short = true; return }
          if (d.stk) Object.keys(take.vk).forEach(k => {
            if (typeof d.stk[k] === 'number' && d.stk[k] < take.vk[k]) short = true;
          });
        });
        if (short) throw new Error('short');
        order.no = no;
        tx.set(cref, { n: no });
        tx.set(doc(DB, 'orders', id), order);
        snaps.forEach((sn, i) => {
          if (!sn.exists()) return;
          const d = sn.data();
          if (d.stock == null) return;
          const take = byId[ids[i]];
          const upd = { stock: Math.max(0, (+d.stock || 0) - take.q) };
          if (d.stk) {
            const m = Object.assign({}, d.stk);
            Object.keys(take.vk).forEach(k => { if (typeof m[k] === 'number') m[k] = Math.max(0, m[k] - take.vk[k]) });
            upd.stk = m;
          }
          tx.update(refs[i], upd);
        });
      });
    } catch (oe) {
      if (isFirst) { try { await deleteDoc(doc(DB, 'firstClaims', user.uid)); } catch (_) { } }
      S.busy = ''; S.err = short ? L('noStock') : errText(oe); paint(); return;
    }
    try { await setDoc(doc(DB, 'settings', 'site'), { rev: Date.now() }, { merge: true }) } catch (e) {}
    try {
      await FB.fsM.setDoc(doc(DB, 'users', user.uid), { uid: user.uid, name: nm, phone: ph, city: cty, addr: ad, email: user.email || '', updatedAt: serverTimestamp() }, { merge: true });
    } catch (_) { }
    S.conf = Object.assign({}, order, { cust: order.cust });
    S.busy = ''; S.view = 'done';
    S.promo = null; S.pcode = ''; S.pmsg = ''; S.firstTried = false;
    if (window.SHOP) { window.SHOP.clear(); }
    await loadAll(); paint();
  } catch (er) {
    console.warn(er);
    S.busy = ''; S.err = errText(er); paint();
  }
}

async function cancelOrder(id) {
  if (!user || !id) return;
  if (!window.confirm(L('cancelQ'))) return;
  S.err = '';
  try {
    const { doc, runTransaction, serverTimestamp } = FB.fsM;
    const oref = doc(DB, 'orders', id);
    await runTransaction(DB, async tx => {
      const os = await tx.get(oref);
      if (!os.exists()) throw new Error('missing');
      const o = os.data();
      if (o.uid !== user.uid || !['new', 'confirmed'].includes(o.status)) throw new Error('locked');
      const items = o.items || [];
      const byId = {};
      items.forEach(l => {
        const k = String(l.id);
        byId[k] = byId[k] || { q: 0, vk: {} };
        byId[k].q += (l.q || 0);
        const vk = l.vk || ((l.ci || 0) + '|' + (l.s || ''));
        byId[k].vk[vk] = (byId[k].vk[vk] || 0) + (l.q || 0);
      });
      const ids = Object.keys(byId);
      const refs = ids.map(i => doc(DB, 'products', i));
      const snaps = [];
      for (const r of refs) snaps.push(await tx.get(r));
      tx.update(oref, { status: 'cancelled', updatedAt: serverTimestamp() });
      snaps.forEach((sn, i) => {
        if (!sn.exists()) return;
        const d = sn.data();
        if (d.stock == null) return;
        const back = byId[ids[i]];
        const upd = { stock: Math.min(100000, (+d.stock || 0) + back.q) };
        if (d.stk) {
          const m = Object.assign({}, d.stk);
          Object.keys(back.vk).forEach(k => { if (typeof m[k] === 'number') m[k] = m[k] + back.vk[k] });
          upd.stk = m;
        }
        tx.update(refs[i], upd);
      });
    });
    try { await FB.fsM.setDoc(doc(DB, 'settings', 'site'), { rev: Date.now() }, { merge: true }) } catch (e) {}
    await loadAll();
    if (window.SHOP && window.SHOP.toast) window.SHOP.toast(L('cancelDone'));
    paint();
  } catch (er) {
    S.err = er && er.message === 'locked' ? L('cancelNo') : L('errGen');
    paint();
  }
}

/* ---------- public ---------- */
function show(v) {
  const p = panel(); if (!p) return;
  p.classList.add('on');
  const ov = document.getElementById('ov2'); if (ov) ov.classList.add('on');
  document.documentElement.classList.add('nos');
  if (!inited) { S.busy = 'boot'; paint(); boot().then(() => { S.busy = ''; paint() }) } else paint();
}

export function open() {
  S.err = ''; S.view = user ? 'account' : 'gate'; S.mode = 'in';
  show();
  if (user) { loadAll().then(paint) }
}

export function close() {
  const p = panel(); if (!p) return;
  p.classList.remove('on');
  const ov = document.getElementById('ov2'); if (ov) ov.classList.remove('on');
  document.documentElement.classList.remove('nos');
}

export async function checkout() {
  if (!window.SHOP || !window.SHOP.lines().length) return;
  if (window.SHOP) window.SHOP.closeDrawer();
  await boot().catch(() => { });
  if (!user) { needSignIn('checkout'); show(); return }
  S.view = 'checkout'; S.err = ''; show();
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') close() });
