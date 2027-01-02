/* Sakugame — Classement : Jeux (top 50 des victoires par jeu), Collection (mythiques, spéciales, cartes), Arena (général + ligue).
   Les données viennent du serveur (leaderboard_games / leaderboard_collection), comptes bannis exclus. */
(function(){'use strict';
const L3=(fr,en,es)=>{const l=(window.SAKU_I18N||{}).lang;return l==='fr'?fr:l==='es'?es:en;};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=n=>Number(n||0).toLocaleString((window.SAKU_I18N||{}).lang||undefined);
const $=id=>document.getElementById(id);
const GAMES=[['classic','Detective','guesswho'],['undercover','Undercover','undercover'],['battle','Detective Royale','battle'],['race','Wanted!','race'],['blur','Blur Guess','blur'],['hotcold','Cold Case','hotcold'],['codenames','Code Names','codenames'],['snapshot','Snapshot!','snapshot'],['wordbomb','Wordbomb','wordbomb'],['wordbomb_solo','Wordbomb solo','wordbomb'],['niche','Niche!','niche'],['bingo','Bingo','bingo'],['color','Color Guess','color']];
const COLL=()=>[['mythic',L3('Mythiques','Mythics','Míticas'),'#ff7ad9'],['special',L3('Spéciales','Specials','Especiales'),'#ffd36e'],['cards',L3('Cartes','Cards','Cartas'),'#a7dbf7']];
const TIERS=()=>L3(['Bronze','Argent','Or','Platine','Diamant','Maître','Légende'],['Bronze','Silver','Gold','Platinum','Diamond','Master','Legend'],['Bronce','Plata','Oro','Platino','Diamante','Maestro','Leyenda']);
const tierName=t=>TIERS()[Math.max(0,Math.min(6,Number(t)||0))];
let section='games',game='classic',coll='mythic',aview='global',seq=0;
const cache={};
function key(){return section==='games'?'g:'+game:section==='arena'?'a:'+aview:'c:'+coll;}
async function load(force){
 const k=key(),c=cache[k];
 if(!force&&c&&Date.now()-c.at<60000){render();return;}
 const my=++seq;cache[k]=Object.assign({},c||{},{loading:true});render();
 try{const b=window.sakuBackend;if(!b||!b.leaderboardGames)throw new Error('backend');
  if(section==='arena'&&!b.leaderboardArena)throw new Error('backend');
  const r=section==='games'?await b.leaderboardGames(game):section==='arena'?await b.leaderboardArena(aview):await b.leaderboardCollection(coll);
  cache[k]={at:Date.now(),data:r};}
 catch(e){cache[k]={at:0,error:true};}
 if(my===seq||key()===k)render();
}
function unit(n){if(section==='arena')return 'Elo';if(section==='games'&&game==='wordbomb_solo')return L3(n>1?'réponses':'réponse',n===1?'answer':'answers',n===1?'respuesta':'respuestas');if(section==='games')return L3(n>1?'victoires':'victoire',n===1?'win':'wins',n===1?'victoria':'victorias');
 return coll==='cards'?L3(n>1?'cartes':'carte',n===1?'card':'cards',n===1?'carta':'cartas'):coll==='mythic'?L3(n>1?'mythiques':'mythique',n===1?'mythic':'mythics',n===1?'mítica':'míticas'):L3(n>1?'spéciales':'spéciale',n===1?'special':'specials',n===1?'especial':'especiales');}
function sub(r){if(section==='arena'&&r.games!=null)return (aview==='global'&&r.tier!=null?tierName(r.tier)+' · ':'')+nf(r.games)+' '+L3(r.games>1?'parties':'partie',r.games===1?'game':'games',r.games===1?'partida':'partidas');
 return section==='games'&&r.games!=null?nf(r.games)+' '+L3(r.games>1?'parties':'partie',r.games===1?'game':'games',r.games===1?'partida':'partidas'):'';}
function initial(n){const s=String(n||'?').trim();return esc((s[0]||'?').toUpperCase());}
// Photo de profil (https uniquement) par-dessus l'initiale ; si l'image ne charge pas, l'initiale reste visible.
function face(r){const u=String(r&&r.avatar||'');return initial(r&&r.name)+(/^https:\/\/[^\s"'<>]+$/i.test(u)?'<img src="'+esc(u)+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">':'');}
function nameBtn(r,cls){return '<button type="button" class="lb-name '+(cls||'')+'" data-id="'+esc(r.id)+'" title="'+esc(L3('Voir la vitrine','View showcase','Ver la vitrina'))+'" data-noi18n>'+esc(r.name)+'</button>';}
window.sakuArenaTierName=tierName;
function podium(top){
 const order=[top[1],top[0],top[2]];
 return '<div class="lb-podium">'+order.map((r,i)=>{if(!r)return '<div class="lb-pod lb-pod-empty" aria-hidden="true"></div>';const place=[2,1,3][i];
  return '<div class="lb-pod lb-pod-'+place+(r.me?' is-me':'')+'"><span class="lb-medal">'+r.rank+'</span><span class="lb-avatar">'+face(r)+'</span>'+nameBtn(r)+'<b class="lb-val">'+nf(r.value)+'</b><small>'+esc(unit(r.value))+'</small></div>';}).join('')+'</div>';
}
function row(r){return '<li class="lb-row'+(r.me?' is-me':'')+'"><span class="lb-rank">'+r.rank+'</span><span class="lb-avatar sm">'+face(r)+'</span>'+nameBtn(r)+'<span class="lb-score"><span><b>'+nf(r.value)+'</b> '+esc(unit(r.value))+'</span>'+(sub(r)?'<small>'+esc(sub(r))+'</small>':'')+'</span></li>';}
function board(){
 const c=cache[key()];
 if(!c||c.loading&&!c.data)return '<div class="lb-state">'+esc(L3('Chargement du classement…','Loading leaderboard…','Cargando clasificación…'))+'</div>';
 if(c.error)return '<div class="lb-state">'+esc(L3('Le classement n\'a pas pu être chargé.','The leaderboard could not be loaded.','No se pudo cargar la clasificación.'))+' <button type="button" class="lb-retry" data-act="retry">'+esc(L3('Réessayer','Retry','Reintentar'))+'</button></div>';
 const d=c.data||{},top=Array.isArray(d.top)?d.top:[],me=d.me;
 if(section==='arena'&&aview==='league'&&!window.sakuSecureUserId)return '<div class="lb-state">'+esc(L3('Connecte-toi pour voir le classement de ta ligue.','Sign in to see your league leaderboard.','Inicia sesión para ver la clasificación de tu liga.'))+'</div>';
 if(!top.length)return '<div class="lb-state">'+esc(section==='arena'?(aview==='league'?L3('Personne n\'a encore joué de partie classée dans cette ligue. À toi de jouer !','Nobody has played a ranked game in this league yet. Your move!','Nadie ha jugado aún una partida clasificatoria en esta liga. ¡Te toca!'):L3('Personne n\'a encore joué de partie classée. La première place est à prendre !','Nobody has played a ranked game yet. First place is up for grabs!','Nadie ha jugado aún una partida clasificatoria. ¡El primer puesto está libre!')):section==='games'?L3('Personne n\'a encore gagné de partie à ce jeu. La première place est à prendre !','Nobody has won a game here yet. First place is up for grabs!','Nadie ha ganado aún aquí. ¡El primer puesto está libre!'):L3('Aucun joueur dans ce classement pour l\'instant.','No players in this ranking yet.','Aún no hay jugadores en esta clasificación.'))+'</div>';
 const inTop=top.some(r=>r.me);
 let mine='';
 if(window.sakuSecureUserId&&!inTop)mine=me?'<div class="lb-mine">'+esc(L3('Ta place','Your rank','Tu puesto'))+' <b>#'+nf(me.rank)+'</b> · '+nf(me.value)+' '+esc(unit(me.value))+'</div>':'<div class="lb-mine">'+esc(section==='arena'?L3('Joue une partie classée pour entrer dans ce classement.','Play a ranked game to enter this ranking.','Juega una partida clasificatoria para entrar en esta clasificación.'):section==='games'?L3('Gagne une partie pour entrer dans ce classement.','Win a game to enter this ranking.','Gana una partida para entrar en esta clasificación.'):L3('Tu n\'es pas encore classé ici.','You are not ranked here yet.','Aún no estás clasificado aquí.'))+'</div>';
 return mine+podium(top)+(top.length>3?'<ol class="lb-list">'+top.slice(3).map(row).join('')+'</ol>':'');
}
function render(){
 const root=$('leaderboardContent');if(!root)return;
 const segs=[['games',L3('Jeux','Games','Juegos')],['collection',L3('Collection','Collection','Colección')],['arena','Arena']];
 let picker='',body='';
 if(section==='arena'){
  picker='<div class="lb-picks lb-picks-2" role="group" aria-label="'+esc(L3('Choisir un classement Arena','Choose an Arena leaderboard','Elegir una clasificación de Arena'))+'">'+[['global','Leaderboard','#ffd36e'],['league',L3('Ma ligue','My league','Mi liga'),'#a7dbf7']].map(v=>'<button type="button" class="lb-pick" data-aview="'+v[0]+'" aria-pressed="'+(v[0]===aview)+'" style="--c:'+v[2]+'"><i aria-hidden="true"></i><span'+(v[0]==='global'?' data-noi18n':'')+'>'+esc(v[1])+'</span></button>').join('')+'</div>';
  body=board();
 }else if(section==='games'){
  picker='<div class="lb-picks" role="group" aria-label="'+esc(L3('Choisir un jeu','Choose a game','Elegir un juego'))+'">'+GAMES.map(g=>'<button type="button" class="lb-pick" data-game="'+g[0]+'" aria-pressed="'+(g[0]===game)+'"><svg class="ic" aria-hidden="true"><use href="#i-game-'+g[2]+'"/></svg><span data-noi18n>'+esc(g[1])+'</span></button>').join('')+'</div>';
  body=board();
 }else{
  picker='<div class="lb-picks lb-picks-3" role="group" aria-label="'+esc(L3('Choisir un critère','Choose a criterion','Elegir un criterio'))+'">'+COLL().map(c=>'<button type="button" class="lb-pick" data-coll="'+c[0]+'" aria-pressed="'+(c[0]===coll)+'" style="--c:'+c[2]+'"><i aria-hidden="true"></i><span>'+esc(c[1])+'</span></button>').join('')+'</div>';
  body=board();
 }
 const cd=cache[key()],myT=cd&&cd.data&&cd.data.tier;
 const title=section==='arena'?(aview==='global'?L3('Meilleurs joueurs Arena','Top Arena players','Mejores jugadores de Arena'):myT==null?L3('Ma ligue','My league','Mi liga'):L3('Ligue '+tierName(myT),'League '+tierName(myT),'Liga '+tierName(myT))):section==='games'?(GAMES.find(g=>g[0]===game)||[])[1]:section==='collection'?L3({mythic:'Plus de cartes mythiques',special:'Plus de cartes spéciales',cards:'Plus de cartes différentes'}[coll],{mythic:'Most mythic cards',special:'Most special cards',cards:'Most different cards'}[coll],{mythic:'Más cartas míticas',special:'Más cartas especiales',cards:'Más cartas distintas'}[coll]):'';
 const strip=root.querySelector('.lb-picks'),sx=strip?strip.scrollLeft:0;
 root.innerHTML='<div class="lb-seg" role="tablist" aria-label="'+esc(L3('Classements','Leaderboards','Clasificaciones'))+'">'+segs.map(s=>'<button type="button" role="tab" data-sec="'+s[0]+'" aria-selected="'+(s[0]===section)+'">'+esc(s[1])+'</button>').join('')+'</div>'+
  picker+(title?'<div class="lb-head"><h2 data-noi18n>'+esc(title)+'</h2><span>'+esc(section==='games'&&game==='wordbomb_solo'?L3('Top 50 · meilleure partie','Top 50 · best run','Top 50 · mejor partida'):section==='games'?L3('Top 50 · victoires','Top 50 · wins','Top 50 · victorias'):section==='arena'?L3('Top 50 · Elo classé','Top 50 · ranked Elo','Top 50 · Elo clasificatorio'):L3('Top 50','Top 50','Top 50'))+'</span></div>':'')+'<div class="lb-board" aria-live="polite">'+body+'</div>';
 if(sx){const n=root.querySelector('.lb-picks');if(n)n.scrollLeft=sx;}
}
document.addEventListener('click',e=>{
 const root=$('leaderboardContent');if(!root||!root.contains(e.target))return;
 const s=e.target.closest('[data-sec]');if(s){section=s.dataset.sec;load();return;}
 const av=e.target.closest('[data-aview]');if(av){aview=av.dataset.aview;load();return;}
 const g=e.target.closest('[data-game]');if(g){game=g.dataset.game;load();return;}
 const c=e.target.closest('[data-coll]');if(c){coll=c.dataset.coll;load();return;}
 const n=e.target.closest('.lb-name[data-id]');if(n&&window.showShowcase){window.showShowcase(n.dataset.id);return;}
 if(e.target.closest('[data-act="retry"]'))load(true);
});
window.showLeaderboard=function(){if(typeof showScreen==='function')showScreen('leaderboardScreen');try{window.scrollTo(0,0);}catch(e){}render();load();};
})();
