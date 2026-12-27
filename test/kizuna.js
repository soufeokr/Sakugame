/* Édition Kizuna (絆) — emblème, dos de carte et fond du portail.
   L'emblème est un nœud à cinq boucles tracé par un seul fil continu (deux brins dorés, un brin bleu). */
(function(){
  var O='#ffaa00',Y='#ffc64a',K='#04060e',A='#3f74f5',L='#7ea5ff',id=0;
  function rnd(s){return function(){s=(s*16807)%2147483647;return s/2147483647;};}
  function pt(t,R){var r=R*(.58+.42*Math.cos(2.5*t)),a=t-Math.PI/2;return [r*Math.cos(a),r*Math.sin(a)];}
  function seg(a,b,R,n,close){var d='',i;for(i=0;i<=n;i++){var q=pt(a+(b-a)*i/n,R);d+=(i?'L':'M')+q[0].toFixed(2)+' '+q[1].toFixed(2);}return d+(close?'Z':'');}
  function path(R){return seg(0,Math.PI*4,R,200,true);}
  /* nœud entrelacé : le fil complet, puis les passages « dessus » redessinés */
  function knot(R,w,gold,blue){
    function strand(d,cap){var s=function(c,z){return '<path d="'+d+'" stroke="'+c+'" stroke-width="'+(z*w).toFixed(2)+'"/>';};
      return '<g fill="none" stroke-linejoin="round" stroke-linecap="'+cap+'">'+s(K,1.34)+s(gold,1)+(blue?s(K,.52)+s(blue,.34):s(K,.16))+'</g>';}
    var out=strand(path(R),'round'),k;for(k=0;k<10;k+=2){var c=Math.PI/5*(2*k+1);out+=strand(seg(c-.3,c+.3,R,14),'butt');}
    return out;}
  function star(x,y,r,c,o){var h=r*.2;return '<path d="M'+x+' '+(y-r)+'L'+(x+h)+' '+(y-h)+'L'+(x+r)+' '+y+'L'+(x+h)+' '+(y+h)+'L'+x+' '+(y+r)+'L'+(x-h)+' '+(y+h)+'L'+(x-r)+' '+y+'L'+(x-h)+' '+(y-h)+'Z" fill="'+c+'"'+(o?' opacity="'+o+'"':'')+'/>';}

  function back(){
    var u='kz'+(++id),OUT='M16 3H244L257 16V356L244 369H16L3 356V16Z',R=rnd(77),i,s='',f='',prev=0,n=30;
    /* bordure diluée vers l'intérieur, comme sur la face */
    for(i=1;i<=n;i++){var c=Math.min(.985,Math.pow(i/n,2.3)),a=(c-prev)/(1-prev);prev=c;f+='<use href="#o'+u+'" stroke-width="'+(50*(1-(i-1)/n)).toFixed(2)+'" opacity="'+a.toFixed(3)+'"/>';}
    for(i=0;i<150;i++)s+='<circle cx="'+(R()*260).toFixed(1)+'" cy="'+(R()*372).toFixed(1)+'" r="'+(.4+R()*.8).toFixed(2)+'" fill="'+(i%9?(i%3?L:'#fff'):Y)+'" opacity="'+(.3+R()*.6).toFixed(2)+'"/>';
    for(i=0;i<80;i++){var e=Math.floor(R()*4),z=R(),d=3+Math.pow(R(),1.8)*16,X=e===0?d:e===1?260-d:z*260,W=e===2?d*.8:e===3?372-d*.8:z*372;s+='<circle cx="'+X.toFixed(1)+'" cy="'+W.toFixed(1)+'" r="'+(.5+R()).toFixed(2)+'" fill="'+(R()<.7?Y:'#fff')+'" opacity="'+(.5+R()*.5).toFixed(2)+'"/>';}
    /* cinq constellations : les joueurs, reliés au nœud central */
    var cy=190,P=[[[130,cy-88],[92,48],[44,40]],[[214,cy-26],[226,118],[238,92]],[[182,cy+72],[218,292],[206,334]],[[78,cy+72],[44,288],[62,336]],[[46,cy-26],[32,124],[22,96]]],cn='';
    P.slice(1).forEach(function(v,k){cn+='<path d="M'+v.map(function(q){return q.join(' ');}).join('L')+'" fill="none" stroke="'+L+'" stroke-width=".9" opacity=".6"/>';v.forEach(function(q,j){cn+=j===1?star(q[0],q[1],5.5,k%2?Y:O):'<circle cx="'+q[0]+'" cy="'+q[1]+'" r="2.1" fill="#fff"/>';});});
    /* le fil traverse la carte d'un bord à l'autre en passant par le nœud */
    var w1='M-2 '+(cy+22)+'C14 '+(cy+22)+' 18 '+(cy-6)+' 36 '+(cy-6)+'S54 '+(cy+8)+' 66 '+(cy+4),w2='M194 '+(cy+4)+'C206 '+(cy+8)+' 206 '+(cy-6)+' 224 '+(cy-6)+'S246 '+(cy+22)+' 262 '+(cy+22);
    var th=function(d){return '<path d="'+d+'" fill="none" stroke="'+K+'" stroke-width="4" opacity=".55"/><path d="'+d+'" fill="none" stroke="'+Y+'" stroke-width="1.8"/>';};
    var ring='';for(i=0;i<40;i++){var g=i*Math.PI/20;ring+=i%8===4?star(+(130+Math.sin(g)*72).toFixed(1),+(cy-Math.cos(g)*72).toFixed(1),5,O):'<circle cx="'+(130+Math.sin(g)*72).toFixed(1)+'" cy="'+(cy-Math.cos(g)*72).toFixed(1)+'" r="1" fill="'+Y+'"/>';}
    return '<svg class="card-svg kz-back" viewBox="0 0 260 372" width="260" height="372" role="img" aria-label="Dos de carte Sakugame — Kizuna"><defs><path id="o'+u+'" d="'+OUT+'"/><clipPath id="c'+u+'"><path d="'+OUT+'"/></clipPath>'+
      '<linearGradient id="r'+u+'" x1=".22" y1="0" x2=".78" y2="1"><stop offset="0" stop-color="#5b8dff"/><stop offset=".12" stop-color="#3f74f5"/><stop offset=".26" stop-color="#1b3f9f"/><stop offset=".42" stop-color="#0a1126"/><stop offset=".58" stop-color="#0a1126"/><stop offset=".74" stop-color="#1b3f9f"/><stop offset=".88" stop-color="#3f74f5"/><stop offset="1" stop-color="#5b8dff"/></linearGradient>'+
      '<radialGradient id="b'+u+'" cx=".5" cy=".51" r=".72"><stop offset="0" stop-color="#1c3a86"/><stop offset=".4" stop-color="#0c1738"/><stop offset="1" stop-color="#04060e"/></radialGradient>'+
      '<radialGradient id="m'+u+'"><stop offset="0" stop-color="#1f46ad" stop-opacity=".85"/><stop offset=".7" stop-color="#0b1534" stop-opacity=".9"/><stop offset="1" stop-color="#060a1a" stop-opacity=".95"/></radialGradient>'+
      '<linearGradient id="g'+u+'" gradientUnits="userSpaceOnUse" x1="0" y1="-52" x2="0" y2="52"><stop offset="0" stop-color="#ffd87e"/><stop offset=".5" stop-color="#ffaa00"/><stop offset="1" stop-color="#e67f00"/></linearGradient></defs>'+
      '<path d="'+OUT+'" fill="url(#b'+u+')"/><g clip-path="url(#c'+u+')"><g fill="none" stroke="url(#r'+u+')" stroke-linejoin="round">'+f+'</g>'+s+cn+th(w1)+th(w2)+'</g>'+
      '<path d="'+OUT+'" fill="none" stroke="'+A+'" stroke-width="1.6" opacity=".85"/>'+
      '<circle cx="130" cy="'+cy+'" r="64" fill="url(#m'+u+')" stroke="'+Y+'" stroke-width="2"/><circle cx="130" cy="'+cy+'" r="59.5" fill="none" stroke="'+Y+'" stroke-width=".8" opacity=".5"/>'+ring+
      '<g transform="translate(130 '+cy+')">'+knot(50,8.4,'url(#g'+u+')',L)+'</g>'+
      '<text x="130" y="82" class="cbrand" fill="#fff" font-family="Arial,sans-serif" font-weight="900" text-anchor="middle" style="font-size:24.5px" letter-spacing="3.2">SAKUGAME</text>'+
      '<path d="M58 308H96M164 308H202" stroke="'+Y+'" stroke-width="1" opacity=".6"/><text x="131.5" y="312" fill="'+Y+'" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" style="font-size:11.5px" letter-spacing="3">KIZUNA</text>'+
      '<path d="M94 369L98.5 361.5H161.5L166 369Z" fill="#ffb21a"/></svg>';}
  window.sakuKizuna={path:path,knot:knot,back:back,star:star};
  /* card-backs.js peut être chargé après ce fichier */
  function wrap(){var f=window.sakuRarityBack;if(!f||f.kz)return;window.sakuRarityBack=function(r){return r==="kizuna"?back():f.apply(this,arguments);};window.sakuRarityBack.kz=1;}
  window.sakuKizuna.wrap=wrap;wrap();if(!(window.sakuRarityBack&&window.sakuRarityBack.kz)){var w=setInterval(function(){wrap();if(window.sakuRarityBack&&window.sakuRarityBack.kz)clearInterval(w);},500);}
})();
