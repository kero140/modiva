/* MODIVA seasonal extras: the hanging garland at the top of the page, and the entry greeting.
   Both read their colours from the active theme's palette. Nothing here runs unless a theme is active. */
(function(){
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}

/* ---- small hanging pieces ---- */
function lantern(gold,light,w){
  w=w||22;var k=w/22;
  return '<g transform="scale('+k+')">'
  +'<rect x="10.4" y="0" width="1.4" height="6" fill="'+gold+'"/>'
  +'<path d="M6 6h10.2l-1.5 2.4H7.5z" fill="'+gold+'"/>'
  +'<path d="M7.6 8.4h7l2 11.6-5.5 5.4-5.5-5.4z" fill="'+gold+'"/>'
  +'<circle cx="11.1" cy="15" r="2.9" fill="'+light+'"/>'
  +'<path d="M9.8 25.8h2.6L11.1 28z" fill="'+gold+'"/></g>';
}
function star(cream,r){
  var p='';for(var i=0;i<8;i++){var a=Math.PI*i/4,rr=i%2?r*0.34:r;p+=(i?'L':'M')+(rr*Math.cos(a)).toFixed(2)+' '+(rr*Math.sin(a)).toFixed(2)}
  return '<path d="'+p+'Z" fill="'+cream+'"/>';
}
function crescent(gold,r){
  return '<circle r="'+r+'" fill="'+gold+'"/><circle cx="'+(r*0.5)+'" cy="'+(-r*0.24)+'" r="'+(r*0.92)+'" fill="none"/>';
}
function bead(gold,cream,r){return '<circle r="'+r+'" fill="'+gold+'"/><circle r="'+(r*0.45)+'" fill="'+cream+'"/>'}
function heart(c){return '<path d="M0 4C0 1.6 1.6 0 3.6 0 5 0 6 0.8 6.6 1.8 7.2 0.8 8.2 0 9.6 0 11.6 0 13.2 1.6 13.2 4c0 4-6.6 8.2-6.6 8.2S0 8 0 4z" fill="'+c+'"/>'}
function bauble(c,c2){return '<circle r="5.2" fill="'+c+'"/><rect x="-1" y="-8" width="2" height="3" fill="'+c2+'"/><circle r="5.2" fill="none" stroke="'+c2+'" stroke-width=".8" opacity=".7"/>'}
function tassel(c){return '<path d="M0 0v6M-3 6l3 7 3-7z" fill="'+c+'"/>'}
function snow(c,c2){var s='';
  for(var i=0;i<3;i++){var a=Math.PI*i/3;
    s+='<line x1="'+(-6.6*Math.cos(a)).toFixed(2)+'" y1="'+(-6.6*Math.sin(a)).toFixed(2)+'" x2="'+(6.6*Math.cos(a)).toFixed(2)+'" y2="'+(6.6*Math.sin(a)).toFixed(2)+'" stroke="'+c+'" stroke-width="1.5" stroke-linecap="round"/>';}
  for(var i=0;i<6;i++){var a=Math.PI*i/3,px=4.6*Math.cos(a),py=4.6*Math.sin(a);
    [a+0.9,a-0.9].forEach(function(b){
      s+='<line x1="'+px.toFixed(2)+'" y1="'+py.toFixed(2)+'" x2="'+(px+2.3*Math.cos(b)).toFixed(2)+'" y2="'+(py+2.3*Math.sin(b)).toFixed(2)+'" stroke="'+c+'" stroke-width="1.1" stroke-linecap="round"/>';});}
  return s+'<circle r="1.7" fill="'+c2+'"/>';
}
function blossom(petal,core,line){var s='';
  for(var i=0;i<5;i++){var a=-Math.PI/2+i*2*Math.PI/5,x=(4.2*Math.cos(a)).toFixed(2),y=(4.2*Math.sin(a)).toFixed(2);
    s+='<ellipse cx="'+x+'" cy="'+y+'" rx="3.2" ry="2.4" fill="'+petal+'" stroke="'+line+'" stroke-width=".8" transform="rotate('+((a*180/Math.PI)+90).toFixed(1)+' '+x+' '+y+')"/>';}
  return s+'<circle r="1.9" fill="'+core+'"/>';
}
function sunDisc(c,c2){var s='<circle r="5.2" fill="'+c+'"/><circle r="2" fill="'+c2+'"/>';
  for(var i=0;i<8;i++){var a=i*Math.PI/4;
    s+='<line x1="'+(7*Math.cos(a)).toFixed(2)+'" y1="'+(7*Math.sin(a)).toFixed(2)+'" x2="'+(9.6*Math.cos(a)).toFixed(2)+'" y2="'+(9.6*Math.sin(a)).toFixed(2)+'" stroke="'+c+'" stroke-width="1.4" stroke-linecap="round"/>';}
  return s;
}
function leafShape(c,c2){
  return '<path d="M0-8.4C4.4-4.4 5.4 2 0 8.4-5.4 2-4.4-4.4 0-8.4Z" fill="'+c+'"/><line x1="0" y1="-7" x2="0" y2="8.6" stroke="'+c2+'" stroke-width="1.1" stroke-linecap="round"/>';
}

/* ---- garland builder ---- */
function build(t,kind){
  var v=t.vars||{}, gold=v.gold||'#C9A227', cream=v.cream||'#F6E9CB', acc=v.caramel||v.acc||'#8A3812';
  var W=390,H=112,y0=8,yc=46;
  function yAt(x){var s=x/W,c2=(1-s)*(1-s)*y0+2*(1-s)*s*yc+s*s*y0;return c2}
  var s='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">';
  s+='<path d="M0 '+y0+'Q'+(W/2)+' '+yc+' '+W+' '+y0+'" fill="none" stroke="'+gold+'" stroke-width="1.6" stroke-linecap="round"/>';
  /* tiny bulbs along the cord */
  for(var i=1;i<14;i++){var x=i*(W/14),y=yAt(x);s+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="1.7" fill="'+cream+'" opacity=".85"/>';}
  var xs=[34,96,158,232,294,356];
  xs.forEach(function(x,idx){
    var y=yAt(x), drop=6+(idx%2?10:0);
    var inner='';
    if(kind==='lantern')inner=idx%2?'<g transform="translate(0,'+(drop+5)+')">'+star(cream,5)+'</g>':'<g transform="translate(-13,'+drop+')">'+lantern(gold,cream,26)+'</g>';
    else if(kind==='crescent')inner=idx%2?'<g transform="translate(0,'+(drop+4)+')">'+star(cream,4.4)+'</g>':'<g transform="translate(0,'+(drop+9)+')"><circle r="9" fill="'+gold+'"/><circle cx="4.2" cy="-2" r="8" fill="'+cream+'"/></g>';
    else if(kind==='ram')inner=idx%2?'<g transform="translate(0,'+(drop+4)+')">'+star(cream,4)+'</g>':'<g transform="translate(0,'+(drop+7)+')"><path d="M-8 6c0-4 3.4-7 7-7s7 3 7 7c0 2-1.6 3.4-3.6 3.4H-4.4C-6.4 9.4-8 8-8 6z" fill="'+gold+'"/><circle cx="-8.6" cy="2.4" r="3.2" fill="none" stroke="'+gold+'" stroke-width="1.6"/><circle cx="8.6" cy="2.4" r="3.2" fill="none" stroke="'+gold+'" stroke-width="1.6"/></g>';
    else if(kind==='flags')inner=idx%2?'<g transform="translate(0,'+(drop+4)+')">'+bead(gold,cream,3.4)+'</g>':'<g transform="translate(0,'+(drop+2)+')"><path d="M0 0l0 12" stroke="'+gold+'" stroke-width="1.2"/><path d="M0 1l13 4-13 4z" fill="'+acc+'"/></g>';
    else if(kind==='heart')inner=idx%2?'<g transform="translate(0,'+(drop+4)+')">'+bead(gold,cream,3.2)+'</g>':'<g transform="translate(-6.6,'+(drop+3)+')">'+heart(acc)+'</g>';
    else if(kind==='bauble')inner=idx%2?'<g transform="translate(0,'+(drop+4)+')">'+star(cream,4)+'</g>':'<g transform="translate(0,'+(drop+9)+')">'+bauble(idx%4?acc:gold,cream)+'</g>';
    else if(kind==='snow')inner=idx%2?'<g transform="translate(0,'+(drop+6)+')">'+bead(gold,cream,2.6)+'</g>':'<g transform="translate(0,'+(drop+8)+')">'+snow(gold,cream)+'</g>';
    else if(kind==='blossom')inner=idx%2?'<g transform="translate(0,'+(drop+6)+')">'+bead(gold,cream,2.6)+'</g>':'<g transform="translate(0,'+(drop+8)+')">'+blossom(cream,gold,gold)+'</g>';
    else if(kind==='sun')inner=idx%2?'<g transform="translate(0,'+(drop+6)+')">'+bead(acc,cream,2.6)+'</g>':'<g transform="translate(0,'+(drop+8)+')">'+sunDisc(gold,cream)+'</g>';
    else if(kind==='leaf')inner=idx%2?'<g transform="translate(0,'+(drop+6)+')">'+bead(gold,cream,2.6)+'</g>':'<g transform="translate(0,'+(drop+7)+')">'+leafShape(acc,cream)+'</g>';
    else inner='<g transform="translate(0,'+(drop+4)+')">'+bead(gold,cream,3.6)+'</g>';
    s+='<line x1="'+x+'" y1="'+y.toFixed(1)+'" x2="'+x+'" y2="'+(y+drop).toFixed(1)+'" stroke="'+gold+'" stroke-width="1.1"/><g transform="translate('+x+','+y.toFixed(1)+')">'+inner+'</g>';
  });
  s+='<g transform="translate(4,'+(y0+1)+')">'+tassel(gold)+'</g><g transform="translate('+(W-4)+','+(y0+1)+')">'+tassel(gold)+'</g>';
  s+='</svg>';
  s=s.replace(/^(<svg[^>]*>)/,'$1<g style="filter:drop-shadow(0 1px 2px rgba(0,0,0,.26))">').replace('</svg>','</g></svg>');
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
}

var KIND={ '17-ramadan':'lantern','18-eid-fitr':'crescent','19-eid-adha':'ram','20-mawlid':'flags',
  '11-christmas':'bauble','12-newyear':'bauble','21-valentine':'heart','22-mothers-day':'heart',
  '23-school':'flags','24-white-friday':'bauble',
  '13-winter':'snow','14-spring':'blossom','15-summer':'sun','16-autumn':'leaf' };

var GREET={
  '17-ramadan':['رمضان كريم','شهر الخير والبركة'],
  '18-eid-fitr':['كل عام وأنتم بخير','عيد فطر مبارك'],
  '19-eid-adha':['كل عام وأنتم بخير','عيد أضحى مبارك'],
  '20-mawlid':['المولد النبوي','كل عام وأنتم بخير'],
  '11-christmas':['Merry Christmas','عيد ميلاد سعيد'],
  '12-newyear':['Happy New Year','كل سنة وأنتم طيبين'],
  '21-valentine':['Happy Valentine\u2019s','عيد حب سعيد'],
  '22-mothers-day':['كل سنة وأنتي طيبة','عيد أم سعيد'],
  '23-school':['بالتوفيق في الدراسة','عام دراسي سعيد'],
  '24-white-friday':['الجمعة البيضاء','خصومات الموسم'],
  '14-spring':['أهلاً بالربيع','الدنيا بتتجدّد'],
  '15-summer':['أهلاً بالصيف','خفيف وهادي'],
  '16-autumn':['أهلاً بالخريف','ألوان دافية'],
  '13-winter':['أهلاً بالشتا','دفا وهدوء']
};

window.MODIVA_GARLAND=function(t){
  if(!t)return '';
  var k=KIND[t.id];if(!k)return '';
  try{return build(t,k)}catch(e){return ''}
};
window.MODIVA_GREET=function(t){
  if(!t)return null;
  var g=GREET[t.id];if(!g)return null;
  var v=t.vars||{};
  return {title:g[0],sub:g[1]||'',gold:v.gold||'#C9A227',cream:v.cream||'#F6E9CB',deep:v.bg||'#0E2A2E',acc:v.acc||'#13343A',head:t.head||'Almarai'};
};
})();
