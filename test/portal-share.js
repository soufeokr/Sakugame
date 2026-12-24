/* « Partager mon tirage » : image 1080×1350 du meilleur de l'ouverture + lien (parrainage si disponible).
   Ce sont les vraies cartes du jeu (mêmes SVG que l'ouverture), avec illustrations et police intégrées.
   Les illustrations sont relues avec cache:'reload' : le jeu vient de les charger sans CORS, et le navigateur
   resservirait cette copie du cache, inutilisable dans un canvas. Si une carte ne peut pas être rendue, elle est
   dessinée en version simple (cadre, nom, rareté) au lieu de bloquer le partage. */
(function(){'use strict';
const RAR=['common','uncommon','rare','epic','legendary','mythic','special'];
const COL={common:'#cfd6df',uncommon:'#3fd69a',rare:'#3fb8f0',epic:'#a07cf5',legendary:'#f2a93b',mythic:'#f28ab0',special:'#e8c469'};
const NAMES={
 fr:{common:['commune','communes'],uncommon:['peu commune','peu communes'],rare:['rare','rares'],epic:['épique','épiques'],legendary:['légendaire','légendaires'],mythic:['mythique','mythiques'],special:['spéciale','spéciales']},
 en:{common:['common','common'],uncommon:['uncommon','uncommon'],rare:['rare','rare'],epic:['epic','epic'],legendary:['legendary','legendary'],mythic:['mythic','mythic'],special:['special','special']},
 es:{common:['común','comunes'],uncommon:['poco común','poco comunes'],rare:['rara','raras'],epic:['épica','épicas'],legendary:['legendaria','legendarias'],mythic:['mítica','míticas'],special:['especial','especiales']}
};
const TXT={
 fr:{btn:'Partager mon tirage',busy:'Création de l’image…',saved:'Image enregistrée, colle ton lien dans ta publication.',copied:'Texte copié.',fail:'Impossible de créer l’image.',title:'Mon tirage',opened:(n,p)=>n+' '+(n>1?'boosters':'booster')+' ouvert'+(n>1?'s':'')+' · '+p,cards:n=>n+' cartes',free:'Gratuit · sans pub',shareText:(c,name,url)=>'J’ai tiré une carte '+c+' sur Sakugame ! '+name+(url?'\n'+url:'')},
 en:{btn:'Share my pull',busy:'Creating the image…',saved:'Image saved, paste your link in your post.',copied:'Text copied.',fail:'Could not create the image.',title:'My pull',opened:(n,p)=>n+' '+(n>1?'boosters':'booster')+' opened · '+p,cards:n=>n+' cards',free:'Free · no ads',shareText:(c,name,url)=>'I pulled '+(/^[aeiou]/i.test(c)?'an ':'a ')+c+' card on Sakugame! '+name+(url?'\n'+url:'')},
 es:{btn:'Compartir mi tirada',busy:'Creando la imagen…',saved:'Imagen guardada, pega tu enlace en tu publicación.',copied:'Texto copiado.',fail:'No se pudo crear la imagen.',title:'Mi tirada',opened:(n,p)=>n+' '+(n>1?'sobres abiertos':'sobre abierto')+' · '+p,cards:n=>n+' cartas',free:'Gratis · sin anuncios',shareText:(c,name,url)=>'¡He sacado una carta '+c+' en Sakugame! '+name+(url?'\n'+url:'')}
};
const lang=()=>{const l=(window.SAKU_I18N||{}).lang;return TXT[l]?l:'en'};
const T=()=>TXT[lang()];
function rname(r,n){const a=NAMES[lang()][r]||[r,r];return n>1?a[1]:a[0]}
function notify(t){if(typeof showNotification==='function')showNotification(t)}
function siteUrl(){return location.origin+location.pathname.replace(/index\.html$/,'')}

function loadImage(url){return new Promise(res=>{
 if(!url||!/^(https?:|data:image\/|\/|\.\/)/i.test(url))return res(null);
 const im=new Image();im.crossOrigin='anonymous';let done=false;
 const end=v=>{if(!done){done=true;res(v)}};
 im.onload=()=>end(im.naturalWidth?im:null);im.onerror=()=>end(null);setTimeout(()=>end(null),9000);im.src=url;
})}
const dataCache=new Map();
function toData(url){
 if(/^data:/i.test(url))return Promise.resolve(url);
 if(!dataCache.has(url)){
  const ac=typeof AbortController==='function'?new AbortController():null,timer=setTimeout(()=>ac&&ac.abort(),9000);
  const p=fetch(url,{mode:'cors',credentials:'omit',cache:'reload',signal:ac?ac.signal:undefined}).then(r=>{if(!r.ok)throw Error('http '+r.status);return r.blob()})
   .then(b=>new Promise((ok,ko)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=ko;f.readAsDataURL(b)})).finally(()=>clearTimeout(timer));
  dataCache.set(url,p);p.catch(()=>dataCache.delete(url));
 }
 return dataCache.get(url);
}
/* Une image SVG n'a pas accès aux polices de la page : on y intègre Outfit (latin et latin étendu). */
let fontCss=null;
function fonts(){
 if(!fontCss){
  fontCss=fetch('https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700;800;900&display=swap').then(r=>r.text()).then(async css=>{
   const files=new Map();(css.match(/@font-face\s*{[^}]*}/g)||[]).forEach(b=>{const u=(b.match(/url\((https:[^)]+)\)/)||[])[1],g=(b.match(/unicode-range:[^;]+;/)||[''])[0];if(u&&!files.has(u))files.set(u,g)});
   const out=await Promise.all([...files].map(async([u,g])=>"@font-face{font-family:'Outfit';font-weight:100 900;src:url("+await toData(u)+") format('woff2');"+g+'}'));
   return out.join('');
  });
  fontCss.catch(()=>{fontCss=null});
 }
 return fontCss.catch(()=>'');
}
const SAFARI=/^((?!chrome|chromium|android|crios|fxios).)*safari/i.test(navigator.userAgent)||/iP(hone|ad|od)/.test(navigator.userAgent);
/* Le SVG d'une carte du jeu → image prête à dessiner, ou null. */
async function cardImage(html,w,h){
 try{
  if(!html)return null;
  const box=document.createElement('template');box.innerHTML=html;const svg=box.content.querySelector('svg');if(!svg)return null;
  await Promise.all([...svg.querySelectorAll('image')].map(async im=>{
   const src=im.getAttribute('data-saku-src')||im.getAttribute('href')||im.getAttribute('xlink:href');im.removeAttribute('data-saku-src');im.removeAttribute('xlink:href');
   if(src)im.setAttribute('href',await toData(src));
  }));
  svg.setAttribute('width',w);svg.setAttribute('height',h);svg.style.fontFamily="Outfit,system-ui,sans-serif";
  const css=await fonts();if(css){const st=document.createElementNS('http://www.w3.org/2000/svg','style');st.textContent=css;svg.insertBefore(st,svg.firstChild)}
  const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await new Promise((ok,ko)=>{im.onload=ok;im.onerror=ko;setTimeout(ko,9000)});
  // Safari annonce l'image prête avant d'avoir décodé l'illustration et la police qu'elle contient.
  if(SAFARI){const c=document.createElement('canvas');c.width=c.height=8;for(let i=0;i<3;i++){c.getContext('2d').drawImage(im,0,0,8,8);await new Promise(r=>setTimeout(r,180))}}
  return im;
 }catch(e){console.warn('Carte non rendue pour le partage',e);return null}
}
function drawReal(ctx,x,y,w,h,item,img,hero){
 ctx.save();ctx.shadowColor=COL[item.rarity]||COL.common;ctx.shadowBlur=hero?60:22;ctx.fillStyle='#0a1426';
 const c=w*20.8/260;ctx.beginPath();ctx.moveTo(x+c,y);ctx.lineTo(x+w-c,y);ctx.lineTo(x+w,y+c);ctx.lineTo(x+w,y+h-c);ctx.lineTo(x+w-c,y+h);ctx.lineTo(x+c,y+h);ctx.lineTo(x,y+h-c);ctx.lineTo(x,y+c);ctx.closePath();ctx.fill();
 ctx.shadowBlur=0;ctx.shadowColor='transparent';ctx.clip();ctx.drawImage(img,x,y,w,h);ctx.restore(); // certaines illustrations finies ont des coins opaques
}
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function fitFont(ctx,text,weight,max,start,min){let s=start;do{ctx.font=weight+' '+s+'px Outfit, system-ui, sans-serif';if(ctx.measureText(text).width<=max)break;s-=2}while(s>min);return s}
function clip(ctx,text,max){if(ctx.measureText(text).width<=max)return text;let t=text;while(t.length>1&&ctx.measureText(t+'…').width>max)t=t.slice(0,-1);return t.trimEnd()+'…'}

