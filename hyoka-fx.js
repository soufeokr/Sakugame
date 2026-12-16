/* Hyōka — animation des cartes spéciales du portail (non publié). Le dos de carte est dans card-backs.js (clé « hyoka »).
   window.sakuHyokaFx(el,opts) : pose sur une carte (élément positionné, ratio 1020×1461) une couche animée :
                                 neige qui tombe dans la fenêtre d'illustration, brume givrée au pied de l'image,
                                 étincelles sur le cadre et reflet de lumière qui balaie la carte.
   Tout est en CSS (voir hyoka-fx.css) ; la couche ne capte aucun clic et respecte la réduction des animations. */
(function(){'use strict';
  var FLAKE='url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 24 24" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round">'+
    [0,60,120].map(function(a){return '<path transform="rotate('+a+')" d="M0 -10 V10 M-3 -7 L0 -10 L3 -7 M-3 7 L0 10 L3 7"/>';}).join('')+'</svg>')+'")';

  function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

  /* Couche d'effets en HTML (même rendu que sakuHyokaFx) : utilisée par le rendu des cartes Hyōka. */
  window.sakuHyokaFxHtml=function(opts){
    opts=opts||{};
    var r=rng(opts.seed||Math.floor(Math.random()*1e9)),n=opts.flakes||26,h='';
    var i;
    for(i=0;i<n;i++){
      var big=r()<.28,sz=big?(7+r()*9):(2+r()*3.4);
      h+='<i class="hx-flake'+(big?' hx-crystal':'')+'" style="left:'+(r()*100).toFixed(1)+'%;--s:'+sz.toFixed(1)+'cqw;--d:'+(big?(9+r()*7):(6+r()*8)).toFixed(1)+'s;--dl:-'+(r()*14).toFixed(1)+'s;--sw:'+(1+r()*3).toFixed(1)+'cqw;--o:'+(big?(.55+r()*.35):(.5+r()*.45)).toFixed(2)+';--rot:'+(r()<.5?-1:1)*(120+r()*220)+'deg"><b'+(big?' style="--flake:'+FLAKE+'"':'')+'></b></i>';
    }
    var sp='';
    [[5.6,3.6],[94.6,3.4],[5.2,96.4],[94.8,96.2],[50,3],[17,71],[84,70.5],[31,11],[73,23],[12,38],[90,45],[48,60]].slice(0,opts.sparks||12).forEach(function(p,k){
      sp+='<u class="hx-spark" style="left:'+p[0]+'%;top:'+p[1]+'%;--sd:'+(2.6+r()*2).toFixed(1)+'s;--sl:-'+(r()*4).toFixed(1)+'s;--ss:'+(k<5?1:.62+r()*.35).toFixed(2)+'"></u>';
    });
    return '<div class="hx-fx" aria-hidden="true"><div class="hx-snow">'+h+'</div><div class="hx-mist"></div><div class="hx-sparks">'+sp+'</div><div class="hx-glint"></div></div>';
  };
  window.sakuHyokaFx=function(el,opts){
    if(!el||el.querySelector(':scope>.hx-fx'))return el;
    var t=document.createElement('div');t.innerHTML=window.sakuHyokaFxHtml(opts);el.appendChild(t.firstChild);return el;
  };
})();
