/* Sakugame — grimoire d'invocation. Construit le grimoire de chaque portail et joue l'ouverture
   après un achat. L'animation ne fait qu'illustrer le résultat déjà fixé par le serveur :
   la gemme du fermoir et toute la lumière prennent la couleur de la meilleure carte obtenue. */
(function(){
  'use strict';
  const ORDER=['common','uncommon','rare','epic','legendary','mythic','special'];
  const COL=['#cfd6df','#3fd69a','#3fb8f0','#a07cf5','#f2a93b','#f28ab0','#e8c469'];
  const RGB=['207,214,223','63,214,154','63,184,240','160,124,245','242,169,59','242,138,176','232,196,105'];
  /* Emplacement 1 : grimoire Hyōka (thème 'hyoka'). Le thème 'strongest' reste défini (NAMES, TITLES, CSS) : pour le remettre, voir PORTAIL-HIVER.md. */
  const THEMES=['basic','hyoka',window.SAKU_SWAP?'kizuna':'retro',window.SAKU_SWAP?'underground':'cinema','gem','blue'];
  const NAMES={basic:'Basic',strongest:'The Strongest',retro:'Retro',cinema:'Cinéma',gem:'Grimoire spécial',blue:'Grimoire rare',hyoka:'Hyōka',kizuna:'Kizuna',underground:'Underground'};
  const TITLES={basic:'BASIC',strongest:'STRONGEST',retro:'RETRO',cinema:'CINÉMA',gem:'SPÉCIAL',blue:'RARE',hyoka:'HYŌKA',kizuna:'KIZUNA',underground:'UNDERGROUND'};
  // Nom et titre de couverture selon la langue (les noms propres ne changent pas).
  const LOC={cinema:{en:['Cinema','CINEMA'],es:['Cine','CINE']},gem:{en:['Special grimoire','SPECIAL'],es:['Grimorio especial','ESPECIAL']},blue:{en:['Rare grimoire','RARE'],es:['Grimorio raro','RARO']}};
  const locOf=t=>(LOC[t]||{})[(window.SAKU_I18N||{}).lang];
  const nameOf=t=>(locOf(t)||[NAMES[t]])[0], titleOf=t=>(locOf(t)||[0,TITLES[t]])[1];
  const T=7000, DONE=6150;
  const PETAL='M0 -6 C-15 -14 -16 -32 -6 -42 L0 -36 L6 -42 C16 -32 15 -14 0 -6 Z';
  const BIG='M0 -27 C-67.5 -63 -72 -144 -27 -189 L0 -162 L27 -189 C72 -144 67.5 -63 0 -27 Z';
  const rot=(d,extra)=>[0,72,144,216,288].map(a=>'<path '+(extra||'')+(a?' transform="rotate('+a+')"':'')+' d="'+d+'"/>').join('');
  /* Hyōka : tous les motifs à cinq pétales deviennent des flocons à six branches. */
  const SNOW='M0 -8 V-46 M0 -28 L-10 -38 M0 -28 L10 -38 M0 -38 L-6 -44 M0 -38 L6 -44';
  const SNOW_BIG='M0 -32 V-184 M0 -112 L-40 -152 M0 -112 L40 -152 M0 -152 L-24 -176 M0 -152 L24 -176';
  const rot6=(d,extra)=>[0,60,120,180,240,300].map(a=>'<path '+(extra||'')+(a?' transform="rotate('+a+')"':'')+' d="'+d+'"/>').join('');
  const lang=()=>((window.SAKU_I18N||{}).lang||'en');
  const L={fr:{title:'GRIMOIRE D’INVOCATION',skip:'Touche pour passer'},en:{title:'SUMMONING GRIMOIRE',skip:'Tap to skip'},es:{title:'GRIMORIO DE INVOCACIÓN',skip:'Pulsa para saltar'}};
  const tx=k=>(L[lang()]||L.en)[k];
  /* Underground : plaque d'égout (médaillon et sceaux) ; couverture graffiti. */
  const ringRects=(n,r,w,h,off)=>Array.from({length:n},(_,k)=>'<rect x="'+(-w/2)+'" y="'+(-r-h/2)+'" width="'+w+'" height="'+h+'" rx=".8" transform="rotate('+(k*360/n+(off||0))+')"/>').join('');
  const PLATE='<g fill="var(--metal)"><g fill="none" stroke="var(--metal)"><circle r="46" stroke-width="3.4"/><circle r="31" stroke-width="2"/><circle r="17" stroke-width="2"/></g>'+ringRects(24,38.4,5.2,7.4)+ringRects(12,24,6.4,6)+'<path d="M-8 -8H8V-1H13L0 12L-13 -1H-8Z"/></g>';
  const RING=(()=>{const c=r=>'M0 '+(-r)+'A'+r+' '+r+' 0 1 1 -.01 '+(-r)+'Z';let d=c(42)+c(28)+c(14);for(let k=0;k<16;k++){const a=k*Math.PI/8;d+='M'+(Math.sin(a)*30).toFixed(1)+' '+(-Math.cos(a)*30).toFixed(1)+'L'+(Math.sin(a)*40).toFixed(1)+' '+(-Math.cos(a)*40).toFixed(1);}return d;})();
  const METRO='<i class="gm-metro"></i>'; // couverture graffiti : underground-couverture.webp
  /* Kizuna : ciel étoilé sur la couverture, fil doré qui traverse le livre en passant par le médaillon. */
  function SKY(){let s=9;const r=()=>(s=(s*16807)%2147483647)/2147483647,h=[];for(let i=0;i<70;i++)h.push('<circle cx="'+(r()*170).toFixed(1)+'" cy="'+(r()*240).toFixed(1)+'" r="'+(.35+r()*.8).toFixed(2)+'" fill="'+(i%6?'#cfdcff':'#ffc64a')+'" opacity="'+(.35+r()*.6).toFixed(2)+'"/>');const w='M0 150C14 150 18 118 40 120S60 128 72 125M98 125C112 128 118 118 134 120S158 146 170 136',k=[[26,54],[44,68],[30,86]],q=[[142,176],[126,190],[144,206]];return '<svg class="gm-sky" viewBox="0 0 170 240" preserveAspectRatio="none">'+h.join('')+[k,q].map(v=>'<path d="M'+v.map(z=>z.join(' ')).join('L')+'" fill="none" stroke="#7ea5ff" stroke-width=".8" opacity=".7"/>'+v.map((z,i)=>i===1?sakuKizuna.star(z[0],z[1],5,'#ffc64a'):'<circle cx="'+z[0]+'" cy="'+z[1]+'" r="1.7" fill="#fff"/>').join('')).join('')+'<path d="'+w+'" fill="none" stroke="#04060e" stroke-width="5" opacity=".6"/><path d="'+w+'" fill="none" stroke="#ffb930" stroke-width="2.4"/></svg>';}
  let playing=null;

  function medal(theme){
    if(theme==='strongest')return '<b class="gm-kanji">最強</b>';
    // Grimoire spécial : monture hexagonale vide ; la gemme d'invocation s'y enchâsse à l'ouverture.
    if(theme==='gem'||theme==='blue'){const HEX='0,-44 38,-22 38,22 0,44 -38,22 -38,-22',HEX2='0,-52 45,-26 45,26 0,52 -45,26 -45,-26';
      const prongs=[[0,-52],[45,-26],[45,26],[0,52],[-45,26],[-45,-26]].map(p=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="5"/>').join('');
      return '<svg class="gm-hexset" viewBox="-60 -60 120 120"><polygon points="'+HEX+'" fill="#06030d" stroke="rgba(0,0,0,.6)" stroke-width="5"/>'+
        '<polygon points="0,-30 26,-15 26,15 0,30 -26,15 -26,-15" fill="none" stroke="var(--metal)" stroke-opacity=".35" stroke-dasharray="3 4"/>'+
        '<polygon points="'+HEX2+'" fill="none" stroke="var(--metal)" stroke-width="5" stroke-linejoin="round"/><g fill="var(--metal)">'+prongs+'</g></svg>'+
        '<svg class="gm-hexgem" viewBox="-60 -60 120 120"><polygon points="0,-44 38,-22 17,-10 0,-20" fill="#e6ccff"/><polygon points="38,-22 38,22 17,10 17,-10" fill="#b17cf0"/>'+
        '<polygon points="38,22 0,44 0,20 17,10" fill="#7a3fd0"/><polygon points="0,44 -38,22 -17,10 0,20" fill="#3e1a7a"/><polygon points="-38,22 -38,-22 -17,-10 -17,10" fill="#7a3fd0"/>'+
        '<polygon points="-38,-22 0,-44 0,-20 -17,-10" fill="#b17cf0"/><polygon points="0,-20 17,-10 17,10 0,20 -17,10 -17,-10" fill="#d9b8ff"/>'+
        '<polygon points="-11,-8 -4,-15 3,-12 -7,-2" fill="#fff" opacity=".7"/><polygon points="'+HEX2+'" fill="none" stroke="var(--metal)" stroke-width="5" stroke-linejoin="round"/></svg>';}
    // Hyōka : flocon à six branches (trait métal) autour d'un cristal central.
    if(theme==='hyoka'){const arm='<path d="M0 -6 V-40 M0 -24 L-9 -33 M0 -24 L9 -33 M0 -34 L-6 -40 M0 -34 L6 -40"/>';
      return '<svg viewBox="-50 -50 100 100" fill="none" stroke="var(--metal)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">'+
        [0,60,120,180,240,300].map(a=>'<g'+(a?' transform="rotate('+a+')"':'')+'>'+arm+'</g>').join('')+
        '<polygon points="0,-8 7,-4 7,4 0,8 -7,4 -7,-4" fill="var(--metal)" stroke="none"/></svg>';}
    if(theme==='kizuna')return '<svg viewBox="-60 -60 120 120">'+sakuKizuna.knot(48,12,'var(--metal)',null)+'</svg>';
    if(theme==='underground')return '<svg viewBox="-50 -50 100 100">'+PLATE+'</svg>';
    if(theme==='retro')return '<svg viewBox="-50 -50 100 100" fill="none" stroke="var(--metal)" stroke-width="5" stroke-linejoin="round"><path d="M0 -40 L11 -12 L40 -12 L17 6 L26 36 L0 18 L-26 36 L-17 6 L-40 -12 L-11 -12 Z"/></svg>';
    return '<svg viewBox="-50 -50 100 100" fill="var(--metal)">'+rot(PETAL)+'<circle r="7" fill="#1a1206"/></svg>';
  }
  function markup(theme){
    const ice=theme==='hyoka',ug=theme==='underground',kz=theme==='kizuna',R=(d,x)=>kz?'<path '+(x||'')+' d="'+sakuKizuna.path(42)+'"/>':ug?'<path '+(x||'')+' d="'+RING+'"/>':ice?rot6(SNOW,x):rot(d,x);
    const film=theme==='cinema'?'<i class="gm-film" style="top:1.8em"></i><i class="gm-film" style="bottom:1.8em"></i>':'';
    const legend=ORDER.map((r,i)=>'<i data-r="'+r+'" style="background:'+COL[i]+'"></i>').join('');
    return '<span class="gm" data-theme="'+theme+'" aria-hidden="true">'+
      '<span class="gm-fx"><i class="gm-halo"></i><i class="gm-rays"></i>'+
        '<span class="gm-circle"><svg viewBox="-310 -310 620 620" fill="none" stroke="var(--rar)">'+
          '<circle class="gm-outer2" r="305" stroke-width="3" stroke-dasharray="14 10"/><circle r="288" stroke-width="5"/><circle r="266" stroke-width="18" stroke-dasharray="3 22" opacity=".8"/>'+
          '<circle class="gm-adv" r="232" stroke-width="2"/><g class="gm-adv" stroke-width="3">'+(kz?'<path d="'+sakuKizuna.path(196)+'"/>':ug?'<g transform="scale(4.6)" stroke-width=".7"><path d="'+RING+'"/></g>':ice?rot6(SNOW_BIG):rot(BIG))+
          (ice?'':'<circle cx="126.4" cy="-173.9" r="10"/><circle cx="204.5" cy="66.4" r="10"/><circle cx="0" cy="215" r="10"/><circle cx="-204.5" cy="66.4" r="10"/><circle cx="-126.4" cy="-173.9" r="10"/>')+'</g>'+
          '<circle class="gm-adv" r="40" stroke-width="3" stroke-dasharray="8 7"/></svg></span>'+
        '<i class="gm-beam"></i></span>'+
      '<i class="gm-floor"></i><span class="gm-fx"><i class="gm-bhalo"></i></span>'+
      '<span class="gm-stage"><span class="gm-shake"><span class="gm-book">'+
        '<i class="gm-spine"></i><i class="gm-back"></i><i class="gm-thick"></i><i class="gm-edges"></i>'+
        '<span class="gm-block gm-paper"><i class="gm-lines gm-write" style="top:1.4em"></i>'+
          '<span class="gm-seal"><svg class="gm-ink" viewBox="-60 -60 120 120" fill="none" stroke="#6b4a1e" stroke-width="1.6"><circle r="54" pathLength="1"/><circle r="47" pathLength="1"/>'+R(PETAL,'pathLength="1"')+'</svg></span>'+
          '<span class="gm-seal gm-glowseal"><svg viewBox="-60 -60 120 120" fill="none" stroke="var(--rar)" stroke-width="2"><circle r="54"/><circle r="47"/>'+R(PETAL)+'</svg></span>'+
          '<i class="gm-pglow"></i><i class="gm-lines gm-write" style="bottom:1.2em"></i></span>'+
        '<i class="gm-leak"></i>'+
        '<span class="gm-flip gm-paper k2"><i class="gm-lines" style="top:1.6em"></i><i class="gm-sketch" style="left:2.4em;top:7em"></i><i class="gm-sketch" style="left:7.2em;top:9.2em"></i><i class="gm-lines" style="bottom:1.6em"></i></span>'+
        '<span class="gm-flip gm-paper k1"><i class="gm-lines" style="top:1.6em"></i><i class="gm-sketch" style="left:4.8em;top:8em"></i><i class="gm-lines" style="top:14em"></i><i class="gm-lines" style="bottom:1.6em"></i></span>'+
        '<span class="gm-flip gm-paper k0"><i class="gm-lines" style="top:1.6em"></i><i class="gm-lines" style="top:5em"></i><i class="gm-sketch" style="left:6em;top:10em"></i><i class="gm-lines" style="bottom:1.6em"></i></span>'+
        '<span class="gm-cover">'+
          '<span class="gm-face gm-inside"><span class="gm-pg"><b class="gm-pg-title">'+tx('title')+'</b><b class="gm-pg-name">'+nameOf(theme)+'</b>'+
            '<svg class="gm-pg-medal" viewBox="-50 -50 100 100" fill="none" stroke="#6b4a1e" stroke-width="2"><circle r="46"/><circle r="38" stroke-dasharray="3 4"/>'+R(PETAL)+'</svg>'+
            '<i class="gm-lines" style="top:11.2em"></i><i class="gm-lines" style="top:14em;right:4em"></i><span class="gm-legend">'+legend+'</span></span></span>'+
          '<span class="gm-face gm-front">'+(ug?METRO:kz?SKY():'')+'<i class="gm-frame"></i><i class="gm-frame2"></i>'+film+
            '<i class="gm-corner gm-c1"></i><i class="gm-corner gm-c2"></i><i class="gm-corner gm-c3"></i><i class="gm-corner gm-c4"></i>'+
            '<b class="gm-ttl">'+titleOf(theme)+'</b><span class="gm-medal">'+medal(theme)+'</span></span>'+
        '</span>'+
        '<span class="gm-clasp"><i class="gm-gem" style="--g:'+COL[0]+'"></i><span class="gm-tiers"></span></span>'+
      '</span></span></span>'+
      '<span class="gm-fx gm-top"><i class="gm-flash"></i>'+
        '<span class="gm-holo"><svg viewBox="-60 -60 120 120" fill="none" stroke="var(--rar)" stroke-width="2"><circle r="54"/><circle r="47" stroke-dasharray="2 5"/>'+R(PETAL)+'</svg></span>'+
        '<span class="gm-sparks"></span></span>'+
      '<span class="gm-card"></span><b class="gm-skip"></b>'+
    '</span>';
  }
  function build(){
    document.querySelectorAll('#summonScreen .summon-slide[data-index]').forEach(slide=>{
      const i=Number(slide.dataset.index),btn=slide.querySelector('.summon-machine-button');
      if(!btn||btn.querySelector('.gm'))return;
      btn.innerHTML=markup(THEMES[i]||'basic');
    });
  }
  /* Aperçu de l'accueil : le même grimoire, fermé et flottant. */
  function buildPreview(){
    document.querySelectorAll('.chp-gm').forEach(box=>{if(!box.querySelector('.gm'))box.innerHTML=markup(box.dataset.gmTheme||'basic');});
  }
  function relabel(){
    document.querySelectorAll('#summonScreen .gm-pg-title').forEach(el=>{el.textContent=tx('title');});
  }

  function reset(gm){
    if(!gm)return;
    gm.classList.remove('is-playing');ORDER.forEach(r=>gm.classList.remove('r-'+r));
    gm.querySelector('.gm-tiers').innerHTML='';gm.querySelector('.gm-sparks').innerHTML='';gm.querySelector('.gm-card').innerHTML='';
    gm.querySelectorAll('.gm-legend i').forEach(d=>d.classList.remove('on'));
  }
  function stop(skipped){
    if(!playing)return;const p=playing;playing=null;
    clearTimeout(p.timer);if(skipped&&p.snd)try{p.snd.stop();}catch(e){}document.removeEventListener('pointerdown',p.skip,true);document.removeEventListener('keydown',p.key,true);
    try{p.done&&p.done();}finally{setTimeout(()=>reset(p.gm),450);}
  }
  /* i : portail (0-3), tier : meilleure rareté du tirage, done : appelé à la fin (ou au clic pour passer). */
  function play(i,tier,done){
    build();
    const slide=document.querySelector('#summonScreen .summon-slide[data-index="'+i+'"]'),gm=slide&&slide.querySelector('.gm');
    const screen=document.getElementById('summonScreen');
    if(!gm||!screen||!screen.classList.contains('active')||(window.sakuReducedMotion?window.sakuReducedMotion():false)){done&&done();return;}
    if(playing)stop();
    reset(gm);
    const k=Math.max(0,ORDER.indexOf(tier));
    gm.classList.add('r-'+ORDER[k]);
    gm.querySelector('.gm-tiers').innerHTML=ORDER.slice(1,k+1).map((r,j)=>'<i class="gm-gem tier up'+(j+1)+'" style="--g:'+COL[j+1]+'"></i>').join('')+
      ORDER.slice(1,k+1).map((r,j)=>'<i class="gm-pulse f'+(j+1)+'" style="--prgb:'+RGB[j+1]+'"></i>').join('');
    const n=[0,2,4,8,10,14,22][k];
    gm.querySelector('.gm-sparks').innerHTML=Array.from({length:n},(_,j)=>{const a=(j/n)*Math.PI*2+.3,r=110+(j*41)%90;
      return '<i class="gm-spark" style="--sx:'+(Math.cos(a)*r*1.3-60)/10+'em;--sy:'+(Math.sin(a)*r*.8-60)/10+'em;animation-delay:'+((j%6)*.06).toFixed(2)+'s"></i>';}).join('');
    gm.querySelector('.gm-card').innerHTML=window.sakuRarityBack?window.sakuRarityBack((gm.dataset.theme==='hyoka'||gm.dataset.theme==='kizuna')&&ORDER[k]==='special'?gm.dataset.theme:ORDER[k]):'';
    const dot=gm.querySelector('.gm-legend i[data-r="'+ORDER[k]+'"]');if(dot)dot.classList.add('on');
    gm.querySelector('.gm-skip').textContent=tx('skip');
    void gm.offsetWidth;
    gm.classList.add('is-playing');
    const p={gm,done,timer:0,sfx:0};
    p.skip=e=>{if(e.target.closest&&e.target.closest('.portal-tabs,.top-bar,header,nav'))return;e.preventDefault();e.stopPropagation();stop(true);};
    p.key=e=>{if(e.key==='Escape'||e.key===' '||e.key==='Enter'){e.preventDefault();stop(true);}};
    p.timer=setTimeout(()=>stop(false),DONE);
    if(window.SakuSfx)try{p.snd=SakuSfx.play('grimoire',ORDER[k]);}catch(e){}
    playing=p;
    setTimeout(()=>{if(playing===p){document.addEventListener('pointerdown',p.skip,true);document.addEventListener('keydown',p.key,true);}},250);
  }
  window.sakuGrimoirePlay=play;
  window.sakuGrimoirePlaying=()=>!!playing;
  function init(){build();buildPreview();window.addEventListener('saku-lang-change',relabel);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
