/* Sakugame — cartes v2 (b351) : contour métallique épais, photo pleine avec fondu sombre, barre de séparation
   avec les étoiles de niveau au centre, plaque numéro / rareté en bas. Miniatures : pas de numéro, rareté
   dans une languette en haut. Éditions spéciales : Hoshi (cinéma, rouge et or) et The Strongest (noir et or,
   nuages d'emaki façon yōkai).
   Remplace window.sakuBasicCard et window.sakuStrongestCard ; mêmes signatures, même cadre SVG 260 × 372. */
(function(){'use strict';
var W=260,H=372,serial=0;
var OUT='M20.8 0 H239.2 L260 20.8 V351.2 L239.2 372 H20.8 L0 351.2 V20.8 Z';
window.SAKU_CARD_OUTLINE=OUT;
var RAR={
  common:{r1:'#dde6ef',r2:'#5d6b7e',f1:'#a1b4c8',f2:'#6a7a92',b0:'#1e2631',L:'C'},
  uncommon:{r1:'#9ff5c2',r2:'#237a4b',f1:'#3eeeb5',f2:'#14b688',b0:'#073a2b',L:'U'},
  rare:{r1:'#9edcff',r2:'#1d57a8',f1:'#52e8ff',f2:'#149adb',b0:'#08354a',L:'R'},
  epic:{r1:'#dcc6ff',r2:'#5f35c4',f1:'#c49fff',f2:'#7e52e4',b0:'#1c103f',L:'E'},
  legendary:{r1:'#ffe7a8',r2:'#c97b0c',f1:'#ffd06e',f2:'#f09c17',b0:'#372406',L:'L'},
  mythic:{r1:'#ffb3df',r2:'#7a5cff',f1:'#ffb3df',f2:'#7a8dff',b0:'#0d1022',L:'M'},
  special:{r1:'#fff3d1',r2:'#7d5a1e',f1:'#fff0c4',f2:'#c99a3a',b0:'#1c140a',L:'S'}
};
var RAINBOW=['#ff4d6d','#ff9f45','#ffe45e','#5ee08a','#4dd8ff','#5b8cff','#b48cff','#ff6fd8'];
var STAR='M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';
var CLOUD='<path d="M14 46c-8 0-10-10-3-12 1-9 12-11 17-5 3-12 20-15 27-4 5-9 21-9 25 3 9-5 21 1 19 11 8 0 11 7 6 7"/>'+
  '<path d="M36 40c-6 0-7-8-1-8 4 0 5 5 1 5"/><path d="M64 34c-7-1-7-11 1-11 6 0 7 7 2 8-3 0-4-3-1-4"/><path d="M94 40c-5 0-6-7 0-7 4 0 4 5 0 4"/>'+
  '<path d="M2 52h96c10 0 14-4 14-8 0-5-6-6-8-3-2 2 0 5 3 4"/><path d="M112 52h24"/>';

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function hex(c){c=c.replace('#','');return [parseInt(c.slice(0,2),16),parseInt(c.slice(2,4),16),parseInt(c.slice(4,6),16)];}
function mix(a,b,t){var x=hex(a),y=hex(b);return '#'+x.map(function(v,i){return ('0'+Math.round(v*t+y[i]*(1-t)).toString(16)).slice(-2);}).join('');}
function stops(list){var n=list.length;return list.map(function(c,i){var col=Array.isArray(c)?c[0]:c,o=Array.isArray(c)?c[1]:(i/(n-1));return '<stop offset="'+(+o).toFixed(3)+'" stop-color="'+col+'"/>';}).join('');}
function lg(id,x1,y1,x2,y2,list){return '<linearGradient id="'+id+'" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'">'+stops(list)+'</linearGradient>';}
function pts(a){return a.map(function(p){return (+p[0]).toFixed(2)+','+(+p[1]).toFixed(2);}).join(' ');}
function chamferRect(x,y,w,h,cx,cy){return 'M'+(x+cx)+' '+y+' H'+(x+w-cx)+' L'+(x+w)+' '+(y+cy)+' V'+(y+h-cy)+' L'+(x+w-cx)+' '+(y+h)+' H'+(x+cx)+' L'+x+' '+(y+h-cy)+' V'+(y+cy)+' Z';}

var canvas=null;
function measure(text,font){try{canvas=canvas||document.createElement('canvas');var ctx=canvas.getContext('2d');ctx.font=font;return ctx.measureText(text).width;}catch(e){return text.length*parseFloat(font.match(/(\d+(?:\.\d+)?)px/)[1])*.62;}}
function fitText(text,max,size,min,weight,family,spacing){
  for(var n=size;n>=min;n-=.5){if(measure(text,weight+' '+n+'px '+family)+Math.max(0,text.length-1)*n*spacing<=max)return {size:n,fits:true};}
  return {size:min,fits:false};
}
function splitTwo(text){var w=text.split(' ');if(w.length<2)return [text];var best=null;for(var i=1;i<w.length;i++){var a=w.slice(0,i).join(' '),b=w.slice(i).join(' '),d=Math.abs(a.length-b.length);if(!best||d<best.d)best={a:a,b:b,d:d};}return [best.a,best.b];}

function levelOf(id,settings){
  var lev=settings&&settings.level;
  if(lev==null){try{var counts=window.sakuCardLevelCounts&&typeof cardState!=='undefined'&&window.sakuCardLevelCounts(cardState,id);lev=counts?([3,2,1].find(function(k){return counts[k]>0;})||0):0;}catch(e){lev=0;}}
  return Math.max(0,Math.min(3,Number(lev)||0));
}
function safeUrl(u){u=String(u||'');return /^(https?:|data:image\/|\/|\.\/)/i.test(u)?u:'';}

/* Thèmes : couleurs de la carte selon la rareté ou l'édition. */
function theme(rarity,ed){
  var r=RAR[rarity]||RAR.common,t={r1:r.r1,r2:r.r2,f1:r.f1,f2:r.f2,b0:r.b0,letter:r.L,rarity:rarity,ed:ed||''};
  t.inner=mix(r.b0,'#05080f',.85);t.fade=mix(r.b0,'#05080f',.6);
  t.name='#ffffff';t.series=mix(r.f1,'#dfe8f2',.7);
  t.nameFont="'Outfit',system-ui,sans-serif";t.nameWeight=800;t.nameSpacing=.02;t.seriesSpacing=.1;
  t.ano=[mix(r.f2,'#0b1628',.55),mix(r.f2,'#05080f',.22)];t.anoText='#ffffff';t.anoBorder=null;
  t.alet=rarity==='mythic'?['#ffb3df','#9edcff','#ffe7a8']:[r.f1,r.f2];t.aletText='#081222';t.aletHoriz=rarity==='mythic';
  t.tab=[mix(r.f1,r.r2,.7),mix(r.r2,'#000000',.85)];t.tabText='#ffffff';
  t.numFont="'Outfit',system-ui,sans-serif";t.letFont="'Outfit',system-ui,sans-serif";
  if(rarity==='mythic')t.tab=['#c0508f','#3f78b8','#b08a3a'];
  if(rarity==='special')t.tab=['#c99a3a','#6b4a14'];
  if(ed){t.r1='#ffe7a8';t.r2='#8a6420';t.letFont="'Noto Serif CJK JP','Noto Sans CJK JP','Hiragino Mincho ProN','Yu Mincho',serif";t.numFont="Georgia,'Times New Roman',serif";}
  if(ed==='strongest'){
    t.inner='#0a0806';t.fade='#0a0806';t.name='#f7e6b8';t.series='#c9a24a';t.nameWeight=900;t.nameSpacing=.06;t.seriesSpacing=.16;
    t.ano=['#1b150c','#070504'];t.anoText='#f0d690';t.anoBorder=['#f3d27e','#a8781f','#f3d27e'];
    t.alet=['#f6dc93','#a8781f'];t.aletText='#120c04';t.aletHoriz=false;t.letter='強';
    t.tab=['#fbe7a8','#b8862a'];t.tabText='#120c04';t.tag='STRONGEST';
  }else if(ed==='hyoka'){
    t.r1='#eaf4ff';t.r2='#7d8fe6';t.inner='#f1f5ff';t.fade='#f1f5ff';t.name='#1b2552';t.series='#6a52c2';t.nameWeight=900;t.nameSpacing=.06;t.seriesSpacing=.16;
    t.ano=['#ffffff','#dfe7ff'];t.anoText='#1b2552';t.anoBorder=['#eaf4ff','#7d8fe6','#eaf4ff'];
    t.alet=['#a9bcff','#5a52c2'];t.aletText='#0b1230';t.aletHoriz=false;t.letter='氷';
    t.tab=['#d3e6ff','#6a72d8'];t.tabText='#0b1230';t.tag='HYŌKA';
  }else if(ed==='kizuna'){   /* Arena seulement : le cadre et la photo sont dans kizuna/arena/<nom>.webp */
    t.r1=t.r2='#ffaa00';t.inner='#070c1f';t.fade='#05070f';t.name='#ffffff';t.series='#ffaa00';t.nameWeight=900;t.nameSpacing=.06;t.seriesSpacing=.16;
    t.ano=['#101d4a','#05070d'];t.anoText='#ffffff';t.anoBorder=['#5b8dff','#2f62e6','#5b8dff'];
    t.alet=['#ffc64a','#f28a00'];t.aletText='#0a0a0b';t.aletHoriz=false;t.letter='絆';t.tab=['#ffc64a','#f28a00'];t.tabText='#0a0a0b';t.tag='KIZUNA';
  }else if(ed==='hoshi'){
    t.inner='#3b0b16';t.fade='#3b0b16';t.name='#f6e3b0';t.series='#d9a94a';t.nameFont="Georgia,'Times New Roman',serif";t.nameWeight=700;t.nameSpacing=.1;t.seriesSpacing=.18;
    t.ano=['#2a060d','#150206'];t.anoText='#f3dca2';t.anoBorder=['#f3d27e','#a8781f','#f3d27e'];
    t.alet=['#c42638','#7d0f1e'];t.aletText='#ffe7a8';t.aletHoriz=false;t.letter='星';
    t.tab=['#c42638','#6d0d1a'];t.tabText='#ffe7a8';t.tag='HOSHI';
  }
  return t;
}

/* Contour + fond intérieur. Renvoie la géométrie de la zone intérieure. */
function frame(u,t){
  var pad=t.ed==='strongest'?3.1:t.ed==='hoshi'?3.6:6.76,d='',b='';
  var grad=t.ed==='strongest'?['#fff0c0',['#b8862a',.22],['#4a3410',.5],['#b8862a',.78],['#fff0c0',1]]:
    t.ed==='hoshi'?['#fff1c4',['#c9962e',.25],['#7a5414',.5],['#c9962e',.75],['#fff1c4',1]]:
    t.ed==='hyoka'?['#f4faff',['#a9c8ff',.25],['#5a52c2',.5],['#a9c8ff',.75],['#f4faff',1]]:
    t.rarity==='mythic'?RAINBOW.concat(['#ff4d6d']):
    t.rarity==='special'?['#fff3d1',['#7d5a1e',.3],['#1c140a',.5],['#7d5a1e',.7],['#fff3d1',1]]:
    [t.r1,[t.r2,.5],[t.r1,1]];
  d+=lg('fr'+u,.22,0,.78,1,grad);
  b+='<path d="'+OUT+'" fill="url(#fr'+u+')"/>';
  var x=pad,y=pad,w=W-2*pad,h=H-2*pad,cx=w*.07,cy=h*.05,inner=chamferRect(x,y,w,h,cx,cy);
  d+='<clipPath id="in'+u+'"><path d="'+inner+'"/></clipPath>';
  if(t.ed==='strongest'){d+='<radialGradient id="ib'+u+'" cx=".5" cy="1" r=".75">'+stops([['#1c150b',0],['#0a0806',.7],['#0a0806',1]])+'</radialGradient>';b+='<path d="'+inner+'" fill="url(#ib'+u+')"/>';}
  else if(t.ed==='hoshi'){d+='<radialGradient id="ib'+u+'" cx=".5" cy="1" r=".9">'+stops([['#6b1426',0],['#3b0b16',.6],['#22050c',1]])+'</radialGradient>';b+='<path d="'+inner+'" fill="url(#ib'+u+')"/>';}
  else b+='<path d="'+inner+'" fill="'+t.inner+'"/>';
  return {d:d,b:b,x:x,y:y,w:w,h:h};
}

/* Photo (pleine, fondu sombre en bas). */
function photo(u,t,box,url,mini,bottom,initial){
  var d='',b='',px,py,pw,ph,clip;
  if(t.ed==='hoshi'){px=box.x+16.6;py=box.y+9.4;pw=box.w-33.2;}
  else if(t.ed==='strongest'){px=box.x+10.9;py=box.y+10.9;pw=box.w-21.8;}
  else{px=box.x+8.32;py=box.y+8.32;pw=box.w-16.64;}
  ph=bottom-py;
  clip=t.ed==='hoshi'?'M'+px+' '+py+' h'+pw+' v'+ph+' h'+(-pw)+' Z':
    'M'+(px+pw*.06)+' '+py+' H'+(px+pw*.94)+' L'+(px+pw)+' '+(py+(t.ed==='strongest'?pw*.045*1.6:pw*.06))+' V'+(py+ph)+' H'+px+' V'+(py+(t.ed==='strongest'?pw*.045*1.6:pw*.06))+' Z';
  d+='<clipPath id="pc'+u+'"><path d="'+clip+'"/></clipPath>';
  d+=lg('pf'+u,0,0,0,1,[['#000000',0],['#000000',t.ed==='hoshi'?.66:.62],[t.fade,1]]).replace(/stop-color="#000000"/g,'stop-color="#000000" stop-opacity="0"');
  var attr=mini?'data-saku-src':'href';
  b+='<g clip-path="url(#pc'+u+')"><rect x="'+px+'" y="'+py+'" width="'+pw+'" height="'+ph+'" fill="'+mix(t.f1,'#0a1628',.32)+'"/>'+
    (initial?'<text x="'+(px+pw/2)+'" y="'+(py+ph*.5)+'" dy=".35em" text-anchor="middle" fill="'+mix(t.f1,'#ffffff',.55)+'" fill-opacity=".45" style="font-family:Outfit,system-ui,sans-serif;font-weight:900;font-size:'+(pw*.42).toFixed(0)+'px">'+esc(initial)+'</text>':'')+
    (url?'<image '+attr+'="'+esc(url)+'" x="'+px+'" y="'+py+'" width="'+pw+'" height="'+ph+'" preserveAspectRatio="xMidYMid slice"/>':'')+
    '<rect x="'+px+'" y="'+py+'" width="'+pw+'" height="'+ph+'" fill="url(#pf'+u+')"/></g>';
  if(t.ed==='hoshi')b+='<rect x="'+(px-1.6)+'" y="'+(py-1.6)+'" width="'+(pw+3.2)+'" height="'+(ph+1.6)+'" fill="none" stroke="#22050c" stroke-width="2"/><rect x="'+(px-.6)+'" y="'+(py-.6)+'" width="'+(pw+1.2)+'" height="'+(ph+.6)+'" fill="none" stroke="#e8c469" stroke-width="1.3"/>';
  if(t.ed==='strongest')b+='<path d="'+clip+'" fill="none" stroke="#d8b05a" stroke-width="1.6"/>';
  return {d:d,b:b,x:px,y:py,w:pw,h:ph};
}

/* Perforations de pellicule (Hoshi). */
function reel(u,box,bottom){
  var top=box.y+9.4,h=bottom-top,d='',b='',hole='';
  d+='<pattern id="rp'+u+'" x="0" y="'+top+'" width="10" height="10.9" patternUnits="userSpaceOnUse"><rect x="0" y="0" width="10" height="5.7" rx=".8" fill="#e8c469" fill-opacity=".42"/></pattern>';
  d+=lg('rm'+u,0,0,0,1,[['#ffffff',0],['#ffffff',.78],['#000000',1]]);
  d+='<mask id="rk'+u+'" maskUnits="userSpaceOnUse" x="0" y="0" width="260" height="372"><rect x="0" y="'+top+'" width="260" height="'+h+'" fill="url(#rm'+u+')"/></mask>';
  hole='<rect x="'+(box.x+4)+'" y="'+top+'" width="6.8" height="'+h+'" fill="url(#rp'+u+')"/><rect x="'+(box.x+box.w-10.8)+'" y="'+top+'" width="6.8" height="'+h+'" fill="url(#rp'+u+')"/>';
  b='<g mask="url(#rk'+u+')">'+hole+'</g>';
  return {d:d,b:b};
}

/* Nuages façon emaki (The Strongest). */
function clouds(u,box,mini){
  function cloud(x,y,w,sx,sy,op){var s=w/140;return '<g transform="translate('+x+' '+y+') scale('+(s*sx)+' '+(s*sy)+')" opacity="'+op+'" fill="none" stroke="#e2bb63" stroke-width="'+(2.4/ (s<.6?.8:1))+'" stroke-linecap="round" stroke-linejoin="round">'+CLOUD+'</g>';}
  var b=cloud(box.x-13,box.y-3.9+ (93.6/140*56),93.6,1,-1,.95)+cloud(box.x+box.w+15.6,box.y-2.6+(83.2/140*56),83.2,-1,-1,.95);
  var back=mini?'':cloud(box.x+57.2,box.y+box.h+5.7-(166.4/140*56),166.4,1,1,.16);
  return {front:'<g clip-path="url(#in'+u+')">'+b+'</g>',back:back?'<g clip-path="url(#in'+u+')">'+back+'</g>':''};
}

/* Barre de séparation + étoiles de niveau. */
function sepBar(u,t,box,y,level,mini){
  var d='',b='',h=3.9,x1=box.x,x2=box.x+box.w;
  if(!t.ed&&t.rarity==='mythic'){
    d+=lg('sb'+u,0,0,1,0,['#ff4d6d','#ff9f45','#ffe45e','#5ee08a','#4dd8ff','#5b8cff','#b48cff','#ff6fd8','#ff4d6d']);
    d+=lg('sg'+u,0,0,0,1,[['#ffffff',0],['#000000',1]]).replace(/stop-color="#ffffff"/,'stop-color="#ffffff" stop-opacity=".4"').replace(/stop-color="#000000"/,'stop-color="#000000" stop-opacity=".4"');
    b+='<rect x="'+x1+'" y="'+(y-h/2)+'" width="'+(x2-x1)+'" height="'+h+'" fill="url(#sb'+u+')"/><rect x="'+x1+'" y="'+(y-h/2)+'" width="'+(x2-x1)+'" height="'+h+'" fill="url(#sg'+u+')"/>';
  }else{
    var g=!t.ed&&t.rarity==='special'?['#fff3d1',['#c99a3a',.45],['#7d5a1e',1]]:[mix(t.r1,t.r2,.75),[t.r2,.6],[mix(t.r2,'#000000',.55),1]];
    d+=lg('sb'+u,0,0,0,1,g);
    b+='<rect x="'+x1+'" y="'+(y-h/2+.9)+'" width="'+(x2-x1)+'" height="'+h+'" fill="#000" opacity=".55"/>';
    b+='<rect x="'+x1+'" y="'+(y-h/2)+'" width="'+(x2-x1)+'" height="'+h+'" fill="url(#sb'+u+')"/>';
  }
  var size=mini?20.8:16.6,gap=mini?1.3:1.3,on=level===3?t.r1:mix(t.r1,t.r2,.7),offFill=mix(t.r2,'#05070c',.45),offStroke=t.r1;
  if(!t.ed&&t.rarity==='mythic'&&level<3)on='#ffe45e';
  var halo=mix(t.inner,'#000000',.8),onStroke=t.r2;
  if(t.ed==='hyoka'){on='#f6c744';offFill='#d5ddf7';offStroke='#8e9ad8';onStroke='#6a52c2';halo='#f1f5ff';}
  var total=size*3+gap*2+size*.12,sx=W/2-total/2;
  d+='<radialGradient id="sh'+u+'" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="'+halo+'"/><stop offset="1" stop-color="'+halo+'" stop-opacity="0"/></radialGradient>';
  b+='<ellipse cx="'+W/2+'" cy="'+y+'" rx="'+(total/2+size*.75)+'" ry="'+(size*.85)+'" fill="url(#sh'+u+')"/>';
  for(var i=0;i<3;i++){
    var s=i===1?size*1.12:size,x=sx+i*(size+gap)+(i===2?size*.12:0),yy=y-s/2-(i===1?1.6:0),k=s/24,lit=i<level;
    b+='<path transform="translate('+x.toFixed(2)+' '+yy.toFixed(2)+') scale('+k.toFixed(4)+')" d="'+STAR+'" fill="'+(lit?on:offFill)+'" stroke="'+(lit?onStroke:offStroke)+'" stroke-opacity="'+(lit?1:.6)+'" stroke-width="'+(lit?1.6:1.2)+'" stroke-linejoin="round"/>';
  }
  return {d:d,b:b};
}

/* Nom + série. */
function names(t,name,series,y1,mini,sz){
  var fam=t.nameFont,max=sz?sz.max:mini?232:212,size=sz?sz.name:mini?27.6:21.8,b='';
  var f=fitText(name,max,size,mini?13:12,t.nameWeight,fam,t.nameSpacing),lines=[name],ny=y1;
  if(!f.fits&&name.indexOf(' ')>0){lines=splitTwo(name);var g1=fitText(lines[0],max,size*.82,12,t.nameWeight,fam,t.nameSpacing),g2=fitText(lines[1],max,size*.82,12,t.nameWeight,fam,t.nameSpacing);f={size:Math.min(g1.size,g2.size)};}
  var style='font-family:'+fam.replace(/"/g,"'")+';font-weight:'+t.nameWeight+';letter-spacing:'+(t.nameSpacing*f.size).toFixed(2)+'px';
  if(lines.length===2){
    b+='<text x="130" y="'+(ny-f.size*.95)+'" text-anchor="middle" class="cname v2" fill="'+t.name+'" style="fill:'+t.name+';font-size:'+f.size+'px;'+style+'">'+esc(lines[0])+'</text>';
    b+='<text x="130" y="'+ny+'" text-anchor="middle" class="cname v2" fill="'+t.name+'" style="fill:'+t.name+';font-size:'+f.size+'px;'+style+'">'+esc(lines[1])+'</text>';
  }else b+='<text x="130" y="'+ny+'" text-anchor="middle" class="cname v2" fill="'+t.name+'" style="fill:'+t.name+';font-size:'+f.size+'px;'+style+'">'+esc(name)+'</text>';
  var ss=sz?sz.series:mini?19.2:11.4,sf=fitText(series,max,ss,mini?11:7,700,"'Outfit',sans-serif",t.seriesSpacing);
  var sy=y1+(sz?sz.gap:mini?22:16),stext=series;
  if(!sf.fits){while(stext.length>3&&measure(stext+'…','700 '+sf.size+"px 'Outfit',sans-serif")+stext.length*sf.size*t.seriesSpacing>max)stext=stext.slice(0,-1);stext=stext.replace(/\s+$/,'')+'…';}
  b+='<text x="130" y="'+sy+'" text-anchor="middle" class="cseries v2" fill="'+t.series+'" style="fill:'+t.series+';font-size:'+sf.size+'px;font-weight:700;letter-spacing:'+(t.seriesSpacing*sf.size).toFixed(2)+'px">'+esc(stext)+'</text>';
  return b;
}

/* Plaque numéro + rareté (cartes grand format). */
function plate(u,t,box,number){
  var x1=box.x+14.56,x2=box.x+box.w-14.56,y2=box.y+box.h-11.4,h=32.5,y1=y2-h,w=x2-x1,lw=w*.32,c=6.76,sl=10.9,ov=6.76;
  var ax2=x1+(w-lw)+ov,lx1=ax2-ov;
  var ano=[[x1+c,y1],[ax2,y1],[ax2-sl,y2],[x1+c,y2],[x1,y2-c],[x1,y1+c]];
  var lt=[[lx1+sl,y1],[x2-c,y1],[x2,y1+c],[x2,y2-c],[x2-c,y2],[lx1,y2]];
  var d='',b='';
  d+=lg('pa'+u,0,0,0,1,t.ano);
  d+=t.aletHoriz?lg('pl'+u,0,0,1,0,t.alet):lg('pl'+u,0,0,0,1,t.alet);
  if(t.anoBorder){
    d+=lg('pb'+u,0,0,1,0,t.anoBorder);
    var k=1.2,inner=[[x1+c,y1+k],[ax2-k*1.4,y1+k],[ax2-sl-k*.4,y2-k],[x1+c,y2-k],[x1+k,y2-c],[x1+k,y1+c]];
    b+='<polygon points="'+pts(ano)+'" fill="url(#pb'+u+')"/><polygon points="'+pts(inner)+'" fill="url(#pa'+u+')"/>';
  }else b+='<polygon points="'+pts(ano)+'" fill="url(#pa'+u+')"/>';
  b+='<polygon points="'+pts(lt)+'" fill="url(#pl'+u+')"/>';
  var nx=(x1+ax2-sl/2)/2,lx=(lx1+sl/2+x2)/2,cy=y1+h/2;
  var numSize=fitText(number,ax2-x1-sl-14,t.ed?20.8:23.4,12,800,t.numFont,t.ed?.12:.04).size;
  b+='<text x="'+nx.toFixed(1)+'" y="'+cy+'" dy=".35em" text-anchor="middle" fill="'+t.anoText+'" style="font-family:'+t.numFont.replace(/"/g,"'")+';font-weight:'+(t.ed?800:900)+';font-size:'+numSize+'px;letter-spacing:'+(t.ed?2.4:.9)+'px">'+esc(number)+'</text>';
  b+='<text x="'+lx.toFixed(1)+'" y="'+cy+'" dy=".36em" text-anchor="middle" fill="'+t.aletText+'" style="font-family:'+t.letFont.replace(/"/g,"'")+';font-weight:900;font-size:'+(t.ed?26:28.6)+'px">'+esc(t.letter)+'</text>';
  return {d:d,b:b};
}

/* Plaque de combat (Arena) : PV | ATK | rareté, même forme que la plaque numéro / rareté. */
var HEART='M8 14.2 2.6 9.1A3.4 3.4 0 0 1 8 4.6a3.4 3.4 0 0 1 5.4 4.5z',SWORD='M13.6 1.6 7.4 7.8l-1.2-.4-.9.9 1.1 1.1-3.1 3.1.8.8 3.1-3.1 1.1 1.1.9-.9-.4-1.2 6.2-6.2V1.6z';
function statPlate(u,t,box,a){
  var x1=box.x+11,x2=box.x+box.w-11,y2=box.y+box.h-9.5,h=46,y1=y2-h,w=x2-x1,lw=w*.22,c=7,sl=11,ov=7;
  var ax2=x1+(w-lw)+ov,lx1=ax2-ov,d='',b='';
  var ano=[[x1+c,y1],[ax2,y1],[ax2-sl,y2],[x1+c,y2],[x1,y2-c],[x1,y1+c]];
  var lt=[[lx1+sl,y1],[x2-c,y1],[x2,y1+c],[x2,y2-c],[x2-c,y2],[lx1,y2]];
  d+=lg('pa'+u,0,0,0,1,t.ano);d+=t.aletHoriz?lg('pl'+u,0,0,1,0,t.alet):lg('pl'+u,0,0,0,1,t.alet);
  if(t.anoBorder){d+=lg('pb'+u,0,0,1,0,t.anoBorder);var k=1.3,inner=[[x1+c,y1+k],[ax2-k*1.4,y1+k],[ax2-sl-k*.4,y2-k],[x1+c,y2-k],[x1+k,y2-c],[x1+k,y1+c]];
    b+='<polygon points="'+pts(ano)+'" fill="url(#pb'+u+')"/><polygon points="'+pts(inner)+'" fill="url(#pa'+u+')"/>';}
  else b+='<polygon points="'+pts(ano)+'" fill="url(#pa'+u+')"/>';
  b+='<polygon points="'+pts(lt)+'" fill="url(#pl'+u+')"/>';
  var mid=(x1+ax2-sl)/2,cy=y1+h/2;
  b+='<path d="M'+(mid+5.5)+' '+(y1+8)+' L'+(mid-5.5)+' '+(y2-8)+'" stroke="'+t.anoText+'" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round"/>';
  function stat(cx,val,icon,icol,state){
    var txt=String(val),fam="'Outfit',system-ui,sans-serif",room=(mid-x1)-22,fs=30,tw,iw,gap;
    for(;fs>14;fs-=.5){tw=measure(txt,'900 '+fs+'px '+fam);iw=fs*.72;gap=fs*.16;if(iw+gap+tw<=room)break;}
    var sx=cx-(iw+gap+tw)/2;
    var col=state==='up'?'#9fe2ff':state==='down'?'#ff9fae':t.anoText;
    return '<path transform="translate('+sx.toFixed(1)+' '+(cy-iw/2).toFixed(1)+') scale('+(iw/16).toFixed(3)+')" d="'+icon+'" fill="'+icol+'"/>'+
      '<text x="'+(sx+iw+gap).toFixed(1)+'" y="'+cy+'" dy=".36em" fill="'+col+'" style="font-family:'+fam.replace(/"/g,"'")+';font-weight:900;font-size:'+fs+'px;font-variant-numeric:tabular-nums">'+esc(txt)+'</text>';}
  b+=stat((x1+mid)/2+2,a.pv,HEART,'#4fe3a0',a.pvState)+stat((mid+ax2-sl)/2+1,a.atk,SWORD,'#ff6b7f',a.atkState);
  b+='<text x="'+((lx1+sl/2+x2)/2).toFixed(1)+'" y="'+cy+'" dy=".36em" text-anchor="middle" fill="'+t.aletText+'" style="font-family:'+t.letFont.replace(/"/g,"'")+';font-weight:900;font-size:'+(t.ed?27:30)+'px">'+esc(t.letter)+'</text>';
  return {d:d,b:b};
}
/* Jauge de PV (Arena), au bas de la photo. */
function hpBar(box,y,pct){
  var x=box.x+15,w=box.w-30,f=Math.max(0,Math.min(1,pct)),col=f<=.3?['#d8344f','#ff8f8a']:f<=.6?['#e0a52a','#ffd47a']:['#2fc584','#9af5d0'];
  return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="5" fill="#05080f" fill-opacity=".8"/>'+
    '<rect x="'+x+'" y="'+y+'" width="'+(w*f).toFixed(1)+'" height="5" fill="'+col[1]+'"/><rect x="'+x+'" y="'+(y+2.5)+'" width="'+(w*f).toFixed(1)+'" height="2.5" fill="'+col[0]+'"/>';
}

/* Languette du haut (miniatures : rareté ; éditions : nom de l'édition). */
function tab(u,t,text,mini){
  var big=!mini,w=big?(t.ed==='strongest'?118:78):57,h=big?21:31.2,x=W/2-w/2,d='',b='';
  d+=lg('tb'+u,0,0,t.rarity==='mythic'&&!t.ed?1:0,t.rarity==='mythic'&&!t.ed?0:1,t.tab);
  b+='<polygon points="'+pts([[x,0],[x+w,0],[x+w*.86,h],[x+w*.14,h]])+'" fill="url(#tb'+u+')"/>';
  var fam=/[\u3000-\u9fff]/.test(text)?t.letFont:(t.ed==='hoshi'?"Georgia,'Times New Roman',serif":"'Outfit',system-ui,sans-serif");
  var fs=big?(t.ed==='strongest'?10.5:12):(/[\u3000-\u9fff]/.test(text)?23:25),ls=big?(t.ed==='strongest'?1:2.6):0;
  b+='<text x="'+(W/2+ls/2)+'" y="'+(h/2)+'" dy=".36em" text-anchor="middle" fill="'+t.tabText+'" style="font-family:'+fam.replace(/"/g,"'")+';font-weight:'+(big?800:900)+';font-size:'+fs+'px;letter-spacing:'+ls+'px">'+esc(text)+'</text>';
  return {d:d,b:b};
}

function render(o){
  var u='v2c'+(++serial),t=theme(o.rarity,o.ed),mini=!!o.mini,parts=[],defs='';
  function add(p){if(!p)return;defs+=p.d||'';parts.push(p.b||'');}
  if(o.ed==='kizuna'&&o.arena){
    var a=o.arena,kb={x:6.76,y:6.76,w:W-13.52,h:H-13.52},lv=o.level||0,sz=16.6,tot=sz*3+2.6+sz*.12;
    parts.push('<path d="'+OUT+'" fill="#0a1126"/><image href="'+esc(String(o.url||'').replace(/\.jpg(\?|$)/,'.webp$1'))+'" x="0" y="0" width="260" height="372"/>');
    if(a.hp!=null)parts.push(hpBar(kb,226,a.hp));
    defs+=lg('st'+u,0,0,0,1,['#ffd06a','#f28a00']);
    for(var i=0;i<3;i++){var s=i===1?sz*1.12:sz,lit=i<lv;parts.push('<path transform="translate('+(W/2-tot/2+i*(sz+1.3)+(i===2?sz*.12:0)).toFixed(2)+' '+(238-s/2-(i===1?1.6:0)).toFixed(2)+') scale('+(s/24).toFixed(4)+')" d="'+STAR+'" fill="'+(lit?'url(#st'+u+')':'#0b1024')+'" stroke="'+(lit?'#ffaa00':'#3f74f5')+'" stroke-opacity="'+(lit?1:.6)+'" stroke-width="'+(lit?1.6:1.2)+'" stroke-linejoin="round"/>');}
    parts.push(names(t,o.name,o.series,270,false,{max:214,name:25,series:13,gap:18}));add(statPlate(u,t,kb,a));
    return '<svg class="card-svg card-v2 r-special sp-card ed-kizuna" data-v2="1" viewBox="0 0 260 372" width="260" height="372" role="img" aria-label="'+esc(o.label)+'"><defs>'+defs+'</defs>'+parts.join('')+'</svg>';
  }
  var fr=frame(u,t),box={x:fr.x,y:fr.y,w:fr.w,h:fr.h};add(fr);
  var arena=o.arena||null,sepY=arena?238:mini?287:267;
  var cl=t.ed==='strongest'?clouds(u,box,mini):null;
  if(cl&&cl.back)parts.push(cl.back);
  if(t.ed==='hoshi')add(reel(u,box,sepY));
  add(photo(u,t,box,o.url,mini,sepY,o.initial));
  if(arena&&arena.hp!=null)parts.push(hpBar(box,sepY-12,arena.hp));
  if(cl)parts.push(cl.front);
  add(sepBar(u,t,box,sepY,o.level,mini));
  parts.push(arena?names(t,o.name,o.series,270,false,{max:214,name:25,series:13,gap:18}):names(t,o.name,o.series,mini?321:294,mini));
  if(arena)add(statPlate(u,t,box,arena));else if(!mini)add(plate(u,t,box,o.number));
  if(mini)add(tab(u,t,t.letter,true));else if(t.tag)add(tab(u,t,t.tag,false));
  return '<svg class="card-svg card-v2 r-'+esc(o.rarity)+(t.ed?' sp-card ed-'+t.ed:'')+'" data-v2="1" viewBox="0 0 260 372" width="260" height="372" role="img" aria-label="'+esc(o.label)+'"><defs>'+defs+'</defs>'+parts.join('')+'</svg>';
}

var index=null;
function refs(){if(index||typeof ENCYCLOPEDIA==='undefined'||!ENCYCLOPEDIA||!ENCYCLOPEDIA.list)return index;
  index={};ENCYCLOPEDIA.list.forEach(function(block){(block.cards||[]).forEach(function(c){if(c.edition!=='strongest'&&c.edition!=='hoshi'&&c.edition!=='hyoka'&&c.edition!=='kizuna')index[String(c.i)]={card:c,series:block.label||''};});});return index;}
/* Fiches d'info : pas de fond, d'arrondi ni d'ombre rectangulaire derrière une carte v2 (l'ombre suit la forme). */
(function(){if(typeof document==='undefined'||document.getElementById('sakuCardV2Css'))return;var st=document.createElement('style');st.id='sakuCardV2Css';
  st.textContent='svg.card-v2{box-shadow:none!important}.card-detail-visual :is(.enc-detail-card,.ac-detail-card):has(svg.card-v2),.card-detail-visual :is(.enc-detail-card,.ac-detail-card):has(svg.card-v2) :is(.strongest-art,.basic-card-art,.ac-face,.ac-card){background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;outline:0!important}'+
  '.card-detail-visual :is(.enc-detail-card,.ac-detail-card):has(svg.card-v2){overflow:visible!important}'+
  ':is(.enc-detail-card,.ac-detail-card):has(svg.card-v2) .detail-star-mark{display:none!important}'+
  '.card-detail-visual svg.card-v2{border-radius:0!important;overflow:visible!important;filter:drop-shadow(0 18px 20px rgba(3,9,22,.55))}';
  (document.head||document.documentElement).appendChild(st);})();
window.sakuCardV2=render;
window.sakuBasicCard=function(card,mini,settings){
  settings=settings||{};
  var id=String(card.i!=null?card.i:card.id||''),rarity=card.r||card.rarity||'common';
  var lookup=refs(),ref=lookup&&lookup[id],number=card.n||(ref&&ref.card.n)||0;
  var series=String(settings.series||card.series||(ref&&ref.series)||card.s||'').toUpperCase(),name=String(card.m||card.name||'?').toUpperCase();
  var lev=levelOf(id,settings);
  var out=render({rarity:RAR[rarity]?rarity:'common',name:name,series:series,url:safeUrl(settings.image||card.u||card.image),mini:mini,level:lev,
    number:number?'#'+String(number).padStart(4,'0'):'—',label:name+' — '+series});
  return window.sakuCardFinish&&settings.finish===true?window.sakuCardFinish(out,lev,mini):out;
};
window.sakuStrongestCard=function(card,mini){
  var id=String(card&&(card.id!=null?card.id:card.i)||''),ed=(card.edition==='hoshi'||/^hoshi_/.test(id))?'hoshi':'strongest';
  var name=String(card.m||card.name||'').toUpperCase(),series=String(card.series||card.s||(ed==='hoshi'?'HOSHI':'THE STRONGEST')).toUpperCase();
  var no=window.sakuSpecialNumber?window.sakuSpecialNumber(card):'';
  return render({rarity:'special',ed:ed,name:name,series:series,url:safeUrl(card.u||card.image),mini:mini,level:levelOf(id,null),
    number:no||'—',label:name+' — '+series+(ed==='hoshi'?' — Hoshi':' — The Strongest')+', édition limitée'});
};
})();
