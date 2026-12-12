/* « Partager mon tirage » : image 1080×1350 du meilleur de l'ouverture + lien (parrainage si disponible).
   Les images sont chargées avec crossOrigin : si un hôte refuse (CORS), la carte est dessinée sans image
   (cadre, nom, rareté) au lieu de bloquer le partage. */
(function(){'use strict';
const RAR=['common','uncommon','rare','epic','legendary','mythic','special'];
const COL={common:'#cfd6df',uncommon:'#3fd69a',rare:'#3fb8f0',epic:'#a07cf5',legendary:'#f2a93b',mythic:'#f28ab0',special:'#e8c469'};
const NAMES={
 fr:{common:['commune','communes'],uncommon:['peu commune','peu communes'],rare:['rare','rares'],epic:['épique','épiques'],legendary:['légendaire','légendaires'],mythic:['mythique','mythiques'],special:['spéciale','spéciales']},
 en:{common:['common','common'],uncommon:['uncommon','uncommon'],rare:['rare','rare'],epic:['epic','epic'],legendary:['legendary','legendary'],mythic:['mythic','mythic'],special:['special','special']},
 es:{common:['común','comunes'],uncommon:['poco común','poco comunes'],rare:['rara','raras'],epic:['épica','épicas'],legendary:['legendaria','legendarias'],mythic:['mítica','míticas'],special:['especial','especiales']}
};
const TXT={
 fr:{btn:'Partager mon tirage',busy:'Création de l’image…',saved:'Image enregistrée, colle ton lien dans ta publication.',copied:'Texte copié.',fail:'Impossible de créer l’image.',title:'Mon tirage',opened:(n,p)=>n+' '+(n>1?'boosters':'booster')+' ouvert'+(n>1?'s':'')+' · '+p,cards:n=>n+' cartes',free:'Gratuit · sans pub',shareText:(c,name,url)=>'J’ai tiré '+c+' sur Sakugame ! '+name+(url?'\n'+url:'')},
 en:{btn:'Share my pull',busy:'Creating the image…',saved:'Image saved, paste your link in your post.',copied:'Text copied.',fail:'Could not create the image.',title:'My pull',opened:(n,p)=>n+' '+(n>1?'boosters':'booster')+' opened · '+p,cards:n=>n+' cards',free:'Free · no ads',shareText:(c,name,url)=>'I pulled '+c+' on Sakugame! '+name+(url?'\n'+url:'')},
 es:{btn:'Compartir mi tirada',busy:'Creando la imagen…',saved:'Imagen guardada, pega tu enlace en tu publicación.',copied:'Texto copiado.',fail:'No se pudo crear la imagen.',title:'Mi tirada',opened:(n,p)=>n+' '+(n>1?'sobres abiertos':'sobre abierto')+' · '+p,cards:n=>n+' cartas',free:'Gratis · sin anuncios',shareText:(c,name,url)=>'¡He sacado '+c+' en Sakugame! '+name+(url?'\n'+url:'')}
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
 const imgs=await Promise.all([hero].concat(rest).map(c=>loadImage(c&&c.image)));
 const hc=COL[hero.rarity]||COL.common;
 const glow=ctx.createRadialGradient(W/2,560,40,W/2,560,620);glow.addColorStop(0,hc+'44');glow.addColorStop(1,hc+'00');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
 ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.fillStyle='#e8c469';ctx.font='800 34px Outfit, system-ui, sans-serif';ctx.fillText(portalName,64,92);
 ctx.fillStyle='#fff';ctx.font='800 64px Outfit, system-ui, sans-serif';ctx.fillText(t.title,64,164);
 ctx.fillStyle='#9fb7cc';ctx.font='600 28px Outfit, system-ui, sans-serif';ctx.textAlign='right';ctx.fillText(t.opened(packs,t.cards(items.length)),W-64,92);
 const hw=470,hh=672;drawCard(ctx,(W-hw)/2,200,hw,hh,hero,imgs[0],true);
 const parts=RAR.slice().reverse().filter(r=>counts[r]&&r!=='common'&&r!=='uncommon').slice(0,4).map(r=>counts[r]+' '+rname(r,counts[r]));
 ctx.textAlign='center';ctx.fillStyle=hc;ctx.font='800 38px Outfit, system-ui, sans-serif';ctx.fillText(parts.length?parts.join(' · '):t.cards(items.length),W/2,938);
 const cw=170,ch=244,gap=20,n=rest.length,total=n*cw+(n-1)*gap,sx=(W-total)/2;
 rest.forEach((c,i)=>drawCard(ctx,sx+i*(cw+gap),986,cw,ch,c,imgs[i+1],false));
 ctx.fillStyle='#fff';ctx.font='800 44px Outfit, system-ui, sans-serif';ctx.fillText('Sakugame',W/2,1296);
 ctx.fillStyle='#9fb7cc';ctx.font='600 26px Outfit, system-ui, sans-serif';ctx.fillText(t.free,W/2,1330);
 const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
 return {blob,hero};
}

async function share(btn,ctxData){
 if(btn.dataset.busy)return;btn.dataset.busy='1';const label=btn.textContent;btn.textContent=T().busy;btn.disabled=true;
 try{
  const items=ctxData.entries.map(e=>{const rec=ctxData.byId.get(String(e.id))||{};return {id:e.id,rarity:e.rarity,name:rec.name||String(e.id),image:rec.image||(rec.card&&rec.card.u)||''}});
  if(!items.length)throw Error('empty');
  const {blob,hero}=await build(items,ctxData.portalName,ctxData.packs);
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
 const b=document.createElement('button');b.type='button';b.className='portal-share-btn';b.textContent=T().btn;b.onclick=()=>share(b,ctxData);return b;
};
window.sakuShareDrawBuild=build; // utilisé par les tests
})();
