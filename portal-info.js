/* Sakugame — portails : panneau du portail actif (achat, jauge, tirages gratuits) et fenêtre d'infos
   (taux, garanties, cartes). Les achats passent toujours par window.sakuPortalBuy (fonctions serveur). */
(function(){
  'use strict';
  const words={
    en:{close:'Close',led:'FREE ×{n}',chars:'Characters',wish:'In your wishlist',owned:'Owned',gauge:'Guarantee gauge',shared:'Shared by all portals',
      nextLeg:'Legendary or better in',nextMyth:'Mythic in',boosters:'boosters',booster:'booster',signGauge:'Sign in to track your gauge.',
      one:'1 booster',five:'5 boosters',cards10:'10 cards',cards50:'50 cards',free:'Free',freeIncl:'{n} free included',freeIncl1:'1 free included',
      freeNote:'{n} free draws available, used first.',freeNote1:'1 free draw available, used first.',noFree:'No free draws left.',refill:'Next one in {t}',
      balance:'Balance',coins:'coins',short:'Not enough coins',details:'Contents and rates',quick:'Quick opening',pending:'An opening is waiting.',resume:'Resume',
      signBuy:'Sign in with Discord to summon.',
      tabRates:'Rates and guarantees',tabCards:'Cards',perCard:'Per card',perBooster:'Per booster',rarity:'Rarity',
      ratesNote:'Base rates, before guarantees. 10 cards per booster.',guarantees:'Guarantees',
      g50:'At least one Legendary every 50 boosters',g400:'A Mythic at the 400th booster',
      gRule:'The gauge is shared by all portals. Any Mythic resets it.',yourGauge:'Your gauge: {n} / 400',
      search:'Search by character or series',all:'All',ownedF:'Owned',missing:'Missing',wishF:'Wishlist',more:'Show more',none:'No matching characters.',
      loading:'Character data is loading.',shownOf:'{a} of {b}',
      basic:'The classic portal brings together the eligible Basic collection.',kizuna:'Kizuna brings together the cards chosen by the players: 22 special cards, your favorite characters and their universes. 0.01% special rate per card (0.1% for mythic), open for 30 days.',underground:'Underground brings together more than 1,900 characters from lesser-known anime. Same rates and price as Basic, open for 45 days.',winter:'Winter brings together the 23 Hyōka special cards and the characters from their universes. 0.05% special rate per card (0.1% for mythic), open for 30 days.',strong:'The Strongest brings together its special cards and the characters from their universes.',retro:'Retro brings together characters from anime and manga released before 2000.',cinema:'Cinema celebrates films and anime with a film.',
      tags:['Classic','Special edition',window.SAKU_SWAP?'Special edition':'Before 2000',window.SAKU_SWAP?'Lesser-known anime':'Cinema','Summoning gem','Blue gem'],blue:'The rare grimoire holds rare cards or better, from every portal. Blue gems are earned in the Arena rewards.',blueGems:'Blue gems',blueOne:'Summon · 1 blue gem',blueSub:'10 cards, rare or better',blueHow:'How to get blue gems: top tier of the weekly Arena rewards, or top 100 of the month in ranked Arena.',blueRatesNote:'Fixed rates, no guarantee. 10 cards per blue gem.',
      gem:'The special grimoire only holds epic, legendary, mythic and special cards, from every portal.',gems:'Summoning gems',gemOne:'Summon · 1 gem',gemSub:'10 cards, epic or better',gemNone:'No gem yet',gemHave:'1 gem = 1 booster of 10 cards',gemHow:'How to get gems: reach 20 referrals (referral program coming soon).',gemNoGauge:'Fixed rates: this portal does not use the guarantee gauge.',gemRatesNote:'Fixed rates, no guarantee. 10 cards per gem.',
      names:['Common','Uncommon','Rare','Epic','Legendary','Mythic','Special']},
    fr:{close:'Fermer',led:'GRATUIT ×{n}',chars:'Personnages',wish:'Dans ta wishlist',owned:'Possédés',gauge:'Jauge de garantie',shared:'Commune à tous les portails',
      nextLeg:'Légendaire ou mieux dans',nextMyth:'Mythique dans',boosters:'boosters',booster:'booster',signGauge:'Connecte-toi pour suivre ta jauge.',
      one:'1 booster',five:'5 boosters',cards10:'10 cartes',cards50:'50 cartes',free:'Gratuit',freeIncl:'{n} gratuits inclus',freeIncl1:'1 gratuit inclus',
      freeNote:'{n} tirages gratuits disponibles, utilisés en premier.',freeNote1:'1 tirage gratuit disponible, utilisé en premier.',noFree:'Plus de tirage gratuit.',refill:'Prochain dans {t}',
      balance:'Solde',coins:'pièces',short:'Pas assez de pièces',details:'Contenu et taux',quick:'Ouverture rapide',pending:'Une ouverture t’attend.',resume:'Reprendre',
      signBuy:'Connecte-toi avec Discord pour invoquer.',
      tabRates:'Taux et garanties',tabCards:'Cartes',perCard:'Par carte',perBooster:'Par booster',rarity:'Rareté',
      ratesNote:'Taux de base, avant garanties. 10 cartes par booster.',guarantees:'Garanties',
      g50:'Au moins une Légendaire tous les 50 boosters',g400:'Une Mythique au 400e booster',
      gRule:'La jauge est commune à tous les portails. Toute Mythique la remet à zéro.',yourGauge:'Ta jauge : {n} / 400',
      search:'Rechercher un personnage ou un univers',all:'Toutes',ownedF:'Possédées',missing:'Manquantes',wishF:'Wishlist',more:'Afficher plus',none:'Aucun personnage trouvé.',
      loading:'Chargement des personnages.',shownOf:'{a} sur {b}',
      basic:'Le portail classique rassemble les cartes Basic éligibles.',kizuna:'Kizuna réunit les cartes choisies par les joueurs : 22 spéciales, vos personnages préférés et leurs univers. Spéciale à 0,01 % par carte (mythique à 0,1 %), ouvert 30 jours.',underground:'Underground réunit plus de 1 900 personnages d’animés moins connus. Mêmes taux et même prix que Basic, ouvert 45 jours.',winter:'Hiver réunit les 23 cartes spéciales Hyōka et les personnages de leurs univers. Spéciale à 0,05 % par carte (mythique à 0,1 %), ouvert 30 jours.',strong:'The Strongest réunit les cartes spéciales et tous les personnages de leurs univers.',retro:'Retro réunit les personnages des animés et mangas parus avant 2000.',cinema:'Cinéma réunit les films et les animés ayant une partie film.',
      tags:['Classique','Édition spéciale',window.SAKU_SWAP?'Édition spéciale':'Avant 2000',window.SAKU_SWAP?'Animés moins connus':'Cinéma','Gemme d’invocation','Gemme bleue'],blue:'Le grimoire rare ne contient que des cartes rares ou mieux, de tous les portails. Les gemmes bleues se gagnent dans les récompenses d’Arena.',blueGems:'Gemmes bleues',blueOne:'Invoquer · 1 gemme bleue',blueSub:'10 cartes, rares ou mieux',blueHow:'Comment obtenir des gemmes bleues : dernier palier des récompenses de la semaine d’Arena, ou top 100 du mois en partie classée.',blueRatesNote:'Taux fixes, sans garantie. 10 cartes par gemme bleue.',
      gem:'Le grimoire spécial ne contient que des cartes épiques, légendaires, mythiques et spéciales, de tous les portails.',gems:'Gemmes d’invocation',gemOne:'Invoquer · 1 gemme',gemSub:'10 cartes, épiques ou mieux',gemNone:'Aucune gemme pour l’instant',gemHave:'1 gemme = 1 booster de 10 cartes',gemHow:'Comment obtenir des gemmes : atteindre 20 parrainages (le parrainage arrive bientôt).',gemNoGauge:'Taux fixes : ce portail n’utilise pas la jauge de garantie.',gemRatesNote:'Taux fixes, sans garantie. 10 cartes par gemme.',
      names:['Commune','Peu commune','Rare','Épique','Légendaire','Mythique','Spéciale']},
    es:{close:'Cerrar',led:'GRATIS ×{n}',chars:'Personajes',wish:'En tu wishlist',owned:'Obtenidos',gauge:'Medidor de garantía',shared:'Compartido por todos los portales',
      nextLeg:'Legendaria o mejor en',nextMyth:'Mítica en',boosters:'sobres',booster:'sobre',signGauge:'Inicia sesión para seguir tu medidor.',
      one:'1 sobre',five:'5 sobres',cards10:'10 cartas',cards50:'50 cartas',free:'Gratis',freeIncl:'{n} gratis incluidos',freeIncl1:'1 gratis incluido',
      freeNote:'{n} tiradas gratis disponibles, se usan primero.',freeNote1:'1 tirada gratis disponible, se usa primero.',noFree:'No quedan tiradas gratis.',refill:'Siguiente en {t}',
      balance:'Saldo',coins:'monedas',short:'No tienes suficientes monedas',details:'Contenido y probabilidades',quick:'Apertura rápida',pending:'Tienes una apertura pendiente.',resume:'Continuar',
      signBuy:'Inicia sesión con Discord para invocar.',
      tabRates:'Probabilidades y garantías',tabCards:'Cartas',perCard:'Por carta',perBooster:'Por sobre',rarity:'Rareza',
      ratesNote:'Probabilidades base, antes de garantías. 10 cartas por sobre.',guarantees:'Garantías',
      g50:'Al menos una Legendaria cada 50 sobres',g400:'Una Mítica en el sobre 400',
      gRule:'El medidor es compartido por todos los portales. Cualquier Mítica lo reinicia.',yourGauge:'Tu medidor: {n} / 400',
      search:'Buscar personaje o serie',all:'Todas',ownedF:'Obtenidas',missing:'Faltan',wishF:'Wishlist',more:'Mostrar más',none:'No hay personajes coincidentes.',
      loading:'Cargando personajes.',shownOf:'{a} de {b}',
      basic:'El portal clásico reúne las cartas Basic elegibles.',kizuna:'Kizuna reúne las cartas elegidas por los jugadores: 22 especiales, vuestros personajes favoritos y sus universos. Especial al 0,01 % por carta (mítica al 0,1 %), abierto durante 30 días.',underground:'Underground reúne más de 1900 personajes de animes menos conocidos. Mismas probabilidades y precio que Basic, abierto durante 45 días.',winter:'Invierno reúne las 23 cartas especiales Hyōka y los personajes de sus universos. Especial al 0,05 % por carta (mítica al 0,1 %), abierto durante 30 días.',strong:'The Strongest reúne sus cartas especiales y los personajes de sus universos.',retro:'Retro reúne personajes de animes y mangas anteriores al año 2000.',cinema:'Cine reúne películas y animes con una parte cinematográfica.',
      tags:['Clásico','Edición especial',window.SAKU_SWAP?'Edición especial':'Antes de 2000',window.SAKU_SWAP?'Animes menos conocidos':'Cine','Gema de invocación','Gema azul'],blue:'El grimorio raro solo contiene cartas raras o mejores, de todos los portales. Las gemas azules se ganan en las recompensas de Arena.',blueGems:'Gemas azules',blueOne:'Invocar · 1 gema azul',blueSub:'10 cartas, raras o mejores',blueHow:'Cómo conseguir gemas azules: último nivel de las recompensas semanales de Arena, o top 100 del mes en partidas clasificatorias.',blueRatesNote:'Probabilidades fijas, sin garantía. 10 cartas por gema azul.',
      gem:'El grimorio especial solo contiene cartas épicas, legendarias, míticas y especiales, de todos los portales.',gems:'Gemas de invocación',gemOne:'Invocar · 1 gema',gemSub:'10 cartas, épicas o mejores',gemNone:'Aún no tienes gemas',gemHave:'1 gema = 1 sobre de 10 cartas',gemHow:'Cómo conseguir gemas: llegar a 20 invitados (el programa de invitación llega pronto).',gemNoGauge:'Probabilidades fijas: este portal no usa el medidor de garantía.',gemRatesNote:'Probabilidades fijas, sin garantía. 10 cartas por gema.',
      names:['Común','Poco común','Rara','Épica','Legendaria','Mítica','Especial']}};
  const L=()=>(window.SAKU_I18N||{}).lang||'en', get=()=>words[L()]||words.en;
  const names=['Basic','Hiver',window.SAKU_SWAP?'Kizuna':'Retro',window.SAKU_SWAP?'Underground':'Cinéma','Grimoire spécial','Grimoire rare'], keys=['basic','winter',window.SAKU_SWAP?'kizuna':'retro',window.SAKU_SWAP?'underground':'cinema','gem','blue'], desc=['basic','winter',window.SAKU_SWAP?'kizuna':'retro',window.SAKU_SWAP?'underground':'cinema','gem','blue'];
  Object.defineProperty(names,1,{enumerable:true,get:function(){return window.sakuWinterName?window.sakuWinterName():'Hiver';}});
  if(!window.SAKU_SWAP)Object.defineProperty(names,3,{enumerable:true,get:function(){return window.sakuCinemaName?window.sakuCinemaName():'Cinéma';}});
  [4,5].forEach(function(k){var fr=names[k];Object.defineProperty(names,k,{enumerable:true,get:function(){return window.sakuGemName?window.sakuGemName(k===5):fr;}});});
  const SUPER_TXT={fr:'Super Cinéma : le portail Cinéma prolongé jusqu’au 27 décembre, avec dix nouvelles cartes Hoshi et cinq fois plus de chances d’obtenir une spéciale.',en:'Super Cinema: the Cinema portal, extended until December 27, with ten new Hoshi cards and five times the chance of a special card.',es:'Super Cine: el portal Cine, ampliado hasta el 27 de diciembre, con diez cartas Hoshi nuevas y cinco veces más probabilidad de conseguir una especial.'};
  const descOf=(i,w)=>keys[i]==='cinema'&&window.sakuSuperCinema&&window.sakuSuperCinema()?(SUPER_TXT[L()]||SUPER_TXT.en):w[desc[i]];
  const TOTAL=names.length,GEM=4;
  const GEM_SVG='<svg viewBox="-50 -50 100 100" aria-hidden="true"><polygon points="0,-44 38,-22 17,-10 0,-20" fill="#e6ccff"/><polygon points="38,-22 38,22 17,10 17,-10" fill="#b17cf0"/><polygon points="38,22 0,44 0,20 17,10" fill="#7a3fd0"/><polygon points="0,44 -38,22 -17,10 0,20" fill="#3e1a7a"/><polygon points="-38,22 -38,-22 -17,-10 -17,10" fill="#7a3fd0"/><polygon points="-38,-22 0,-44 0,-20 -17,-10" fill="#b17cf0"/><polygon points="0,-20 17,-10 17,10 0,20 -17,10 -17,-10" fill="#d9b8ff"/><polygon points="-11,-8 -4,-15 3,-12 -7,-2" fill="#fff" opacity=".7"/></svg>';
  const RARITIES=['common','uncommon','rare','epic','legendary','mythic','special'];
  const PRIORITY={special:0,mythic:1,legendary:2,epic:3,rare:4,uncommon:5,common:6};
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num=n=>Number(n||0).toLocaleString(L());
  const pct=(x,d)=>x.toLocaleString(L(),{maximumFractionDigits:d==null?3:d,minimumFractionDigits:0})+' %';
  const ic=id=>'<svg class="ic" aria-hidden="true"><use href="#'+id+'"/></svg>';
  const coin='<img class="pp-coin" src="summon-machines/coin.svg" alt="">';
  const unit=i=>['basic','retro','underground'].includes(keys[i])?200:300;
  let all=[], filtered=[], shown=0, index=0, lastFocus=null, active=-1, tab='rates', rarityF='all', ownF='all', poolCache={};

  const BLUE_SVG=GEM_SVG.replace(/#e6ccff/g,'#d6f0ff').replace(/#b17cf0/g,'#5fb6f2').replace(/#7a3fd0/g,'#2a7bd4').replace(/#3e1a7a/g,'#123b78').replace(/#d9b8ff/g,'#abdfff');
  /* Genre de portail : une clé ('retro'…) ou l'emplacement affiché. 'strongest' (6), et Retro / Cinéma après la relève, ne sont plus affichés
     mais restent dans le catalogue du serveur, donc dans les grimoires. */
  const GRIM=['basic','winter','retro','cinema','strongest'].concat(window.SAKU_SWAP?['kizuna']:[]);
  function pool(i){
    const kind=typeof i==='string'?i:i===6?'strongest':keys[i];
    if(typeof ENCYCLOPEDIA==='undefined'||!ENCYCLOPEDIA.list)return null;
    if(kind==='blue'){const seen=new Set(),out=[];GRIM.forEach(k=>(pool(k)||[]).forEach(c=>{if(['rare','epic','legendary','mythic','special'].includes(c.rarity)&&!seen.has(c.id)){seen.add(c.id);out.push(c);}}));return out;}
    if(kind==='gem'){const seen=new Set(),out=[];GRIM.forEach(k=>(pool(k)||[]).forEach(c=>{if(['epic','legendary','mythic','special'].includes(c.rarity)&&!seen.has(c.id)){seen.add(c.id);out.push(c);}}));return out;}
    /* i===1 : portail Hiver (Hyōka). i===6 : The Strongest, retiré de l'affichage mais toujours dans le catalogue du serveur,
       donc dans les grimoires (voir PORTAIL-HIVER.md). */
    const legacy=kind==='strongest', groups=ENCYCLOPEDIA.list, specials=groups.filter(g=>g.edition===(legacy?'strongest':kind==='kizuna'?'kizuna':'hyoka'));
    const norm=x=>String(x||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
    let strongNames=new Set();
    const SRC=legacy?(typeof CARD_STRONGEST!=='undefined'?CARD_STRONGEST:[]):(typeof CARD_HYOKA!=='undefined'?CARD_HYOKA:[]);SRC.forEach(c=>strongNames.add(norm(c.series)));
    if(strongNames.has(norm('Re:ZERO -Starting Life in Another World-')))strongNames.add(norm('Re:Zero'));
    const records=[];
    groups.forEach(g=>{
      if(g.edition==='strongest'||g.edition==='hoshi'||g.edition==='hyoka'||g.edition==='kizuna')return;
      if(kind==='cinema' && !(typeof SAKU_CINEMA_GROUPS!=='undefined' && SAKU_CINEMA_GROUPS[g.label]))return;
      if(kind==='retro' && !(typeof SAKU_RETRO_GROUPS!=='undefined' && SAKU_RETRO_GROUPS[g.label]))return;
      if(kind==='underground' && !(typeof SAKU_UNDERGROUND_GROUPS!=='undefined' && Object.prototype.hasOwnProperty.call(SAKU_UNDERGROUND_GROUPS,g.label)))return;
      if((kind==='winter'||legacy) && !strongNames.has(norm(g.label)))return;
      const pick=kind==='kizuna'?(window.SAKU_KIZUNA_IDS||{}):null;
      (g.cards||[]).forEach(c=>{
        const id=String(c.i);if(pick&&!pick[id])return;const local=window.SAKU_LOCAL_RARITIES||{},remote=window.SAKU_REMOTE_RARITIES||{};
        const rarity=local[id]||remote[id]||c.r;
        records.push({id:id,name:c.m,series:g.label,image:c.u,rarity:rarity,aliases:(c.a||[]),card:Object.assign({},c,{r:rarity})});
      });
    });
    if(kind==='winter'||kind==='kizuna'||legacy)specials.forEach(g=>(g.cards||[]).filter(c=>window.sakuSpecialNumber&&window.sakuSpecialNumber(c)).forEach(c=>records.push({id:String(c.i),name:c.m,series:c.series||(legacy?'The Strongest':kind==='kizuna'?'Kizuna':'Hyōka'),image:c.u,rarity:'special',card:c})));
    if(kind==='cinema')groups.filter(g=>g.edition==='hoshi').forEach(g=>(g.cards||[]).forEach(c=>records.push({id:String(c.i),name:c.m,series:c.series||'Hoshi',image:c.u,rarity:'special',card:c})));
    return records;
  }
  window.sakuPortalPool=pool;
  function cachedPool(i){const k=i+':'+(typeof ENCYCLOPEDIA!=='undefined'&&ENCYCLOPEDIA.list?ENCYCLOPEDIA.list.length+'.'+(ENCYCLOPEDIA.total||0):0)+':'+Object.keys(window.SAKU_REMOTE_RARITIES||{}).length;if(!poolCache[k])poolCache[k]=pool(i);return poolCache[k];}
  const ownedCount=id=>typeof cardState!=='undefined'&&cardState&&cardState.cards?Number(cardState.cards[String(id)])||0:0;
  const wished=id=>typeof cardState!=='undefined'&&cardState&&!!((cardState.flags||{})[String(id)]||{}).wishlist;
  const signed=()=>!!window.sakuSecureUserId;
  function timeLeft(ms){const s=Math.max(0,Math.ceil(ms/1000)),m=Math.floor(s/60),r=s%60;return m+':'+String(r).padStart(2,'0');}
  function freeCount(){return window.sakuPortalFreeCount?window.sakuPortalFreeCount():0;}
  function balance(){const s=window.sakuProgressSnapshot&&window.sakuProgressSnapshot();return s?s.coins:null;}
  function quickOn(){try{return localStorage.getItem('saku-portal-quick')==='1'}catch(e){return false}}
  window.sakuPortalQuickToggle=function(on){try{localStorage.setItem('saku-portal-quick',on?'1':'0')}catch(e){}};

  // ---------- panneau du portail actif ----------
  function buyButton(i,n){
    const w=get(),fc=freeCount(),free=signed()?Math.min(n,fc):0,cost=(n-free)*unit(i),full=n*unit(i),bal=balance();
    const short=signed()&&bal!==null&&bal!==Infinity&&cost>bal;
    const price=cost===0?'<span class="pp-price is-free">'+esc(w.free)+'</span>'
      :'<span class="pp-price">'+(free?'<s>'+num(full)+'</s>':'')+coin+'<b>'+num(cost)+'</b></span>';
    const sub=free&&cost?'<small class="pp-buy-free">'+esc(free===1?w.freeIncl1:w.freeIncl.replace('{n}',free))+'</small>':short?'<small class="pp-buy-short">'+esc(w.short)+'</small>':'';
    return '<button type="button" class="pp-buy-btn'+(n===5?' is-five':'')+(short?' is-short':'')+(cost===0?' is-free':'')+'" onclick="sakuPortalBuy('+i+','+n+')">'+
      '<span class="pp-buy-n">×'+n+'</span><span class="pp-buy-main"><b>'+esc(n===1?w.one:w.five)+'</b><small>'+esc(n===1?w.cards10:w.cards50)+'</small></span>'+
      '<span class="pp-buy-side">'+price+sub+'</span></button>';
  }
  function gauge(){
    const w=get(),p=window.sakuPortalPity?window.sakuPortalPity(0):null;
    if(p===null||!signed())return '<div class="pp-gauge is-off"><div class="pp-gauge-head"><span>'+ic('i-hourglass')+esc(w.gauge)+'</span></div><p>'+esc(w.signGauge)+'</p></div>';
    const leg=50-(p%50), myth=400-p;
    let marks='';for(let k=50;k<400;k+=50)marks+='<i style="left:'+(k/4)+'%"></i>';
    return '<div class="pp-gauge"><div class="pp-gauge-head"><span>'+ic('i-hourglass')+esc(w.gauge)+'</span><b>'+num(p)+' / 400</b></div>'+
      '<div class="pp-gauge-bar"><span style="width:'+(p/4)+'%"></span>'+marks+'</div>'+
      '<div class="pp-gauge-next"><span class="pp-leg">'+ic('i-star')+esc(w.nextLeg)+' <b>'+leg+'</b> '+esc(leg>1?w.boosters:w.booster)+'</span>'+
      '<span class="pp-myth">'+ic('i-crown')+esc(w.nextMyth)+' <b>'+myth+'</b> '+esc(myth>1?w.boosters:w.booster)+'</span></div>'+
      '<small class="pp-gauge-shared">'+esc(w.shared)+'</small></div>';
  }
  function freeLine(){
    const w=get(),fc=freeCount();if(!signed())return '';
    const next=window.sakuPortalFreeNext?window.sakuPortalFreeNext():0,refill=next&&next>Date.now()?' · <span class="pp-refill" data-next="'+next+'">'+esc(w.refill.replace('{t}',timeLeft(next-Date.now())))+'</span>':'';
    return '<p class="pp-free'+(fc?' has-free':'')+'">'+ic('i-sparkle')+'<span>'+esc(fc?(fc===1?w.freeNote1:w.freeNote.replace('{n}',fc)):w.noFree)+refill+'</span></p>'+mythicLine();
  }
  // Mythique garanti (récompense de parrainage) : rappel tant qu'il n'a pas été utilisé.
  function mythicLine(){
    const n=window.sakuPortalMythicPacks?window.sakuPortalMythicPacks():0;if(!signed()||!(n>0))return '';
    const T=typeof t==='function'?t:x=>x;
    return '<p class="pp-free pp-mythic">'+ic('i-crown')+'<span>'+esc(T('Your next booster contains a guaranteed mythic.'))+'</span></p>';
  }
  function gemCount(){return window.sakuPortalGems?window.sakuPortalGems():null;}
  function gemBlock(i){
    const B=i===5,w=get(),n=B?(window.sakuPortalBlueGems?window.sakuPortalBlueGems():null):gemCount(),have=signed()&&n>0;
    return '<div class="pp-gems'+(B?' pp-gems-blue':'')+'">'+(B?BLUE_SVG:GEM_SVG)+'<div><small>'+esc(B?w.blueGems:w.gems)+'</small><b>'+(signed()&&n!==null?num(n):'—')+'</b><span>'+esc(have?w.gemHave:w.gemNone)+'</span></div></div>'+
      '<button type="button" class="pp-buy-btn pp-gem-buy'+(B?' pp-blue-buy':'')+'"'+(have?'':' disabled')+' onclick="sakuPortalBuy('+(B?5:GEM)+',1)"><span class="pp-buy-n">×1</span><span class="pp-buy-main"><b>'+esc(B?w.blueOne:w.gemOne)+'</b><small>'+esc(B?w.blueSub:w.gemSub)+'</small></span></button>'+
      '<p class="pp-gem-how'+(B?' pp-blue-how':'')+'">'+ic('i-sparkle')+'<span>'+esc(B?w.blueHow:w.gemHow)+'</span></p>';
  }
  function renderPanel(i){
    const box=document.getElementById('portalPanel');if(!box)return;
    const w=get(),items=cachedPool(i),total=items?items.length:null;
    const ownedN=items?items.filter(c=>ownedCount(c.id)>0).length:0,wishN=items?items.filter(c=>wished(c.id)).length:0;
    const pending=window.sakuPortalPending&&window.sakuPortalPending(i),bal=balance();
    box.dataset.portal=keys[i];
    box.innerHTML=
      '<header class="pp-head"><span class="pp-kicker">'+String(i+1).padStart(2,'0')+' / '+String(TOTAL).padStart(2,'0')+' · '+esc(w.tags[i])+'</span><h2 data-noi18n>'+esc(names[i])+'</h2><p>'+esc(descOf(i,w))+'</p>'+(window.sakuPortalTimer?window.sakuPortalTimer.chip(i):'')+'</header>'+
      '<div class="pp-stats"><div><b>'+(total===null?'—':num(total))+'</b><span>'+esc(w.chars)+'</span></div>'+
        '<div><b>'+(signed()?num(ownedN):'—')+'</b><span>'+esc(w.owned)+'</span></div>'+
        '<div><b>'+(signed()?num(wishN):'—')+'</b><span>'+esc(w.wish)+'</span></div></div>'+
      (i>=GEM?gemBlock(i)+'<p class="pp-free">'+ic('i-hourglass')+'<span>'+esc(w.gemNoGauge)+'</span></p>':gauge()+
      (window.sakuPortalTimer&&window.sakuPortalTimer.closed(i)?'':'<div class="pp-buy">'+buyButton(i,1)+buyButton(i,5)+'</div>')+
      freeLine())+
      (signed()?'':'<p class="pp-free">'+ic('i-discord')+'<span>'+esc(w.signBuy)+'</span></p>')+
      '<div class="pp-foot"><button type="button" class="pp-details" onclick="portalInfoOpen('+i+')">'+ic('i-info')+'<span>'+esc(w.details)+'</span></button>'+
        (signed()&&bal!==null?'<span class="pp-balance">'+esc(w.balance)+' '+coin+'<b>'+(bal===Infinity?'∞':num(bal))+'</b></span>':'')+
        '<label class="pp-quick"><input type="checkbox" '+(quickOn()?'checked':'')+' onchange="sakuPortalQuickToggle(this.checked)"><span>'+esc(w.quick)+'</span></label></div>';
  }
  function update(){
    // Les anciennes surcouches dessinées dans les machines ne sont plus utilisées : on les retire si elles existent.
    document.querySelectorAll('.portal-machine-layer').forEach(el=>el.remove());
    const note=document.getElementById('summonFreeNote');if(note)note.remove();
    const scr=document.getElementById('summonScreen');
    const cur=document.querySelector('.summon-slide.is-active'),i=cur?Number(cur.dataset.index):(active>=0?active:0);
    if(scr&&(scr.classList.contains('active')||active<0)){active=i;renderPanel(i);}
  }
  window.sakuPortalActive=function(i){if(i===active)return;active=i;const s=document.getElementById('summonScreen');if(s)s.dataset.portal=keys[i];renderPanel(i);};

  // ---------- fenêtre d'infos ----------
  function ratesHtml(i){
    const w=get(),rates=window.sakuPortalRates[i]||[],p=window.sakuPortalPity?window.sakuPortalPity(0):null,max=Math.max(...rates);
    let rows='';
    rates.forEach((r,j)=>{if(!r)return;const card=r/1000,booster=(1-Math.pow(1-r/100000,10))*100;
      rows+='<tr data-rarity="'+RARITIES[j]+'"><th scope="row"><i class="pi-dot"></i>'+esc(w.names[j])+'</th><td>'+pct(card)+'</td><td>'+pct(booster,booster<1?3:1)+'</td>'+
        '<td class="pi-bar-cell"><span class="pi-bar"><span style="width:'+Math.max(1.5,Math.log10(1+r)/Math.log10(1+max)*100)+'%"></span></span></td></tr>';});
    const g=(n,text,icon,cls,progress)=>'<li class="'+cls+'"><span class="pi-g-n">'+n+'</span><span class="pi-g-ico">'+ic(icon)+'</span><div><b>'+esc(text)+'</b>'+(progress||'')+'</div></li>';
    const prog=p!==null&&signed()?'<small>'+esc(w.yourGauge.replace('{n}',p))+'</small>':'';
    if(i>=GEM)return '<section class="pi-pane" data-pane="rates"'+(tab==='rates'?'':' hidden')+'><table class="pi-rates"><thead><tr><th>'+esc(w.rarity)+'</th><th>'+esc(w.perCard)+'</th><th>'+esc(w.perBooster)+'</th><th aria-hidden="true"></th></tr></thead><tbody>'+rows+'</tbody></table><p class="pi-note">'+esc(i===5?w.blueRatesNote:w.gemRatesNote)+'</p><p class="pi-note">'+esc(i===5?w.blueHow:w.gemHow)+'</p></section>';
    return '<section class="pi-pane" data-pane="rates"'+(tab==='rates'?'':' hidden')+'>'+
      '<table class="pi-rates"><thead><tr><th>'+esc(w.rarity)+'</th><th>'+esc(w.perCard)+'</th><th>'+esc(w.perBooster)+'</th><th aria-hidden="true"></th></tr></thead><tbody>'+rows+'</tbody></table>'+
      '<p class="pi-note">'+esc(w.ratesNote)+'</p>'+
      '<h3>'+esc(w.guarantees)+'</h3><ul class="pi-guarantees">'+
        g(50,w.g50,'i-star','is-leg',prog)+g(400,w.g400,'i-crown','is-myth',prog)+'</ul>'+
      '<p class="pi-note">'+esc(w.gRule)+'</p></section>';
  }
  function cardsShell(i,items){
    const w=get(),counts={};(items||[]).forEach(c=>{counts[c.rarity]=(counts[c.rarity]||0)+1;});
    const chip=(k,label,n)=>'<button type="button" class="pi-chip'+(rarityF===k?' is-on':'')+'" data-rarity="'+k+'" onclick="portalInfoRarity(\''+k+'\')">'+esc(label)+(n!=null?' <span>'+num(n)+'</span>':'')+'</button>';
    let chips=chip('all',w.all,items?items.length:0);
    RARITIES.slice().reverse().forEach(k=>{if(counts[k])chips+=chip(k,w.names[RARITIES.indexOf(k)],counts[k]);});
    const own=(k,label)=>'<button type="button" class="pi-seg'+(ownF===k?' is-on':'')+'" onclick="portalInfoOwned(\''+k+'\')">'+esc(label)+'</button>';
    return '<section class="pi-pane" data-pane="cards"'+(tab==='cards'?'':' hidden')+'>'+
      '<div class="pi-tools"><input type="search" id="portalInfoSearch" autocomplete="off" placeholder="'+esc(w.search)+'" aria-label="'+esc(w.search)+'"'+(items?'':' disabled')+'>'+
        (signed()?'<div class="pi-segs">'+own('all',w.all)+own('owned',w.ownedF)+own('missing',w.missing)+own('wish',w.wishF)+'</div>':'')+'</div>'+
      '<div class="pi-chips">'+chips+'</div><p class="pi-count" id="portalInfoCount"></p>'+
      '<div id="portalInfoList" class="portal-info-list" tabindex="0">'+(items?'':esc(w.loading))+'</div>'+
      '<button type="button" id="portalInfoMore" class="portal-info-more" hidden></button></section>';
  }
  function renderList(reset){
    const w=get(),list=document.getElementById('portalInfoList');if(!list)return;
    if(reset){if(window.sakuBasicRelease)window.sakuBasicRelease(list);list.textContent='';shown=0;list.scrollTop=0;}
    const end=Math.min(filtered.length,shown+36),frag=document.createDocumentFragment();
    for(;shown<end;shown++){
      const c=filtered[shown],tile=document.createElement('div');tile.className='portal-card-tile';tile.dataset.rarity=c.rarity;
      tile.setAttribute('title',c.name+' — '+c.series);tile.setAttribute('aria-label',c.name+' — '+c.series);
      if(signed()&&ownedCount(c.id)<=0)tile.classList.add('is-missing');
      if(c.rarity==='special'&&window.sakuStrongestCard)tile.innerHTML=window.sakuStrongestCard(c.card,true);
      else if(window.sakuBasicCard)tile.innerHTML=window.sakuBasicCard(c.card,true,{series:c.series,image:c.image});
      else{const img=document.createElement('img');img.src=c.image;img.alt=c.name;img.loading='lazy';tile.appendChild(img);}
      if(signed()&&ownedCount(c.id)>0){const b=document.createElement('span');b.className='pi-owned-badge';b.textContent='×'+ownedCount(c.id);tile.appendChild(b);}
      frag.appendChild(tile);
    }
    list.appendChild(frag);if(window.sakuBasicObserve)window.sakuBasicObserve(list);
    if(!filtered.length){const empty=document.createElement('p');empty.className='portal-info-empty';empty.textContent=w.none;list.appendChild(empty);}
    const more=document.getElementById('portalInfoMore');more.hidden=shown>=filtered.length;more.textContent=w.more+' ('+num(filtered.length-shown)+')';
    const count=document.getElementById('portalInfoCount');if(count)count.textContent=w.shownOf.replace('{a}',num(filtered.length)).replace('{b}',num(all.length));
  }
  function filter(){
    const input=document.getElementById('portalInfoSearch');const q=(input?input.value:'').trim().toLocaleLowerCase();
    filtered=all.filter(c=>(rarityF==='all'||c.rarity===rarityF)&&
      (ownF==='all'||(ownF==='owned'&&ownedCount(c.id)>0)||(ownF==='missing'&&ownedCount(c.id)<=0)||(ownF==='wish'&&wished(c.id)))&&
      (!q||(c.name+' '+c.series+' '+(c.aliases||[]).join(' ')).toLocaleLowerCase().includes(q)));
    renderList(true);
  }
  function build(){
    const i=index,w=get(),items=cachedPool(i),card=document.getElementById('portalInfoCard');
    all=(items||[]).slice().sort((a,b)=>(PRIORITY[a.rarity]??99)-(PRIORITY[b.rarity]??99)||a.name.localeCompare(b.name)||String(a.id).localeCompare(String(b.id)));
    const keepQ=document.getElementById('portalInfoSearch')?document.getElementById('portalInfoSearch').value:'';
    card.dataset.portal=keys[i];
    card.innerHTML='<header class="pi-hero"><div class="pi-hero-text"><span class="pi-kicker">'+String(i+1).padStart(2,'0')+' / '+String(TOTAL).padStart(2,'0')+' · '+esc(w.tags[i])+'</span>'+
        '<h2 id="portalInfoTitle" data-noi18n>'+esc(names[i])+'</h2><p>'+esc(descOf(i,w))+'</p></div>'+
        (i>=GEM?(i===5?BLUE_SVG:GEM_SVG).replace('<svg ','<svg class="pi-pack pi-gem-hero" '):'<img class="pi-pack" src="summon-machines/pack-'+keys[i]+'.png" alt="" loading="lazy">')+
        '<button type="button" class="portal-info-close" aria-label="'+esc(w.close)+'" onclick="portalInfoClose()">'+ic('i-x')+'</button></header>'+
      '<nav class="pi-tabs" role="tablist">'+
        '<button type="button" role="tab" class="pi-tab'+(tab==='rates'?' is-on':'')+'" aria-selected="'+(tab==='rates')+'" onclick="portalInfoTab(\'rates\')">'+esc(w.tabRates)+'</button>'+
        '<button type="button" role="tab" class="pi-tab'+(tab==='cards'?' is-on':'')+'" aria-selected="'+(tab==='cards')+'" onclick="portalInfoTab(\'cards\')">'+esc(w.tabCards)+' <span>'+(items?num(items.length):'—')+'</span></button></nav>'+
      '<div class="pi-body">'+ratesHtml(i)+cardsShell(i,items)+'</div>';
    const input=document.getElementById('portalInfoSearch');if(input){input.value=keepQ;input.addEventListener('input',filter);}
    document.getElementById('portalInfoMore').addEventListener('click',()=>renderList(false));
    if(items)filter();
  }
  function open(i){
    index=i;lastFocus=document.activeElement;tab='rates';rarityF='all';ownF='all';
    const m=document.getElementById('portalInfoModal');const card=document.getElementById('portalInfoCard');if(card)card.innerHTML='';
    build();m.hidden=false;document.body.classList.add('portal-modal-open');
    const close=m.querySelector('.portal-info-close');if(close)close.focus();
  }
  window.portalInfoOpen=open;
  window.portalInfoTab=function(t){tab=t;const card=document.getElementById('portalInfoCard');if(!card)return;
    card.querySelectorAll('.pi-tab').forEach((b,k)=>{const on=(k===0?'rates':'cards')===t;b.classList.toggle('is-on',on);b.setAttribute('aria-selected',String(on));});
    card.querySelectorAll('.pi-pane').forEach(p=>{p.hidden=p.dataset.pane!==t;});const body=card.querySelector('.pi-body');if(body)body.scrollTop=0;};
  window.portalInfoRarity=function(k){rarityF=k;document.querySelectorAll('#portalInfoCard .pi-chip').forEach(b=>b.classList.toggle('is-on',b.dataset.rarity===k));filter();};
  window.portalInfoOwned=function(k){ownF=k;const map={all:0,owned:1,missing:2,wish:3};document.querySelectorAll('#portalInfoCard .pi-seg').forEach((b,j)=>b.classList.toggle('is-on',j===map[k]));filter();};
  window.portalDashboardRefresh=update;
  window.portalInfoClose=function(){const m=document.getElementById('portalInfoModal');m.hidden=true;document.body.classList.remove('portal-modal-open');if(lastFocus&&lastFocus.focus)lastFocus.focus();};
  function tick(){
    const s=document.getElementById('summonScreen');if(!s||!s.classList.contains('active')||document.hidden)return;
    const el=document.querySelector('#portalPanel .pp-refill');
    if(el){const next=Number(el.dataset.next);if(next<=Date.now()){update();return;}el.textContent=get().refill.replace('{t}',timeLeft(next-Date.now()));}
  }
  function init(){
    update();
    const modal=document.getElementById('portalInfoModal');
    modal.addEventListener('click',e=>{if(e.target===modal)portalInfoClose();});
    document.addEventListener('keydown',e=>{if(!modal.hidden&&e.key==='Escape')portalInfoClose();});
    window.addEventListener('saku-lang-change',()=>{update();if(!modal.hidden)build();});
    window.addEventListener('saku-rarity-change',()=>{poolCache={};update();});
    if(window.sakuDataReady)window.sakuDataReady.then(()=>{poolCache={};update();}).catch(()=>{});
    setInterval(tick,1000);
    // Le solde et la wishlist changent ailleurs (achat, marché, quêtes) : on rafraîchit le panneau à l'arrivée sur l'écran.
    new MutationObserver(()=>{const s=document.getElementById('summonScreen');if(s&&s.classList.contains('active'))update();}).observe(document.getElementById('summonScreen'),{attributes:true,attributeFilter:['class']});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
