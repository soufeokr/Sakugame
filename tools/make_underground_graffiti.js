/* Génère le décor graffiti d'Underground : tunnel (ordinateur, mobile), couverture du grimoire, booster. */
const fs=require('fs'),F=JSON.parse(fs.readFileSync('/tmp/gl.json')),S=__dirname+'/site/';
let s=31;const R=()=>(s=(s*16807)%2147483647)/2147483647;
const LIME='#c8f135',PINK='#ff3d8b',CYAN='#28d7ff',INK='#08090a';let gid=0;
// lettres disposées : liste de {contours, boîte} en unités « ligne » (0..W, -1..0)
function lay(font,txt,{gap=-.05,jit=.05,rot=5,pop=.12}={}){let x=0,L=[];for(const ch of txt){const g=F[font][ch],a=(R()-.5)*2*rot*Math.PI/180,k=1+(R()-.5)*2*pop,dy=(R()-.5)*2*jit,cx=g.w/2,cy=-.35;
  L.push(g.c.map(c=>c.map(([X,Y])=>{const u=(X-cx)*k,v=(Y-cy)*k;return [x+cx+u*Math.cos(a)-v*Math.sin(a),cy+dy+u*Math.sin(a)+v*Math.cos(a)]})));x+=g.w*(1+gap)}return {L,W:x}}
const D=(cs,m)=>cs.map(c=>'M'+c.map(q=>{const z=m(q[0],q[1]);return z[0].toFixed(1)+' '+z[1].toFixed(1)}).join('L')+'Z').join('');
const line=(pts,m)=>'M'+pts.map(q=>{const z=m(q[0],q[1]);return z[0].toFixed(1)+' '+z[1].toFixed(1)}).join('L');
/* « throw-up » : halo de bombe, volume, contour noir, remplissage dégradé, reflets, coulures. m : projection, sc(x) : échelle locale */
function piece(T,m,sc,[c1,c2,c3],{ex=[.05,.06],halo=1}={}){let o='',id='gr'+(++gid);const bb=T.L.flat(2).map(q=>m(q[0],q[1])),ys=bb.map(q=>q[1]);
  o+=`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${Math.min(...ys).toFixed(0)}" x2="0" y2="${Math.max(...ys).toFixed(0)}"><stop offset=".1" stop-color="${c1}"/><stop offset=".95" stop-color="${c2}"/></linearGradient>`;
  const mid=l=>{const f=l.flat();return f.reduce((a,q)=>a+q[0],0)/f.length};
  if(halo)T.L.forEach(l=>{const z=sc(mid(l));for(const [w,op] of [[.5,.07],[.36,.09],[.24,.14]])o+=`<path d="${D(l,m)}" fill="${c3}" stroke="${c3}" stroke-width="${(w*z).toFixed(1)}" stroke-linejoin="round" opacity="${op}"/>`});
  T.L.forEach(l=>{const z=sc(mid(l));for(let e=5;e>0;e--)o+=`<path d="${D(l,(x,y)=>m(x+ex[0]*e/3,y+ex[1]*e/3))}" fill="${e===5?INK:c3}" stroke="${e===5?INK:c3}" stroke-width="${((e===5?.1:.05)*z).toFixed(1)}" stroke-linejoin="round"/>`});
  T.L.forEach(l=>{const z=sc(mid(l)),d=D(l,m);o+=`<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="${(.1*z).toFixed(1)}" stroke-linejoin="round"/><path d="${d}" fill="url(#${id})" fill-rule="nonzero"/>`;
    const f=l[0],x0=Math.min(...f.map(q=>q[0])),x1=Math.max(...f.map(q=>q[0])),y0=Math.min(...f.map(q=>q[1])),y1=Math.max(...f.map(q=>q[1]));
    o+=`<path d="${line([[x0+.07,y0+.27],[x0+.075,y0+.14],[x0+.15,y0+.075]],m)}" fill="none" stroke="#fff" stroke-width="${(.035*z).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>`;
    for(let i=0;i<2;i++){const x=x0+(x1-x0)*(.15+R()*.7),h=.1+R()*.32;o+=`<path d="${line([[x,y1-.05],[x,y1+h]],m)}" stroke="${i?c3:c2}" stroke-width="${(.028*z).toFixed(1)}" stroke-linecap="round"/>`}});
  return o}