function drawCard(ctx,x,y,w,h,item,img,hero){
 const col=COL[item.rarity]||COL.common,r=Math.round(w*.07),b=Math.max(4,Math.round(w*.018));
 ctx.save();ctx.shadowColor=col;ctx.shadowBlur=hero?60:22;ctx.fillStyle='#0a1426';rr(ctx,x,y,w,h,r);ctx.fill();ctx.restore();
 ctx.save();rr(ctx,x+b,y+b,w-2*b,h-2*b,r-b/2);ctx.clip();
 if(img){const s=Math.max((w-2*b)/img.naturalWidth,(h-2*b)/img.naturalHeight),dw=img.naturalWidth*s,dh=img.naturalHeight*s;ctx.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh)}
 else{const g=ctx.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,col+'55');g.addColorStop(1,'#0a1426');ctx.fillStyle=g;ctx.fillRect(x,y,w,h);ctx.fillStyle=col;ctx.globalAlpha=.9;ctx.font='800 '+Math.round(w*.42)+'px Outfit, system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText((item.name||'?').trim().charAt(0).toUpperCase(),x+w/2,y+h*.42);ctx.globalAlpha=1}
 const ph=Math.round(h*(hero?.2:.22)),g2=ctx.createLinearGradient(0,y+h-ph*1.5,0,y+h);g2.addColorStop(0,'#06101f00');g2.addColorStop(.55,'#06101fd9');g2.addColorStop(1,'#06101f');ctx.fillStyle=g2;ctx.fillRect(x,y+h-ph*1.5,w,ph*1.5);
 ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle='#fff';
 const pad=Math.round(w*.07),size=fitFont(ctx,item.name||'',800,w-pad*2-2*b,hero?44:Math.round(w*.115),hero?24:12);
 const rs=hero?26:Math.round(w*.075),ry=y+h-b-pad;
 ctx.fillStyle=col;ctx.font='700 '+rs+'px Outfit, system-ui, sans-serif';ctx.fillText(rname(item.rarity,1).toUpperCase(),x+b+pad,ry);
 ctx.fillStyle='#fff';ctx.font='800 '+size+'px Outfit, system-ui, sans-serif';ctx.fillText(clip(ctx,item.name||'',w-pad*2-2*b),x+b+pad,ry-rs-(hero?12:7));
 ctx.restore();
 ctx.save();ctx.strokeStyle=col;ctx.lineWidth=b;rr(ctx,x+b/2,y+b/2,w-b,h-b,r);ctx.stroke();ctx.restore();
}

