/* MODIVA theme engine.
   Applies the active theme (colours + background + seasonal layer) from settings/site.themes.
   Nothing here runs unless the owner activates a theme in the admin, so the store is unchanged by default. */
(function(){
var CFG=window.FIREBASE_CONFIG||{};
var BASE='https://firestore.googleapis.com/v1/projects/'+CFG.projectId+'/databases/(default)/documents';
var KEY=CFG.apiKey||'';
var STYLE_ID='modiva-theme-css', LAYER_ID='season', IMG_CACHE={};
var applied='';

function params(){var o={};var s=location.search.replace(/^\?/,'');if(!s)return o;s.split('&').forEach(function(p){if(!p)return;var i=p.indexOf('=');o[decodeURIComponent(p.slice(0,i))]=decodeURIComponent(p.slice(i+1)||'')});return o}
function hex2rgb(c){c=String(c||'#000').replace('#','');if(c.length===3)c=c[0]+c[0]+c[1]+c[1]+c[2]+c[2];return [parseInt(c.slice(0,2),16),parseInt(c.slice(2,4),16),parseInt(c.slice(4,6),16)]}
function rgba(c,a){var r=hex2rgb(c);return 'rgba('+r[0]+','+r[1]+','+r[2]+','+a+')'}
function byId(id){var L=window.MODIVA_THEMES||[];for(var i=0;i<L.length;i++)if(L[i].id===id)return L[i];return null}

function themeCss(t){
  var v=t.vars||{},vars=[];
  for(var k in v){if(k==='blend'||k==='headerbg')continue;vars.push('--'+k+':'+v[k])}
  var vs=vars.join(';');
  var d=(t.dark&&t.dark.vars)||null,ds='';
  if(d){var dv=[];for(var k2 in d){if(k2==='blend'||k2==='headerbg')continue;dv.push('--'+k2+':'+d[k2])}ds=dv.join(';')}
  var dkBlock=ds?('html.dk{'+ds+'}\n'):('html.dk{'+vs+'}\n');
  return ':root{'+vs+'}\n'+dkBlock
  +'body,body.en{font-family:"'+t.body+'","IBM Plex Sans Arabic",sans-serif}\n'
  +'.logo,.serif,.hc h1,.sh h2,.band h2,.mi h3,.drop h3,.sub h3,body:not(.en) .hc h1,body:not(.en) .sh h2,body:not(.en) .band h2,body:not(.en) .mi h3,body:not(.en) .drop h3,body:not(.en) .sub h3{font-family:"'+t.head+'","IBM Plex Sans Arabic",serif}\n'
  +'header{background:'+v.headerbg+'}\n'
  +'.add{background:var(--ink);color:var(--'+(t.addc||'cream')+')}\n'
  +(d?('html.dk header{background:'+d.headerbg+'}\nhtml.dk .pp b{color:var(--caramel-d)}\nhtml.dk .bd{background:var(--card);color:var(--ink)}\nhtml.dk .soonb,html.dk .acme .av{color:#141110}\nhtml.dk .add,html.dk .cnt,html.dk #ct .cnt,html.dk .nr .cnt,html.dk .bd[data-tag=\"best\"],html.dk .btn.l:hover,html.dk .btn.d:hover,html.dk .btn.o:hover{color:var(--bg)}\nhtml.dk footer{background:var(--card)}\n'):'')
  +'.pi,.cat,.mg{background:'+v.photo+'}\n'
  +'.pi img,.mg img{mix-blend-mode:'+v.blend+'}\n'
  +'.pi{border-radius:'+t.radius+'px}\n.cat{border-radius:'+t.radius+'px}\n'
  +'.btn,.wa{border-radius:'+t.btnRadius+'px}\n'
  +'.chip,.srch,.sel,.q,.cnt{border-radius:'+Math.min(t.btnRadius,999)+'px}\n'
  +'.logo{white-space:nowrap}\n'
  +(t.extra||'')+'\n'+(t.deco||'')+'\n';
}

/* ---------- seasonal layers (one module per season; all respect dens/op/spd) ---------- */
var SEASON_BASE='#season{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:35;contain:strict}\n'
+'#season svg{display:block}\n'
+'#season .se-dot{position:absolute;border-radius:50%;will-change:transform,opacity}\n';

function rng(seed){var s=seed;return function(){s=(s*1664525+1013904223)%4294967296;return s/4294967296}}
function layer(){
  var old=document.getElementById(LAYER_ID);if(old)old.remove();
  var l=document.createElement('div');l.id=LAYER_ID;l.setAttribute('aria-hidden','true');
  document.body.appendChild(l);return l;
}
function el(cls,parent,html){var d=document.createElement('div');if(cls)d.className=cls;if(html)d.innerHTML=html;(parent||document.body).appendChild(d);return d}

/* Ramadan: crescent + hanging lanterns + stars on the night palette */
var CRESCENT='<svg viewBox="0 0 48 48" width="54" height="54"><defs><mask id="mvcres"><rect width="48" height="48" fill="#fff"/><circle cx="31" cy="17" r="13.5" fill="#000"/></mask></defs><circle cx="22" cy="24" r="17" fill="#D9AC2E" mask="url(#mvcres)"/></svg>';
var SPARK='<svg viewBox="0 0 24 24" width="9" height="9"><path d="M12 0l2.3 9.7L24 12l-9.7 2.3L12 24l-2.3-9.7L0 12l9.7-2.3z" fill="#F7E8C0"/></svg>';
function fanoosSVG(w,body,edge,light){
  return '<svg viewBox="0 0 30 48" width="'+w+'" height="'+Math.round(w*1.6)+'">'
  +'<rect x="14.2" y="0" width="1.6" height="9" fill="'+edge+'"/>'
  +'<path d="M8 9h14l-2.2 3.4H10.2z" fill="'+edge+'"/>'
  +'<path d="M9.4 12.4h11.2l3 17.6-8.6 8-8.6-8z" fill="'+body+'"/>'
  +'<path d="M9.4 12.4h11.2l3 17.6-8.6 8-8.6-8z" fill="none" stroke="'+edge+'" stroke-width="1.1"/>'
  +'<circle cx="15" cy="25" r="5.2" fill="'+light+'" opacity=".9"/>'
  +'<path d="M12.6 39.4h4.8L15 42.6z" fill="'+edge+'"/>'
  +'</svg>';
}

var SEASONS={};
/* Christmas: snow falling + baubles swinging from the top */
SEASONS.xmas={
  css:function(t,c){
    return '#season .se-snow{position:absolute;top:-8vh;will-change:transform;opacity:'+(0.9*c.op).toFixed(2)+';animation-name:seas-snowfall;animation-timing-function:linear;animation-iteration-count:infinite}\n'
    +'#season .se-snow span{display:block;animation-name:seas-snowsway;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate;will-change:transform}\n'
    +'#season .se-ball{position:absolute;top:0;transform-origin:50% 0;animation-name:seas-swing;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate;will-change:transform}\n'
    +'@keyframes seas-snowfall{0%{transform:translate3d(0,-12vh,0)}100%{transform:translate3d(0,112vh,0)}}\n'
    +'@keyframes seas-snowsway{0%{transform:translate3d(-9px,0,0)}100%{transform:translate3d(9px,0,0)}}\n'
    +'@keyframes seas-swing{0%{transform:rotate(-7deg)}100%{transform:rotate(7deg)}}\n'
    +'@media (prefers-reduced-motion:reduce){#season .se-snow,#season .se-snow span,#season .se-ball{animation:none!important}#season .se-snow{top:auto;bottom:0}}\n';
  },
  build:function(t,c){
    if(!c.dens){layer();return}
    var L=layer(),r=rng(20261225),spd=c.spd||1;
    var flake='<svg viewBox="0 0 24 24" width="100%" height="100%"><g stroke="#EAF2F8" stroke-width="1.7" stroke-linecap="round"><path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10"/></g></svg>';
    var n=Math.round(20*Math.min(2,c.dens));
    for(var i=0;i<n;i++){
      var s=6+Math.round(r()*8),d=el('se-snow',L);
      d.style.left=(r()*100).toFixed(2)+'%';d.style.width=s+'px';d.style.height=s+'px';
      d.style.animationDuration=((10+r()*8)/spd).toFixed(1)+'s';
      d.style.animationDelay=(-r()*(18/spd)).toFixed(1)+'s';
      var sp=document.createElement('span');sp.style.animationDuration=((3+r()*2)/spd).toFixed(1)+'s';sp.innerHTML=flake;d.appendChild(sp);
    }
    var ball='<svg viewBox="0 0 30 62" width="30" height="62"><rect x="14.4" y="0" width="1.2" height="15" fill="#8A6E1B"/><circle cx="15" cy="33" r="13" fill="#B3261E"/><circle cx="15" cy="33" r="13" fill="none" stroke="#8A6E1B" stroke-width="1"/><rect x="11" y="16" width="8" height="5" rx="2" fill="#C9A227"/><circle cx="11" cy="29" r="3" fill="#FFFFFF" opacity=".55"/></svg>';
    var nb=Math.max(3,Math.round(5*Math.min(2,c.dens)));
    for(var j=0;j<nb;j++){
      var b=el('se-ball',L);
      b.style.left=(7+j*(86/nb)+(r()*6-3)).toFixed(2)+'%';
      b.style.animationDuration=((3+r()*2)/spd).toFixed(1)+'s';
      b.style.animationDelay=(-r()*3).toFixed(1)+'s';
      b.style.opacity=(0.95*c.op).toFixed(2);
      b.innerHTML=ball;
    }
  }
};

/* New Year: firework bursts + falling confetti */
SEASONS.fireworks={
  css:function(t,c){
    return '#season .se-fw{position:absolute;width:0;height:0}\n'
    +'#season .se-fw i{position:absolute;left:0;top:0;width:5px;height:5px;border-radius:50%;animation-name:seas-pop;animation-timing-function:ease-out;animation-iteration-count:infinite}\n'
    +'#season .se-conf{position:absolute;top:-8vh;will-change:transform;animation-name:seas-conffall;animation-timing-function:linear;animation-iteration-count:infinite}\n'
    +'@keyframes seas-pop{0%{transform:translate3d(0,0,0) scale(.2);opacity:0}10%{opacity:'+(0.95*c.op).toFixed(2)+'}65%{transform:translate3d(var(--dx),var(--dy),0) scale(1);opacity:.9}100%{transform:translate3d(var(--dx),var(--dy),0) scale(.5);opacity:0}}\n'
    +'@keyframes seas-conffall{0%{transform:translate3d(0,-10vh,0) rotate(0deg)}100%{transform:translate3d(24px,110vh,0) rotate(520deg)}}\n'
    +'@media (prefers-reduced-motion:reduce){#season .se-fw i,#season .se-conf{animation:none!important}#season .se-fw i{opacity:'+(0.8*c.op).toFixed(2)+'}}\n';
  },
  build:function(t,c){
    if(!c.dens){layer();return}
    var L=layer(),r=rng(20261231),spd=c.spd||1;
    var COLORS=['#F2C94C','#EB5757','#56CCF2','#BB6BD9','#F2994A','#27AE60'];
    var bursts=Math.max(2,Math.round(4*Math.min(2,c.dens)));
    for(var b=0;b<bursts;b++){
      var g=el('se-fw',L);
      g.style.left=(12+r()*76).toFixed(2)+'%';g.style.top=(8+r()*46).toFixed(2)+'%';
      var dur=((2.4+r()*1.4)/spd).toFixed(1)+'s',delay=(-r()*(4/spd)).toFixed(1)+'s';
      for(var i=0;i<9;i++){
        var a=(i/9)*Math.PI*2,rad=34+Math.round(r()*22),p=document.createElement('i');
        p.style.setProperty('--dx',Math.round(Math.cos(a)*rad)+'px');
        p.style.setProperty('--dy',Math.round(Math.sin(a)*rad)+'px');
        p.style.background=COLORS[(b+i)%COLORS.length];
        p.style.animationDuration=dur;p.style.animationDelay=delay;
        g.appendChild(p);
      }
    }
    var nc=Math.round(16*Math.min(2,c.dens));
    for(var k=0;k<nc;k++){
      var d=el('se-conf',L);
      d.style.left=(r()*100).toFixed(2)+'%';
      d.style.width='5px';d.style.height=(8+Math.round(r()*6))+'px';
      d.style.background=COLORS[k%COLORS.length];
      d.style.opacity=(0.9*c.op).toFixed(2);
      d.style.animationDuration=((7+r()*6)/spd).toFixed(1)+'s';
      d.style.animationDelay=(-r()*(10/spd)).toFixed(1)+'s';
    }
  }
};

/* Winter: soft snowfall + cold haze */
SEASONS.snow={
  css:function(t,c){
    var haze=Math.min(0.5,0.3*c.dens*c.op);
    return '#season .se-snow{position:absolute;top:-8vh;will-change:transform;opacity:'+(0.9*c.op).toFixed(2)+';animation-name:seas-snowfall;animation-timing-function:linear;animation-iteration-count:infinite}\n'
    +'#season .se-snow span{display:block;animation-name:seas-snowsway;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate;will-change:transform}\n'
    +'#season .se-cold{position:absolute;left:-10vw;top:-14vh;width:80vw;height:80vw;border-radius:50%;background:radial-gradient(circle at 50% 50%,'+rgba('#DCEBF7',haze)+' 0%,'+rgba('#CFE3F5',(haze*0.5).toFixed(3))+' 42%,rgba(207,227,245,0) 72%);filter:blur(5px)}\n'
    +'@keyframes seas-snowfall{0%{transform:translate3d(0,-12vh,0)}100%{transform:translate3d(0,112vh,0)}}\n'
    +'@keyframes seas-snowsway{0%{transform:translate3d(-12px,0,0)}100%{transform:translate3d(12px,0,0)}}\n'
    +'@media (prefers-reduced-motion:reduce){#season .se-snow,#season .se-snow span{animation:none!important}#season .se-snow{top:auto;bottom:0}#season .se-cold{filter:none}}\n';
  },
  build:function(t,c){
    if(!c.dens){layer();return}
    var L=layer(),r=rng(20261221),spd=c.spd||1;
    var haze=Math.min(0.5,0.3*c.dens*c.op),cold=el('se-cold',L);
    cold.style.background='radial-gradient(circle at 50% 50%,'+rgba('#DCEBF7',haze)+' 0%,'+rgba('#CFE3F5',(haze*0.5).toFixed(3))+' 42%,rgba(207,227,245,0) 72%)';
    var flake='<svg viewBox="0 0 24 24" width="100%" height="100%"><g stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/></g></svg>';
    var n=Math.round(26*Math.min(2,c.dens));
    for(var i=0;i<n;i++){
      var s=4+Math.round(r()*7),d=el('se-snow',L);
      d.style.left=(r()*100).toFixed(2)+'%';d.style.width=s+'px';d.style.height=s+'px';
      d.style.animationDuration=((11+r()*9)/spd).toFixed(1)+'s';
      d.style.animationDelay=(-r()*(20/spd)).toFixed(1)+'s';
      var sp=document.createElement('span');sp.style.animationDuration=((3.5+r()*2.5)/spd).toFixed(1)+'s';sp.innerHTML=flake;d.appendChild(sp);
    }
  }
};

/* Spring: petals drifting + a few butterflies */
SEASONS.petals={
  css:function(t,c){
    return '#season .se-petal{position:absolute;top:-8vh;will-change:transform;opacity:'+(0.92*c.op).toFixed(2)+';animation-name:seas-pfall;animation-timing-function:linear;animation-iteration-count:infinite}\n'
    +'#season .se-petal span{display:block;animation-name:seas-pflutter;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate;will-change:transform}\n'
    +'#season .se-fly{position:absolute;will-change:transform;animation-name:seas-flypath;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}\n'
    +'#season .se-fly svg{animation-name:seas-flap;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate;transform-origin:50% 50%}\n'
    +'@keyframes seas-pfall{0%{transform:translate3d(0,-10vh,0) rotate(0deg)}100%{transform:translate3d(40px,110vh,0) rotate(300deg)}}\n'
    +'@keyframes seas-pflutter{0%{transform:translate3d(-10px,0,0) rotate(-14deg)}100%{transform:translate3d(10px,0,0) rotate(14deg)}}\n'
    +'@keyframes seas-flypath{0%{transform:translate3d(0,0,0)}100%{transform:translate3d(70px,-40px,0)}}\n'
    +'@keyframes seas-flap{0%{transform:scaleX(.55)}100%{transform:scaleX(1)}}\n'
    +'@media (prefers-reduced-motion:reduce){#season .se-petal,#season .se-petal span,#season .se-fly,#season .se-fly svg{animation:none!important}#season .se-petal{top:auto;bottom:0}}\n';
  },
  build:function(t,c){
    if(!c.dens){layer();return}
    var L=layer(),r=rng(20260321),spd=c.spd||1;
    var petal='<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 2c4.6 3 7 6.6 7 10.4A7 7 0 015 12.4C5 8.6 7.4 5 12 2z" fill="#F3B6C8"/></svg>';
    var petal2='<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 3c3.4 2.6 5.4 5.6 5.4 8.6 0 3.4-2.4 6.4-5.4 9-3-2.6-5.4-5.6-5.4-9C6.6 8.6 8.6 5.6 12 3z" fill="#E58FA8"/></svg>';
    var n=Math.round(22*Math.min(2,c.dens));
    for(var i=0;i<n;i++){
      var s=10+Math.round(r()*10),d=el('se-petal',L);
      d.style.left=(r()*100).toFixed(2)+'%';d.style.width=s+'px';d.style.height=s+'px';
      d.style.animationDuration=((12+r()*8)/spd).toFixed(1)+'s';
      d.style.animationDelay=(-r()*(18/spd)).toFixed(1)+'s';
      var sp=document.createElement('span');sp.style.animationDuration=((3+r()*2.5)/spd).toFixed(1)+'s';
      sp.innerHTML=(i%2?petal:petal2);d.appendChild(sp);
    }
    var fly='<svg viewBox="0 0 32 24" width="26" height="20"><path d="M16 12C12 4 4 2 2 6s2 12 8 12c3 0 5-2 6-6z" fill="#C77DFF"/><path d="M16 12c4-8 12-10 14-6s-2 12-8 12c-3 0-5-2-6-6z" fill="#B565E8"/><rect x="15.2" y="6" width="1.6" height="12" rx=".8" fill="#5B2A6E"/></svg>';
    var nf=Math.max(2,Math.round(3*Math.min(2,c.dens)));
    for(var j=0;j<nf;j++){
      var f=el('se-fly',L);
      f.style.left=(10+r()*70).toFixed(2)+'%';f.style.top=(25+r()*55).toFixed(2)+'%';
      f.style.opacity=(0.85*c.op).toFixed(2);
      f.style.animationDuration=((6+r()*4)/spd).toFixed(1)+'s';
      f.style.animationDelay=(-r()*4).toFixed(1)+'s';
      f.innerHTML=fly;
      var sv=f.querySelector('svg');if(sv){sv.style.animationDuration=((0.5+r()*0.4)/spd).toFixed(2)+'s'}
    }
  }
};

/* Summer: sun in the corner with rotating rays + warm halos */
SEASONS.sun={
  css:function(t,c){
    var halo=Math.min(0.45,0.28*c.dens*c.op);
    return '#season .se-sun{position:absolute;top:-60px;left:-60px;width:200px;height:200px;animation-name:seas-spin;animation-timing-function:linear;animation-iteration-count:infinite;will-change:transform}\n'
    +'#season .se-halo{position:absolute;border-radius:50%;animation-name:seas-breathe;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}\n'
    +'@keyframes seas-spin{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}\n'
    +'@keyframes seas-breathe{0%{transform:scale(.9);opacity:.55}100%{transform:scale(1.08);opacity:1}}\n'
    +'@media (prefers-reduced-motion:reduce){#season .se-sun,#season .se-halo{animation:none!important}}\n';
  },
  build:function(t,c){
    if(!c.dens){layer();return}
    var L=layer(),spd=c.spd||1;
    var halo=Math.min(0.45,0.28*c.dens*c.op);
    var h1=el('se-halo',L);
    h1.style.cssText='left:-90px;top:-90px;width:340px;height:340px;background:radial-gradient(circle at 50% 50%,'+rgba('#FFD9A0',halo)+' 0%,rgba(255,214,150,0) 70%)';
    h1.style.animationDuration=((6/spd)).toFixed(1)+'s';
    var h2=el('se-halo',L);
    h2.style.cssText='right:-120px;bottom:-120px;width:420px;height:420px;background:radial-gradient(circle at 50% 50%,'+rgba('#FFC98A',(halo*0.8).toFixed(3))+' 0%,rgba(255,201,138,0) 70%)';
    h2.style.animationDuration=((8/spd)).toFixed(1)+'s';
    var rays='<svg viewBox="0 0 200 200" width="200" height="200"><g stroke="#FFC65C" stroke-width="3" stroke-linecap="round" opacity="'+((0.55*c.op).toFixed(2))+'">';
    for(var i=0;i<12;i++){
      var a=i*Math.PI/6,x1=100+Math.cos(a)*52,y1=100+Math.sin(a)*52,x2=100+Math.cos(a)*88,y2=100+Math.sin(a)*88;
      rays+='<line x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'"/>';
    }
    rays+='</g><circle cx="100" cy="100" r="46" fill="#FFD37A" opacity="'+((0.85*c.op).toFixed(2))+'"/></svg>';
    var s=el('se-sun',L);s.innerHTML=rays;
    s.style.animationDuration=((36/spd)).toFixed(1)+'s';
    s.style.opacity=(0.95*c.op).toFixed(2);
  }
};

/* Valentine: hearts floating up */
SEASONS.hearts={
  css:function(t,c){
    return '#season .se-heart{position:absolute;bottom:-12vh;will-change:transform;opacity:'+(0.92*c.op).toFixed(2)+';animation-name:seas-rise;animation-timing-function:linear;animation-iteration-count:infinite}\n'
    +'#season .se-heart span{display:block;animation-name:seas-heartsway;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate;will-change:transform}\n'
    +'@keyframes seas-rise{0%{transform:translate3d(0,10vh,0) rotate(0deg)}100%{transform:translate3d(20px,-118vh,0) rotate(24deg)}}\n'
    +'@keyframes seas-heartsway{0%{transform:translate3d(-12px,0,0) rotate(-10deg)}100%{transform:translate3d(12px,0,0) rotate(10deg)}}\n'
    +'@media (prefers-reduced-motion:reduce){#season .se-heart,#season .se-heart span{animation:none!important}#season .se-heart{bottom:auto;top:auto}}\n';
  },
  build:function(t,c){
    if(!c.dens){layer();return}
    var L=layer(),r=rng(20260214),spd=c.spd||1;
    var H=['#E75480','#D9366B','#F08CA8'];
    var n=Math.round(20*Math.min(2,c.dens));
    for(var i=0;i<n;i++){
      var s=12+Math.round(r()*16),d=el('se-heart',L);
      d.style.left=(r()*100).toFixed(2)+'%';d.style.width=s+'px';d.style.height=s+'px';
      d.style.animationDuration=((11+r()*8)/spd).toFixed(1)+'s';
      d.style.animationDelay=(-r()*(18/spd)).toFixed(1)+'s';
      var sp=document.createElement('span');sp.style.animationDuration=((3+r()*2)/spd).toFixed(1)+'s';
      sp.innerHTML='<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 21s-8-4.7-8-10.2A4.8 4.8 0 0112 7a4.8 4.8 0 018 3.8C20 16.3 12 21 12 21z" fill="'+H[i%H.length]+'"/></svg>';
      d.appendChild(sp);
    }
  }
};

/* Mother's Day: rose petals falling + small roses */
SEASONS.roses={
  css:function(t,c){
    return '#season .se-petal{position:absolute;top:-8vh;will-change:transform;opacity:'+(0.92*c.op).toFixed(2)+';animation-name:seas-rosefall;animation-timing-function:linear;animation-iteration-count:infinite}\n'
    +'#season .se-petal span{display:block;animation-name:seas-rosesway;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate;will-change:transform}\n'
    +'#season .se-rose{position:absolute;animation-name:seas-rosedrift;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate;will-change:transform}\n'
    +'@keyframes seas-rosefall{0%{transform:translate3d(0,-10vh,0) rotate(0deg)}100%{transform:translate3d(-30px,110vh,0) rotate(280deg)}}\n'
    +'@keyframes seas-rosesway{0%{transform:translate3d(-9px,0,0) rotate(-12deg)}100%{transform:translate3d(9px,0,0) rotate(12deg)}}\n'
    +'@keyframes seas-rosedrift{0%{transform:translate3d(0,0,0) rotate(-6deg)}100%{transform:translate3d(14px,-12px,0) rotate(6deg)}}\n'
    +'@media (prefers-reduced-motion:reduce){#season .se-petal,#season .se-petal span,#season .se-rose{animation:none!important}#season .se-petal{top:auto;bottom:0}}\n';
  },
  build:function(t,c){
    if(!c.dens){layer();return}
    var L=layer(),r=rng(20260321),spd=c.spd||1;
    var petal='<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 3c3.6 2.2 6 5 6 8.2 0 3.6-2.7 6.4-6 9.8-3.3-3.4-6-6.2-6-9.8C6 8 8.4 5.2 12 3z" fill="#C94064"/></svg>';
    var n=Math.round(18*Math.min(2,c.dens));
    for(var i=0;i<n;i++){
      var s=10+Math.round(r()*9),d=el('se-petal',L);
      d.style.left=(r()*100).toFixed(2)+'%';d.style.width=s+'px';d.style.height=s+'px';
      d.style.animationDuration=((13+r()*8)/spd).toFixed(1)+'s';
      d.style.animationDelay=(-r()*(20/spd)).toFixed(1)+'s';
      var sp=document.createElement('span');sp.style.animationDuration=((3+r()*2)/spd).toFixed(1)+'s';sp.innerHTML=petal;d.appendChild(sp);
    }
    var rose='<svg viewBox="0 0 32 32" width="100%" height="100%"><circle cx="16" cy="16" r="13" fill="#D95C7E"/><path d="M16 6c5 0 9 4 9 10s-4 10-9 10-9-4-9-10 4-10 9-10z" fill="none" stroke="#B34060" stroke-width="1.4"/><path d="M16 11c2.6 0 4.6 2.2 4.6 5s-2 5-4.6 5-4.6-2.2-4.6-5 2-5 4.6-5z" fill="none" stroke="#B34060" stroke-width="1.2"/><circle cx="16" cy="16" r="1.6" fill="#8E2C49"/></svg>';
    var nr=Math.max(2,Math.round(4*Math.min(2,c.dens)));
    for(var j=0;j<nr;j++){
      var e=el('se-rose',L);
      e.style.left=(8+r()*80).toFixed(2)+'%';e.style.top=(20+r()*60).toFixed(2)+'%';
      e.style.width='26px';e.style.height='26px';e.style.opacity=(0.9*c.op).toFixed(2);
      e.style.animationDuration=((5+r()*4)/spd).toFixed(1)+'s';e.style.animationDelay=(-r()*4).toFixed(1)+'s';
      e.innerHTML=rose;
    }
  }
};

/* Back to school: paper planes gliding + pencils falling */
SEASONS.school={
  css:function(t,c){
    return '#season .se-plane{position:absolute;will-change:transform;opacity:'+(0.9*c.op).toFixed(2)+';animation-name:seas-glide;animation-timing-function:ease-in-out;animation-iteration-count:infinite}\n'
    +'#season .se-pencil{position:absolute;top:-8vh;will-change:transform;opacity:'+(0.9*c.op).toFixed(2)+';animation-name:seas-pencilfall;animation-timing-function:linear;animation-iteration-count:infinite}\n'
    +'@keyframes seas-glide{0%{transform:translate3d(-18vw,0,0) rotate(-6deg)}50%{transform:translate3d(50vw,-26px,0) rotate(4deg)}100%{transform:translate3d(118vw,6px,0) rotate(-3deg)}}\n'
    +'@keyframes seas-pencilfall{0%{transform:translate3d(0,-10vh,0) rotate(0deg)}100%{transform:translate3d(16px,110vh,0) rotate(200deg)}}\n'
    +'@media (prefers-reduced-motion:reduce){#season .se-plane,#season .se-pencil{animation:none!important}#season .se-pencil{top:auto;bottom:0}}\n';
  },
  build:function(t,c){
    if(!c.dens){layer();return}
    var L=layer(),r=rng(20260901),spd=c.spd||1;
    var plane='<svg viewBox="0 0 40 28" width="34" height="24"><path d="M2 12L38 2 24 26l-4-10z" fill="#F2F2F2" stroke="#B9C2CC" stroke-width="1.2"/><path d="M38 2L20 16l-2-4z" fill="#DDE4EA"/></svg>';
    var np=Math.max(2,Math.round(3*Math.min(2,c.dens)));
    for(var i=0;i<np;i++){
      var p=el('se-plane',L);
      p.style.top=(12+r()*60).toFixed(2)+'%';
      p.style.animationDuration=((9+r()*6)/spd).toFixed(1)+'s';
      p.style.animationDelay=(-r()*(12/spd)).toFixed(1)+'s';
      p.innerHTML=plane;
    }
    var pen='<svg viewBox="0 0 16 44" width="14" height="38"><rect x="3" y="8" width="10" height="30" rx="2" fill="#F2C94C"/><path d="M3 8h10l-5-7z" fill="#E0A93B"/><path d="M6 38h4l-2 6z" fill="#4A4A4A"/><rect x="3" y="30" width="10" height="4" fill="#D9D9D9"/></svg>';
    var npen=Math.round(8*Math.min(2,c.dens));
    for(var j=0;j<npen;j++){
      var q=el('se-pencil',L);
      q.style.left=(r()*100).toFixed(2)+'%';
      q.style.animationDuration=((13+r()*7)/spd).toFixed(1)+'s';
      q.style.animationDelay=(-r()*(20/spd)).toFixed(1)+'s';
      q.innerHTML=pen;
    }
  }
};

/* White Friday: discount tags + confetti */
SEASONS.tags={
  css:function(t,c){
    return '#season .se-tag{position:absolute;top:-10vh;will-change:transform;opacity:'+(0.95*c.op).toFixed(2)+';animation-name:seas-tagfall;animation-timing-function:linear;animation-iteration-count:infinite}\n'
    +'#season .se-tag b{display:block;background:#B3261E;color:#FFF;font:700 11px/1 Almarai,Arial,sans-serif;padding:5px 8px;border-radius:6px;box-shadow:0 1px 3px rgba(0,0,0,.18)}\n'
    +'#season .se-conf{position:absolute;top:-8vh;will-change:transform;animation-name:seas-conffall;animation-timing-function:linear;animation-iteration-count:infinite}\n'
    +'@keyframes seas-tagfall{0%{transform:translate3d(0,-10vh,0) rotate(-14deg)}100%{transform:translate3d(-26px,112vh,0) rotate(16deg)}}\n'
    +'@keyframes seas-conffall{0%{transform:translate3d(0,-10vh,0) rotate(0deg)}100%{transform:translate3d(22px,110vh,0) rotate(520deg)}}\n'
    +'@media (prefers-reduced-motion:reduce){#season .se-tag,#season .se-conf{animation:none!important}#season .se-tag{top:auto;bottom:0}}\n';
  },
  build:function(t,c){
    if(!c.dens){layer();return}
    var L=layer(),r=rng(20261127),spd=c.spd||1;
    var OFF=['-10%','-20%','-30%','-50%','-25%','-15%'];
    var nt=Math.round(7*Math.min(2,c.dens));
    for(var i=0;i<nt;i++){
      var d=el('se-tag',L);
      d.style.left=(r()*92).toFixed(2)+'%';
      d.style.animationDuration=((10+r()*7)/spd).toFixed(1)+'s';
      d.style.animationDelay=(-r()*(16/spd)).toFixed(1)+'s';
      d.innerHTML='<b>'+OFF[i%OFF.length]+'</b>';
    }
    var COLORS=['#B3261E','#F2C94C','#20150F','#C4702B','#FFFFFF'];
    var nc=Math.round(14*Math.min(2,c.dens));
    for(var k=0;k<nc;k++){
      var q=el('se-conf',L);
      q.style.left=(r()*100).toFixed(2)+'%';
      q.style.width='5px';q.style.height=(7+Math.round(r()*5))+'px';
      q.style.background=COLORS[k%COLORS.length];
      q.style.opacity=(0.9*c.op).toFixed(2);
      q.style.animationDuration=((7+r()*6)/spd).toFixed(1)+'s';
      q.style.animationDelay=(-r()*(11/spd)).toFixed(1)+'s';
    }
  }
};


SEASONS.leaves={
  css:function(t,c){
    var haze=Math.min(0.6,0.34*c.dens*c.op);
    return '#season .se-leaf{position:absolute;top:-8vh;will-change:transform;opacity:'+(0.9*c.op).toFixed(2)+';animation-name:seas-fall;animation-timing-function:linear;animation-iteration-count:infinite}\n'
    +'#season .se-leaf span{display:block;animation-name:seas-sway;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate;will-change:transform}\n'
    +'#season .se-leaf svg,#season .se-pl svg{display:block}\n'
    +'#season .se-haze{position:absolute;left:-16vw;top:-20vh;width:92vw;height:92vw;border-radius:50%;'
    +'background:radial-gradient(circle at 50% 50%,'+rgba('#FFD696',haze)+' 0%,'+rgba('#FFCE8C',(haze*0.5).toFixed(3))+' 40%,rgba(255,200,130,0) 70%);filter:blur(4px)}\n'
    +'#season .se-ground{position:absolute;left:0;right:0;bottom:0;height:130px;background:linear-gradient(180deg,rgba(168,73,27,0) 0%,rgba(168,73,27,.07) 55%,rgba(138,56,18,.15) 100%)}\n'
    +'#season .se-pile{position:absolute}\n'
    +'#season .se-pile-b{left:0;right:0;bottom:0;height:130px}\n'
    +'#season .se-pile-l{left:0;bottom:24vh;width:58px;height:150px}\n'
    +'#season .se-pile-r{right:0;top:15vh;width:58px;height:140px}\n'
    +'#season .se-pl{position:absolute;filter:drop-shadow(0 1px 1px rgba(90,45,15,.18))}\n'
    +'@keyframes seas-fall{0%{transform:translate3d(0,-10vh,0) rotate(0deg)}100%{transform:translate3d(0,110vh,0) rotate(340deg)}}\n'
    +'@keyframes seas-sway{0%{transform:translate3d(-14px,0,0) rotate(-12deg)}100%{transform:translate3d(14px,0,0) rotate(12deg)}}\n'
    +'@media (prefers-reduced-motion:reduce){#season .se-leaf,#season .se-leaf span{animation:none!important}#season .se-leaf{top:auto;bottom:auto;opacity:'+(0.55*c.op).toFixed(2)+'}#season .se-haze{filter:none}}\n';
  },
  build:function(t,c){
    if(!c.dens){layer();return}
    var L=layer(),r=rng(20261213);
    function pick(a){return a[Math.floor(r()*a.length)]}
    function svg(size,color,path){return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+color+'" xmlns="http://www.w3.org/2000/svg"><path d="'+path+'"/></svg>'}
    var PATHS=['M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z','M12 2c3.6 4.2 6 7.8 6 11.2A6 6 0 016 13.2C6 9.8 8.4 6.2 12 2z','M12 3.2c2.1 1.9 4.6 2.1 6.2 3.4 1.7 1.4 1.5 3.6.6 5.2-.9 1.7.4 3.2-.7 4.7-1.1 1.5-3.2 1-4.9 2.3-1.7 1.3-3.4.7-4.6-.6-1.2-1.3-.7-3.3-1.7-5.1-1-1.8-.4-3.9.9-5.2 1.3-1.3 3.4-1 4.2-4.7z'];
    var COLORS=['#A8491B','#D9A441','#8A3812','#C4702B','#B8862F'];
    var haze=Math.min(0.6,0.34*c.dens*c.op);
    var hz=el('se-haze',L);hz.style.cssText='position:absolute;left:-16vw;top:-20vh;width:92vw;height:92vw;border-radius:50%;background:radial-gradient(circle at 50% 50%,'+rgba('#FFD696',haze)+' 0%,'+rgba('#FFCE8C',(haze*0.5).toFixed(3))+' 40%,rgba(255,200,130,0) 70%);filter:blur(4px)';
    el('se-ground',L);
    var pb=el('se-pile se-pile-b',L);
    var clusters=Math.round(5*Math.min(2,c.dens));
    [6,25,45,64,84,93].slice(0,clusters).forEach(function(cx){
      for(var i=0;i<2;i++){
        var sz=34+Math.round(r()*12),e1=el('se-pl',pb);
        e1.style.opacity=((0.78+r()*0.16)*c.op).toFixed(2);
        e1.innerHTML=svg(sz,pick(['#8A3812','#7A3A16','#A8491B','#B8862F']),pick(PATHS));
        e1.style.left=Math.max(-3,Math.min(97,cx+(r()-0.5)*12)).toFixed(2)+'%';
        e1.style.bottom=(-2-Math.round(r()*12))+'px';
        e1.style.transform='rotate('+Math.round((r()-0.5)*70)+'deg)';e1.style.zIndex='1';
      }
      for(var j=0;j<4;j++){
        var s2=20+Math.round(r()*14),e2=el('se-pl',pb);
        e2.style.opacity=((0.85+r()*0.15)*c.op).toFixed(2);
        e2.innerHTML=svg(s2,pick(COLORS),pick(PATHS));
        e2.style.left=Math.max(-2,Math.min(97,cx+(r()-0.5)*7)).toFixed(2)+'%';
        e2.style.bottom=(2+Math.round(r()*16))+'px';
        e2.style.transform='rotate('+Math.round((r()-0.5)*80)+'deg)';e2.style.zIndex=String(2+Math.round(r()*2));
      }
    });
    var pl=el('se-pile se-pile-l',L);
    for(var a=0;a<5;a++){var s3=18+Math.round(r()*14),e3=el('se-pl',pl);e3.style.opacity=((0.8+r()*0.2)*c.op).toFixed(2);e3.innerHTML=svg(s3,pick(COLORS),pick(PATHS));e3.style.left=(-Math.round(r()*22))+'px';e3.style.bottom=Math.round(r()*95)+'px';e3.style.transform='rotate('+Math.round(-40+r()*80)+'deg)'}
    var pr=el('se-pile se-pile-r',L);
    for(var b=0;b<4;b++){var s4=18+Math.round(r()*14),e4=el('se-pl',pr);e4.style.opacity=((0.8+r()*0.2)*c.op).toFixed(2);e4.innerHTML=svg(s4,pick(COLORS),pick(PATHS));e4.style.right=(-Math.round(r()*22))+'px';e4.style.top=Math.round(r()*85)+'px';e4.style.transform='rotate('+Math.round(-40+r()*80)+'deg)'}
    var count=Math.round(26*Math.min(2,c.dens)),spd=c.spd||1;
    for(var i=0;i<count;i++){
      var size=16+Math.round(r()*16),dur=((15+r()*7)/spd).toFixed(1),d=el('se-leaf',L);
      d.style.left=(r()*100).toFixed(2)+'%';d.style.width=size+'px';d.style.height=size+'px';
      d.style.animationDuration=dur+'s';d.style.animationDelay=(-r()*(15/spd)).toFixed(1)+'s';
      var sp=document.createElement('span');
      sp.style.animationDuration=((4+r()*3)/spd).toFixed(1)+'s';sp.style.animationDelay=(-r()*4).toFixed(1)+'s';
      sp.innerHTML=svg(size,COLORS[i%COLORS.length],PATHS[i%PATHS.length]);
      d.appendChild(sp);
    }
  }
};

/* Ramadan: small lanterns drifting down + twinkling stars */
SEASONS.crescent={
  css:function(t,c){
    var g=(t.vars||{}).gold||'#C9A227';
    return '#season .se-lant{position:absolute;top:-16vh;will-change:transform;opacity:'+(0.92*c.op).toFixed(2)+';animation-name:rm-fall;animation-timing-function:linear;animation-iteration-count:infinite}\n'
    +'#season .se-lant span{display:block;animation-name:rm-sway;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate;will-change:transform}\n'
    +'#season .se-lant svg{filter:drop-shadow(0 2px 5px '+rgba(g,0.35*c.op)+')}\n'
    +'#season .se-st{position:absolute;opacity:'+(0.45*c.op).toFixed(2)+';animation-name:rm-twinkle;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}\n'
    +'#season .se-haze{position:absolute;left:-20vw;right:-20vw;bottom:-16vh;height:50vh;background:radial-gradient(ellipse at 50% 100%,'+rgba(g,0.12*c.op)+' 0%,'+rgba(g,0)+' 70%)}\n'
    +'@keyframes rm-fall{0%{transform:translate3d(0,-12vh,0)}100%{transform:translate3d(0,112vh,0)}}\n'
    +'@keyframes rm-sway{0%{transform:translate3d(-12px,0,0) rotate(-9deg)}100%{transform:translate3d(12px,0,0) rotate(9deg)}}\n'
    +'@keyframes rm-twinkle{0%{opacity:.12}100%{opacity:'+(0.8*c.op).toFixed(2)+'}}\n'
    +'@media (prefers-reduced-motion:reduce){#season .se-lant,#season .se-lant span,#season .se-st{animation:none!important}'
    +'#season .se-lant{top:auto;bottom:8vh;opacity:'+(0.5*c.op).toFixed(2)+'}}\n';
  },
  build:function(t,c){
    if(!c.dens){layer();return}
    var v=t.vars||{},g=v.gold||'#C9A227',cream=v.cream||'#F6E9CB',L=layer(),r=rng(20261214),spd=c.spd||1;
    var n=Math.round(9*Math.min(2,c.dens));
    for(var i=0;i<n;i++){
      var w=13+Math.round(r()*9);
      var d=el('se-lant',L);
      d.style.left=(r()*94+2).toFixed(2)+'%';
      d.style.animationDuration=((17+r()*11)/spd).toFixed(1)+'s';
      d.style.animationDelay=(-r()*22).toFixed(1)+'s';
      var sp=document.createElement('span');
      sp.style.animationDuration=((4.5+r()*3)/spd).toFixed(1)+'s';
      sp.style.animationDelay=(-r()*4).toFixed(1)+'s';
      sp.innerHTML=fanoosSVG(w,g,'#8A6E1B',cream);
      d.appendChild(sp);
    }
    var stars=Math.round(10*Math.min(2,c.dens));
    for(var j=0;j<stars;j++){
      var s2=el('se-st',L);s2.innerHTML=SPARK;
      s2.style.left=(r()*92+3).toFixed(2)+'%';s2.style.top=(r()*88+4).toFixed(2)+'%';
      s2.style.transform='scale('+(0.5+r()*0.5).toFixed(2)+')';
      s2.style.animationDuration=((2.6+r()*3.4)/spd).toFixed(1)+'s';
      s2.style.animationDelay=(-r()*6).toFixed(1)+'s';
    }
    el('se-haze',L);
  }
};

/* Eid al-Fitr: rising gold dust over an arabesque band */
SEASONS.goldust={
  css:function(t,c){
    var g=(t.vars||{}).gold||'#C9A227';
    return '#season .se-band{position:absolute;left:0;right:0;bottom:0;height:78px;overflow:hidden}\n'
    +'#season .se-band svg{width:100%;height:78px}\n'
    +'#season .se-sheen{position:absolute;top:0;bottom:0;width:38%;background:linear-gradient(100deg,'+rgba('#FFFFFF',0)+' 0%,'+rgba('#FFF7DC',0.55*c.op)+' 50%,'+rgba('#FFFFFF',0)+' 100%);animation:gf-sheen 11s ease-in-out infinite}\n'
    +'#season .se-mote{position:absolute;bottom:-6vh;animation-name:gf-rise;animation-timing-function:linear;animation-iteration-count:infinite;will-change:transform,opacity}\n'
    +'#season .se-haze{position:absolute;left:-20vw;right:-20vw;bottom:-14vh;height:48vh;background:radial-gradient(ellipse at 50% 100%,'+rgba(g,0.15*c.op)+' 0%,'+rgba(g,0)+' 70%)}\n'
    +'@keyframes gf-rise{0%{transform:translate3d(0,0,0);opacity:0}12%{opacity:1}78%{opacity:1}100%{transform:translate3d(14px,-62vh,0);opacity:0}}\n'
    +'@keyframes gf-sheen{0%{transform:translateX(-60%)}55%{transform:translateX(230%)}100%{transform:translateX(230%)}}\n'
    +'@media (prefers-reduced-motion:reduce){#season .se-mote,#season .se-sheen{animation:none!important}#season .se-mote{opacity:'+(0.5*c.op).toFixed(2)+'}}\n';
  },
  build:function(t,c){
    if(!c.dens){layer();return}
    var v=t.vars||{},g=v.gold||'#C9A227',L=layer(),r=rng(20261215),spd=c.spd||1;
    var band=el('se-band',L);
    band.innerHTML='<svg viewBox="0 0 360 78" preserveAspectRatio="none"><defs><pattern id="pAra" width="60" height="78" patternUnits="userSpaceOnUse">'
    +'<path d="M30 66c0-17 11-23 11-34a11 11 0 10-22 0c0 11 11 17 11 34z" fill="none" stroke="'+g+'" stroke-width="1.2" opacity=".55"/>'
    +'<path d="M30 12l4 6-4 6-4-6z" fill="'+g+'" opacity=".5"/>'
    +'<circle cx="0" cy="66" r="2.6" fill="'+g+'" opacity=".4"/><circle cx="60" cy="66" r="2.6" fill="'+g+'" opacity=".4"/>'
    +'</pattern></defs><rect width="360" height="78" fill="url(#pAra)"/></svg>';
    band.style.opacity=(0.5*c.op).toFixed(2);
    el('se-sheen',band);
    var haze=el('se-haze',L);
    var n=Math.round(28*Math.min(2,c.dens));
    for(var i=0;i<n;i++){
      var sz=(2+Math.round(r()*4)),d=el('se-dot se-mote',L);
      d.style.left=(r()*100).toFixed(2)+'%';
      d.style.width=sz+'px';d.style.height=sz+'px';
      d.style.background=g;
      d.style.boxShadow='0 0 '+(3+sz)+'px '+rgba(g,0.7*c.op);
      d.style.opacity=(0.35+r()*0.55)*c.op;
      d.style.animationDuration=((13+r()*9)/spd).toFixed(1)+'s';
      d.style.animationDelay=(-r()*20).toFixed(1)+'s';
    }
  }
};

/* Eid al-Adha: soft light rays over a green geometric band */
SEASONS.pattern={
  css:function(t,c){
    var v=t.vars||{},gr=v.caramel||'#2F6B4F',g=v.gold||'#C6A45C';
    return '#season .se-band{position:absolute;left:0;right:0;bottom:0;height:84px;overflow:hidden}\n'
    +'#season .se-band svg{width:100%;height:84px}\n'
    +'#season .se-sun{position:absolute;right:-24vw;top:-18vh;width:98vw;height:98vw;border-radius:50%;background:radial-gradient(circle,'+rgba(g,0.26*c.op)+' 0%,'+rgba(g,0.10*c.op)+' 38%,'+rgba(g,0)+' 66%);animation:ea-sun 9s ease-in-out infinite alternate}\n'
    +'#season .se-ray{position:absolute;top:-30vh;height:150vh;width:34vw;transform-origin:50% 0;'
    +'background:linear-gradient(180deg,'+rgba(g,0.30*c.op)+' 0%,'+rgba(g,0.10*c.op)+' 55%,'+rgba(g,0)+' 100%);'
    +'filter:blur(9px);animation-name:ea-ray;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate;will-change:transform}\n'
    +'#season .se-haze{position:absolute;left:-20vw;right:-20vw;bottom:-14vh;height:46vh;background:radial-gradient(ellipse at 50% 100%,'+rgba(gr,0.14*c.op)+' 0%,'+rgba(gr,0)+' 72%)}\n'
    +'@keyframes ea-ray{0%{transform:rotate(11deg) translateX(-4vw)}100%{transform:rotate(15deg) translateX(4vw)}}\n'
    +'@keyframes ea-sun{0%{opacity:.5}100%{opacity:1}}\n'
    +'@keyframes ea-drift{0%{transform:translate3d(0,0,0);opacity:0}20%{opacity:1}80%{opacity:1}100%{transform:translate3d(-18px,-30vh,0);opacity:0}}\n'
    +'@media (prefers-reduced-motion:reduce){#season .se-ray,#season .se-mote,#season .se-sun{animation:none!important}#season .se-mote{opacity:'+(0.45*c.op).toFixed(2)+'}}\n';
  },
  build:function(t,c){
    if(!c.dens){layer();return}
    var v=t.vars||{},gr=v.caramel||'#2F6B4F',g=v.gold||'#C6A45C',L=layer(),r=rng(20261216),spd=c.spd||1;
    var sun=el('se-sun',L);
    var rays=[[6,1.0],[-10,1.25],[26,0.9]];
    rays.forEach(function(rr,i){
      var d=el('se-ray',L);d.style.left=rr[0]+'vw';
      d.style.animationDuration=((17+i*3)/spd).toFixed(1)+'s';
      d.style.animationDelay=(-i*2/spd).toFixed(1)+'s';
      d.style.opacity=rr[1].toFixed(2);
    });
    var band=el('se-band',L);
    band.innerHTML='<svg viewBox="0 0 360 84" preserveAspectRatio="none"><defs><pattern id="pGeo" width="52" height="52" patternUnits="userSpaceOnUse">'
    +'<g fill="none" stroke="'+gr+'" stroke-width="1.1" opacity=".6">'
    +'<rect x="17" y="17" width="26" height="26"/><rect x="17" y="17" width="26" height="26" transform="rotate(45 30 30)"/>'
    +'<circle cx="30" cy="30" r="4.4" stroke="'+g+'" opacity=".8"/></g>'
    +'<circle cx="0" cy="0" r="1.8" fill="'+g+'" opacity=".4"/><circle cx="52" cy="52" r="1.8" fill="'+g+'" opacity=".4"/>'
    +'</pattern></defs><rect width="360" height="84" fill="url(#pGeo)"/></svg>';
    band.style.opacity=(0.5*c.op).toFixed(2);
    el('se-haze',L);
    var n=Math.round(20*Math.min(2,c.dens));
    for(var i=0;i<n;i++){
      var sz=2+Math.round(r()*3),d=el('se-dot se-mote',L);
      d.style.left=(r()*100).toFixed(2)+'%';d.style.bottom=(r()*40).toFixed(0)+'%';
      d.style.width=sz+'px';d.style.height=sz+'px';d.style.background=g;
      d.style.boxShadow='0 0 '+(2+sz)+'px '+rgba(g,0.6*c.op);
      d.style.animationName='ea-drift';d.style.animationDuration=((18+r()*10)/spd).toFixed(1)+'s';
      d.style.animationDelay=(-r()*22).toFixed(1)+'s';d.style.animationTimingFunction='linear';
      d.style.animationIterationCount='infinite';
    }
  }
};

/* Mawlid: hanging fanoos lanterns in the brand green and gold */
SEASONS.fanoos={
  css:function(t,c){
    var v=t.vars||{},gr=v.caramel||'#1D5B3A',g=v.gold||'#C9A227';
    return '#season .se-hang{position:absolute;top:0;transform-origin:50% 0;animation-name:mw-sway;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate;will-change:transform}\n'
    +'#season .se-hang .str{width:1.5px;margin:0 auto;background:linear-gradient(180deg,'+rgba(g,0.04*c.op)+','+rgba(g,0.5*c.op)+')}\n'
    +'#season .se-hang .glow{position:absolute;left:50%;bottom:-10px;width:120px;height:120px;margin-left:-60px;border-radius:50%;background:radial-gradient(circle,'+rgba(g,0.32*c.op)+' 0%,'+rgba(g,0.10*c.op)+' 42%,'+rgba(g,0)+' 72%);animation:mw-breathe 5.5s ease-in-out infinite alternate}\n'
    +'#season .se-haze{position:absolute;left:-20vw;right:-20vw;top:-14vh;height:46vh;background:radial-gradient(ellipse at 50% 0%,'+rgba(gr,0.10*c.op)+' 0%,'+rgba(gr,0)+' 70%)}\n'
    +'@keyframes mw-sway{0%{transform:rotate(-2.8deg)}100%{transform:rotate(2.8deg)}}\n'
    +'@keyframes mw-breathe{0%{opacity:.5}100%{opacity:1}}\n'
    +'@keyframes mw-rise{0%{transform:translate3d(0,0,0);opacity:0}18%{opacity:1}80%{opacity:1}100%{transform:translate3d(10px,-56vh,0);opacity:0}}\n'
    +'@media (prefers-reduced-motion:reduce){#season .se-hang,#season .se-glow,#season .se-mote{animation:none!important}#season .se-mote{opacity:'+(0.45*c.op).toFixed(2)+'}}\n';
  },
  build:function(t,c){
    if(!c.dens){layer();return}
    var v=t.vars||{},gr=v.caramel||'#1D5B3A',g=v.gold||'#C9A227',L=layer(),r=rng(20261217),spd=c.spd||1;
    el('se-haze',L);
    var hangs=[[10,116,27],[36,174,31],[62,126,25],[88,160,28]];
    hangs.forEach(function(h,i){
      var w=Math.round(h[2]*(0.92+0.18*Math.min(1.4,c.dens)));
      var d=el('se-hang',L);
      d.style.left=h[0]+'%';d.style.marginLeft=(-w/2)+'px';
      d.style.animationDuration=((7+i*1.1)/spd).toFixed(1)+'s';
      d.style.animationDelay=(-(i*0.8)/spd).toFixed(1)+'s';
      var st=document.createElement('div');st.className='se-str';st.style.height=h[1]+'px';d.appendChild(st);
      var gl=document.createElement('div');gl.className='se-glow';gl.style.animationDelay=(-i*1.3/spd).toFixed(1)+'s';d.appendChild(gl);
      var body=document.createElement('div');body.innerHTML=fanoosSVG(w,gr,g,'#FFF6D8');body.style.opacity=(0.95*c.op).toFixed(2);d.appendChild(body);
    });
    var n=Math.round(16*Math.min(2,c.dens));
    for(var i=0;i<n;i++){
      var sz=2+Math.round(r()*3),d=el('se-dot se-mote',L);
      d.style.left=(r()*100).toFixed(2)+'%';d.style.bottom=(-4-r()*20).toFixed(0)+'px';
      d.style.width=sz+'px';d.style.height=sz+'px';d.style.background=g;
      d.style.boxShadow='0 0 '+(3+sz)+'px '+rgba(g,0.65*c.op);
      d.style.animationName='mw-rise';d.style.animationDuration=((15+r()*9)/spd).toFixed(1)+'s';
      d.style.animationDelay=(-r()*20).toFixed(1)+'s';d.style.animationTimingFunction='linear';
      d.style.animationIterationCount='infinite';
    }
  }
};

function hexA(c,a){var r=hex2rgb(c);return 'rgba('+r[0]+','+r[1]+','+r[2]+','+a+')'}
function escHtml(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
var GARLAND_ID='mv-garland';
function clearGarland(){var g=document.getElementById(GARLAND_ID);if(g)g.remove()}
function buildGarland(t){
  clearGarland();
  var src=window.MODIVA_GARLAND?window.MODIVA_GARLAND(t):'';
  if(!src)return;
  var hd=document.querySelector('header');
  var top=hd?Math.max(0,Math.round(hd.getBoundingClientRect().bottom)):0;
  var g=document.createElement('div');g.id=GARLAND_ID;g.setAttribute('aria-hidden','true');
  g.style.cssText='position:fixed;left:0;right:0;top:'+top+'px;height:104px;pointer-events:none;z-index:58;'
   +'background:url("'+src+'") repeat-x left top;background-size:auto 104px;';
  document.body.appendChild(g);
}
var splashDone=false;
function showSplash(t,c){
  if(splashDone)return;
  var g=window.MODIVA_GREET?window.MODIVA_GREET(t):null;
  if(!g)return;
  var key='mv-splash:'+t.id;
  try{if(sessionStorage.getItem(key))return}catch(e){}
  splashDone=true;
  try{sessionStorage.setItem(key,'1')}catch(e){}
  var ms=Math.max(400,Math.min(4000,parseInt(c.splashMs,10)||1200));
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var d=document.createElement('div');d.id='mv-splash';
  d.style.cssText='position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;text-align:center;'
   +'background:radial-gradient(120% 90% at 50% 18%,'+hexA(g.acc,0.98)+' 0%,'+hexA(g.deep,1)+' 62%,'+hexA(g.deep,1)+' 100%);'
   +'opacity:0;transition:opacity '+(reduce?0:260)+'ms ease';
  d.innerHTML='<div style="padding:0 26px">'
   +'<div style="width:54px;height:54px;margin:0 auto 18px;border-radius:50%;border:1px solid '+g.gold+';display:flex;align-items:center;justify-content:center;font-size:22px;color:'+g.gold+';opacity:.95">\u263e</div>'
   +'<div style="font-family:\''+g.head+'\',Almarai,sans-serif;font-size:34px;line-height:1.25;font-weight:800;color:'+g.cream+'">'+escHtml(g.title)+'</div>'
   +(g.sub?'<div style="margin-top:10px;font-size:14px;color:'+g.gold+'">'+escHtml(g.sub)+'</div>':'')
   +'<div style="margin-top:26px;font-size:10px;letter-spacing:5px;color:'+g.gold+';opacity:.55">MODIVA</div>'
   +'</div>';
  document.body.appendChild(d);
  requestAnimationFrame(function(){d.style.opacity='1'});
  setTimeout(function(){
    d.style.opacity='0';
    setTimeout(function(){if(d.parentNode)d.remove()},reduce?0:320);
  },ms);
}
function clearAll(){
  var st=document.getElementById(STYLE_ID);if(st)st.remove();
  var l=document.getElementById(LAYER_ID);if(l)l.remove();
  var g=document.getElementById('mv-garland');if(g)g.remove();
  document.documentElement.style.background='';document.body.style.background='';
  document.body.style.backgroundImage='';document.body.style.backgroundAttachment='';
  applied='';
}

function isDark(){return document.documentElement.classList.contains('dk')}
function darkBg(t){return (isDark()&&t.dark&&t.dark.bgDefault)?t.dark.bgDefault:''}
function darkVars(t){return (t.dark&&t.dark.vars)?t.dark.vars:null}
function setBg(t,c){
  var mode=c.bg||'default';
  if(mode==='none'){
    var nv=darkVars(t),nb=(isDark()&&nv)?nv.bg:'#FFFFFF';
    document.documentElement.style.background=nb;
    document.body.style.background=nb;
    document.body.style.backgroundImage='';
    document.body.style.backgroundAttachment='';
    return;
  }
  if(mode==='season'&&window.MODIVA_BG){
    var sUrl=window.MODIVA_BG(t);
    if(sUrl){
      document.body.style.background='transparent';
      document.body.style.backgroundImage='url("'+sUrl+'")';
      document.body.style.backgroundSize='cover';
      document.body.style.backgroundPosition='center top';
      document.body.style.backgroundRepeat='no-repeat';
      document.body.style.backgroundAttachment='fixed';
      var sv=darkVars(t);document.documentElement.style.background=(isDark()&&sv)?sv.bg:mixTone(t);
      return;
    }
  }
  if(mode==='image'){
    var img=c.img||IMG_CACHE[t.id];
    if(img){
      document.body.style.background='transparent';
      document.body.style.backgroundImage='url("'+img+'")';
      document.body.style.backgroundSize='cover';
      document.body.style.backgroundPosition='center top';
      document.body.style.backgroundRepeat='no-repeat';
      document.body.style.backgroundAttachment='fixed';
      var iv=darkVars(t);document.documentElement.style.background=(isDark()&&iv)?iv.bg:'#F5EFE4';
      return;
    }
    loadImg(t.id,function(src){if(src){IMG_CACHE[t.id]=src;apply(true)}});
  }
  document.documentElement.style.background='';
  document.body.style.backgroundImage='';
  document.body.style.backgroundAttachment='';
  document.body.style.background=(darkBg(t)||t.bgDefault||'')+' fixed no-repeat';
}

function mixTone(t){var v=t.vars||{};return v.bg||'#F5EFE4'}

function loadImg(id,cb){
  if(IMG_CACHE[id]){cb(IMG_CACHE[id]);return}
  if(!KEY||!BASE){cb('');return}
  fetch(BASE+'/gal/theme-'+encodeURIComponent(id)+'?key='+KEY).then(function(r){return r.ok?r.json():null}).then(function(d){
    var arr=d&&d.fields&&d.fields.imgs&&d.fields.imgs.arrayValue&&d.fields.imgs.arrayValue.values;
    cb(arr&&arr[0]&&arr[0].stringValue?arr[0].stringValue:'')
  }).catch(function(){cb('')});
}

function apply(force){
  var S=window.STORE||{};
  var q=params();
  var themes=S.themes||{};
  var id=q.theme||themes.active||'';
  if(!id){clearAll();return}
  var t=byId(id);
  if(!t){clearAll();return}
  var items=themes.items||{};
  var c={bg:'default',dens:1,spd:1,op:1,on:true,gar:true,splash:true,splashMs:1200};
  var saved=items[id]||{};
  for(var k in saved)if(saved[k]!==undefined&&saved[k]!==null)c[k]=saved[k];
  if(q.theme){
    if(q.bg)c.bg=q.bg;
    if(q.op!==undefined&&q.op!=='')c.op=parseFloat(q.op);
    if(q.dens!==undefined&&q.dens!=='')c.dens=parseFloat(q.dens);
    if(q.spd!==undefined&&q.spd!=='')c.spd=parseFloat(q.spd);
    if(q.dir)c.dir=q.dir;
  }
  c.dens=Math.max(0,Math.min(2,isNaN(c.dens)?1:c.dens));
  c.spd=Math.max(0.4,Math.min(3,isNaN(c.spd)?1:c.spd));
  c.op=Math.max(0.1,Math.min(1,isNaN(c.op)?1:c.op));
  if(c.on===false)c.dens=0;
  var key=JSON.stringify([id,c.bg,c.dens,c.spd,c.op,c.on,c.gar,c.splash,c.splashMs,c.img?c.img.length:0,isDark()?'d':'l']);
  if(key===applied&&!force)return;
  applied=key;
  var st=document.getElementById(STYLE_ID);
  if(!st){st=document.createElement('style');st.id=STYLE_ID;document.head.appendChild(st)}
  var _early=document.getElementById('mv-early');if(_early)_early.remove();
  var mod=t.season?SEASONS[t.season]:null;
  st.textContent=themeCss(t)+(mod?SEASON_BASE+mod.css(t,c):'');
  setBg(t,c);
  try{localStorage.setItem('mv_tc',JSON.stringify({c:st.textContent,b:document.body.style.background||'',bi:document.body.style.backgroundImage||'',bs:document.body.style.backgroundSize||'',bp:document.body.style.backgroundPosition||'',id:id,t:Date.now()}))}catch(e){}
  if(mod)mod.build(t,c);
  else{var old=document.getElementById(LAYER_ID);if(old)old.remove()}
  if(c.gar!==false)buildGarland(t);else clearGarland();
  if(c.splash!==false&&!window.__mvQuiet&&!document.getElementById('mv-splash'))showSplash(t,c);
  try{whenReady()}catch(e){}
}

window.__themeSync=function(){try{apply()}catch(e){}};
window.__themePreview=function(id,opt){try{
  var q={theme:id};opt=opt||{};
  if(opt.bg)q.bg=opt.bg;if(opt.dens!==undefined)q.dens=opt.dens;if(opt.spd!==undefined)q.spd=opt.spd;
  var s=[];for(var k in q)s.push(k+'='+encodeURIComponent(q[k]));
  location.href='/'+'?'+s.join('&');
}catch(e){}};
function dropSplash(){
  var s=document.getElementById('mv-splash');if(!s||s.getAttribute('data-off'))return;
  s.setAttribute('data-off','1');s.style.opacity='0';s.style.pointerEvents='none';
  window.__mvSplashRemoved=(window.performance&&performance.now)?performance.now():0;
  setTimeout(function(){if(s&&s.parentNode)s.parentNode.removeChild(s)},420);
}
function whenReady(){
  if(window.__mvReadyTick)return;window.__mvReadyTick=1;
  var t0=(window.performance&&performance.now)?performance.now():Date.now();
  (function tick(){
    var app=document.getElementById('app');
    var now=(window.performance&&performance.now)?performance.now():Date.now();
    if((app&&app.children.length>0)||(now-t0)>2200){dropSplash();return}
    setTimeout(tick,60);
  })();
}
function boot(){
  if(window.MutationObserver){try{new MutationObserver(function(){window.__mvQuiet=1;try{apply(true)}catch(e){}window.__mvQuiet=0}).observe(document.documentElement,{attributes:true,attributeFilter:['class']})}catch(e){}}
  if(window.LIVE_READY&&window.LIVE_READY.then)window.LIVE_READY.then(function(){setTimeout(apply,30)}).catch(function(){apply()});
  else apply();
  setTimeout(apply,400);setTimeout(apply,1500);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
