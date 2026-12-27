/* Relève des portails : le 29/12/2026 à 00:00 (Paris), Retro et Super Cinéma laissent la place à Kizuna (emplacement 2)
   et Underground (emplacement 3). Chargé avant tous les autres scripts : SAKU_SWAP vaut pour toute la page.
   Aperçu avant l'heure (sans achat possible, le serveur refuse) : ?apercu=kizuna. Voir PORTAIL-KIZUNA.md. */
(function(){'use strict';
var AT=Date.parse('2026-12-28T23:00:00Z'),skew=0;
try{skew=Number(localStorage.getItem('saku-clock-skew'))||0;}catch(e){}
var preview=/[?&]apercu=kizuna\b/.test(location.search);
window.SAKU_SWAP=preview||Date.now()+skew>=AT;
/* Heure du serveur (portal-timer.js) : on garde l'écart d'horloge pour le prochain chargement. */
window.sakuSwapSkew=function(ms){skew=Math.abs(ms)>20000?Math.round(ms):0;try{if(skew)localStorage.setItem('saku-clock-skew',String(skew));else localStorage.removeItem('saku-clock-skew');}catch(e){}};
/* Page restée ouverte pendant la relève : on recharge une seule fois, jamais pendant une ouverture ou une fenêtre. */
window.sakuSwapCheck=function(){
 if(preview||(Date.now()+skew>=AT)===window.SAKU_SWAP)return;
 if(document.querySelector('dialog[open],body.portal-modal-open')||(window.sakuGrimoirePlaying&&window.sakuGrimoirePlaying())||(window.sakuPortalBusy&&window.sakuPortalBusy()))return;
 try{if(sessionStorage.getItem('saku-swap-reload'))return;sessionStorage.setItem('saku-swap-reload','1');}catch(e){return;}
 location.reload();
};
if(!window.SAKU_SWAP)return;
var S=[[2,'retro','kizuna','Kizuna','Special','The cards chosen by the players'],[3,'cinema','underground','Underground','Little-known anime','The least-known anime of the collection']];
S.forEach(function(s){
 var i=s[0],from=s[1],to=s[2],q=function(x){return document.querySelector(x);},e;
 if(e=q('.summon-bg.bg-'+from))e.className='summon-bg bg-'+to;
 if(e=q('.portal-tab[data-portal="'+from+'"]')){e.dataset.portal=to;e.querySelector('b').textContent=s[3];e.querySelector('small').textContent=s[4];}
 if(e=q('#summon-'+from)){e.id='summon-'+to;var b=e.querySelector('.summon-machine-button');b.dataset.theme=to;b.setAttribute('aria-label',s[3]);}
 if(e=q('.summon-caption[data-index="'+i+'"]')){e.querySelector('.summon-caption-meta span:last-child').textContent=s[4];var h=e.querySelector('h2');h.textContent=s[3];h.setAttribute('data-noi18n','');e.querySelector('p').textContent=s[5];}
 if(e=q('.summon-pagination button[onclick="summonSelect('+i+')"]'))e.setAttribute('aria-label',s[3]);
});
})();
