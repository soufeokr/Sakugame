/* Base odds per card, expressed in thousandths of one percent.
   Order: common, uncommon, rare, epic, legendary, mythic, special.
   Both distributions total 100000 = 100%. Guarantees are applied separately. */
(function(){'use strict';
 const ordinary=Object.freeze([44650,29800,18000,7000,500,50,0]);
 const special=Object.freeze([44640,29800,18000,7000,500,50,10]);
  // Grimoire spécial (gemme d'invocation) : épique 50 %, légendaire 30 %, mythique 15 %, spéciale 5 %.
 const gem=Object.freeze([0,0,0,50000,30000,15000,5000]);
 const blue=Object.freeze([0,0,55000,25000,15000,4900,100]);
 // Super Cinéma (à partir du 08/12/2026 00:00, heure de Paris) : spéciale 0,05 % par carte, prise sur la commune.
 const superSpecial=Object.freeze([44600,29800,18000,7000,500,50,50]);
 // Portail Hiver (Hyōka) : mythique 0,1 % et spéciale 0,05 % par carte (taux inversés le 19/12/2026), pris sur la commune.
 const winter=Object.freeze([44550,29800,18000,7000,500,100,50]);
 // Kizuna : mythique 0,1 %, spéciale 0,01 % par carte (taux fixé le 28/12/2026).
 const kizuna=Object.freeze([44590,29800,18000,7000,500,100,10]);
 // Underground : mêmes taux que Basic. (relève : portal-swap.js)
 const swap=!!window.SAKU_SWAP;
 const list=[ordinary,winter,swap?kizuna:ordinary,swap?ordinary:special,gem,blue];
 if(!swap)Object.defineProperty(list,3,{enumerable:true,get:function(){return window.sakuSuperCinema&&window.sakuSuperCinema()?superSpecial:special;}});
 window.sakuPortalRates=Object.freeze(list);
})();
