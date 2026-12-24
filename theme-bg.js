/* MODIVA season background images.
   Builds a soft, abstract SVG scene per theme from its own palette (no stock photos, no people).
   window.MODIVA_BG(theme) -> data URI usable in CSS background-image. */
(function(){
  var CACHE={};

  function rgb(hex){hex=String(hex||'#000').replace('#','');if(hex.length===3)hex=hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
    return [parseInt(hex.slice(0,2),16),parseInt(hex.slice(2,4),16),parseInt(hex.slice(4,6),16)]}
  function mix(a,b,t){var A=rgb(a),B=rgb(b);return '#'+A.map(function(v,i){return ('0'+Math.round(v+(B[i]-v)*t).toString(16)).slice(-2)}).join('')}
  function lum(hex){var c=rgb(hex);return (0.2126*c[0]+0.7152*c[1]+0.0722*c[2])/255}

  var MOTIF={
    '01-cream':'arcs','02-noir':'arcs','03-pure':'arcs','04-sage':'blossom','05-navy':'waves',
    '06-nude':'arcs','07-emerald':'blossom','08-stone':'arcs','09-plum':'arcs','10-burgundy':'arcs',
    '11-christmas':'pines','12-newyear':'stars','13-winter':'snow','14-spring':'blossom',
    '15-summer':'sun','16-autumn':'leaves','17-ramadan':'crescent','18-eid-fitr':'crescent',
    '19-eid-adha':'crescent','20-mawlid':'crescent','21-valentine':'heart','22-mothers-day':'flowers',
    '23-school':'stars','24-white-friday':'burst'
  };

  function leafPath(x,y,s,r,fill,op){
    return '<g transform="translate('+x+' '+y+') rotate('+r+') scale('+s+')" opacity="'+op+'">'
      +'<path d="M0 0C14 4 22 14 22 26 22 38 14 46 0 46-14 46-22 38-22 26-22 14-14 4 0 0Z" fill="'+fill+'"/>'
      +'<path d="M0 6V40" stroke="'+mix(fill,'#000000',0.25)+'" stroke-width="1.4" opacity=".5"/></g>';
  }
  function heartPath(x,y,s,fill,op){
    return '<g transform="translate('+x+' '+y+') scale('+s+')" opacity="'+op+'">'
      +'<path d="M0 22C-16 8-24 0-24-9c0-8 6-13 13-13 5 0 9 3 11 7 2-4 6-7 11-7 7 0 13 5 13 13 0 9-8 17-24 31Z" fill="'+fill+'"/></g>';
  }
  function starPath(x,y,s,fill,op){
    return '<g transform="translate('+x+' '+y+') scale('+s+')" opacity="'+op+'">'
      +'<path d="M0-14 3.4-4.6 13-4.2 5.4 1.8 8 11 0 5.6-8 11-5.4 1.8-13-4.2-3.4-4.6Z" fill="'+fill+'"/></g>';
  }
  function pinePath(x,y,s,fill,op){
    return '<g transform="translate('+x+' '+y+') scale('+s+')" opacity="'+op+'">'
      +'<path d="M0-90 26-40 14-40 38 6 20 6 44 54-44 54-20 6-38 6-14-40-26-40Z" fill="'+fill+'"/>'
      +'<rect x="-5" y="54" width="10" height="22" fill="'+fill+'"/></g>';
  }
  function blossomPath(x,y,s,fill,op){
    return '<g transform="translate('+x+' '+y+') scale('+s+')" opacity="'+op+'">'
      +'<circle cx="0" cy="-11" r="8" fill="'+fill+'"/><circle cx="10" cy="-3" r="8" fill="'+fill+'"/>'
      +'<circle cx="6" cy="9" r="8" fill="'+fill+'"/><circle cx="-6" cy="9" r="8" fill="'+fill+'"/>'
      +'<circle cx="-10" cy="-3" r="8" fill="'+fill+'"/><circle cx="0" cy="0" r="4.5" fill="'+mix(fill,'#000000',0.2)+'"/></g>';
  }

  function scene(t){
    var v=t.vars||{},bg=v.bg||'#FAF4EA',acc=v.acc||'#20150F',car=v.caramel||v.gold||acc,gold=v.gold||car;
    var dark=lum(bg)<0.35;
    var top=dark?mix(bg,'#FFFFFF',0.07):mix(bg,'#FFFFFF',0.45);
    var mid=dark?mix(bg,'#FFFFFF',0.02):bg;
    var bot=dark?mix(bg,'#000000',0.25):mix(bg,car,0.22);
    var glow=dark?mix(gold,'#FFFFFF',0.25):mix(gold,'#FFFFFF',0.45);
    var ink=dark?'#FFFFFF':'#3A2412';
    var m=MOTIF[t.id]||'arcs';
    var W=1200,H=1800;
    var s='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid slice">';
    s+='<defs>'
      +'<linearGradient id="sky" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="'+top+'"/><stop offset=".55" stop-color="'+mid+'"/><stop offset="1" stop-color="'+bot+'"/></linearGradient>'
      +'<radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="'+glow+'" stop-opacity=".85"/><stop offset=".55" stop-color="'+glow+'" stop-opacity=".28"/><stop offset="1" stop-color="'+glow+'" stop-opacity="0"/></radialGradient>'
      +'<linearGradient id="veil" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="'+mid+'" stop-opacity="0"/><stop offset="1" stop-color="'+bot+'" stop-opacity=".55"/></linearGradient>'
      +'<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="26"/></filter>'
      +'<filter id="soft2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="10"/></filter>'
      +'</defs>';
    s+='<rect width="'+W+'" height="'+H+'" fill="url(#sky)"/>';
    // light in the corner
    s+='<circle cx="'+(m==='heart'?880:230)+'" cy="300" r="520" fill="url(#sun)" filter="url(#soft)"/>';
    // horizon haze
    s+='<ellipse cx="600" cy="1500" rx="900" ry="380" fill="'+mix(bot,gold,0.25)+'" opacity="'+(dark?0.35:0.5)+'" filter="url(#soft)"/>';

    var i,out='';
    if(m==='leaves'){
      out+=leafPath(120,1330,3.1,18,mix(car,'#000000',0.1),0.5);
      out+=leafPath(300,1420,2.2,-32,gold,0.42);
      out+=leafPath(1010,1300,2.9,-14,mix(car,'#000000',0.2),0.45);
      out+=leafPath(880,1470,1.8,42,gold,0.5);
      out+=leafPath(560,1520,1.4,-8,mix(car,'#FFFFFF',0.15),0.4);
      for(i=0;i<16;i++){var x=((i*173)%1120)+40,y=((i*311)%1180)+320;out+=leafPath(x,y,0.55+(i%4)*0.18,(i*37)%360,gold,0.30)}
    }else if(m==='heart'){
      out+=heartPath(230,1250,3.4,mix(car,'#FFFFFF',0.15),0.42);
      out+=heartPath(930,1390,2.3,mix(car,'#000000',0.1),0.30);
      out+=heartPath(620,1520,1.2,gold,0.35);
      for(i=0;i<14;i++){var x2=((i*211)%1100)+50,y2=((i*277)%1150)+280;out+=heartPath(x2,y2,0.45+(i%3)*0.2,(i*23)%360,gold,0.26)}
    }else if(m==='pines'){
      var pine=v.sage||acc;
      out+=pinePath(160,1420,2.6,mix(pine,'#000000',0.25),0.55);
      out+=pinePath(400,1470,1.9,mix(pine,'#000000',0.10),0.45);
      out+=pinePath(1000,1430,2.9,mix(pine,'#000000',0.30),0.55);
      out+=pinePath(790,1500,1.5,mix(pine,'#000000',0.05),0.4);
      for(i=0;i<18;i++){var x3=((i*197)%1100)+50,y3=((i*241)%900)+180;out+=starPath(x3,y3,0.5+(i%3)*0.25,gold,0.4)}
    }else if(m==='snow'){
      out+='<path d="M0 1500c180-70 300 20 460-20s260-90 420-40 200 60 320 20v360H0Z" fill="'+mix(bg,'#FFFFFF',dark?0.25:0.6)+'" opacity=".75"/>';
      out+='<path d="M0 1600c200-60 340 30 520-10s280-70 420-20 180 40 260 10v230H0Z" fill="'+mix(bg,'#FFFFFF',dark?0.35:0.8)+'" opacity=".85"/>';
      for(i=0;i<26;i++){var x4=((i*167)%1120)+40,y4=((i*263)%1300)+120,r=2+(i%4)*1.6;out+='<circle cx="'+x4+'" cy="'+y4+'" r="'+r+'" fill="#FFFFFF" opacity="'+(0.25+(i%5)*0.1)+'"/>'}
    }else if(m==='stars'){
      for(i=0;i<28;i++){var x5=((i*181)%1120)+40,y5=((i*257)%1250)+100;out+=starPath(x5,y5,0.4+(i%4)*0.3,gold,0.35+(i%4)*0.1)}
      out+='<circle cx="980" cy="360" r="90" fill="'+gold+'" opacity=".22" filter="url(#soft2)"/>';
      out+='<path d="M0 1560c220-40 380 40 560 0s300-60 480-20 160 40 160 40v260H0Z" fill="'+mix(bot,gold,0.2)+'" opacity=".5"/>';
    }else if(m==='sun'){
      out+='<circle cx="600" cy="470" r="230" fill="'+mix(gold,'#FFFFFF',0.35)+'" opacity=".55" filter="url(#soft)"/>';
      out+='<circle cx="600" cy="470" r="120" fill="'+mix(gold,'#FFFFFF',0.6)+'" opacity=".75"/>';
      out+='<path d="M0 1460c160-40 300 30 480 0s320-50 480-10 160 30 240 10v340H0Z" fill="'+mix(bot,gold,0.3)+'" opacity=".45"/>';
      out+='<path d="M0 1600c200-30 320 20 520 0s300-40 480-10 140 20 200 10v200H0Z" fill="'+mix(bot,gold,0.15)+'" opacity=".4"/>';
    }else if(m==='blossom'){
      out+='<path d="M-40 1480c220-120 420-40 520 40s260 90 420 20 240-40 320 10v250H-40Z" fill="'+mix(bg,car,0.18)+'" opacity=".55"/>';
      out+='<path d="M0 1330c180 40 300 140 420 190" stroke="'+mix(car,'#000000',0.15)+'" stroke-width="9" fill="none" opacity=".35"/>';
      for(i=0;i<20;i++){var x6=((i*193)%1100)+60,y6=((i*229)%1150)+300;out+=blossomPath(x6,y6,0.7+(i%4)*0.35,i%3?gold:mix(car,'#FFFFFF',0.3),0.42)}
    }else if(m==='crescent'){
      out+='<circle cx="870" cy="380" r="120" fill="'+mix(gold,'#FFFFFF',0.35)+'" opacity=".8"/>';
      out+='<circle cx="915" cy="345" r="105" fill="'+mid+'" opacity="1"/>';
      for(i=0;i<9;i++){var x7=180+i*118;out+='<line x1="'+x7+'" y1="0" x2="'+x7+'" y2="'+(120+(i%3)*40)+'" stroke="'+gold+'" stroke-width="2" opacity=".35"/>'
        +'<g opacity=".55"><path d="M'+(x7-26)+' '+(150+(i%3)*40)+'h52l-10 44h-32Z" fill="'+gold+'"/><circle cx="'+x7+'" cy="'+(200+(i%3)*40)+'" r="7" fill="'+mix(gold,'#FFFFFF',0.5)+'"/></g>'}
      out+='<path d="M0 1500c240-60 420 30 620-10s340-50 580-10v320H0Z" fill="'+mix(bot,acc,0.3)+'" opacity=".45"/>';
      for(i=0;i<7;i++){out+='<path d="M'+(90+i*160)+' 1500v-220a60 60 0 0 1 120 0v220Z" fill="'+mix(bot,gold,0.25)+'" opacity=".35"/>'}
    }else if(m==='flowers'){
      for(i=0;i<16;i++){var x8=((i*207)%1080)+60,y8=((i*271)%1100)+420;out+=blossomPath(x8,y8,0.9+(i%3)*0.4,i%2?mix(car,'#FFFFFF',0.25):gold,0.4)}
      out+='<path d="M0 1540c200-50 340 30 520 0s320-40 500-10v270H0Z" fill="'+mix(bg,car,0.2)+'" opacity=".5"/>';
    }else if(m==='waves'){
      out+='<path d="M0 1420c180-60 320 40 500 0s320-60 480-10 140 40 220 20v370H0Z" fill="'+mix(bot,acc,0.2)+'" opacity=".4"/>';
      out+='<path d="M0 1560c200-40 340 30 520 0s300-40 460-10 140 20 220 10v240H0Z" fill="'+mix(bot,acc,0.1)+'" opacity=".35"/>';
      out+='<path d="M0 1680c220-30 360 20 540 0s300-20 460-5 140 10 200 5v120H0Z" fill="'+mix(bot,acc,0.05)+'" opacity=".3"/>';
    }else if(m==='burst'){
      for(i=0;i<22;i++){var a=i*(360/22)*Math.PI/180;out+='<line x1="600" y1="1420" x2="'+(600+Math.cos(a)*900)+'" y2="'+(1420+Math.sin(a)*900)+'" stroke="'+gold+'" stroke-width="6" opacity=".12"/>'}
      out+='<circle cx="600" cy="1420" r="150" fill="'+gold+'" opacity=".18" filter="url(#soft2)"/>';
    }else{ // arcs
      out+='<circle cx="180" cy="1450" r="420" fill="'+mix(bg,car,0.10)+'" opacity=".55"/>';
      out+='<circle cx="1030" cy="1560" r="360" fill="'+mix(bg,gold,0.12)+'" opacity=".5"/>';
      out+='<circle cx="620" cy="1660" r="300" fill="'+mix(bg,car,0.16)+'" opacity=".35"/>';
      out+='<circle cx="900" cy="380" r="200" fill="'+glow+'" opacity=".18" filter="url(#soft)"/>';
    }
    s+=out;
    s+='<rect width="'+W+'" height="'+H+'" fill="url(#veil)"/>';
    // fine grain so it reads as a printed image, not a flat gradient
    s+='<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>';
    s+='<rect width="'+W+'" height="'+H+'" filter="url(#grain)" opacity="'+(dark?0.10:0.06)+'"/>';
    s+='</svg>';
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
  }

  window.MODIVA_BG=function(t){
    if(!t||!t.id)return '';
    if(CACHE[t.id])return CACHE[t.id];
    var uri='';
    try{uri=scene(t)}catch(e){uri=''}
    CACHE[t.id]=uri;
    return uri;
  };
})();
