/* Sakugame — module branché sur Supabase (V1). Aucune écriture économique depuis le navigateur : tout passe par des fonctions serveur. */
(function(){'use strict';
/* Emplacement 1 : portail Hiver (Hyōka). The Strongest est retiré de l'affichage ; ses données, son serveur et son visuel (summon-machines/strongest*.svg) restent en place : pour le remettre, voir PORTAIL-HIVER.md. */
const keys=['basic','winter',window.SAKU_SWAP?'kizuna':'retro',window.SAKU_SWAP?'underground':'cinema','gem','blue'], names=['Basic','Hiver',window.SAKU_SWAP?'Kizuna':'Retro',window.SAKU_SWAP?'Underground':'Cinéma','Grimoire spécial','Grimoire rare'], $=id=>document.getElementById(id);
if(!window.SAKU_SWAP)Object.defineProperty(names,3,{enumerable:true,get:function(){return window.sakuCinemaName?window.sakuCinemaName():'Cinéma';}});
Object.defineProperty(names,1,{enumerable:true,get:function(){return window.sakuWinterName?window.sakuWinterName():'Hiver';}});
[4,5].forEach(function(k){var fr=names[k];Object.defineProperty(names,k,{enumerable:true,get:function(){return window.sakuGemName?window.sakuGemName(k===5):fr;}});});
window.sakuInfiniteCoins=()=>false;
// Prix par défaut côté client (Basic et Retro : 200 x1 / 1000 x5)
const PORTAL_PRICE={[0]:{1:200,5:1000},[window.SAKU_SWAP?3:2]:{1:200,5:1000}};
let busy=false,pity={},pending=null,modal=null,session=null,fallTimer=0,revealTimer=0,autoTimer=0,freeDraws=0,bonusDraws=0;
function updateFreeArtwork(){const stems=keys.slice(0,4);document.querySelectorAll('.summon-slide[data-index]').forEach(slide=>{const i=Number(slide.dataset.index),stem=stems[i];if(!stem)return;const totalFree=freeDraws+bonusDraws,freeSuffix=totalFree>=5?'-free5':totalFree>0?'-free':'';slide.querySelectorAll('.summon-machine-button img').forEach(img=>{const isStill=img.classList.contains('summon-still');const suffix=isStill&&i!==1?'-static':'';const src='summon-machines/'+stem+suffix+freeSuffix+'.svg';if(!img.src.endsWith('/'+src))img.src=src;});});}
function applyFreeStatus(s){if(!s)return;const n=Number(s.available),b=Number(s.bonus);if(Number.isInteger(n))freeDraws=Math.max(0,Math.min(5,n));if(Number.isInteger(b))bonusDraws=Math.max(0,b);updateFreeArtwork();refreshDashboard();}
// Tirages gratuits normaux (5 max, recharge) + tirages bonus du parrainage (sans plafond ni recharge).
window.sakuPortalFreeCount=()=>uid()?freeDraws+bonusDraws:0;
window.sakuPortalBonusDraws=n=>{n=Number(n);if(Number.isFinite(n)){bonusDraws=Math.max(0,Math.floor(n));updateFreeArtwork();refreshDashboard();}};
// Gemmes d'invocation (grimoire spécial) : lues sur le serveur, jamais calculées côté client.
let gems=0,gemsUser=null,mythicPacks=0,blueGems=0;
const gemsOf=i=>i===5?blueGems:gems;
function setGems(n){gems=Math.max(0,Number(n)||0);const pill=document.getElementById('topBalGems'),val=document.getElementById('topBalGemsVal');if(val)val.textContent=String(gems);if(pill)pill.hidden=!uid()||gems<1;refreshDashboard();}
async function refreshGems(){if(!window.sakuBackend||!window.sakuBackend.inventory||!uid()){gemsUser=null;setGems(0);return gems}const who=uid();const inv=await window.sakuBackend.inventory();if(who!==uid())return gems;gemsUser=who;mythicPacks=Math.max(0,Number(inv&&inv.mythic_pack)||0);blueGems=Math.max(0,Number(inv&&inv.blue_gem)||0);setGems(inv&&inv.summon_gem);return gems}
window.sakuPortalGems=()=>uid()?gems:null;window.sakuPortalBlueGems=()=>uid()?blueGems:null;window.sakuPortalMythicPacks=()=>uid()?mythicPacks:0;window.sakuPortalRefreshGems=()=>refreshGems().catch(()=>{});
setInterval(()=>{if((uid()||null)!==gemsUser)refreshGems().catch(()=>{});},4000);
let freeNextAt=0;window.sakuPortalFreeNext=()=>freeNextAt;
async function refreshFreeStatus(){if(!window.sakuBackend||!uid())return;const s=await window.sakuBackend.freeDrawStatus();const sec=Number(s&&s.next_seconds);freeNextAt=Number.isFinite(sec)&&sec>0?Date.now()+sec*1000:0;applyFreeStatus(s);return s}
window.sakuPortalFreeDraws=n=>{freeDraws=Math.max(0,Math.min(5,n||0));updateFreeArtwork();refreshDashboard()};
window.sakuPortalBuyFree=i=>{const n=Math.min(5,freeDraws+bonusDraws);if(n>0){const a=Math.min(n,freeDraws);freeDraws-=a;bonusDraws-=n-a;window.sakuPortalFreeDraws(freeDraws);return n}return 0};
const lang=()=>((window.SAKU_I18N||{}).lang||'en');
const dict={fr:{buy:'Acheter',coins:'pièces',sign:'Connecte-toi pour invoquer.',funds:'Tu n’as pas assez de pièces.',error:'Impossible de terminer l’opération. Réessaie.',wait:'Une ouverture est déjà en attente.',resume:'Reprendre l’ouverture',click:'Clique sur le booster pour l’ouvrir',quick:'Ouverture rapide',later:'Plus tard',close:'Terminer',reveal:'Tout révéler',flip:'Clique sur les cartes pour les retourner',new:'NOUVEAU',packs:'boosters',cards:'cartes',invalid:'Ce portail n’est pas encore disponible.',nogem:'Il te faut une gemme d’invocation pour ouvrir le grimoire spécial.',noblue:'Il te faut une gemme bleue pour ouvrir le grimoire rare. Gagne-la dans les récompenses d’Arena.',loading:'Chargement des cartes…',earned:'Cartes ajoutées à ta collection',confirm:'Voir mes cartes',skip:'Clique pour passer',skipAll:'Passer tout'},en:{buy:'Buy',coins:'coins',sign:'Sign in to summon.',funds:'Not enough coins.',error:'Could not complete this action. Please try again.',wait:'An opening is already pending.',resume:'Resume opening',click:'Tap the booster to open it',quick:'Quick opening',later:'Later',close:'Done',reveal:'Reveal all',flip:'Tap cards to turn them over',new:'NEW',packs:'boosters',cards:'cards',invalid:'This portal is not available yet.',nogem:'You need a summoning gem to open the special grimoire.',noblue:'You need a blue gem to open the rare grimoire. Earn it in the Arena rewards.',loading:'Loading cards…',earned:'Cards added to your collection',confirm:'See my cards',skip:'Tap to skip',skipAll:'Skip all'},es:{buy:'Comprar',coins:'monedas',sign:'Inicia sesión para invocar.',funds:'No tienes suficientes monedas.',error:'No se pudo completar la acción. Inténtalo de nuevo.',wait:'Ya hay una apertura pendiente.',resume:'Continuar la apertura',click:'Pulsa el sobre para abrirlo',quick:'Apertura rápida',later:'Más tarde',close:'Terminar',reveal:'Revelar todo',flip:'Pulsa las cartas para voltearlas',new:'NUEVO',packs:'sobres',cards:'cartas',invalid:'Este portal aún no está disponible.',nogem:'Necesitas una gema de invocación para abrir el grimorio especial.',noblue:'Necesitas una gema azul para abrir el grimorio raro. Gánala en las recompensas de Arena.',loading:'Cargando cartas…',earned:'Cartas añadidas a tu colección',confirm:'Ver mis cartas',skip:'Pulsa para saltar',skipAll:'Saltar todo'}};
const tr=k=>(dict[lang()]||dict.en)[k]||k,uid=()=>window.sakuSecureUserId||null;
function notice(k){if(typeof showNotification==='function')showNotification(tr(k));}
function safe(n){return Number.isSafeInteger(Number(n))&&Number(n)>=0?Number(n):0;}
function quick(){try{return localStorage.getItem('saku-portal-quick')==='1'}catch(e){return false}}
function setQuick(v){try{localStorage.setItem('saku-portal-quick',v?'1':'0')}catch(e){}}
function refreshDashboard(){if(window.portalDashboardRefresh)window.portalDashboardRefresh();}
window.sakuPortalPending=i=>!!pending&&pending.portal===i;
function sharedPity(p){if(p&&Number.isInteger(p.shared))return Math.min(399,safe(p.shared));return Math.min(399,Math.max(0,...keys.map(k=>safe(p&&p[k]))));}
window.sakuPortalPity=i=>uid()?sharedPity(pity):null;
function byRarity(pool){const bins={common:[],uncommon:[],rare:[],epic:[],legendary:[],mythic:[],special:[]};pool.forEach(c=>{if(bins[c.rarity])bins[c.rarity].push(c)});return bins;}
function drawTier(bins,i,r){let weights=window.sakuPortalRates[i],tiers=Object.keys(bins),total=weights.reduce((a,x,j)=>a+(bins[tiers[j]].length?x:0),0);if(!total)throw Error('empty pool');let n=r*total;for(let j=0;j<tiers.length;j++){if(!bins[tiers[j]].length)continue;n-=weights[j];if(n<0)return tiers[j];}return tiers.find(k=>bins[k].length);}
function choose(bin,r){return bin[Math.min(bin.length-1,Math.floor(r*bin.length))];}
function generate(i,count,start,specialStart,bins,randoms){
 let p=start,sp=Math.min(999,safe(specialStart)),packs=[],specialPortal=i===1||i===(window.SAKU_SWAP?2:3);
 if(specialPortal&&!bins.special.length)throw Error('No special in pool');
 for(let b=0;b<count;b++){
  let next=p+1,nextSpecial=sp+(specialPortal?1:0),cards=[];
  for(let j=0;j<10;j++){let k=(b*10+j)*2,tier=drawTier(bins,i,randoms[k]);cards.push(choose(bins[tier],randoms[k+1]));}
  // Preserve a natural mythic when forcing a special, and vice versa.
  if(specialPortal&&nextSpecial>=1000&&!cards.some(c=>c.rarity==='special')){
   let at=cards.findLastIndex(c=>c.rarity!=='mythic');if(at<0)at=9;cards[at]=choose(bins.special,randoms[count*21+b]);
  }
  if(next>=400&&!cards.some(c=>c.rarity==='mythic')){
   if(!bins.mythic.length)throw Error('No mythic in pool');let at=cards.findLastIndex(c=>c.rarity!=='special');if(at<0)at=9;cards[at]=choose(bins.mythic,randoms[count*20+b]);
  }else if(next%50===0&&!cards.some(c=>['legendary','mythic','special'].includes(c.rarity))){
   if(!bins.legendary.length)throw Error('No legendary in pool');cards[9]=choose(bins.legendary,randoms[count*20+b]);
  }
  p=cards.some(c=>c.rarity==='mythic')?0:next;
  if(specialPortal)sp=cards.some(c=>c.rarity==='special')?0:nextSpecial;
  packs.push(cards.map(c=>({id:c.id,rarity:c.rarity})));
 }
 return{pity:p,specialPity:sp,packs};
}

// Les cartes sont attribuées au moment de la transaction serveur ; l’animation
// ne crédite jamais de cartes et une reprise rejoue le même identifiant.
function sakuMarkNew(p){let key='saku-portal-new-'+p.id,saved=null,flat=p.packs.flat();try{saved=JSON.parse(localStorage.getItem(key)||'null')}catch(e){}if(!Array.isArray(saved)){if(window.__sakuResume||typeof cardState==='undefined'||!cardState||!cardState.cards)return;let seen=new Set();saved=[];flat.forEach((e,k)=>{let id=String(e.id);if(!cardState.cards[id]&&!seen.has(id))saved.push(k);seen.add(id)});try{localStorage.setItem(key,JSON.stringify(saved))}catch(e){}}saved.forEach(k=>{if(flat[k])flat[k].isNew=true})}
function setServerResult(result){
 const i=keys.indexOf(result.portal);if(i<0||!Array.isArray(result.packs))throw Error('invalid_response');
 if(result.portal!=='gem'&&result.portal!=='blue')pity={shared:result.pity};pending={id:result.request_id,portal:i,count:result.packs.length,packs:result.packs,phase:'pack'};sakuMarkNew(pending);
 refreshDashboard();
}
async function refreshCollection(){
 const state=await window.sakuBackend.gameCollection();cardState=cardNormalize(state);
 if(currentAccount)currentAccount.cards=cardState;
 cardBuildPool();sakuIncludeOwnedCards();if(typeof cardsRenderStats==='function')cardsRenderStats();
}
/* Message générique + petit code, pour identifier la cause sur une capture d'écran. */
function noticeError(e){const m=String(e&&(e.code||e.message||e.name)||'?').slice(0,48);if(typeof showNotification==='function')showNotification(tr('error')+' ['+m+']');}
async function enter(){
 if(!window.sakuBackend||!uid()){pity={};pending=null;refreshDashboard();return;}
 const who=uid();try{
  refreshGems().catch(()=>{});
  await refreshFreeStatus();
  
  const request=await window.sakuBackend.pendingSummon();if(!request||who!==uid()){pending=null;refreshDashboard();return;}
  const result=await window.sakuBackend.summon(request.portal,request.count);if(who!==uid())return;
  // Portail retiré de l'affichage (The Strongest) : les cartes sont déjà créditées, on libère l'ouverture en attente.
  if(!keys.includes(result.portal)){await window.sakuBackend.acknowledgeSummon(request.request);pending=null;refreshDashboard();await refreshCollection();return;}
  window.__sakuResume=1;try{setServerResult(result)}finally{window.__sakuResume=0}await refreshCollection();resumeOpening();
 }catch(e){console.warn('Reprise invocation',e);if(!e||e.message!=='portal_closed')noticeError(e)}
}
window.sakuPortalSummonEnter=enter;window.sakuPortalBusy=()=>busy;
/* Écran de validation avant un achat (pièces ou gemme). Un achat entièrement couvert par les tirages gratuits passe sans question. */
const L3=(fr,en,es)=>{const l=lang();return l==='fr'?fr:l==='es'?es:en;};
const escH=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nfmt=n=>Number(n||0).toLocaleString(lang());
const unitPrice=i=>i===0||i===(window.SAKU_SWAP?3:2)?200:300;
function confirmBuy(i,n){return new Promise(resolve=>{
 const gem=i>=4,free=gem?0:Math.min(n,freeDraws+bonusDraws),paid=gem?0:n-free,cost=paid*unitPrice(i),full=n*unitPrice(i);
 if(!gem&&cost===0){resolve(true);return;}
 const snap=window.sakuProgressSnapshot&&window.sakuProgressSnapshot(),bal=snap&&Number.isFinite(Number(snap.coins))?Number(snap.coins):(Number.isFinite(Number(window.sakuSecureCoins))?Number(window.sakuSecureCoins):null);
 const short=!gem&&bal!==null&&cost>bal;
 let d=$('portalBuyConfirm');if(d)d.remove();
 d=document.createElement('dialog');d.id='portalBuyConfirm';d.className='trade-dialog pb-dialog';d.setAttribute('aria-labelledby','pbTitle');
 const T=window.sakuPortalTimer,timer=T&&!gem&&isFinite(T.left(i))&&T.left(i)>0?'<p class="pb-timer">'+escH(L3('Ce portail disparaît dans ','This portal leaves in ','Este portal se va en ')+T.fmt(T.left(i)))+'</p>':'';
 const coinImg='<img class="pb-coin" src="summon-machines/coin.svg" alt="">';
 const row=(k,v,cls)=>'<div class="pb-row'+(cls?' '+cls:'')+'"><span>'+escH(k)+'</span><b>'+v+'</b></div>';
 let rows='';
 if(gem){rows=row(L3('Coût','Cost','Coste'),escH(i===5?L3('1 gemme bleue','1 blue gem','1 gema azul'):L3('1 gemme d’invocation','1 summoning gem','1 gema de invocación')))+row(L3('Gemmes restantes','Gems left','Gemas restantes'),nfmt(gemsOf(i))+' → '+nfmt(Math.max(0,gemsOf(i)-1)));}
 else{
  if(free)rows+=row(L3('Tirages gratuits utilisés','Free draws used','Tiradas gratis usadas'),String(free));
  rows+=row(L3('Prix','Price','Precio'),(free?'<s>'+nfmt(full)+'</s> ':'')+coinImg+nfmt(cost),'pb-price');
  if(bal!==null)rows+=row(L3('Ton solde','Your balance','Tu saldo'),coinImg+nfmt(bal)+' → '+(short?'<span class="pb-neg">'+escH(L3('insuffisant','not enough','insuficiente'))+'</span>':coinImg+nfmt(bal-cost)));
 }
 const what=i===5?L3('1 booster · 10 cartes rares ou mieux','1 booster · 10 rare or better cards','1 sobre · 10 cartas raras o mejores'):gem?L3('1 booster · 10 cartes épiques ou mieux','1 booster · 10 epic or better cards','1 sobre · 10 cartas épicas o mejores'):(n===1?L3('1 booster · 10 cartes','1 booster · 10 cards','1 sobre · 10 cartas'):L3('5 boosters · 50 cartes','5 boosters · 50 cards','5 sobres · 50 cartas'));
 d.setAttribute('data-noi18n','');d.innerHTML='<form class="trade-shell pb-shell" method="dialog" data-noi18n>'+
  '<header class="trade-top"><div><span class="market-kicker" data-noi18n>'+escH(L3('PORTAIL','PORTAL','PORTAL'))+' · '+escH(names[i])+'</span><h2 id="pbTitle">'+escH(L3('Confirmer l’achat','Confirm purchase','Confirmar la compra'))+'</h2></div><button type="button" class="trade-x" data-pb="no" aria-label="'+escH(L3('Annuler','Cancel','Cancelar'))+'">×</button></header>'+
  '<div class="pb-what"><span class="pb-n">×'+n+'</span><div><b data-noi18n>'+escH(names[i])+'</b><small>'+escH(what)+'</small></div></div>'+
  '<div class="pb-rows">'+rows+'</div>'+timer+
  (short?'<p class="trade-error" role="alert">'+escH(L3('Il te manque ','You need ','Te faltan ')+nfmt(cost-bal)+L3(' pièces.',' more coins.',' monedas.'))+'</p>':'')+
  '<footer class="pb-actions"><button type="button" class="pb-cancel" data-pb="no">'+escH(L3('Annuler','Cancel','Cancelar'))+'</button><button type="button" class="pb-ok" data-pb="yes"'+(short?' disabled':'')+'>'+
   (gem?escH(i===5?L3('Utiliser 1 gemme bleue','Use 1 blue gem','Usar 1 gema azul'):L3('Utiliser 1 gemme','Use 1 gem','Usar 1 gema')):escH(L3('Acheter','Buy','Comprar'))+' · '+coinImg+nfmt(cost))+'</button></footer></form>';
 document.body.appendChild(d);
 let done=false;const finish=v=>{if(done)return;done=true;try{d.close();}catch(e){}d.remove();resolve(v);};
 d.addEventListener('click',e=>{const b=e.target.closest('[data-pb]');if(b){finish(b.dataset.pb==='yes');return;}if(e.target===d)finish(false);});
 d.addEventListener('cancel',e=>{e.preventDefault();finish(false);});
 d.showModal();const ok=d.querySelector('.pb-ok');if(ok&&!ok.disabled)ok.focus();else d.querySelector('.pb-cancel').focus();
});}
async function buy(i,n){
 if(![0,1,2,3,4,5].includes(i)||![1,5].includes(n)||(i>=4&&n!==1)){notice('invalid');return}
 if(!window.sakuBackend||!uid()){notice('sign');if(typeof openAuthModal==='function')openAuthModal();return}
 if(busy||(window.sakuGrimoirePlaying&&window.sakuGrimoirePlaying()))return;busy=true;const who=uid();
 try{
  if(window.sakuLoadCardBacks)await Promise.race([window.sakuLoadCardBacks(),new Promise(r=>setTimeout(r,2500))]);
  if(window.sakuDataReady)await window.sakuDataReady;
  if(window.sakuPortalTimer&&window.sakuPortalTimer.closed(i)){if(typeof showNotification==='function')showNotification(L3('Ce portail est terminé.','This portal has ended.','Este portal ha terminado.'));return}
  if(i>=4){await refreshGems();if(gemsOf(i)<1){notice(i===5?'noblue':'nogem');return}}
  else await refreshFreeStatus();
  if(!(await confirmBuy(i,n)))return;if(who!==uid())return;
  const result=await window.sakuBackend.summon(keys[i],n);if(who!==uid())return;
  if(result.portal==='gem'&&Number.isInteger(Number(result.gems)))setGems(Number(result.gems));if(result.portal==='blue'&&Number.isInteger(Number(result.blue_gems))){blueGems=Number(result.blue_gems);refreshDashboard();}
  if(result.mythic_guaranteed===true){mythicPacks=Math.max(0,mythicPacks-1);refreshDashboard();}
  if(Number.isInteger(result.bonus_remaining))bonusDraws=Math.max(0,result.bonus_remaining);if(Number.isInteger(result.free_remaining))window.sakuPortalFreeDraws(result.free_remaining);
  await refreshFreeStatus();
  if(window.sakuPlayerRefreshDraws)window.sakuPlayerRefreshDraws();
  setServerResult(result);await refreshCollection();
  if(window.sakuProgressSetCoins&&Number.isFinite(Number(result.coins)))window.sakuProgressSetCoins(result.coins);if(window.sakuPlayerRefreshDraws)setTimeout(window.sakuPlayerRefreshDraws,700);if(window.sakuProgressRefresh)setTimeout(window.sakuProgressRefresh,600);
  // Le grimoire s'ouvre sur place (couleur de la meilleure carte), puis on passe directement à la révélation des cartes.
  const after=()=>{if(uid()===who&&pending&&pending.id===result.request_id){pending.phase='reveal';openModal()}};
  if(window.sakuGrimoirePlay)window.sakuGrimoirePlay(i,bestRarity(result.packs),after);else animateDrop(i,result.packs.length,after);
 }catch(e){console.warn('Invocation sécurisée',e);if(e&&e.message==='pending_other'){notice('wait');setTimeout(enter,0);return}if(e&&e.message==='portal_closed'){if(typeof showNotification==='function')showNotification(L3('Ce portail est terminé.','This portal has ended.','Este portal ha terminado.'));refreshDashboard();}else if(e&&e.message==='insufficient_coins')notice('funds');else if(e&&e.message==='no_gem')notice(i===5?'noblue':'nogem');else noticeError(e);if(i>=4)refreshGems().catch(()=>{})}finally{busy=false}}
window.sakuPortalBuy=buy;
function animateDrop(i,n,done){let slide=document.querySelector('.summon-slide[data-index="'+i+'"]');if(!slide){done();return}let tray=document.createElement('div');tray.className='portal-falling';tray.setAttribute('aria-hidden','true');for(let x=0;x<n;x++){let img=document.createElement('img');img.src='summon-machines/pack-'+keys[i]+'.png';img.style.setProperty('--pack-n',x);img.style.setProperty('--pack-total',n);tray.appendChild(img)}slide.appendChild(tray);clearTimeout(fallTimer);let ms=(window.sakuReducedMotion?window.sakuReducedMotion():false)?120:1250;fallTimer=setTimeout(()=>{if(window.SakuSfx)SakuSfx.play('drop');tray.remove();done()},ms)}
function modalEl(){if(modal)return modal;modal=document.createElement('div');modal.id='portalOpenModal';modal.className='portal-open-modal';modal.hidden=true;modal.innerHTML='<div class="portal-open-panel" role="dialog" aria-modal="true" aria-labelledby="portalOpenTitle"><header><div><span>SAKUGAME / PORTALS</span><h2 id="portalOpenTitle"></h2></div><button type="button" class="portal-open-dismiss" aria-label="Close">×</button></header><div id="portalOpenBody"></div></div>';document.body.appendChild(modal);modal.querySelector('.portal-open-dismiss').onclick=closeModal;return modal;}
function closeModal(){if(!modal)return;if(typeof dropPackSkip==='function')dropPackSkip();if(pending&&pending.phase==='reveal'&&uid()===session){finish();return}clearTimeout(autoTimer);clearTimeout(revealTimer);modal.hidden=true;document.body.classList.remove('portal-modal-open');}
function openModal(){if(!pending||!uid())return;if(window.sakuLoadCardBacks&&!window.sakuRarityBack)window.sakuLoadCardBacks().then(()=>{if(!modalEl().hidden&&pending&&pending.phase!=='reveal'){let c=document.querySelector('.portal-reveal-back[data-fallback]');if(c&&window.sakuRarityBack&&c.dataset.rarity)c.innerHTML=window.sakuRarityBack(c.dataset.rarity)}});session=uid();let m=modalEl();m.hidden=false;document.body.classList.add('portal-modal-open');$('portalOpenTitle').textContent=names[pending.portal]+' · '+pending.count+' '+(pending.count===1?(lang()==='es'?'sobre':'booster'):tr('packs'));m.querySelector('.portal-open-panel').classList.toggle('portal-results-mode',pending.phase==='reveal');let body=$('portalOpenBody');body.innerHTML='';body.classList.remove('portal-automatic');if(pending.phase==='reveal'){renderResults(body);m.querySelector('.portal-open-panel').scrollTop=0;return}
 let text=document.createElement('p');text.className='portal-open-instruction';text.textContent=tr('click');body.appendChild(text);let button=document.createElement('button');button.className='portal-open-pack';button.type='button';button.setAttribute('aria-label',tr('click'));let src='summon-machines/pack-'+keys[pending.portal]+'.png';button.innerHTML='<span class="portal-pack-art"><img class="portal-pack-base" alt="" src="'+src+'"><img class="portal-pack-lid" alt="" src="'+src+'"><i class="portal-pack-flash"></i></span><span class="portal-pack-count">×'+pending.count+'</span>';button.onclick=()=>openPack(button);body.appendChild(button);
 button.focus();}
/* Ouverture du booster : la mise en scène dépend de la meilleure carte obtenue.
   burst = moment où le booster s'ouvre, total = moment où les cartes apparaissent (ms). */
let packSkip=null;
function dropPackSkip(){if(modal){delete modal.dataset.packTier;if(packSkip)modal.removeEventListener('click',packSkip,true)}packSkip=null}
const PACK_RANK=['common','uncommon','rare','epic','legendary','mythic','special'];
const PACK_FX={common:{burst:150,total:700},uncommon:{burst:150,total:760},rare:{burst:380,total:1050},epic:{burst:720,total:1450},legendary:{burst:1050,total:1900},mythic:{burst:1450,total:2400},special:{burst:1750,total:2800}};
function bestRarity(packs){let b=0;(packs||[]).forEach(p=>(p||[]).forEach(c=>{const k=PACK_RANK.indexOf(c&&c.rarity);if(k>b)b=k}));return PACK_RANK[b];}
function packFx(tier){
 const sparks=Array.from({length:16},(_,k)=>'<i style="--a:'+(k*22.5+(k%3)*7)+'deg;--d:'+(70+(k*37)%55)+'%;--s:'+(.6+(k%4)*.18)+'"></i>').join('');
 const stars=Array.from({length:14},(_,k)=>'<i style="--x:'+((k*53)%100)+'%;--y:'+((k*31+17)%100)+'%;--t:'+((k*0.13)%0.9).toFixed(2)+'s"></i>').join('');
 const ticks=Array.from({length:12},(_,k)=>'<line x1="50" y1="4" x2="50" y2="'+(k%3?9:12)+'" transform="rotate('+(k*30)+' 50 50)"/>').join('');
 const back='<span class="portal-fx portal-fx-back" aria-hidden="true"><i class="fx-aura"></i><i class="fx-rays"></i><i class="fx-pillar"></i><span class="fx-stars">'+stars+'</span>'+
  (tier==='special'?'<svg class="fx-runes" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="38"/>'+ticks+'<path d="M50 14 L57 50 L50 86 L43 50 Z"/></svg>':'')+'</span>';
 const front='<span class="portal-fx portal-fx-front" aria-hidden="true"><i class="fx-ring"></i><i class="fx-ring r2"></i><i class="fx-ring r3"></i><span class="fx-sparks">'+sparks+'</span></span>';
 return {back,front};
}
async function openPack(btn){
 if(busy||!pending||uid()!==session)return;
 busy=true;const who=uid(),id=pending.id;
 try{
  // L'ouverture rapide accélère seulement la révélation des cartes : l'animation du pack se joue toujours (clic pour la passer).
  const fast=(window.sakuReducedMotion?window.sakuReducedMotion():false);
  const tier=bestRarity(pending.packs),fx=PACK_FX[tier];
  pending.phase='reveal';
  if(!fast){
   const art=btn.querySelector('.portal-pack-art'),parts=packFx(tier);
   art.insertAdjacentHTML('afterbegin',parts.back);art.insertAdjacentHTML('beforeend',parts.front);
   btn.dataset.tier=tier;btn.style.setProperty('--burst',fx.burst+'ms');
   if(modal)modal.dataset.packTier=tier;
  }
  btn.classList.add('opening');
  if(window.SakuSfx)SakuSfx.play('pack',fast?'common':tier,fast?0:fx.burst/1000);
  const reveal=()=>{clearTimeout(revealTimer);dropPackSkip();if(uid()===who&&pending&&pending.id===id)openModal()};
  const skip=e=>{if(!modal||!modal.dataset.packTier||e.target.closest('.portal-open-dismiss'))return;e.stopPropagation();reveal()};
  clearTimeout(revealTimer);revealTimer=setTimeout(reveal,fast?60:fx.total);
  if(!fast&&fx.total>1000&&modal){
   setTimeout(()=>{if(modal&&modal.dataset.packTier===tier&&!packSkip){packSkip=skip;modal.addEventListener('click',skip,true)}},250);
   const text=modal.querySelector('.portal-open-instruction');if(text)text.textContent=tr('skip');
   const q=modal.querySelector('.portal-quick');if(q)q.style.visibility='hidden';
  }
 }finally{busy=false}
}
/* The previous opening: one card on the central stage, first click turns
   it over, second click sends it to the tray and deals the next one. */
function viewKey(){return 'saku-portal-view-'+session+'-'+pending.id}
function saveView(v){try{localStorage.setItem(viewKey(),JSON.stringify(v))}catch(e){}}
function loadView(total){try{let v=JSON.parse(localStorage.getItem(viewKey())||'null');if(v&&Number.isInteger(v.index)&&v.index>=0&&v.index<=total)return {index:v.index,flipped:!!v.flipped}}catch(e){}return {index:0,flipped:false}}
function renderResults(body){
 if(window.sakuHoshiOpen)window.sakuHoshiOpen(true); // une carte Hoshi tirée avant l'heure locale d'ouverture doit quand même s'afficher
 let entries=pending.packs.flat(),pool=window.sakuPortalPool(pending.portal)||[],byId=new Map(pool.map(c=>[String(c.id),c])),view=loadView(entries.length);
 // The catalogue may change after purchase. Previously purchased cards still reveal normally.
 if(typeof ENCYCLOPEDIA!=='undefined'){const missing=new Set(entries.map(e=>String(e.id)).filter(id=>!byId.has(id)));if(missing.size)ENCYCLOPEDIA.list.forEach(g=>(g.cards||[]).forEach(c=>{const id=String(c.i);if(missing.has(id)){byId.set(id,{id:id,name:c.m,series:c.series||g.label,image:c.u,rarity:c.r,card:c});missing.delete(id)}}));}
 clearTimeout(autoTimer);
 let labels={fr:{turn:'Clique pour retourner',next:'Clique pour la carte suivante',last:'Clique pour voir le bilan',complete:'Ouverture terminée',zoomHint:'Touche une carte pour l’agrandir',zoom:'Agrandir la carte',close:'Fermer',prev:'Carte précédente',nextCard:'Carte suivante',auto:'Ouverture automatique',tray:'Contenu de l’ouverture',card:'Carte'},en:{turn:'Tap to reveal',next:'Tap for the next card',last:'Tap to see the results',complete:'Opening complete',zoomHint:'Tap a card to enlarge it',zoom:'Enlarge card',close:'Close',prev:'Previous card',nextCard:'Next card',auto:'Automatic opening',tray:'Opening contents',card:'Card'},es:{turn:'Pulsa para revelar',next:'Pulsa para la siguiente carta',last:'Pulsa para ver el resultado',complete:'Apertura completada',zoomHint:'Toca una carta para ampliarla',zoom:'Ampliar carta',close:'Cerrar',prev:'Carta anterior',nextCard:'Carta siguiente',auto:'Apertura automática',tray:'Contenido de la apertura',card:'Carta'}};let L=labels[lang()]||labels.en;
 let instruction=document.createElement('p');instruction.className='portal-open-instruction portal-reveal-instruction';instruction.setAttribute('aria-live','polite');body.appendChild(instruction);
 let cb={checked:quick()};body.classList.toggle('portal-automatic',cb.checked);
 let stage=document.createElement('div');stage.className='portal-reveal-stage';body.appendChild(stage);
 let side=document.createElement('div');side.className='portal-reveal-side';
 let qLabel=document.createElement('label');qLabel.className='portal-quick portal-quick-side';let qInput=document.createElement('input');qInput.type='checkbox';qInput.checked=cb.checked;
 let qText=document.createElement('span');qText.textContent=tr('quick');qLabel.append(qInput,qText);
 qInput.onchange=()=>{setQuick(qInput.checked);cb.checked=qInput.checked;body.classList.toggle('portal-automatic',cb.checked);clearTimeout(autoTimer);describe();if(cb.checked)scheduleAuto();else{let c=scene.querySelector('.portal-reveal-card');if(c)c.focus({preventScroll:true})}};
 let skipAll=document.createElement('button');skipAll.type='button';skipAll.className='portal-skip-all';skipAll.textContent=tr('skipAll');
 skipAll.onclick=()=>{clearTimeout(autoTimer);if(view.index>=entries.length)return;let best=entries.slice(view.index).reduce((b,e)=>PACK_RANK.indexOf(e.rarity)>PACK_RANK.indexOf(b)?e.rarity:b,'common');view.index=entries.length;view.flipped=false;saveView(view);update();if(window.SakuSfx)SakuSfx.play('card',best)};
 side.append(qLabel,skipAll);
 let scene=document.createElement('div');scene.className='portal-reveal-scene';
 let spacer=document.createElement('div');spacer.className='portal-reveal-spacer';stage.append(side,scene,spacer);
 let tray=document.createElement('section');tray.className='portal-reveal-tray';let title=document.createElement('h3'),slots=document.createElement('div');slots.className='portal-reveal-slots';tray.append(title,slots);body.appendChild(tray);
 function artwork(entry,mini){let c=byId.get(String(entry.id));if(!c)return '';let card=Object.assign({},c.card,{r:entry.rarity});return entry.rarity==='special'&&window.sakuStrongestCard?window.sakuStrongestCard(card,mini):window.sakuBasicCard(card,mini,{series:c.series,image:c.image});}
 // Fin de l'ouverture : un appui sur une carte du bilan l'affiche en grand (flèches pour passer à la suivante).
 let zoomBox=null,zoomAt=-1;
 function zoomClose(){if(!zoomBox)return;zoomBox.remove();zoomBox=null;let s=slots.children[zoomAt];zoomAt=-1;if(s)s.focus({preventScroll:true})}
 function zoomShow(i){if(view.index<entries.length||i<0||i>=entries.length)return;zoomAt=i;
  if(!zoomBox){zoomBox=document.createElement('div');zoomBox.className='portal-zoom';zoomBox.setAttribute('role','dialog');zoomBox.setAttribute('aria-modal','true');
   zoomBox.innerHTML='<button type="button" class="portal-zoom-close" aria-label="'+L.close+'">×</button><button type="button" class="portal-zoom-nav prev" aria-label="'+L.prev+'">‹</button><div class="portal-zoom-card"></div><button type="button" class="portal-zoom-nav next" aria-label="'+L.nextCard+'">›</button><p class="portal-zoom-count"></p>';
   zoomBox.addEventListener('click',e=>{if(e.target.closest('.portal-zoom-close')||e.target===zoomBox){zoomClose();return}if(e.target.closest('.portal-zoom-nav.prev')){zoomShow((zoomAt-1+entries.length)%entries.length);return}if(e.target.closest('.portal-zoom-nav.next')){zoomShow((zoomAt+1)%entries.length);return}});
   let x0=null;zoomBox.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});zoomBox.addEventListener('touchend',e=>{if(x0==null)return;let dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>50)zoomShow((zoomAt+(dx<0?1:-1)+entries.length)%entries.length)},{passive:true});
   body.appendChild(zoomBox)}
  let holder=zoomBox.querySelector('.portal-zoom-card'),entry=entries[i];holder.className='portal-zoom-card rarity-'+entry.rarity;holder.innerHTML=artwork(entry,false);hydrate(holder);if(entry.isNew){let t=document.createElement('b');t.className='portal-result-new';t.textContent=tr('new');holder.appendChild(t)}
  zoomBox.querySelector('.portal-zoom-count').textContent=(i+1)+' / '+entries.length;zoomBox.querySelector('.portal-zoom-close').focus({preventScroll:true})}
 slots.addEventListener('click',e=>{let s=e.target.closest('.portal-reveal-slot.filled');if(!s||view.index<entries.length)return;zoomShow([...slots.children].indexOf(s))});
 slots.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;let s=e.target.closest('.portal-reveal-slot.filled');if(!s||view.index<entries.length)return;e.preventDefault();zoomShow([...slots.children].indexOf(s))});
 modal.__zoomKey=e=>{if(!zoomBox)return false;if(e.key==='Escape'){zoomClose();return true}if(e.key==='ArrowLeft'){zoomShow((zoomAt-1+entries.length)%entries.length);return true}if(e.key==='ArrowRight'){zoomShow((zoomAt+1)%entries.length);return true}return false};
 function hydrate(node){node.querySelectorAll('image[data-saku-src]').forEach(im=>{if(window.sakuLoadCardImage)window.sakuLoadCardImage(im);else{im.setAttribute('href',im.getAttribute('data-saku-src'));im.removeAttribute('data-saku-src')}})}
 function describe(){let complete=view.index>=entries.length;instruction.textContent=complete?L.complete:L.card+' '+(view.index+1)+' / '+entries.length+' · '+(cb.checked?L.auto:(view.flipped?(view.index===entries.length-1?L.last:L.next):L.turn));}
 function update(){let complete=view.index>=entries.length;describe();title.textContent=L.tray+' · '+view.index+' / '+entries.length;scene.innerHTML='';
  entries.forEach((entry,i)=>{let slot=slots.children[i];if(!slot){slot=document.createElement('div');slot.className='portal-reveal-slot';let b=document.createElement('b');b.textContent=i+1;slot.appendChild(b);slots.appendChild(slot)}if(i<view.index&&!slot.classList.contains('filled')){slot.classList.add('filled');slot.innerHTML=artwork(entry,true);hydrate(slot);if(entry.isNew){let t=document.createElement('b');t.className='portal-result-new mini';t.textContent=tr('new');slot.appendChild(t)}slot.title=(byId.get(String(entry.id))||{}).name||''}});
  side.hidden=complete;tray.classList.toggle('portal-tray-zoomable',complete);if(complete)[...slots.children].forEach(sl=>{if(sl.classList.contains('filled')){sl.tabIndex=0;sl.setAttribute('role','button');sl.setAttribute('aria-label',L.zoom+' · '+(sl.title||''))}});
  if(complete){let message=document.createElement('div');message.className='portal-reveal-complete';message.textContent=tr('earned');let hint=document.createElement('small');hint.className='portal-zoom-hint';hint.textContent=L.zoomHint;message.appendChild(hint);scene.appendChild(message);if(window.sakuShareDrawButton){const pn=keys[pending.portal]==='cinema'&&window.sakuCinemaName?window.sakuCinemaName():names[pending.portal];scene.appendChild(window.sakuShareDrawButton({artwork:artwork,entries:entries,byId:byId,portalName:pn,packs:pending.packs.length}))}return}
  let entry=entries[view.index],record=byId.get(String(entry.id)),editionBack=record&&record.card&&entry.rarity==='special'&&['hyoka','kizuna'].includes(record.card.edition)?record.card.edition:'',button=document.createElement('button');button.type='button';button.className='portal-reveal-card'+(view.flipped?' flipped':'');button.setAttribute('aria-label',view.flipped?L.next:L.turn);let inner=document.createElement('span');inner.className='portal-reveal-inner';let back=document.createElement('span'),front=document.createElement('span');back.className='portal-reveal-back';front.className='portal-reveal-front';back.innerHTML=record&&record.card&&record.card.edition==='hoshi'&&window.sakuHoshiBack?window.sakuHoshiBack():window.sakuRarityBack?window.sakuRarityBack(editionBack||entry.rarity):(back.dataset.fallback='1',window.sakuBasicBack?window.sakuBasicBack():'');back.dataset.rarity=editionBack||entry.rarity;front.innerHTML=artwork(entry,false);hydrate(front);if(entry.isNew){let tag=document.createElement('b');tag.className='portal-result-new';tag.textContent=tr('new');front.appendChild(tag)}inner.append(back,front);button.appendChild(inner);button.onclick=()=>{if(cb.checked)return;advance();};function advance(){if(!view.flipped){view.flipped=true;saveView(view);button.classList.add('flipped');if(window.SakuSfx){const e=entries[view.index];SakuSfx.play('card',e&&e.rarity)}describe();button.setAttribute('aria-label',view.index===entries.length-1?L.last:L.next)}else{view.index++;view.flipped=false;saveView(view);update();let next=scene.querySelector('button');if(next&&!cb.checked)next.focus({preventScroll:true})}}button.__advance=advance;scene.appendChild(button);
 }
 function scheduleAuto(){clearTimeout(autoTimer);if(!cb.checked||view.index>=entries.length||!modal||modal.hidden||uid()!==session)return;let reduced=(window.sakuReducedMotion?window.sakuReducedMotion():false);autoTimer=setTimeout(()=>{let card=scene.querySelector('.portal-reveal-card');if(!card||!cb.checked)return;card.__advance();scheduleAuto()},reduced?45:(view.flipped?220:140));}
 update();if(cb.checked)scheduleAuto();
}
async function finish(){
 if(busy||!pending||uid()!==session)return;busy=true;const who=uid(),id=pending.id;
 try{await window.sakuBackend.acknowledgeSummon(id);if(who!==uid())return;
  try{localStorage.removeItem(viewKey());localStorage.removeItem('saku-portal-new-'+id)}catch(e){}pending=null;refreshDashboard();closeModal();
 }catch(e){console.warn('Fin invocation',e);notice('error')}finally{busy=false}
}
function resumeOpening(){if(!pending)return;if(pending.phase==='pack'&&window.sakuGrimoirePlay){const id=pending.id;window.sakuGrimoirePlay(pending.portal,bestRarity(pending.packs),()=>{if(pending&&pending.id===id){pending.phase='reveal';openModal()}})}else openModal()}
document.addEventListener('keydown',e=>{if(modal&&!modal.hidden&&modal.__zoomKey&&modal.__zoomKey(e)){e.preventDefault();return}if(e.key==='Escape'&&modal&&!modal.hidden){e.preventDefault();closeModal()}});
})();