function tag(T,m,sc,c,w=.03){const z=sc(T.W/2);return T.L.map(l=>{const d=D(l,m);return `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="${(.12*z).toFixed(1)}" opacity=".14"/><path d="${d}" fill="${c}" stroke="${c}" stroke-width="${(w*z).toFixed(1)}" stroke-linejoin="round"/>`}).join('')}
function splat(m,x,y,r,n,c){let o='';for(let i=0;i<n;i++){const a=R()*6.283,d=Math.pow(R(),1.5)*r,z=m(x+Math.cos(a)*d,y+Math.sin(a)*d),q=m(x+Math.cos(a)*d+.01,y+Math.sin(a)*d+.01);const e=Math.min(9,Math.max(.6,Math.abs(q[1]-z[1])*(.5+R()*1.6)));o+=`<circle cx="${z[0].toFixed(1)}" cy="${z[1].toFixed(1)}" r="${e.toFixed(1)}" fill="${c}" opacity="${(.35+R()*.55).toFixed(2)}"/>`}return o}
const stroke=(pts,m,w,c)=>`<path d="${line(pts,m)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const crown=(m,x,y,w,c,sw)=>stroke([[x,y],[x-w*.08,y-w*.6],[x+w*.25,y-w*.28],[x+w*.5,y-w*.75],[x+w*.75,y-w*.28],[x+w*1.08,y-w*.6],[x+w,y],[x,y]],m,sw,c);
function tunnel(W,H,X,Y,Z,walls){
  const arch=k=>{const a=760*k*Z,t=720*k*Z,f=330*k*Z;return `M${X-a} ${Y+f}V${Y-t*.35}C${X-a} ${Y-t*.95} ${X-a*.55} ${Y-t} ${X} ${Y-t}S${X+a} ${Y-t*.95} ${X+a} ${Y-t*.35}V${Y+f}Z`};
  let o='';const ks=[];for(let k=2.1/Math.min(1,Z);k>.05;k*=.8)ks.push(k);
  ks.forEach((k,i)=>{const d=i/ks.length,g=Math.round(31+d*30);o+=`<path d="${arch(k)}" fill="rgb(${g},${g+3},${g+4})" stroke="#0d1011" stroke-opacity=".55" stroke-width="${(2.6*k*Z+.6).toFixed(1)}"/>`;
   if(k>.13)for(const sd of [-1,1]){for(const y of []){const kk=k*.8;o+=`<path d="M${X+sd*760*k*Z} ${Y+y*760*k*Z}L${X+sd*760*kk*Z} ${Y+y*760*kk*Z}" stroke="#000" stroke-width="${(3*k*Z).toFixed(1)}" opacity=".4"/>`}
    const q=k*.95*Z,r=k*.86*Z,p=(z,u)=>`${(X+sd*z*330).toFixed(1)} ${(Y-z*(655+u)).toFixed(1)}`;o+=`<path d="M${p(q,0)}L${p(r,0)}L${p(r,-20)}L${p(q,-20)}Z" fill="#e6ff8a" opacity="${(.2+d*.5).toFixed(2)}"/>`}});
  let t='';for(let k=2.4/Z;k>.07;k*=.86){const y=Y+330*k*Z,w=300*k*Z;t+=`<path d="M${X-w} ${y}H${X+w}L${X+w*.95} ${y-13*k*Z}H${X-w*.95}Z" fill="#2b2a27" opacity=".6"/>`}
  for(const sd of [-1,1])t+=`<path d="M${X} ${Y}L${X+sd*430-9} ${Y+693}H${X+sd*430+9}Z" fill="#c9d0c6" opacity=".45"/>`;
  // mur : u 0→1 du proche au lointain (gauche) ; v en hauteur
  const wall=(sd,k0,k1,v0,v1,Wt)=>{const kk=x=>{const u=sd<0?x/Wt:1-x/Wt;return 1/(1/k0+u*(1/k1-1/k0))};return {m:(x,y)=>{const k=kk(x)*Z;return [X+sd*760*k,Y+(v1+(y)*(v1-v0))*760*k]},sc:x=>(v1-v0)*760*kk(x)*Z}};
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="l" gradientUnits="userSpaceOnUse" cx="${X}" cy="${Y-20}" r="620"><stop offset="0" stop-color="#e2ff70" stop-opacity=".6"/><stop offset=".14" stop-color="${LIME}" stop-opacity=".2"/><stop offset=".45" stop-color="${LIME}" stop-opacity=".06"/><stop offset="1" stop-color="${LIME}" stop-opacity="0"/></radialGradient><radialGradient id="v" gradientUnits="userSpaceOnUse" cx="${X}" cy="${Y-40}" r="${Math.max(W,H)*.75}"><stop offset=".3" stop-color="#050607" stop-opacity="0"/><stop offset="1" stop-color="#0a0c0d" stop-opacity=".72"/></radialGradient></defs><rect width="${W}" height="${H}" fill="#0b0d0e"/>${o}${t}<rect width="${W}" height="${H}" fill="url(#l)"/><g opacity=".5">${walls(wall)}</g><rect width="${W}" height="${H}" fill="url(#v)"/></svg>`}
/* ordinateur */
fs.writeFileSync(S+'underground-fond.svg',tunnel(1600,1000,624,660,1,wall=>{let o='';
  let T=lay('chango','UNDER',{gap:-.12,jit:.06,rot:7}),w=wall(-1,.74,.33,-.32,.1,T.W);o+=piece(T,w.m,w.sc,['#f3ff9e',LIME,PINK],{halo:0});
  T=lay('chango','SKG',{gap:-.1,rot:8});w=wall(1,.41,.2,-.3,.06,T.W);o+=piece(T,w.m,w.sc,['#9bf0ff',CYAN,PINK],{halo:0});return o}));