async function build(items,portalName,packs){
 const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d'),t=T();
 try{await document.fonts.load('800 40px Outfit')}catch(e){}
 const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#0f2442');bg.addColorStop(.55,'#0a1629');bg.addColorStop(1,'#1b1410');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 const sorted=items.slice().sort((a,b)=>RAR.indexOf(b.rarity)-RAR.indexOf(a.rarity));
 const seen=new Set(),unique=[];sorted.forEach(c=>{const k=String(c.id);if(!seen.has(k)){seen.add(k);unique.push(c)}});
 const hero=unique[0],rest=unique.slice(1,6);
 const counts={};items.forEach(c=>counts[c.rarity]=(counts[c.rarity]||0)+1);
 const hw=470,hh=672,cw=170,ch=244;
 const real=await Promise.all([hero].concat(rest).map((c,i)=>cardImage(c.svg&&c.svg(i>0),i?cw:hw,i?ch:hh)));
 const imgs=await Promise.all([hero].concat(rest).map((c,i)=>real[i]?null:toData(c.image).then(loadImage,()=>null)));
 const put=(i,x,y,w,h,c)=>real[i]?drawReal(ctx,x,y,w,h,c,real[i],!i):drawCard(ctx,x,y,w,h,c,imgs[i],!i);
 const hc=COL[hero.rarity]||COL.common;
 const glow=ctx.createRadialGradient(W/2,560,40,W/2,560,620);glow.addColorStop(0,hc+'44');glow.addColorStop(1,hc+'00');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
 ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.fillStyle='#e8c469';ctx.font='800 34px Outfit, system-ui, sans-serif';ctx.fillText(portalName,64,92);
 ctx.fillStyle='#fff';ctx.font='800 64px Outfit, system-ui, sans-serif';ctx.fillText(t.title,64,164);
 ctx.fillStyle='#9fb7cc';ctx.font='600 28px Outfit, system-ui, sans-serif';ctx.textAlign='right';ctx.fillText(t.opened(packs,t.cards(items.length)),W-64,92);
 put(0,(W-hw)/2,200,hw,hh,hero);
 const parts=RAR.slice().reverse().filter(r=>counts[r]&&r!=='common'&&r!=='uncommon').slice(0,4).map(r=>counts[r]+' '+rname(r,counts[r]));
 ctx.textAlign='center';ctx.fillStyle=hc;ctx.font='800 38px Outfit, system-ui, sans-serif';ctx.fillText(parts.length?parts.join(' · '):t.cards(items.length),W/2,938);
 const gap=20,n=rest.length,total=n*cw+(n-1)*gap,sx=(W-total)/2;
 rest.forEach((c,i)=>put(i+1,sx+i*(cw+gap),986,cw,ch,c));
 ctx.fillStyle='#fff';ctx.font='800 44px Outfit, system-ui, sans-serif';ctx.fillText('Sakugame',W/2,1296);
 ctx.fillStyle='#9fb7cc';ctx.font='600 26px Outfit, system-ui, sans-serif';ctx.fillText(t.free,W/2,1330);
 const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
 return {blob,hero,complete:real.every(Boolean)};
}

