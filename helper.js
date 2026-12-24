/* helper.js — مساعد موديفا داخل المتجر.
   بيجاوب من بيانات المتجر نفسه بس (المنتجات، الإعدادات، طلبات العميل) — مفيش أي API مدفوع ولا مفتاح.
   لو الإجابة مش موجودة في البيانات، بيقول إنه مش عارف وبيحوّل على واتساب المتجر. */
(function () {
  'use strict';
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var CFG = window.FIREBASE_CONFIG || {};
  var RET_DAYS = 14; /* الشحن والمجاني بيتقروا من إعدادات المتجر */
  function SHIPV() { var v = +((window.STORE || {}).ship); return isFinite(v) && v >= 0 ? v : 60 }
  function FREEV() { var v = +((window.STORE || {}).freeOver); return isFinite(v) && v > 0 ? v : 0 }

  function waNum() { var s = window.STORE || {}; return String(s.wa || '201090885192').replace(/\D/g, '') }
  function waLink(t) { return 'https://wa.me/' + waNum() + '?text=' + encodeURIComponent(t || '') }
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\w\u0600-\u06FF\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function money(n) { return Number(n || 0).toLocaleString('en-US') + ' ج.م' }
  function live() {
    return (window.PRODUCTS || []).filter(function (p) { return p && p.trash !== true && p.hidden !== true && p.draft !== true });
  }
  function findP(q) {
    var nq = norm(q), best = null, bs = 0;
    live().forEach(function (p) {
      [p.ar, p.en].forEach(function (nm) {
        var nn = norm(nm); if (!nn) return;
        var sc = 0;
        if (nq.indexOf(nn) >= 0) sc = nn.length + 4;
        else nn.split(' ').forEach(function (t) { if (t.length > 2 && nq.indexOf(t) >= 0) sc += t.length });
        if (sc > bs) { bs = sc; best = p }
      });
    });
    return best;
  }
  function soleP() { var ps = live(); return ps.length === 1 ? ps[0] : null }
  function stockOf(p) {
    if (!p) return null;
    if (p.stock != null && p.stock !== '') return +p.stock || 0;
    if (p.stk) { var s = 0; Object.keys(p.stk).forEach(function (k) { s += (+p.stk[k] || 0) }); return s }
    return null;
  }
  function colName(c) { return (c && (c.a || c[1] || c.name)) || '' }
  function sizesOf(p) { return (p.sizes || []).filter(function (s) { return s }); }
  function nameOf(p) { return p.ar || p.en || 'المنتج' }

  var refused = function (q) {
    return 'معلومة زي دي مش عندي في بيانات المتجر، ومش هخمّنها. تحب تسأل صاحب المتجر على واتساب؟';
  };

  /* ---------- الإجابات ---------- */
  async function answer(q) {
    var nq = norm(q), p = findP(q) || soleP();
    if (!nq) return { text: 'اكتب سؤالك وأنا أجاوبك من بيانات المتجر.' };

    /* حالة طلب العميل */
    if (/(فين طلبي|حاله طلبي|حاله الطلب|طلباتي|رقم الطلب|رقم طلبي|طلبي|اوردر|اتشحن|تم الشحن|متابعه)/.test(nq)
        && !/(ازاي|اطلب|اشتري|شحن بكام|الشحن بكام|سعر الشحن|طرق الدفع|استرجاع|ضمان)/.test(nq)) {
      return orderAnswer(nq);
    }
    /* الاسترجاع والاستبدال */
    if (/(استرجاع|ارجاع|رجع|استبدال|ابدل|مرتجع)/.test(nq)) {
      return { text: 'عندك ' + RET_DAYS + ' يوم من يوم الاستلام تطلب استرجاع أو استبدال من «طلباتي» في حسابك، والقطعة تكون بحالتها. التفاصيل الكاملة في صفحة سياسة الاستبدال والاسترجاع.' };
    }
    /* الضمان */
    if (/ضمان|جوارنتي|ضمانه/.test(nq)) return { text: 'منتجاتنا مش بتيجي بضمان. لو في عيب في القطعة، كلّمنا على واتساب وحنا نحلّها.' };
    /* الدفع */
    if (/(دفع|فيزا|كارت|انستاباي|instapay|اورنج|orange|كاش|cod|محفظه|فودافون)/.test(nq)) {
      var _s = window.STORE || {};
      var _pn = String(_s.payNum || '01090885192').replace(/\D/g, '');
      var _nm = String(_s.payName || 'كيرلس ميلاد');
      return { text: 'الدفع عند الاستلام، أو إنستاباي أو أورنج كاش. في التحويل بتحوّل على اسم ' + _nm + ' على ' + _pn + '، وبتحط رقم العملية أو صورة التحويل، وصاحب المتجر يراجعها قبل الشحن. مفيش دفع بالفيزا على الموقع.' };
    }
    /* مدة التوصيل */
    if (/(كام يوم|مده|امتي يوصل|يوصل امتي|توصيل سريع|شحن سريع|delivery time)/.test(nq)) {
      return { text: refused(q), wa: q };
    }
    /* تكلفة الشحن */
    if (/(شحن|توصيل|شيبينج|delivery)/.test(nq) && !/(كام يوم|مده)/.test(nq)) {
      return { text: 'الشحن ' + money(SHIPV()) + ' على أي طلب' + (FREEV() ? '، ومجاني لو الطلب فوق ' + money(FREEV()) : '') + '.' };
    }
    /* أكواد الخصم */
    if (/(كود|خصم|كوبون|برومو|first)/.test(nq)) {
      return { text: 'لو ده أول طلب ليك على حساب مسجّل، كود FIRST بيديك 50 ج.م خصم على الطلبات اللي فوق 500 ج.م، وبيتستخدم مرة واحدة. الكود بيشتغل على حساب، مش على الشراء كضيف.' };
    }
    /* طريقة الطلب */
    if (/(ازاي اشتري|اشتري ازاي|اطلب ازاي|ازاي اطلب|طريقه الطلب|اعمل اوردر)/.test(nq)) {
      return { text: 'اختار القطعة، اختار المقاس واللون، ضيفها للسلة، وبعدين «إتمام الطلب». تكتب اسمك ورقمك والعنوان وتختار طريقة الدفع، وتقدر تطلب بحساب أو من غير حساب.' };
    }
    /* المقاسات */
    if (/(مقاس|مقاسات|size)/.test(nq)) {
      if (!p) return { text: 'في أنهي منتج تحب تعرف المقاسات؟ اكتب اسم القطعة.' };
      var sz = sizesOf(p), out = (p.out || []);
      if (!sz.length) return { text: nameOf(p) + ' مش متسجل له مقاسات.' };
      return { text: 'مقاسات ' + nameOf(p) + ': ' + sz.join(' ، ') + '.' + (out.length ? ' المقاسات الخلصانة: ' + out.join(' ، ') + '.' : '') };
    }
    /* الألوان */
    if (/(لون|الوان|color)/.test(nq)) {
      if (!p) return { text: 'في أنهي منتج تحب تعرف ألوانه؟ اكتب اسم القطعة.' };
      var cs = (p.colors || []).map(colName).filter(Boolean);
      if (!cs.length) return { text: nameOf(p) + ' مش متسجل له ألوان.' };
      return { text: 'ألوان ' + nameOf(p) + ': ' + cs.join(' ، ') + '.' };
    }
    /* التوفر / المخزون */
    if (/(متوفر|موجود|مخزون|فاضل|خلص|ناقص|متاح|stock)/.test(nq)) {
      if (!p) return { text: 'في أنهي منتج تحب تعرف توفره؟ اكتب اسم القطعة.' };
      var st = stockOf(p);
      if (st === null) return { text: nameOf(p) + ' متاح للطلب، والمتجر مش معلن عدد القطع.' };
      if (st <= 0) return { text: nameOf(p) + ' خلص دلوقتي. تحب نسأل المتجر امتى يرجع؟', wa: q };
      return { text: nameOf(p) + ' متاح منه ' + st + ' قطعة.' };
    }
    /* السعر */
    if (/(بكام|سعر|كام|تمن|price|cost)/.test(nq)) {
      if (!p) {
        var ps = live();
        if (!ps.length) return { text: 'مفيش منتجات معروضة دلوقتي.' };
        return { text: 'المنتجات المعروضة: ' + ps.slice(0, 6).map(function (x) { return nameOf(x) + ' ' + money(x.price) }).join(' ، ') + '.' };
      }
      var pr = money(p.price);
      var old = (+p.old > +p.price) ? ' (قبل الخصم ' + money(p.old) + ')' : '';
      return { text: nameOf(p) + ' بـ ' + pr + old + '.' };
    }
    /* المنتجات الموجودة */
    if (/(ايه عندك|عندك ايه|منتجات|كوليكشن|بتعملوا ايه|بتقدموا ايه)/.test(nq)) {
      var ls = live();
      if (!ls.length) return { text: 'مفيش منتجات معروضة دلوقتي.' };
      return { text: 'المعروض حالياً: ' + ls.slice(0, 6).map(function (x) { return nameOf(x) + ' — ' + money(x.price) }).join(' ، ') + '.' };
    }
    /* سلام */
    if (/(سلام|اهلا|هاي|هلا|ازيك|مرحبا|hello|hi)/.test(nq)) {
      return { text: 'أهلاً بيك في موديفا. اسألني عن سعر، مقاس، لون، توفر، الشحن، الدفع، أو حالة طلبك.' };
    }
    /* العميل كتب اسم منتج بس، من غير سؤال */
    if (p && (nq === norm(nameOf(p)) || nq === norm(p.ar) || nq === norm(p.en))) {
      var s2 = stockOf(p);
      return { text: nameOf(p) + ': ' + money(p.price) + ' · مقاسات: ' + (sizesOf(p).join(' ، ') || '—') + ' · ' + (s2 === null ? 'متاح للطلب' : (s2 > 0 ? 'متاح ' + s2 + ' قطعة' : 'خلص دلوقتي')) + '.' };
    }
    return { text: refused(q), wa: q };
  }

  async function orderAnswer(nq) {
    try {
      var appM = await import(SDK + 'firebase-app.js');
      var authM = await import(SDK + 'firebase-auth.js');
      var fsM = await import(SDK + 'firebase-firestore.js');
      if (!appM.getApps().length) return { text: 'سجّل دخولك من «حسابي» الأول وأنا أقولك حالة طلبك، أو ابعت رقم طلبك على واتساب.', wa: 'عايز أعرف حالة طلبي' };
      var app = appM.getApp();
      var u = authM.getAuth(app).currentUser;
      if (!u) return { text: 'سجّل دخولك من «حسابي» الأول وأنا أقولك حالة طلبك، أو ابعت رقم طلبك على واتساب.', wa: 'عايز أعرف حالة طلبي' };
      var db = fsM.getFirestore(app);
      var snap = await fsM.getDocs(fsM.query(fsM.collection(db, 'orders'), fsM.where('uid', '==', u.uid), fsM.limit(10)));
      var os = snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()) })
        .sort(function (a, b) { return ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0) });
      if (!os.length) return { text: 'مفيش طلبات على الحساب ده لحد دلوقتي.' };
      var st = { new: 'جديد ولسه بيتأكد', confirmed: 'اتأكد', packing: 'قيد التجهيز', shipped: 'تم الشحن', delivered: 'تم التسليم', cancelled: 'ملغي' };
      var o = os[0];
      var t = 'طلبك رقم #' + (o.no || '') + ' حالته: ' + (st[o.status] || o.status) + '، بإجمالي ' + money(o.total) + '.';
      if (os.length > 1) t += ' وعندك ' + (os.length - 1) + ' طلب تاني في «طلباتي».';
      return { text: t };
    } catch (e) {
      return { text: 'مقدرتش أوصل لطلباتك دلوقتي. جرّب من «طلباتي» في حسابك، أو كلّمنا على واتساب.', wa: 'عايز أعرف حالة طلبي' };
    }
  }

  /* ---------- الواجهة ---------- */
  var CSS = [
    '.mh-fab{position:fixed;left:16px;bottom:16px;z-index:9000;width:54px;height:54px;border-radius:50%;background:#C4702B;color:#FAF4EA;border:0;box-shadow:0 10px 26px rgba(32,21,15,.28);display:flex;align-items:center;justify-content:center;cursor:pointer;font:22px/1 Almarai,sans-serif}',
    '.mh-fab:active{transform:scale(.96)}',
    '.mh-pan{position:fixed;left:16px;bottom:82px;z-index:9001;width:min(360px,calc(100vw - 24px));max-height:min(74vh,560px);background:#FAF4EA;border:1px solid #e8dcc9;border-radius:18px;box-shadow:0 20px 50px rgba(32,21,15,.3);display:none;flex-direction:column;overflow:hidden;font-family:Almarai,"IBM Plex Sans Arabic",system-ui,sans-serif;color:#20150F;direction:rtl;text-align:right}',
    '.mh-pan.on{display:flex}',
    '.mh-h{display:flex;align-items:center;justify-content:space-between;padding:11px 14px;background:#20150F;color:#FAF4EA;font-size:14px}',
    '.mh-h b{font-weight:700}',
    '.mh-x{background:0;border:0;color:#FAF4EA;font-size:16px;cursor:pointer;padding:4px 6px}',
    '.mh-b{padding:12px;overflow:auto;flex:1;display:flex;flex-direction:column;gap:8px}',
    '.mh-m{max-width:88%;padding:9px 12px;border-radius:14px;font-size:13.5px;line-height:1.75;white-space:pre-line}',
    '.mh-m.b{background:#fff;border:1px solid #ecdfcc;align-self:flex-start;border-start-start-radius:5px}',
    '.mh-m.u{background:#C4702B;color:#fff;align-self:flex-end;border-start-end-radius:5px}',
    '.mh-wa{display:inline-flex;align-items:center;gap:6px;margin-top:7px;background:#25D366;color:#0b2d16;font-weight:700;font-size:12.5px;padding:7px 11px;border-radius:10px;text-decoration:none}',
    '.mh-c{display:flex;gap:6px;padding:0 12px 8px;flex-wrap:wrap}',
    '.mh-c button{background:#fff;border:1px solid #e3d4bf;color:#20150F;border-radius:999px;padding:5px 10px;font:12.5px Almarai,sans-serif;cursor:pointer}',
    '.mh-f{display:flex;gap:6px;padding:9px;border-top:1px solid #ecdfcc;background:#fff}',
    '.mh-f input{flex:1;border:1px solid #e3d4bf;border-radius:10px;padding:9px 11px;font:13.5px Almarai,sans-serif;background:#FAF4EA;color:#20150F}',
    '.mh-f button{background:#20150F;color:#FAF4EA;border:0;border-radius:10px;padding:0 14px;font:13px Almarai,sans-serif;cursor:pointer}',
    '@media(max-width:520px){.mh-pan{left:8px;right:8px;width:auto;bottom:78px;max-height:78vh}.mh-fab{left:12px;bottom:12px}}'
  ].join('\n');

  var el = {};
  function build() {
    if (el.pan) return;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var fab = document.createElement('button');
    fab.className = 'mh-fab'; fab.type = 'button'; fab.setAttribute('aria-label', 'مساعد موديفا');
    fab.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L4 20l1.2-4.2A8.5 8.5 0 1 1 21 11.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="8.6" cy="11.6" r="1" fill="currentColor"/><circle cx="12" cy="11.6" r="1" fill="currentColor"/><circle cx="15.4" cy="11.6" r="1" fill="currentColor"/></svg>';
    var pan = document.createElement('div');
    pan.className = 'mh-pan'; pan.setAttribute('role', 'dialog'); pan.setAttribute('aria-label', 'مساعد موديفا');
    pan.innerHTML = '<div class="mh-h"><b>مساعد موديفا</b><button class="mh-x" type="button" aria-label="إغلاق">✕</button></div>' +
      '<div class="mh-b"></div>' +
      '<div class="mh-c"><button type="button" data-q="الشحن بكام؟">الشحن</button><button type="button" data-q="طرق الدفع إيه؟">الدفع</button><button type="button" data-q="فين طلبي؟">طلبي</button><button type="button" data-q="سياسة الاسترجاع؟">الاسترجاع</button></div>' +
      '<form class="mh-f"><input type="text" placeholder="اكتب سؤالك…" aria-label="سؤالك"><button type="submit">إرسال</button></form>';
    document.body.appendChild(fab); document.body.appendChild(pan);
    el.fab = fab; el.pan = pan; el.body = pan.querySelector('.mh-b'); el.form = pan.querySelector('form'); el.input = pan.querySelector('input');
    fab.onclick = function () { pan.classList.toggle('on'); if (pan.classList.contains('on')) { if (!el.body.children.length) say('أهلاً بيك في موديفا. اسألني عن سعر، مقاس، لون، توفر، الشحن، الدفع، أو حالة طلبك.'); el.input.focus() } };
    pan.querySelector('.mh-x').onclick = function () { pan.classList.remove('on') };
    pan.querySelectorAll('.mh-c button').forEach(function (b) { b.onclick = function () { send(b.dataset.q) } });
    el.form.onsubmit = function (ev) { ev.preventDefault(); var v = el.input.value.trim(); if (v) { el.input.value = ''; send(v) } };
  }
  function say(text, wa) {
    var d = document.createElement('div'); d.className = 'mh-m b';
    d.textContent = text;
    if (wa) { var a = document.createElement('a'); a.className = 'mh-wa'; a.href = waLink(wa); a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'اسأل المتجر على واتساب'; d.appendChild(document.createElement('br')); d.appendChild(a) }
    el.body.appendChild(d); el.body.scrollTop = el.body.scrollHeight;
  }
  function mine(text) { var d = document.createElement('div'); d.className = 'mh-m u'; d.textContent = text; el.body.appendChild(d); el.body.scrollTop = el.body.scrollHeight }
  async function send(q) {
    build(); el.pan.classList.add('on');
    mine(q);
    var r;
    try { r = await answer(q) } catch (e) { r = { text: refused(q), wa: q } }
    say(r.text, r.wa);
    return r;
  }
  window.MHELP = {
    ask: function (q) { return answer(q) },
    send: send,
    open: function () { build(); el.pan.classList.add('on'); if (!el.body.children.length) say('أهلاً بيك في موديفا. اسألني عن سعر، مقاس، لون، توفر، الشحن، الدفع، أو حالة طلبك.'); },
    test: async function (list) {
      var out = [];
      for (var i = 0; i < list.length; i++) { var r = await answer(list[i]); out.push({ q: list[i], a: r.text, wa: r.wa ? waLink(r.wa) : null }) }
      window.MHELP.results = out; return out;
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