/* mobile : point de fuite centré derrière le livre */
fs.writeFileSync(S+'underground-fond-mobile.svg',tunnel(800,1720,400,706,1.05,wall=>{let o='';
  let T=lay('chango','UNDER',{gap:-.12,jit:.06,rot:7}),w=wall(-1,.48,.21,-.34,.08,T.W);o+=piece(T,w.m,w.sc,['#f3ff9e',LIME,PINK],{halo:0});
  T=lay('chango','GROUND',{gap:-.12,jit:.06,rot:7});w=wall(1,.48,.21,-.34,.08,T.W);o+=piece(T,w.m,w.sc,['#9bf0ff',CYAN,PINK],{halo:0});return o}));
/* à plat : couverture et booster */
const flatm=(x0,y0,h,a=0)=>{const c=Math.cos(a),q=Math.sin(a);return {m:(x,y)=>[x0+(x*c-y*q)*h,y0+(x*q+y*c)*h],sc:()=>h}};
const id=(x,y)=>[x,y];
function cover(){let o='';const px=(x,y,r,n,c)=>{let t='';for(let i=0;i<n;i++){const a=R()*6.283,d=Math.pow(R(),1.4)*r;t+=`<circle cx="${(x+Math.cos(a)*d).toFixed(1)}" cy="${(y+Math.sin(a)*d).toFixed(1)}" r="${(.25+R()*1).toFixed(2)}" fill="${c}" opacity="${(.4+R()*.5).toFixed(2)}"/>`}return t};
  o+=`<radialGradient id="h"><stop offset=".45" stop-color="${PINK}" stop-opacity=".85"/><stop offset=".75" stop-color="${PINK}" stop-opacity=".35"/><stop offset="1" stop-color="${PINK}" stop-opacity="0"/></radialGradient><radialGradient id="h2"><stop offset="0" stop-color="${CYAN}" stop-opacity=".55"/><stop offset="1" stop-color="${CYAN}" stop-opacity="0"/></radialGradient><circle cx="142" cy="204" r="46" fill="url(#h2)"/><circle cx="85" cy="133" r="62" fill="url(#h)"/>`+px(85,133,78,130,PINK)+px(140,205,46,70,CYAN)+px(22,40,34,50,LIME);
  for(const [x,y,h] of [[58,178,26],[74,186,38],[97,186,22],[110,178,34]])o+=`<path d="M${x} ${y-8}V${y+h}" stroke="${PINK}" stroke-width="2.4" stroke-linecap="round"/>`;
  let T=lay('tag','SKG!',{});let f=flatm(16,222,30,-.12);o+=tag(T,f.m,f.sc,CYAN,.03);
  o+=crown(id,118,214,30,'#f4f6ee',2.6);
  T=lay('chango','UNDER',{gap:-.12,jit:.03,rot:6,pop:.07});let h=134/T.W;f=flatm(19,46,h,-.05);o+=piece(T,f.m,f.sc,['#f3ff9e',LIME,PINK],{halo:0});
  T=lay('chango','GROUND',{gap:-.12,jit:.03,rot:6,pop:.07});h=142/T.W;f=flatm(15,81,h,-.05);o+=piece(T,f.m,f.sc,['#c9f7ff',CYAN,PINK],{halo:0});
  return o}