/* L'image est préparée dès l'affichage du bouton : sur téléphone, le menu de partage doit s'ouvrir juste après le clic. */
function prepare(d){
 if(d.ready&&d.readyLang===lang())return d.ready;
 d.readyLang=lang();
 const items=d.entries.map(e=>{const rec=d.byId.get(String(e.id))||{};return {id:e.id,rarity:e.rarity,name:rec.name||String(e.id),image:rec.image||(rec.card&&rec.card.u)||'',svg:d.artwork?mini=>d.artwork(e,mini):null}});
 const p=d.ready=items.length?build(items,d.portalName,d.packs):Promise.reject(Error('empty'));
 p.then(v=>{if(!v.complete&&d.ready===p)d.ready=null},()=>{if(d.ready===p)d.ready=null}); // incomplète ou ratée : refaite au prochain clic
 return p;
}
async function share(btn,ctxData){
 if(btn.dataset.busy)return;btn.dataset.busy='1';const label=btn.textContent;btn.textContent=T().busy;btn.disabled=true;
 try{
  const {blob,hero}=await prepare(ctxData);
  if(!blob)throw Error('blob');
  let url='';try{if(window.sakuReferralUrl)url=await window.sakuReferralUrl()}catch(e){}
  const withRef=!!url;if(!url)url=siteUrl();
  const text=T().shareText(rname(hero.rarity,1),hero.name,url);
  const file=new File([blob],'sakugame-tirage.png',{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
   try{await navigator.share({files:[file],text});if(withRef&&window.sakuReferralMarkShared)window.sakuReferralMarkShared();return}catch(e){if(e&&e.name==='AbortError')return}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='sakugame-tirage.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  try{await navigator.clipboard.writeText(text);notify(T().saved)}catch(e){notify(T().saved)}
  if(withRef&&window.sakuReferralMarkShared)window.sakuReferralMarkShared();
 }catch(e){console.warn('Partage du tirage',e);notify(T().fail)}
 finally{delete btn.dataset.busy;btn.disabled=false;btn.textContent=label}
}

window.sakuShareDrawButton=function(ctxData){
 const b=document.createElement('button');b.type='button';b.className='portal-share-btn';b.textContent=T().btn;b.onclick=()=>share(b,ctxData);setTimeout(()=>prepare(ctxData).catch(()=>{}),300);return b;
};
window.sakuShareDrawBuild=build; // utilisé par les tests
})();