fs.writeFileSync(S+'underground-couverture.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 240" preserveAspectRatio="none">${cover()}</svg>`);
/* booster */
const plate=fs.readFileSync('/tmp/pack.html','utf8').match(/<g transform="translate\(260 403\) scale\(2.55\)">[\s\S]*?<\/g><\/g><\/g>/);
s=77;let p='';{const sc=3.06;const dots=(x,y,r,n,c)=>{let t='';for(let i=0;i<n;i++){const a=R()*6.283,d=Math.pow(R(),1.4)*r;t+=`<circle cx="${(x+Math.cos(a)*d).toFixed(0)}" cy="${(y+Math.sin(a)*d).toFixed(0)}" r="${(1+R()*3).toFixed(1)}" fill="${c}" opacity="${(.4+R()*.5).toFixed(2)}"/>`}return t};
 p+=`<radialGradient id="h"><stop offset=".45" stop-color="${PINK}" stop-opacity=".85"/><stop offset="1" stop-color="${PINK}" stop-opacity="0"/></radialGradient><circle cx="260" cy="400" r="215" fill="url(#h)"/>`+dots(260,400,250,190,PINK)+dots(430,650,150,90,CYAN)+dots(70,140,120,70,LIME);
 let T=lay('tag','SAKUGAME',{rot:3}),h=390/T.W,f=flatm(66,178,h,-.04);p+=tag(T,f.m,f.sc,'#f4f6ee',.03);
 fs.writeFileSync('/tmp/p1.svg',p);let q='';T=lay('chango','UNDER',{gap:-.12,jit:.03});h=330/T.W;f=flatm(52,634,h,-.05);q+=piece(T,f.m,f.sc,['#f3ff9e',LIME,PINK],{halo:0});T=lay('chango','GROUND',{gap:-.12,jit:.03});h=400/T.W;f=flatm(66,716,h,-.05);q+=piece(T,f.m,f.sc,['#c9f7ff',CYAN,PINK],{halo:0});
 let H=fs.readFileSync('/tmp/pack.html','utf8');H=H.replace(/<g fill="none" stroke-width="9"[\s\S]*?<\/g>/,'').replace(/<circle cx="[\d]+" cy="[\d]+" r="9"[^>]*>/g,'').replace(/<rect x="60" y="118"[\s\S]*?SAKUGAME<\/text>/,'').replace(/<g transform="rotate\(-3 260 650\)">[\s\S]*?<\/g>/,q).replace('<circle cx="260" cy="403" r="138"',p+'<circle cx="260" cy="403" r="138"');
 fs.writeFileSync('/tmp/pack2.html',H)}
for(const f of ['underground-fond.svg','underground-fond-mobile.svg','underground-couverture.svg'])fs.renameSync(S+f,'/tmp/'+f);
