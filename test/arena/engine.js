/* Arena — moteur de combat 1v1 (prototype)
   Logique pure, sans DOM. Utilisable en Node pour les tests.
   Toutes les règles non tranchées par le cahier des charges sont marquées
   PROPOSITION dans RULES ci-dessous et dans l'interface. */
(function (global) {
  'use strict';

  /* Textes : $t('…') marque un texte à traduire (voir i18n.js). Il reste neutre dans l'état de la partie, et chaque
     joueur le lit dans sa langue ; $r('…') donne le texte dans la langue du joueur. Sans i18n.js (tests), tout est en français. */
  var I18 = global.ArenaI18n, $t = I18 ? I18.token : function (s) { return s; }, $r = I18 ? I18.resolve : function (s) { return s; };

  var COLS = 5;          // Classique : 5 cases ; Rapide : 4 (st.cols)
  var MODES = {
    classic: { cols: 5, deck: 20, nom: $t('Classique') },
    quick: { cols: 4, deck: 14, nom: $t('Rapide') }
  };
  function colsOf(st) { return (st && st.cols) || COLS; }
  /* Manipulation (Contrôle de Makima, Geass de Lelouch…) : 2 utilisations par joueur et par partie, tous personnages confondus. */
  var CTRL_MAX = 2;
  function ctrlLeft(st, owner) { return CTRL_MAX - ((st.ctrlUsed || [0, 0])[owner] || 0); }
  function abilityBlocked(st, uid, key) {
    var c = st.cards[uid];
    if (c && key === 'controle' && ctrlLeft(st, c.owner) <= 0) return $t('Manipulation : déjà utilisée ') + CTRL_MAX + $t(' fois cette partie (tous personnages confondus).');
    return null;
  }
  var RARITY_ORDER = { uncommon: 1, rare: 2, epic: 3, legendary: 4, mythic: 5, special: 6 };
  var RARITY_FR = {
    uncommon: $t('Uncommon'), rare: $t('Rare'), epic: $t('Épique'),
    legendary: $t('Légendaire'), mythic: $t('Mythique'), special: $t('Spéciale')
  };

  /* ------------------------------------------------------------------ */
  /* Règles implémentées : chaque entrée renvoie à une ligne du cahier.  */
  /* ------------------------------------------------------------------ */
  var RULES = [
    { id: 'deck', titre: 'Deck de 20 personnages uniques', etat: 'cahier',
      texte: "20 cartes possédées, toutes éditions confondues, Uncommon minimum. Une même personne n'occupe qu'une place : l'identité canonique est le nom normalisé, la meilleure édition disponible (Strongest > Hoshi > Basic) est retenue." },
    { id: 'setup', titre: 'Mise en place', etat: 'cahier',
      texte: "Chaque joueur a 5 cartes cachées sur le terrain, 3 en main, 12 en pioche. Avant le premier tour, chaque joueur choisit les 2 cartes de son terrain qu'il retourne ; elles sont révélées en même temps. Premier joueur tiré au hasard : il ne joue qu'un seul coup à son premier tour." },
    { id: 'plateau', titre: ' Orientation du plateau', etat: 'proposition',
      texte: "Plateau 2 rangées x 5 colonnes, une rangée par joueur, les deux rangées face à face. La colonne n d'une rangée fait face à la colonne n de l'autre. Une carte ne se déplace jamais d'une rangée à l'autre." },
    { id: 'coups', titre: 'Deux coups par tour', etat: 'cahier',
      texte: "Révéler, poser, remplacer, attaquer, utiliser une capacité active et déplacer coûtent chacun un coup. Piocher coûte un coup. Exception : le joueur qui commence n'a qu'un coup à son tout premier tour." },
    { id: 'remplacement', titre: 'Remplacement', etat: 'cahier',
      texte: "Pour un coup, une carte visible de votre terrain peut être remplacée par une carte de votre main : la nouvelle carte arrive face visible sur la case, l'ancienne part au fond de votre pioche (elle ne compte pas comme morte, perd ses statuts et bonus mais garde ses dégâts), et vous piochez aussitôt une carte gratuitement. Impossible sur une carte qui brûle ou prise dans une Entrave complète." },
    { id: 'remplissage', titre: 'Remplissage du terrain', etat: 'proposition',
      texte: "Quand une carte meurt (ou quitte le terrain), sa case est remplie au début du tour suivant de son propriétaire : il choisit, gratuitement, une carte de sa main ou la carte du dessus de sa pioche ; elle arrive face cachée. Si sa main est vide, la pioche remplit sans choix. Une carte renvoyée dans la pioche ne se régénère pas : elle garde ses dégâts." },
    { id: 'adjacence', titre: "Bonus d'animé voisin", etat: 'proposition',
      etatTexte: true,
      texte: "Un voisin visible de la même série donne +10 ATK et +10 PV maximum et actuels, cumulable à +20 (deux voisins au maximum). Sont voisines deux cases orthogonalement ou diagonalement adjacentes. PROPOSITION : seuls les voisins alliés comptent (synergie d'équipe). Quand le bonus tombe, les PV actuels sont conservés puis plafonnés au nouveau maximum." },
    { id: 'attaque', titre: 'Attaque', etat: 'proposition',
      texte: "Une carte visible attaque une carte visible de la rangée opposée, même colonne ou colonne adjacente (« en face ou en diagonale »). Sans riposte ; une attaque maximum par carte et par tour. PROPOSITION : une carte cachée ne peut pas être attaquée — il faut d'abord la révéler." },
    { id: 'deplacement', titre: 'Déplacement', etat: 'proposition',
      texte: "Échange de deux cartes visibles alliées, ou déplacement d'une carte visible vers une case vide de sa rangée. PROPOSITION : l'échange n'exige pas l'adjacence et le déplacement vers une case libre est étendu à toutes les cartes visibles, afin qu'aucune position ne devienne définitivement hors de portée." },
    { id: 'defaite', titre: 'Défaite', etat: 'proposition',
      texte: "Un terrain vide est autorisé tant qu'il reste des cartes. Un joueur perd quand il n'a plus aucune carte : terrain vide, main vide et pioche vide. Si les deux joueurs tombent à zéro sur le même effet, la partie est nulle." },
    { id: 'capacites', titre: 'Capacités par rareté', etat: 'cahier',
      texte: 'Spéciale : deux capacités. Épique, Légendaire et Mythique : une. Rare et Uncommon : aucune. Chaque capacité porte le nom d’une vraie technique du personnage ; son effet est plus fort selon la rareté (Épique < Légendaire < Mythique < Spéciale). Les nombres d’utilisations sont propres à chaque capacité et affichés sur la carte.' },
    { id: 'passifs', titre: 'Capacités passives', etat: 'proposition',
      texte: "PROPOSITION : une capacité passive ne coûte aucun coup et ne s'active pas — elle s'applique tant que la carte est en jeu (SSJ Blue, Ultra Instinct, Jane Doe, Absorption, Guérison sanguinaire, Dernier des Uchiha, Vengeance, Assimilation). Elle compte dans le quota de capacités de la rareté." },
    { id: 'flammes', titre: 'Effets persistants sur une case', etat: 'proposition',
      texte: "PROPOSITION : les flammes d'Amaterasu sont attachées à une case (rangée + colonne) et non à une carte : elles brûlent toute carte qui s'y trouve à la fin de chaque tour, alliée ou adverse, et ne peuvent pas être retirées." },
    { id: 'recharges', titre: 'Recharges', etat: 'proposition',
      texte: "PROPOSITION : chaque capacité a un nombre d'utilisations par partie, indiqué sur la carte ; aucune capacité ne se recharge au tour. Les capacités actives coûtent un coup." },
    { id: 'cap-nommees', titre: 'Capacités nommées', etat: 'proposition',
      texte: "Les huit capacités décrites au cahier (Angel Devil, Reze, Sukuna, Megumi, Yoru, Goku, Makima, Gogeta) sont implémentées dans une version simplifiée. Les points laissés ouverts (rang, égalités, arrondis, durée) ont reçu une interprétation explicite, visible sur la carte et dans le panneau Interprétations." }
  ];

  RULES.push(
    { id: 'familles', titre: 'Capacités de signature', etat: 'cahier',
      texte: "Chaque personnage Épique, Légendaire, Mythique ou Spécial a une capacité tirée de son histoire (Getsuga Tenshō, Gear Fifth, The World…), reliée à l'un des effets du jeu (Incisif, Éveil, Déferlante, Entrave…). Passive : aucun coup, s'applique tant que la carte est face visible. Active : un coup, nombre d'utilisations par partie. Les capacités uniques (Goku, Sukuna, Megumi, Makima, Reze, Angel Devil, Yoru, Gogeta, Itachi, Sasuke, Hohenheim, Denji, Pochita) gardent leurs règles propres." },
    { id: 'quota', titre: 'Une capacité par carte', etat: 'cahier',
      texte: "Chaque carte a une seule capacité ; seules les Spéciales en ont deux, dont une passive au plus (Goku Mythique garde Kamehameha, Ultra Instinct reste à la Spéciale). La règle est la même pour tous les joueurs." },
    { id: 'statuts', titre: 'Statuts partagés', etat: 'cahier',
      texte: "Paralysie (pas d'attaque à son prochain tour), Brûlure (PV fixes à la fin de chacun de ses tours, 2 tours, ni déplacement ni remplacement), Gel (−% d'ATK jusqu'à la fin de son prochain tour), Venin (doublé ou triplé à chaque tour, 3 tours, cumulable ×2, soins bloqués). Un exemplaire de chaque, une carte cachée n'en subit aucun, Rempart y est immunisé, et un statut tombe quand la carte quitte le terrain. Annulation : plus de capacité active et passive de signature suspendue jusqu'à la fin de son prochain tour." }
  );

  var INTERPRETATIONS = [
    { sujet: 'Effets — choix du prototype', texte: "Éveil multiplie ATK et PV max de base et rend les PV gagnés ; il disparaît si la carte quitte le terrain. Déferlante et Pression ne touchent que les cartes ennemies visibles. Accélération rend son coup et en ajoute un. Analyse rend son coup. Barrière et Garde durent jusqu'au prochain tour du lanceur. Vol de vie soigne sur les attaques et les capacités, pas sur les statuts. Annulation ne suspend pas les capacités uniques. Les passives « cible touchée » (Paralysie, Brûlure, Gel, Morsure) se déclenchent sur les attaques et sur la cible principale des capacités, pas sur les éclaboussures. Mur de flammes brûle à la fin de chaque tour (des deux joueurs) et ne touche qu'une carte visible. Morsure draine l'ATK pour le reste de la partie ; le boost d'Incisif dure toute la partie. Combo remplace l'attaque de la carte (elle ne doit pas avoir déjà attaqué ce tour) : ses deux frappes partent pour un seul coup et une seule utilisation. Ordre tactique résout la frappe aussitôt (sinon il ne resterait pas de coup pour attaquer). Dur à cuire dure jusqu'au prochain tour de la carte. Entrave peut viser une carte cachée (elle ne pourra pas être retournée). Le clone encaisse 50 % des coups reçus par son utilisateur, attaque avec lui et ne peut pas être visé directement. Projection renvoie la carte au fond de la pioche adverse, PV et statuts remis à zéro. Big Boom retourne les voisines cachées (effets d'entrée compris) avant de les toucher." },
    { sujet: 'Effets hybrides', texte: "Tempête de glace, Embrasement et Onde de choc touchent la cible et ses voisines visibles (gel, brûlure ou risque de paralysie). Rafale tire au hasard parmi les ennemies visibles, cible redésignée à chaque tir. Point faible dure jusqu'à la fin du prochain tour du lanceur et s'applique à toutes les sources, statuts compris. Contre-attaque répond aux coups directs (attaques et capacités ciblées), pas aux éclaboussures ni aux statuts. Fureur et Combo remplacent l'attaque du tour de la carte. Aucun effet ne dépend des PV restants de la cible : les cartes meurent en deux ou trois coups." },
    { sujet: 'Angel Devil', texte: "Deux passifs : « Absorption de sang » soigne 50 % des dégâts infligés ; « Absorption de force vitale » (Spéciale) fait perdre à l'attaquant le double des dégâts qu'il lui inflige." },
    { sujet: 'Reze', texte: "Jane Doe (passif) : 80 dégâts à l'adversaire visible le plus proche à son entrée sur le terrain — révélation ou pose. « Bomb Devil » : explosion qui touche toutes les cartes ennemies (visibles ou cachées), 110 % de l'ATK sur la cible (Spéciale) puis 85 / 65 / 45 / 30 % selon la distance ; 100 / 75 / 55 / 35 / 20 % pour la Mythique. Les cartes cachées touchées restent cachées." },
    { sujet: 'Sukuna', texte: "« Autel démoniaque » répartit 250 dégâts entre les cartes ennemies visibles adjacentes, 250/n arrondi au supérieur par cible ; sans cible adjacente, aucune cible. « Réceptacle » (Spéciale, automatique) se déclenche sous 16 % de PV si Sukuna a survécu au coup : il échange ses pourcentages de PV avec le dernier attaquant, deux fois au maximum." },
    { sujet: 'Megumi', texte: "« Jardin des ombres » : Megumi augmente ses stats de 50 %, quatre fois au maximum, jusqu'à la fin de la partie." },
    { sujet: 'Yoru', texte: "« Manipulation » oblige deux cartes ennemies visibles adjacentes à s'attaquer mutuellement, une fois ; chaque attaque applique son ATK, sans riposte." },
    { sujet: 'Goku', texte: "Kamehameha reste une capacité active : ATK x (0,5 + PV actuels / PV maximum) sur la cible et ses voisines visibles, arrondi au supérieur. Ultra Instinct est un PASSIF : 70 % d'esquive tant que Goku est visible, sans limite de durée ni d'utilisation." },
    { sujet: 'Denji', texte: "Guérison sanguinaire (passif) : après avoir éliminé une carte adverse, Denji récupère 25 % de ses PV maximum, sans dépasser son maximum." },
    { sujet: 'Pochita', texte: "Assimilation (passif) : la carte Pochita reste Pochita tant que Denji n'est pas sur le terrain. Dès que Denji entre sur le terrain (pose, remplissage automatique ou mise en place), les deux fusionnent sur la case de Denji : la carte devient Chainsaw Man avec +60 PV et +30 ATK, et les aptitudes de Denji sont conservées. Base retenue : les stats de Pochita, auxquelles s'ajoute le bonus ; la carte Denji est absorbée sans compter comme allié mort, et la case libérée par Pochita se remplit au tour suivant." },
    { sujet: 'Itachi', texte: "Amaterasu : une utilisation, cible une case du plateau. 25 dégâts à la carte présente sur cette case à la fin de chaque tour, alliée ou adverse ; les flammes ne disparaissent jamais et se cumulent si la case est visée plusieurs fois par des Itachi différents." },
    { sujet: 'Sasuke', texte: "Dernier des Uchiha (passif) : +10 % de stats (ATK et PV maximum) par carte alliée morte depuis le début de la partie ; les PV courants ne suivent pas automatiquement la hausse." },
    { sujet: 'Hohenheim', texte: "Vengeance (passif) : même mécanique que Sasuke, à +5 % par carte alliée morte." },
    { sujet: $t('Manipulation (Makima, Lelouch…)'), texte: "Makima, Lelouch et les Mythiques au pouvoir de manipulation (Haumea, Aizen, Sinbad, Johan Liebert, Light Yagami, Ayanokoji, Tobi) ont la même capacité : elle place une carte ennemie au bas de ta pioche pour la partie, une fois par carte. Chaque joueur peut manipuler au plus 2 fois par partie, tous personnages confondus, et jamais une carte de rareté supérieure à celle du manipulateur. La propriété est rendue à la fin de la partie : l'effet ne transfère aucun inventaire réel." },
    { sujet: 'Soul et Maka', texte: "Résonance des âmes (passif de Soul) : dès que Soul et Maka sont tous les deux sur le terrain, ils fusionnent sur la case de Maka. La carte « Maka & Evans » additionne les PV et l'ATK des deux, garde les PV restants de chacun et la capacité de Maka. Soul est absorbé sans compter comme allié mort ; sa case se remplit au tour suivant." },
    { sujet: 'Mode Rapide', texte: "Deck de 14 cartes, 4 cases sur le terrain, 3 cartes en main, 7 en pioche. Toutes les autres règles sont celles du mode Classique (20 cartes, 5 cases)." },
    { sujet: 'Gogeta', texte: "« Stardust Breaker » inflige 100 % de l'ATK à une ennemie : elle et ses voisines ne peuvent pas attaquer à leur prochain tour. La version Mythique subit le contrecoup (15 % de ses PV max) et ne peut pas attaquer à son tour suivant. « SSJ Blue » est un PASSIF : à la révélation de Gogeta, +100 % des stats de base pendant trois tours." }
  ];

  /* ------------------------------------------------------------------ */
  /* Utilitaires                                                         */
  /* ------------------------------------------------------------------ */
  function shuffle(arr, rng) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function normName(n) { return String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }

  /* Alias de noms : l'aperçu contient plusieurs graphies pour un même personnage. */
  var ALIASES = {
    'ryomen sukuna': 'sukuna', 'sukuna': 'sukuna',
    'gokuu son': 'goku', 'son goku': 'goku', 'goku': 'goku',
    'yoru': 'yoru', 'megumi fushiguro': 'megumi fushiguro',
    'angel devil': 'angel devil', 'reze': 'reze', 'makima': 'makima', 'gogeta': 'gogeta',
    'lelouch lamperouge': 'lelouch', 'lelouch vi britannia': 'lelouch', 'lelouch': 'lelouch',
    'itachi uchiha': 'itachi', 'sasuke uchiha': 'sasuke',
    'van hohenheim': 'hohenheim', 'hoenheim': 'hohenheim', 'hohenheim': 'hohenheim',
    'pochita': 'pochita', 'denji': 'denji',
    'jane doe': 'jane doe'
  };
  function canonName(n) { var k = normName(n); return ALIASES[k] || k; }

  /* ------------------------------------------------------------------ */
  /* Capacités                                                           */
  /* ------------------------------------------------------------------ */
  function genericAbility(profil, rarity) {
    var weak = rarity === 'epic';
    var p = (profil || 'equilibre').toLowerCase();
    if (p === 'frappeur' || p === 'offensif' || p === 'explosif' || p === 'colosse') {
      return {
        key: 'frappe', nom: $t('Frappe lourde'), cible: 'ennemi',
        desc: weak ? $t('Inflige 50 % de l’ATK à une carte ennemie visible adjacente.') :
          $t('Inflige 80 % de l’ATK à une carte ennemie visible adjacente (hors attaque).'),
        uses: weak ? 1 : 2, mult: weak ? 0.5 : 0.8
      };
    }
    if (p === 'resistant' || p === 'colosse') {
      return {
        key: 'garde', nom: $t('Garde'), cible: 'soi',
        desc: weak ? $t('Réduit de 30 % les dégâts subis jusqu’à votre prochain tour.') :
          $t('Réduit de 60 % les dégâts subis jusqu’à votre prochain tour.'),
        uses: weak ? 1 : 2, reduction: weak ? 0.3 : 0.6
      };
    }
    if (p === 'soutien' || p === 'regeneration') {
      return {
        key: 'soin', nom: $t('Second souffle'), cible: 'allie',
        desc: weak ? $t('Rend 15 PV à une carte alliée visible adjacente.') :
          $t('Rend 35 PV à une carte alliée visible adjacente (sans dépasser son maximum).'),
        uses: weak ? 1 : 2, soin: weak ? 15 : 35
      };
    }
    if (p === 'rapide' || p === 'pilote') {
      return {
        key: 'esquive', nom: $t('Esquive'), cible: 'soi',
        desc: weak ? $t('30 % d’esquive jusqu’à votre prochain tour.') : $t('50 % d’esquive jusqu’à votre prochain tour.'),
        uses: weak ? 1 : 2, esquive: weak ? 0.3 : 0.5
      };
    }
    return {
      key: 'analyse', nom: $t('Analyse'), cible: 'soi',
      desc: weak ? $t('Pioche une carte.') : $t('Pioche une carte sans consommer la pioche du tour.'),
      uses: weak ? 1 : 2
    };
  }


  /* ------------------------------------------------------------------ */
  /* Capacités de signature. Chaque personnage Épique, Légendaire,       */
  /* Mythique ou Spécial a une technique tirée de son histoire           */
  /* (signatures.js), reliée à un effet ci-dessous. La force de l'effet  */
  /* dépend de la rareté : [Épique, Légendaire, Mythique, Spéciale].     */
  /* Une seule capacité par carte ; les Spéciales en ont deux.           */
  /* ------------------------------------------------------------------ */
  var SIG = global.ARENA_SIG || (typeof require !== 'undefined' ? require('./signatures.js') : {});
  var TIER = { epic: 0, legendary: 1, mythic: 2, special: 3 };
  var TIER_FR = [$t('Épique'), $t('Légendaire'), $t('Mythique'), $t('Spéciale')];
  function tierOfDef(d) { var t = d ? TIER[d.rarity] : null; return t == null ? -1 : t; }
  function tierC(st, c) { return Math.max(0, tierOfDef(def(st, c))); }
  /* Valeur d'un paramètre d'effet pour la rareté de la carte. */
  function EV(st, c, key, p) {
    var o = c ? sigOv(def(st, c), key) : null;
    if (o && o[p] != null) return o[p];
    return EFFECTS[key][p][tierC(st, c)];
  }
  /* Réglages propres à une signature (3e élément de l'entrée : { uses, m, … }). */
  function sigOv(d, key) { var l = sigOf(d); for (var i = 0; i < l.length; i++) if (l[i].key === key && l[i].ov) return l[i].ov; return null; }
  function hasSig(st, c, key) {
    if (!c || !c.faceUp || sealed(st, c)) return false;
    var l = sigOf(def(st, c)); for (var i = 0; i < l.length; i++) if (l[i].key === key) return true;
    return false;
  }
  var RRANK = { common: 0, uncommon: 0, rare: 1, epic: 2, legendary: 3, mythic: 4, special: 5 };

  /* Familles : couleur et icône des effets (badges, boutons, animations). */
  var FAMILIES = {
    tireur: { nom: $t('Tireur'), icon: '◎' }, electricite: { nom: $t('Électricité'), icon: 'ϟ' }, feu: { nom: $t('Feu'), icon: '♨' },
    glace: { nom: $t('Glace et eau'), icon: '❄' }, lame: { nom: $t('Lame'), icon: '⚔' }, rempart: { nom: $t('Rempart'), icon: '⛨' },
    vitesse: { nom: $t('Vitesse'), icon: '»' }, soigneur: { nom: $t('Soigneur'), icon: '✚' }, stratege: { nom: $t('Stratège'), icon: '♜' },
    poison: { nom: $t('Poison'), icon: '☣' }, invocateur: { nom: $t('Invocateur'), icon: '✦' }, regeneration: { nom: $t('Régénération'), icon: '❋' },
    assassin: { nom: $t('Assassin'), icon: '✖' }, psychique: { nom: $t('Psychique'), icon: '◉' }, explosifs: { nom: $t('Explosifs'), icon: '✺' },
    copie: { nom: $t('Copie'), icon: '⧉' }, vol: { nom: $t('Vol'), icon: '⌃' }, vampire: { nom: $t('Vampirisme'), icon: '♥' },
    force: { nom: $t('Force'), icon: '✊' }, eveil: { nom: $t('Éveil'), icon: '▲' }, zone: { nom: $t('Zone'), icon: '◌' },
    protection: { nom: $t('Protection'), icon: '◇' }, pression: { nom: $t('Pression'), icon: '▼' }, temps: { nom: $t('Temps'), icon: '⌛' },
    sceau: { nom: $t('Sceau'), icon: '⊘' }
  };

  function pc(x) { return Math.round(x * 100) + $t(' %'); }
  function nb(x) { return String(x); }
  function mul(x) { return '×' + String(x).replace('.', ','); }
  /* Valeur affichée : celle de la rareté (t >= 0) ou les quatre (É / L / M / S). */
  function fv(arr, t, f) {
    f = f || pc;
    if (t >= 0) return f(arr[t]);
    var u = arr.map(f);
    return u.every(function (x) { return x === u[0]; }) ? u[0] : u.join(' / ');
  }

  var EFFECTS = {
    /* ---------- passives ---------- */
    susanoo: { nom: 'Susanoo', fam: 'protection', kind: 'passive', r: [0.5, 0.5, 0.5, 0.5],
      d: function (t) { return $t('Tant qu’il est visible : −') + fv(this.r, t) + $t(' de dégâts pour lui-même et toutes les cartes alliées.'); } },
    presence: { nom: $t('Pression'), fam: 'pression', kind: 'passive', pct: [0.15, 0.25, 0.3, 0.35],
      d: function (t) { return $t('Passif : pendant 2 tours après son entrée face visible (révélation ou pose), les ennemies visibles perdent ') + fv(this.pct, t) + $t(' d’ATK.'); } },
    marzban: { nom: $t('Garde impériale'), fam: 'protection', kind: 'passive', red: [0.8, 0.8, 0.8, 0.8], p: [0.25, 0.25, 0.25, 0.25], rp: [1.1, 1.1, 1.1, 1.1],
      d: function (t) { return $t('Ne subit pas les dégâts de groupe (explosions, Déflagration, Déferlante…) ; −') + fv(this.red, t) + $t(' de dégâts sur les attaques venues d’une autre colonne (diagonales) ; ') + fv(this.p, t) + $t(' de chances de riposter à ') + fv(this.rp, t) + $t(' des dégâts initiaux de l’attaque.'); } },
    mana: { nom: $t('Dissimulation'), fam: 'assassin', kind: 'passive', lo: [0.2, 0.2, 0.2, 0.2], hi: [1.05, 1.05, 1.05, 1.05],
      d: function (t) { return $t('Pendant son premier tour face visible : −') + fv(this.lo, t) + $t(' d’ATK ; ensuite, +') + fv(this.hi, t) + $t(' d’ATK pour le reste de la partie.'); } },
    blackflash: { nom: 'Kokusen', fam: 'force', kind: 'passive', p: [0.66, 0.66, 0.66, 0.66],
      d: function (t) { return fv(this.p, t) + $t(' de chances que son attaque fasse le double de dégâts.'); } },
    onepunch: { nom: $t('Coup de poing'), fam: 'force', kind: 'passive', p: [0.5, 0.5, 0.5, 0.5],
      d: function (t) { return fv(this.p, t) + $t(' de chances que son attaque élimine à coup sûr la carte visée.'); } },
    inebranlable: { nom: $t('Inébranlable'), fam: 'force', kind: 'passive', p: [0.5, 0.5, 0.5, 0.5],
      d: function (t) { return fv(this.p, t) + $t(' de chances de ne subir aucun dégât quand une attaque ou une capacité le touche.'); } },
    fusionsoul: { nom: $t('Résonance des âmes'), fam: 'copie', kind: 'passive',
      d: function () { return $t('Si Soul et Maka sont tous les deux sur le terrain, ils fusionnent sur la case de Maka : leurs stats s’additionnent et la carte garde la capacité de Maka.'); } },
    longueportee: { nom: $t('Longue portée'), fam: 'tireur', kind: 'passive',
      d: function (t) { return $t('Attaque jusqu’à 2 colonnes d’écart') + (t === 0 ? $t(' ; −25 % de dégâts au-delà de la colonne voisine.') : t > 0 ? $t(', sans pénalité.') : $t(' (Épique : −25 % au-delà de la colonne voisine).')); } },
    paralysie: { nom: $t('Paralysie'), fam: 'electricite', kind: 'passive', hit: [0.2, 0.35, 0.45, 0.5], back: [0.4, 0.6, 0.7, 0.75],
      d: function (t) { return fv(this.hit, t) + $t(' de chances de paralyser la cible touchée ; ') + fv(this.back, t) + $t(' de paralyser une carte qui lui inflige des dégâts.'); } },
    brulure: { nom: $t('Brûlure'), fam: 'feu', kind: 'passive', dmg: [8, 12, 16, 20], tours: [2, 2, 3, 4],
      d: function (t) { return $t('La cible touchée brûle : ') + fv(this.dmg, t, nb) + $t(' PV par tour pendant ') + fv(this.tours, t, nb) + $t(' tours ; elle ne peut être ni déplacée ni remplacée.'); } },
    gel: { nom: $t('Gel'), fam: 'glace', kind: 'passive', pct: [0.15, 0.25, 0.3, 0.35],
      d: function (t) { return $t('La cible touchée est gelée : −') + fv(this.pct, t) + $t(' d’ATK jusqu’à la fin de son prochain tour.'); } },
    riposte: { nom: $t('Riposte'), fam: 'lame', kind: 'passive', r: [0.3, 0.5, 0.6, 0.7],
      d: function (t) { return $t('Si la carte survit à une attaque venue de la colonne d’en face, elle renvoie ') + fv(this.r, t) + $t(' de son ATK à l’attaquant.'); } },
    invincible: { nom: $t('Invincible'), fam: 'rempart', kind: 'passive', r: [0.2, 0.3, 0.35, 0.4],
      d: function (t) { return $t('Réduit les dégâts subis de ') + fv(this.r, t) + $t('. Ne peut pas subir de statut.'); } },
    insaisissable: { nom: $t('Insaisissable'), fam: 'vitesse', kind: 'passive', dd: [0.2, 0.3, 0.35, 0.4],
      d: function (t) { return fv(this.dd, t) + $t(' d’esquive permanente.'); } },
    aura: { nom: $t('Aura apaisante'), fam: 'soigneur', kind: 'passive', h: [5, 10, 15, 20],
      d: function (t) { return $t('Au début de votre tour, +') + fv(this.h, t, nb) + $t(' PV à ses alliées visibles voisines.'); } },
    strategie: { nom: $t('Stratège'), fam: 'stratege', kind: 'passive',
      d: function (t) {
        var base = $t('Voit toutes les cartes cachées adverses et votre prochaine pioche.');
        var plus = $t('la main et la prochaine pioche adverses, et +10 % d’ATK pour vos alliées.');
        return (t === 0 ? base : t > 0 ? $r(base).slice(0, -1) + ', ' + plus : base + $t(' À partir de Légendaire : aussi ') + plus) + $t(' Les effets s’arrêtent quand la carte quitte le terrain.');
      } },
    morsure: { nom: $t('Morsure'), fam: 'poison', kind: 'passive', dr: [0.2, 0.25, 0.3, 0.35], para: [0.05, 0.1, 0.12, 0.15],
      d: function (t) { return $t('Draine ') + fv(this.dr, t) + $t(' de l’ATK de la cible touchée pour la partie ; ') + fv(this.para, t) + $t(' de chances de la paralyser.'); } },
    familier: { nom: $t('Familier gardien'), fam: 'invocateur', kind: 'passive', abs: [0.5, 1, 1, 1],
      d: function (t) { return $t('La première attaque reçue dans la partie est absorbée à ') + fv(this.abs, t) + '.'; } },
    regen: { nom: $t('Régénération'), fam: 'regeneration', kind: 'passive', h: [0.06, 0.1, 0.12, 0.14],
      d: function (t) { return $t('Au début de votre tour, +') + fv(this.h, t) + $t(' de ses PV max.') + (t === 0 ? '' : (t > 0 ? '' : $t(' À partir de Légendaire :')) + $t(' Une fois par partie, un coup fatal la laisse à 1 PV.')); } },
    embuscade: { nom: $t('Embuscade'), fam: 'assassin', kind: 'passive', b: [0.3, 0.5, 0.6, 0.7],
      d: function (t) { return $t('Sa première attaque après son entrée face visible (révélation, pose) inflige +') + fv(this.b, t) + '.'; } },
    barriere: { nom: $t('Barrière psychique'), fam: 'psychique', kind: 'passive', r: [0.35, 0.5, 0.55, 0.6],
      d: function (t) { return '−' + fv(this.r, t) + $t(' de dégâts subis sur les capacités.') + (t === 0 ? '' : (t > 0 ? '' : $t(' À partir de Légendaire :')) + $t(' Elle et ses alliées subissent −10 % sur les attaques normales.')); } },
    explosif: { nom: $t('Explosif'), fam: 'explosifs', kind: 'passive', s: [0.25, 0.4, 0.45, 0.5],
      d: function (t) { return $t('Ses attaques touchent aussi les ennemies visibles voisines de la cible pour ') + fv(this.s, t) + $t(' de l’ATK.'); } },
    metamorphose: { nom: $t('Métamorphose'), fam: 'copie', kind: 'passive',
      d: function (t) {
        var e = $t('À son entrée face visible, compte comme de la même série qu’une alliée voisine pour le bonus d’animé.');
        var l = $t('Compte comme de la même série que toutes ses alliées pour le bonus d’animé.');
        return t === 0 ? e : t > 0 ? l : e + $t(' À partir de Légendaire : ') + $r(l).charAt(0).toLowerCase() + $r(l).slice(1);
      } },
    defaerienne: { nom: $t('Défense aérienne'), fam: 'vol', kind: 'passive', dd: [0, 0.1, 0.15, 0.2],
      d: function (t) { return $t('Ne peut être attaquée que depuis la colonne d’en face (Longue portée et capacités l’atteignent normalement).') + (t === 0 ? '' : ' +' + fv(this.dd.slice(t < 0 ? 1 : 0), t < 0 ? -1 : t) + $t(' d’esquive') + (t < 0 ? $t(' à partir de Légendaire') : '') + '.'); } },
    drain: { nom: $t('Vol de vie'), fam: 'vampire', kind: 'passive', r: [0.2, 0.3, 0.4, 0.5],
      d: function (t) { return $t('Se soigne de ') + fv(this.r, t) + $t(' des dégâts qu’elle inflige (attaques et capacités).'); } },

    /* ---------- actives (une utilisation coûte un coup) ---------- */
    tirprecision: { nom: $t('Tir de précision'), fam: 'tireur', kind: 'active', cible: 'ennemi', portee: 'libre', m: [0.7, 1, 1.2, 1.3], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.m, t) + $t(' de l’ATK sur n’importe quelle carte ennemie visible ; ignore esquive, réductions de dégâts, renfort, familier et provocation.'); } },
    decharge: { nom: $t('Décharge en chaîne'), fam: 'electricite', kind: 'active', cible: 'ennemi', portee: 'attaque', m: [0.5, 0.7, 0.85, 1], s: [0.25, 0.4, 0.5, 0.55], n: [1, 2, 2, 2], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.m, t) + $t(' de l’ATK sur la cible puis ') + fv(this.s, t) + $t(' sur ') + fv(this.n, t, nb) + $t(' ennemie(s) visible(s) voisine(s). ') + (t === 0 ? $t('10 % de paralyser la cible.') : t > 0 ? $t('La cible est paralysée ; 10 % de paralyser les voisines.') : $t('Épique : 10 % de paralyser la cible ; à partir de Légendaire, la cible est paralysée.')); } },
    murflammes: { nom: $t('Mur de flammes'), fam: 'feu', kind: 'active', cible: 'case', dmg: [15, 20, 25, 30], tours: [4, 6, 6, 6], imm: [0, 0.5, 0.7, 0.8], uses: [1, 1, 2, 2],
      d: function (t) { return $t('Enflamme une case adverse : ') + fv(this.dmg, t, nb) + $t(' dégâts à la fin de chaque tour pendant ') + fv(this.tours, t, nb) + $t(' tours') + (t === 0 ? '.' : t > 0 ? $t(', et ') + fv(this.imm, t) + $t(' de l’ATK immédiats sur la carte de la case.') : $t(' ; à partir de Légendaire, ') + fv(this.imm.slice(1), -1) + $t(' de l’ATK immédiats.')); } },
    prison: { nom: $t('Entrave'), fam: 'glace', kind: 'active', cible: 'ennemi-cache', portee: 'attaque', tours: [2, 2, 3, 3], uses: [1, 2, 2, 2],
      d: function (t) {
        var n = t < 0 ? $t('2 à 3') : fv(this.tours, t, nb), e = $t('Une ennemie à portée ne peut pas attaquer pendant ses ') + n + $t(' prochains tours ; cachée, elle ne peut pas être retournée.');
        var l = $t('Une ennemie à portée ne peut ni attaquer, ni utiliser de capacité, ni se déplacer pendant ses ') + n + $t(' prochains tours ; cachée, elle ne peut pas être retournée.');
        return t === 0 ? e : t > 0 ? l : e + $t(' À partir de Légendaire : ni capacité ni déplacement non plus.');
      } },
    incisif: { nom: $t('Incisif'), fam: 'lame', kind: 'active', cible: 'ennemi', portee: 'attaque', m: [0.9, 0.95, 1, 1], b: [0.1, 0.2, 0.25, 0.3], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.m, t) + $t(' de l’ATK sur une ennemie à portée en ignorant les réductions de dégâts ; +') + fv(this.b, t) + $t(' d’ATK pour le reste de la partie.'); } },
    durcuire: { nom: $t('Dur à cuire'), fam: 'rempart', kind: 'active', cible: 'soi', r: [0.6, 0.8, 0.85, 0.9], uses: [1, 2, 2, 2],
      d: function (t) { return $t('Encaisse la prochaine attaque adverse, quelle que soit la carte visée, avec ') + fv(this.r, t) + $t(' de dégâts en moins (jusqu’à votre prochain tour).'); } },
    combo: { nom: 'Combo', fam: 'vitesse', kind: 'active', cible: 'ennemi', m: [0.5, 0.8, 0.9, 1], uses: [1, 2, 2, 2],
      d: function (t) { return $t('Remplace son attaque du tour : deux attaques d’affilée pour un seul coup, la première à 100 % de son ATK, la seconde à ') + fv(this.m, t) + $t('. Si la première met la cible K.O., la seconde frappe l’ennemie à portée la plus affaiblie.'); } },
    ordre: { nom: $t('Ordre tactique'), fam: 'stratege', kind: 'active', cible: 'allie-puis-ennemi', m: [0.5, 1, 1, 1.2], uses: [1, 2, 2, 2],
      d: function (t) { return $t('Une alliée visible qui a déjà attaqué ce tour attaque de nouveau, à ') + fv(this.m, t) + $t(' de son ATK.'); } },
    venin: { nom: $t('Venin'), fam: 'poison', kind: 'active', cible: 'ennemi', portee: 'libre', m: [0.2, 0.35, 0.45, 0.5], uses: [1, 1, 1, 2],
      d: function (t) { return $t('Vise n’importe quelle ennemie visible : ') + fv(this.m, t) + $t(' de l’ATK, puis elle est empoisonnée (') + (t === 0 ? $t('4 → 8 → 16 %') : t > 0 ? $t('6 → 18 → 54 %') : $t('Épique 4 → 8 → 16 %, sinon 6 → 18 → 54 %')) + $t(' de ses PV max par tour) et ne peut pas être soignée.'); } },
    clonage: { nom: $t('Renfort'), fam: 'invocateur', kind: 'active', cible: 'soi', r: [0.5, 1, 1, 1], uses: [1, 1, 1, 2],
      d: function (t) { return $t('Place devant elle un renfort à ') + fv(this.r, t) + $t(' de son ATK et de ses PV : il encaisse 50 % des coups reçus et attaque avec elle. Détruit seul, il compte comme une carte morte ; il disparaît avec elle sans compter.'); } },
    soigneurregen: { nom: $t('Restauration'), fam: 'regeneration', kind: 'active', cible: 'allie', h: [0.35, 0.7, 0.8, 0.9], uses: [2, 2, 2, 3],
      d: function (t) { return $t('Rend ') + fv(this.h, t) + $t(' de ses PV max à une alliée visible ou à elle-même') + (t === 0 ? '.' : t > 0 ? $t(' et retire tous ses statuts.') : $t(' ; à partir de Légendaire, retire aussi tous les statuts.')); } },
    execution: { nom: $t('Coup mortel'), fam: 'assassin', kind: 'active', cible: 'ennemi', portee: 'attaque', m: [0.8, 0.9, 1, 1.1], pc: [0.35, 0.45, 0.5, 0.55], uses: [1, 2, 2, 2],
      d: function (t) { return $t('Frappe un point vital d’une ennemie à portée : ') + fv(this.m, t) + $t(' de l’ATK, ou ') + fv(this.pc, t) + $t(' des PV max de la cible si c’est plus ; ignore réductions de dégâts, renfort et familier.'); } },
    projection: { nom: $t('Projection'), fam: 'psychique', kind: 'active', cible: 'ennemi', portee: 'attaque', m: [0.7, 0.9, 1, 1.1], uses: [1, 2, 2, 2],
      d: function (t) { return $t('Inflige ') + fv(this.m, t) + $t(' de l’ATK et renvoie la carte au fond de la pioche adverse (elle ne compte pas comme morte).'); } },
    bigboom: { nom: $t('Déflagration'), fam: 'explosifs', kind: 'active', cible: 'ennemi', portee: 'attaque', r1: [1.1, 1.2, 1.3, 1.4], r2: [0.65, 0.75, 0.8, 0.85], r3: [0.25, 0.33, 0.4, 0.45], self: [0.3, 0.22, 0.2, 0.16], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.r1, t) + $t(' de l’ATK sur la cible et ') + fv(this.r2, t) + $t(' sur ses voisines visibles ; retourne les voisines cachées en leur infligeant ') + fv(this.r3, t) + $t(' ; contrecoup : perd ') + fv(this.self, t) + $t(' de ses PV max.'); } },
    attaqueaerienne: { nom: $t('Attaque aérienne'), fam: 'vol', kind: 'active', cible: 'ennemi', portee: 2, m: [1, 1.2, 1.3, 1.4], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.m, t) + $t(' de l’ATK sur une ennemie visible jusqu’à 2 colonnes d’écart.'); } },
    soinzone: { nom: $t('Soin de groupe'), fam: 'soigneur', kind: 'active', cible: 'auto', h: [0.12, 0.18, 0.24, 0.3], uses: [1, 2, 2, 2],
      d: function (t) { return $t('Toutes vos cartes visibles récupèrent ') + fv(this.h, t) + $t(' de leurs PV max.'); } },
    frappe: { nom: $t('Frappe lourde'), fam: 'force', kind: 'active', cible: 'ennemi', portee: 'attaque', m: [0.6, 0.9, 1.05, 1.15], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.m, t) + $t(' de l’ATK sur une ennemie à portée ; ne compte pas comme son attaque du tour.'); } },
    garde: { nom: $t('Garde'), fam: 'rempart', kind: 'active', cible: 'soi', r: [0.3, 0.6, 0.7, 0.8], uses: [1, 2, 2, 2],
      d: function (t) { return $t('Réduit de ') + fv(this.r, t) + $t(' les dégâts qu’elle subit jusqu’à votre prochain tour.'); } },
    esquive: { nom: $t('Esquive'), fam: 'vitesse', kind: 'active', cible: 'soi', dd: [0.3, 0.5, 0.6, 0.7], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.dd, t) + $t(' d’esquive jusqu’à votre prochain tour.'); } },
    analyse: { nom: $t('Analyse'), fam: 'stratege', kind: 'active', cible: 'soi', n: [1, 1, 2, 2], uses: [1, 2, 2, 2],
      d: function (t) { return $t('Pioche ') + fv(this.n, t, nb) + $t(' carte(s) sans dépenser de coup.'); } },
    eveil: { nom: $t('Éveil'), fam: 'eveil', kind: 'active', cible: 'soi', b: [0.2, 0.35, 0.5, 0.6], uses: [1, 1, 1, 1],
      d: function (t) { return '+' + fv(this.b, t) + $t(' d’ATK et de PV max pour le reste de la partie (les PV gagnés sont rendus). Perdu si la carte quitte le terrain.'); } },
    deferlante: { nom: $t('Déferlante'), fam: 'zone', kind: 'active', cible: 'auto', m: [0.5, 0.65, 0.8, 1.05], uses: [1, 1, 1, 2],
      d: function (t) { return fv(this.m, t) + $t(' de l’ATK sur chaque carte ennemie visible.'); } },
    bouclier: { nom: $t('Barrière'), fam: 'protection', kind: 'active', cible: 'allie', r: [0.4, 0.6, 0.7, 0.8], uses: [1, 2, 2, 2],
      d: function (t) { return $t('Une alliée visible (ou elle-même) subit ') + fv(this.r, t) + $t(' de dégâts en moins jusqu’à votre prochain tour.'); } },
    pression: { nom: $t('Pression'), fam: 'pression', kind: 'active', cible: 'auto', pct: [0.15, 0.25, 0.3, 0.35], uses: [1, 1, 2, 2],
      d: function (t) { return $t('Toutes les ennemies visibles sont gelées : −') + fv(this.pct, t) + $t(' d’ATK jusqu’à la fin de leur prochain tour.'); } },
    mimetisme: { nom: $t('Copie'), fam: 'copie', kind: 'active', cible: 'visible', portee: 'libre', uses: [99, 99, 99, 99],
      d: function () { return $t('Copie la capacité active d’une carte visible au choix (alliée ou adverse). Ne coûte aucun coup, sans limite d’utilisation ; la capacité copiée remplace la précédente.'); } },
    tempo: { nom: $t('Accélération'), fam: 'temps', kind: 'active', cible: 'soi', uses: [1, 1, 1, 2],
      d: function () { return $t('Ne coûte pas de coup et en rapporte un de plus ce tour.'); } },
    sceau: { nom: $t('Annulation'), fam: 'sceau', kind: 'active', cible: 'ennemi', portee: 'attaque', m: [0.4, 0.6, 0.7, 0.8], tours: [1, 1, 1, 1], uses: [1, 2, 2, 2],
      d: function (t) { var n = t < 0 ? 1 : this.tours[t]; return fv(this.m, t) + $t(' de l’ATK sur une ennemie à portée ; ') + (n > 1 ? $t('pendant ses ') + n + $t(' prochains tours') : $t('jusqu’à la fin de son prochain tour')) + $t(', elle ne peut plus utiliser de capacité active et sa passive est suspendue (les capacités uniques ne sont pas suspendues).'); } },

    /* ---------- actives hybrides : forme d'attaque × élément ---------- */
    blizzard: { nom: $t('Tempête de glace'), fam: 'glace', kind: 'active', cible: 'ennemi', portee: 'libre', m: [0.45, 0.55, 0.6, 0.7], s: [0.3, 0.35, 0.4, 0.45], g: [0.2, 0.25, 0.3, 0.35], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.m, t) + $t(' de l’ATK sur n’importe quelle ennemie visible et ') + fv(this.s, t) + $t(' sur ses voisines visibles ; toutes les cartes touchées sont gelées (−') + fv(this.g, t) + $t(' d’ATK jusqu’à la fin de leur prochain tour).'); } },
    brasier: { nom: $t('Embrasement'), fam: 'feu', kind: 'active', cible: 'ennemi', portee: 'attaque', m: [0.6, 0.75, 0.85, 0.95], bd: [0.15, 0.18, 0.2, 0.22], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.m, t) + $t(' de l’ATK sur une ennemie à portée ; elle et ses voisines visibles brûlent (') + fv(this.bd, t) + $t(' de l’ATK par tour pendant 2 tours, ni déplacement ni remplacement).'); } },
    rafale: { nom: $t('Rafale'), fam: 'tireur', kind: 'active', cible: 'auto', n: [3, 3, 4, 4], h: [0.3, 0.35, 0.35, 0.4], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.n, t, String) + $t(' tirs de ') + fv(this.h, t) + $t(' de l’ATK, chacun sur une ennemie visible au hasard (n’importe quelle colonne).'); } },
    absorption: { nom: $t('Absorption'), fam: 'vampire', kind: 'active', cible: 'ennemi', portee: 'attaque', m: [0.65, 0.8, 0.9, 1], hr: [0.6, 0.8, 0.9, 1], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.m, t) + $t(' de l’ATK sur une ennemie à portée ; elle récupère ') + fv(this.hr, t) + $t(' des dégâts infligés.'); } },
    marque: { nom: $t('Point faible'), fam: 'malediction', kind: 'active', cible: 'ennemi', portee: 'libre', m: [0.35, 0.45, 0.5, 0.55], v: [0.2, 0.3, 0.35, 0.4], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.m, t) + $t(' de l’ATK sur n’importe quelle ennemie visible ; jusqu’à la fin de votre prochain tour, elle subit +') + fv(this.v, t) + $t(' de dégâts de toutes les sources.'); } },
    contre: { nom: $t('Contre-attaque'), fam: 'lame', kind: 'active', cible: 'soi', r: [0.25, 0.35, 0.4, 0.45], rp: [0.6, 0.8, 0.9, 1], uses: [1, 2, 2, 2],
      d: function (t) { return $t('Jusqu’à votre prochain tour : subit ') + fv(this.r, t) + $t(' de dégâts en moins et répond à chaque attaque ou capacité qui la vise en renvoyant ') + fv(this.rp, t) + $t(' de son ATK à son auteur, quelle que soit sa colonne.'); } },
    eclair: { nom: $t('Frappe éclair'), fam: 'vitesse', kind: 'active', cible: 'ennemi', portee: 'libre', m: [0.7, 0.85, 0.95, 1.05], dd: [0.3, 0.4, 0.45, 0.5], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.m, t) + $t(' de l’ATK sur n’importe quelle ennemie visible, puis ') + fv(this.dd, t) + $t(' d’esquive jusqu’à votre prochain tour.'); } },
    fureur: { nom: $t('Fureur'), fam: 'force', kind: 'active', cible: 'ennemi', m: [1.5, 1.8, 1.9, 2], self: [0.22, 0.2, 0.18, 0.15], uses: [1, 2, 2, 2],
      d: function (t) { return $t('Remplace son attaque du tour : une seule attaque à ') + fv(this.m, t) + $t(' de son ATK, puis elle perd ') + fv(this.self, t) + $t(' de ses PV max.'); } },
    lumiere: { nom: $t('Frappe vitale'), fam: 'soigneur', kind: 'active', cible: 'ennemi', portee: 'attaque', m: [0.6, 0.75, 0.85, 0.95], h: [0.08, 0.1, 0.12, 0.14], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.m, t) + $t(' de l’ATK sur une ennemie à portée, puis toutes vos cartes visibles récupèrent ') + fv(this.h, t) + $t(' de leurs PV max.'); } },
    zoltraak: { nom: $t('Salve magique'), fam: 'tireur', kind: 'active', cible: 'ennemi', portee: 'libre', m: [0.6, 0.8, 0.9, 1], s: [0.25, 0.3, 0.35, 0.4], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.m, t) + $t(' de l’ATK sur n’importe quelle ennemie visible et ') + fv(this.s, t) + $t(' sur toutes les autres ennemies visibles ; rien ne l’arrête (ni esquive, ni réduction, ni renfort).'); } },
    seisme: { nom: $t('Onde de choc'), fam: 'seisme', kind: 'active', cible: 'ennemi', portee: 'attaque', m: [0.45, 0.55, 0.6, 0.65], p: [0.2, 0.3, 0.35, 0.4], uses: [1, 2, 2, 2],
      d: function (t) { return fv(this.m, t) + $t(' de l’ATK sur une ennemie à portée et autant sur ses voisines visibles ; chacune a ') + fv(this.p, t) + $t(' de chances d’être paralysée.'); } }
  };

  /* Signature d'une définition : [{ key, nom }] (vide pour Rare, Uncommon et capacités uniques). */
  var sigCache = {};
  /* Mythiques au pouvoir de manipulation : même capacité que Makima (Contrôle), leur seule capacité.
     Clé = nom normalisé ; seule l'édition Mythique est concernée. */
  var CTRL_DESC = $t('Vole une carte ennemie de rareté égale ou inférieure et la place au bas de ta pioche pour la partie. Une fois par carte, et 2 manipulations au plus par joueur et par partie, tous personnages confondus.');
  var CTRL_MYTHIC = {
    'haumea': $t('Manipulation cérébrale'),
    'sousuke aizen': $t('Kyôka Suigetsu : hypnose complète'),
    'sinbad': $t('Zepar : contrôle mental'),
    'johan liebert': $t('Emprise'),
    'light yagami': $t('Death Note : contrôle avant la mort'),
    'kiyotaka ayanokoji': $t('Manipulation en coulisses'),
    'tobi': $t('Sharingan : contrôle')
  };
  function ctrlMythic(d) {
    var nom = d && d.rarity === 'mythic' ? CTRL_MYTHIC[normName(d.name)] : null;
    return nom ? { key: 'controle', nom: nom, cible: 'ennemi', desc: CTRL_DESC, uses: 1 } : null;
  }
  function isNamed(d) { var k = canonName(d.name); return !!(NAMED_ACTIVE[k] || PASSIVES[k]); }
  function sigOf(d) {
    if (!d || tierOfDef(d) < 0) return [];
    var ck = d.name + '|' + d.series + '|' + d.rarity;
    if (sigCache[ck]) return sigCache[ck];
    var out = [], raw = isNamed(d) || ctrlMythic(d) ? null : (SIG[d.name + '|' + d.series + '|' + d.rarity] || SIG[d.name]);
    if (raw) {
      var list = Array.isArray(raw[0]) ? raw : [raw];
      list.slice(0, d.rarity === 'special' ? 2 : 1).forEach(function (x) { if (EFFECTS[x[0]]) out.push({ key: x[0], nom: $t(x[1]), ov: x[2] || null }); });
    }
    sigCache[ck] = out;
    return out;
  }
  function sigPassive(d) { var l = sigOf(d); for (var i = 0; i < l.length; i++) if (EFFECTS[l[i].key].kind === 'passive') return l[i]; return null; }
  function sigEntry(d, s) {
    var E = EFFECTS[s.key], t = Math.max(0, tierOfDef(d));
    if (s.ov) { E = Object.assign({}, E); Object.keys(s.ov).forEach(function (k) { E[k] = [s.ov[k], s.ov[k], s.ov[k], s.ov[k]]; }); }
    var o = { key: s.key, nom: s.nom, eff: E.nom, desc: E.d(t), fam: E.fam };
    if (E.kind === 'active') { o.cible = E.cible; o.portee = E.portee; o.uses = E.uses[t]; }
    return o;
  }
  /* Famille de la première capacité d'une définition (badges, couleurs). */
  function familyOfDef(d) { var l = sigOf(d); return l.length ? EFFECTS[l[0].key].fam : null; }
  /* Annulation : capacités actives bloquées, passive de signature suspendue. */
  function sealed(st, c) { return !!(c && c.sealUntil && c.sealUntil >= st.turnNo); }
  /* Famille dont la PASSIVE s'applique à cette carte (face visible, non annulée). */
  function fam(st, c) {
    if (!c || !c.faceUp || sealed(st, c)) return null;
    var p = sigPassive(def(st, c));
    return p ? EFFECTS[p.key].fam : null;
  }
  /* Famille d'une carte visible (couleur des animations). */
  function famAny(st, c) {
    if (!c || !c.faceUp) return null;
    return familyOfDef(def(st, c));
  }
  /* Nom de la technique passive d'une carte (journal). */
  function pname(st, c) { var p = sigPassive(def(st, c)); return p ? p.nom : ''; }
  /* Nom de la technique d'une carte pour un effet donné. */
  function snom(st, c, key) {
    var l = sigOf(def(st, c));
    for (var i = 0; i < l.length; i++) if (l[i].key === key) return l[i].nom;
    return EFFECTS[key] ? EFFECTS[key].nom : key;
  }
  /* Réglage hérité (l'interface le fixe toujours à 'split') : sans effet sur les capacités de signature. */
  var SETTINGS = { famMode: 'split' };

  /* Tour de jeu du prochain tour d'un joueur (les statuts « jusqu'à son prochain tour »). */
  function nextTurnOf(st, owner) { return st.turnOwner === owner ? st.turnNo + 2 : st.turnNo + 1; }

  function fx(st, ev) { (st.fx || (st.fx = [])).push(ev); }
  function where(st, uid) {
    var c = st.cards[uid]; if (!c) return null;
    var s = st.players[c.owner].terrain.indexOf(uid);
    return s < 0 ? null : { owner: c.owner, slot: s };
  }

  /* ---------- statuts ---------- */
  function statusImmune(st, c) {
    if (!c || !c.faceUp) return true;               // une carte cachée ne subit aucun statut
    return fam(st, c) === 'rempart';                 // Invincible : immunité aux statuts
  }
  function applyStatus(st, uid, type, p) {
    var c = st.cards[uid];
    if (!c || statusImmune(st, c)) return false;
    var s = c.status || (c.status = {});
    var nm = def(st, c).name;
    if (type === 'para') {
      s.para = Math.max(s.para || 0, nextTurnOf(st, c.owner));
      log(st, 'status', nm + $t(' est paralysé : pas d’attaque à son prochain tour.'));
    } else if (type === 'burn') {
      var bt = p.turns || 2;
      s.burn = { dmg: Math.max(p.dmg, (s.burn && s.burn.left > 0) ? s.burn.dmg : 0), left: Math.max(bt, (s.burn && s.burn.left > 0) ? s.burn.left : 0) };
      log(st, 'status', nm + $t(' brûle (') + s.burn.dmg + $t(' PV par tour, ') + s.burn.left + $t(' tours).'));
    } else if (type === 'freeze') {
      s.freeze = { pct: Math.max(p.pct, (s.freeze && s.freeze.until >= st.turnNo) ? s.freeze.pct : 0), until: nextTurnOf(st, c.owner) };
      log(st, 'status', nm + $t(' est gelé : −') + Math.round(s.freeze.pct * 100) + $t(' % d’ATK.'));
    } else if (type === 'venom') {
      s.venom = (s.venom || []).filter(function (v) { return v.i < v.seq.length; });
      if (s.venom.length >= 2) s.venom.shift();      // cumulable deux fois
      s.venom.push({ seq: p.seq.slice(), i: 0 });
      log(st, 'status', nm + $t(' est empoisonné (') + p.seq.join(' → ') + $t(' % des PV max par tour) — soins bloqués.'));
    }
    fx(st, { t: 'status', uid: uid, s: type, at: where(st, uid) });
    return true;
  }
  function hasVenom(c) { return !!(c && c.status && c.status.venom && c.status.venom.some(function (v) { return v.i < v.seq.length; })); }
  function clearStatus(c) { if (c) c.status = {}; }
  function statusList(st, c) {
    var s = (c && c.status) || {}, out = [];
    if (s.para && s.para >= st.turnNo) out.push('para');
    if (s.burn && s.burn.left > 0) out.push('burn');
    if (s.freeze && s.freeze.until >= st.turnNo) out.push('freeze');
    if (hasVenom(c)) out.push('venom' + (s.venom.filter(function (v) { return v.i < v.seq.length; }).length > 1 ? '2' : ''));
    if (c && c.prison && c.prison.until >= st.turnNo) out.push(c.prison.full ? 'prison2' : 'prison');
    if (c && c.taunt && c.taunt.until >= st.turnNo) out.push('taunt');
    if (sealed(st, c)) out.push('seal');
    if (c && c.mark && c.mark.until >= st.turnNo) out.push('mark');
    if (c && c.counter && c.counter.until >= st.turnNo) out.push('counter');
    return out;
  }
  function paralysed(st, c) { return !!(c && c.status && c.status.para && c.status.para >= st.turnNo); }
  function imprisoned(st, c) { return !!(c && c.prison && c.prison.until >= st.turnNo); }
  function burning(c) { return !!(c && c.status && c.status.burn && c.status.burn.left > 0); }

  /* Portée d'attaque normale. */
  function attackRange(st, c) { return fam(st, c) === 'tireur' ? 2 : 1; }

  /* Stratège Légendaire visible : +10 % d'ATK pour les alliées. */
  function strategistAura(st, owner) {
    return st.players[owner].terrain.some(function (u) {
      var x = u && st.cards[u];
      return x && x.faceUp && fam(st, x) === 'stratege' && tierC(st, x) >= 1;
    });
  }
  /* Ce que le joueur voit grâce à un Stratège (pour l'interface). */
  function insight(st, pi) {
    var e = false, l = false;
    st.players[pi].terrain.forEach(function (u) {
      var x = u && st.cards[u];
      if (x && x.faceUp && fam(st, x) === 'stratege') { e = true; if (tierC(st, x) >= 1) l = true; }
    });
    return { hidden: e, myNext: e, oppHand: l, oppNext: l };
  }

  var NAMED_ACTIVE = {
    'itachi': function () {
      return [{
        key: 'amaterasu', nom: 'Amaterasu', cible: 'case',
        desc: $t('Pose des flammes sur une case : 25 dégâts à la carte présente à la fin de chaque tour. Les flammes ne peuvent pas être retirées. Une utilisation.'), uses: 1
      }];
    },
    'reze': function (rar) {
      return [{ key: 'bombdevil', nom: 'Bomb Devil', cible: 'ennemi',
        desc: $t('Explosion qui touche toutes les cartes ennemies, sans retourner les cartes cachées : ') + (rar === 'special' ? '110' : '100') + $t(' % de l’ATK sur la cible, puis de moins en moins à mesure qu’on s’en éloigne (') + (rar === 'special' ? '85 / 65 / 45 / 30' : '75 / 55 / 35 / 20') + $t(' % à 1, 2, 3, 4 cases).'), uses: 2 }];
    },
    'sukuna': function () {
      return [
        { key: 'clivage', nom: $t('Autel démoniaque'), cible: 'auto-ennemis', desc: $t('Répartit 250 dégâts (arrondi au supérieur) entre les cartes ennemies visibles adjacentes.'), uses: 2, total: 250 }
      ];
    },
    'megumi fushiguro': function () {
      return [{
        key: 'invocation', nom: $t('Jardin des ombres'), cible: 'soi',
        desc: $t('Megumi augmente ses stats de 50 % (4 fois max).'),
        uses: 4
      }];
    },
    'yoru': function () {
      return [{
        key: 'manipulation', nom: $t('Manipulation'), cible: 'auto',
        desc: $t('Deux cartes ennemies visibles adjacentes s’attaquent mutuellement.'), uses: 1
      }];
    },
    'goku': function () {
      return [{ key: 'kamehameha', nom: 'Kamehameha', cible: 'ennemi', desc: $t('Une attaque qui fait plus de dégâts lorsque Son Goku possède beaucoup de points de vie.'), uses: 2 }];
    },
    'makima': function () {
      return [{
        key: 'controle', nom: $t('Contrôle'), cible: 'ennemi',
        desc: CTRL_DESC, uses: 1
      }];
    },
    // Lelouch : le même pouvoir que Makima, sous le nom de son Geass.
    'lelouch': function () {
      return [{
        key: 'controle', nom: $t('Geass : « Obéis-moi ! »'), cible: 'ennemi',
        desc: CTRL_DESC, uses: 1
      }];
    },
    'gogeta': function () {
      return [{ key: 'verrou', nom: 'Stardust Breaker', cible: 'ennemi', desc: $t('Inflige 100 % de son ATK à une ennemie : elle et ses voisines ne peuvent pas attaquer à leur prochain tour. Gogeta Mythique subit le contrecoup (15 % de ses PV max) et ne peut pas attaquer à son tour suivant.'), uses: 2 }];
    }
  };

  /* Capacités passives : elles ne coûtent pas de coup et ne s’activent pas. */
  var PASSIVES = {
    'angel devil': function () {
      return [
        { key: 'lifesteal', nom: $t('Absorption de sang'), desc: $t('Récupère en PV 50 % des dégâts infligés.') },
        { key: 'forcevitale', nom: $t('Absorption de force vitale'), desc: $t('Quand il subit une attaque, l’attaquant perd le double des dégâts infligés en PV.') }
      ];
    },
    'reze': function () {
      return [
        { key: 'janedoe', nom: 'Jane Doe', desc: $t('À son entrée sur le terrain (révélation ou pose) : 80 dégâts à l’adversaire visible le plus proche.') }
      ];
    },
    'denji': function () {
      return [{ key: 'guerison', nom: $t('Guérison sanguinaire'), desc: $t('Quand il élimine une carte adverse, il récupère 25 % de ses PV maximum.') }];
    },
    'pochita': function () {
      return [{ key: 'assimilation', nom: $t('Assimilation'), desc: $t('Pochita reste Pochita tant que Denji n’est pas sur le terrain. Dès que Denji y entre, les deux fusionnent sur sa case : Chainsaw Man, +60 PV et +30 ATK, aptitudes de Denji conservées.') }];
    },
    'sasuke': function () {
      return [{ key: 'uchiha', nom: $t('Dernier des Uchiha'), desc: $t('+10 % de stats par carte alliée morte.') }];
    },
    'hohenheim': function () {
      return [{ key: 'vengeance', nom: $t('Vengeance'), desc: $t('+5 % de stats par carte alliée morte.') }];
    },
    'sukuna': function () {
      return [{ key: 'echange', nom: $t('Réceptacle'), desc: $t('Automatique : sous 16 % de PV après avoir survécu à un coup, échange ses pourcentages de PV avec le dernier attaquant. Deux fois au maximum.') }];
    },
    'gogeta': function () {
      return [{ key: 'ssjblue', nom: 'SSJ Blue', desc: $t('À sa révélation : +100 % des stats de base pendant trois tours.') }];
    },
    'goku': function () {
      return [{ key: 'ultra', nom: 'Ultra Instinct', desc: $t('70 % d’esquive tant que Goku reste visible.') }];
    }
  };

  function passivesFor(def) {
    if (def.rarity === 'rare' || def.rarity === 'uncommon') return [];
    var f = PASSIVES[canonName(def.name)];
    var list = f ? f() : [];
    /* Une seule capacité hors Spéciales : Ultra Instinct est la capacité de la Spéciale Goku. */
    if (def.rarity !== 'special' && (canonName(def.name) === 'goku' || canonName(def.name) === 'gogeta' || canonName(def.name) === 'sukuna')) list = [];   // Gogeta Mythique : Verrouillage seul
    sigOf(def).forEach(function (sg) { if (EFFECTS[sg.key].kind === 'passive') list = list.concat([sigEntry(def, sg)]); });
    return list;
  }

  /* Renvoie la liste des capacités ACTIVES d'une carte (0 à 2). */
  function abilitiesFor(def) {
    var rar = def.rarity;
    if (rar === 'rare' || rar === 'uncommon') return [];
    var key = canonName(def.name);
    var pass = PASSIVES[key] ? PASSIVES[key]().length : 0;
    var acts = NAMED_ACTIVE[key];
    if (acts) {
      var list = acts(rar).slice(0, rar === 'special' ? 2 : 1);
      if (rar === 'special' && list.length + pass < 2) {
        list = list.concat([genericAbility(def.profil, 'legendary')]).slice(0, 2 - pass);
      }
      return list;
    }
    var cm = ctrlMythic(def);
    if (cm) return [cm];
    /* Personnage dont la capacité unique est entièrement passive. */
    if (pass > 0) return [];
    /* Capacité de signature : ses actives (une passive seule ne donne aucune active). */
    var sg = sigOf(def);
    if (sg.length) return sg.filter(function (x) { return EFFECTS[x.key].kind === 'active'; }).map(function (x) { return sigEntry(def, x); });
    var g = genericAbility(def.profil, rar);
    if (rar === 'special') {
      return [g, {
        key: 'adrenaline', nom: $t('Poussée d’adrénaline'), cible: 'soi',
        desc: $t('Ajoute 50 % à l’ATK jusqu’à la fin du tour.'), uses: 1
      }];
    }
    return [g];
  }

  /* ------------------------------------------------------------------ */
  /* État                                                                */
  /* ------------------------------------------------------------------ */
  function newGame(opts) {
    opts = opts || {};
    var pool = opts.pool;
    var seed = (opts.seed == null ? Math.floor(Math.random() * 1e9) : opts.seed) >>> 0;
    var rng = mulberry32(seed);
    var mode = MODES[opts.mode] ? opts.mode : 'classic', cols = MODES[mode].cols;
    var st = {
      mode: mode,
      cols: cols,
      ctrlUsed: [0, 0],
      pool: pool,
      seed: seed,
      rng: rng,
      uid: 0,
      cards: {},
      players: [
        { nom: opts.nom0 || $t('Vous'), terrain: new Array(cols).fill(null), hand: [], deck: [], lost: 0 },
        { nom: opts.nom1 || $t('Adversaire'), terrain: new Array(cols).fill(null), hand: [], deck: [], lost: 0 }
      ],
      turnOwner: 0,
      turnNo: 0,
      actionsLeft: 2,
      log: [],
      over: null,
      lastDamageTurn: 1,
      flames: [],
      fires: [],
      fx: [],
      stats: { tours: 0, degats: [0, 0], eliminations: [0, 0] }
    };

    var deck0 = opts.deck0.slice();
    var deck1 = opts.deck1.slice();
    st.players[0].deck = shuffle(deck0, rng).map(function (i) { return makeCard(st, i, 0); });
    st.players[1].deck = shuffle(deck1, rng).map(function (i) { return makeCard(st, i, 1); });

    st.players.forEach(function (p) {
      for (var s = 0; s < cols; s++) p.terrain[s] = p.deck.pop() || null;
      for (var h = 0; h < 3; h++) { var c = p.deck.pop(); if (c) p.hand.push(c); }
    });

    // Mise en place : chaque joueur choisit les 2 cartes qu'il retourne (action « setup »).
    st.turnOwner = rng() < 0.5 ? 0 : 1;
    st.turnNo = 1;
    st.actionsLeft = 1;
    st.phase = 'setup';
    st.setup = [null, null];
    st.log = [];
    var nd = MODES[mode].deck;
    log(st, 'p', (mode === 'quick' ? $t('Mode Rapide — ') : '') + $t('Mise en place : deck de ') + nd + $t(' cartes, ') + cols + $t(' sur le terrain, 3 en main, ') + (nd - cols - 3) + $t(' en pioche. Chaque joueur choisit 2 cartes à retourner.'));
    return st;
  }

  function makeCard(st, defIndex, owner) {
    var def = st.pool[defIndex];
    var uid = ++st.uid;
    st.cards[uid] = {
      uid: uid, defIndex: defIndex, owner: owner, faceUp: false,
      pv: def.pv, bonus: 0, atkMul: 1, pvMul: 1,
      buffUntil: 0, shield: 0, shieldUntil: 0, dodge: 0, dodgeUntil: 0,
      attacked: false, lockedUntil: 0, usedAbil: {}, lastAttacker: null,
      mahoraga: false, mahoragaTarget: null, doubleNext: false,
      invoked: 0, flatAtk: 0, flatPv: 0, traits: [], fusion: false, ssjDone: false,
      status: {}, prison: null, taunt: null, clone: null, atkBoost: 0, ambush: false,
      guardUsed: false, undyingUsed: false, copySeries: null, awaken: 0, sealUntil: 0
    };
    return uid;
  }

  function def(st, card) { return st.pool[card.defIndex]; }
  function ownerOf(st, uid) { return st.cards[uid] ? st.cards[uid].owner : -1; }
  function slotOf(st, uid) { return st.players[st.cards[uid].owner].terrain.indexOf(uid); }

  function log(st, type, text) { st.log.push({ type: type, text: text, turn: st.turnNo }); }

  /* ------------------------------------------------------------------ */
  /* Stats effectives                                                    */
  /* ------------------------------------------------------------------ */
  /* Progression liée aux alliés morts : Sasuke +10 %/mort, Hohenheim +5 %/mort. */
  function lostMult(st, card) {
    var key = canonName(def(st, card).name);
    var rate = 0;
    if (hasTrait(st, card, 'sasuke')) rate = 0.10;
    else if (hasTrait(st, card, 'hohenheim')) rate = 0.05;
    if (!rate) return 1;
    var lost = (st.players[card.owner] && st.players[card.owner].lost) || 0;
    return 1 + rate * lost;
  }
  function hasTrait(st, card, trait) {
    if (!card) return false;
    if (canonName(def(st, card).name) === trait) return true;
    return (card.traits || []).indexOf(trait) >= 0;
  }
  function baseAtk(st, card) {
    var d = def(st, card);
    var atk = d.atk * card.atkMul * (1 + 0.5 * card.invoked) * (1 + (card.awaken || 0)) + (card.flatAtk || 0);
    if (card.manaAt != null && hasSig(st, card, 'mana')) atk *= st.turnNo >= card.manaAt ? 1 + EV(st, card, 'mana', 'hi') : 1 - EV(st, card, 'mana', 'lo');
    atk *= lostMult(st, card);
    return Math.max(0, atk);
  }
  function baseMaxPv(st, card) {
    var d = def(st, card);
    var pv = d.pv * card.pvMul * (1 + 0.5 * card.invoked) * (1 + (card.awaken || 0)) + (card.flatPv || 0);
    return Math.max(1, Math.round(pv * lostMult(st, card)));
  }
  /* Esquive effective : capacité active temporaire ou passive (Ultra Instinct). */
  function dodgeOf(st, card) {
    var d = 0;
    if (card.dodgeUntil >= st.turnNo) d = card.dodge;
    if (card.faceUp && canonName(def(st, card).name) === 'goku' && def(st, card).rarity === 'special') d = Math.max(d, 0.7);
    var f = fam(st, card);
    if (f === 'vitesse' || hasSig(st, card, 'insaisissable')) d = Math.max(d, EV(st, card, 'insaisissable', 'dd'));
    if (f === 'vol') d = Math.min(0.95, d + EV(st, card, 'defaerienne', 'dd'));
    return d;
  }
  function displayName(st, card) {
    if (card && card.fusion) return card.fusion === 'soul' ? 'Maka & Evans' : 'Chainsaw Man';
    return card ? def(st, card).name : '?';
  }
  /* Pression passive : une carte adverse visible dans ses 2 tours d'aura. */
  function auraOn(st, owner) {
    var best = 0, foe = 1 - owner;
    st.players[foe].terrain.forEach(function (u) {
      var x = u && st.cards[u];
      if (x && x.auraUntil >= st.turnNo && hasSig(st, x, 'presence')) best = Math.max(best, EV(st, x, 'presence', 'pct'));
    });
    return best;
  }
  function stats(st, card) {
    var raw = baseAtk(st, card) * (1 + (card.atkBoost || 0));
    if (card.faceUp && strategistAura(st, card.owner)) raw *= 1.1;
    var fz = card.status && card.status.freeze;
    if (fz && fz.until >= st.turnNo) raw *= (1 - fz.pct);
    if (card.faceUp) { var au = auraOn(st, card.owner); if (au) raw *= (1 - au); }
    var atk = Math.round(raw) + card.bonus;
    var maxPv = baseMaxPv(st, card) + card.bonus;
    return { atk: Math.max(0, atk), maxPv: maxPv, pv: clamp(card.pv, 0, maxPv) };
  }

  function neighborsOf(st, owner, slot) {
    var out = [];
    var row = st.players[owner].terrain;
    [-1, 1].forEach(function (d) {
      var s2 = slot + d;
      if (s2 >= 0 && s2 < colsOf(st) && row[s2]) out.push({ owner: owner, slot: s2, uid: row[s2] });
    });
    var other = st.players[1 - owner].terrain;
    [-1, 0, 1].forEach(function (d) {
      var s2 = slot + d;
      if (s2 >= 0 && s2 < colsOf(st) && other[s2]) out.push({ owner: 1 - owner, slot: s2, uid: other[s2] });
    });
    return out;
  }

  /* Même série pour le bonus d'animé, Métamorphose (Copie) comprise. */
  function seriesMatch(st, a, b) {
    var sa = normName(def(st, a).series), sb = normName(def(st, b).series);
    if (sa === sb) return true;
    var fa = fam(st, a), fb = fam(st, b);
    if (fa === 'copie') { if (tierC(st, a) >= 1) return true; if (a.copySeries && a.copySeries === sb) return true; }
    if (fb === 'copie') { if (tierC(st, b) >= 1) return true; if (b.copySeries && b.copySeries === sa) return true; }
    return false;
  }

  /* Recalcule les bonus d'adjacence, en ajustant les PV courants. */
  function refreshBonuses(st, silent) {
    var changed = false;
    [0, 1].forEach(function (pi) {
      st.players[pi].terrain.forEach(function (uid, slot) {
        if (!uid) return;
        var card = st.cards[uid];
        var d = def(st, card);
        var count = 0;
        neighborsOf(st, pi, slot).forEach(function (n) {
          var nc = st.cards[n.uid];
          if (!nc.faceUp || !card.faceUp) return;
          if (n.owner !== pi) return; // PROPOSITION : voisins alliés uniquement
          if (seriesMatch(st, card, nc)) count++;
        });
        var newBonus = Math.min(2, count) * 10;
        if (newBonus !== card.bonus) {
          var delta = newBonus - card.bonus;
          card.bonus = newBonus;
          var maxPv = baseMaxPv(st, card) + newBonus;
          if (delta > 0) card.pv = Math.min(maxPv, card.pv + delta);
          else card.pv = Math.min(card.pv, maxPv);
          changed = true;
          if (!silent && newBonus > 0) {
            log(st, 'bonus', d.name + $t(' : bonus d’animé +') + newBonus + $t(' ATK/PV (') + def(st, card).series + ').');
          }
        }
      });
    });
    return changed;
  }

  /* ------------------------------------------------------------------ */
  /* Vérifications                                                       */
  /* ------------------------------------------------------------------ */
  function totalCards(st, pi) {
    var p = st.players[pi];
    var t = p.deck.length + p.hand.length;
    p.terrain.forEach(function (u) { if (u) t++; });
    return t;
  }

  function checkEnd(st) {
    if (st.over) return true;
    var d0 = totalCards(st, 0) === 0;
    var d1 = totalCards(st, 1) === 0;
    if (d0 && d1) { st.over = { winner: -1, reason: $t('Les deux joueurs n’ont plus de cartes : partie nulle.') }; }
    else if (d0) { st.over = { winner: 1, reason: st.players[0].nom + $t(' n’a plus aucune carte (terrain, main et pioche vides).') }; }
    else if (d1) { st.over = { winner: 0, reason: st.players[1].nom + $t(' n’a plus aucune carte (terrain, main et pioche vides).') }; }
    if (st.over) log(st, 'end', st.over.reason);
    return !!st.over;
  }

  function removeCard(st, uid) {
    var card = st.cards[uid];
    if (!card) return;
    var p = st.players[card.owner];
    var s = p.terrain.indexOf(uid);
    if (s >= 0) p.terrain[s] = null;
    delete st.cards[uid];
  }

  /* Barrière psychique Légendaire visible : −10 % sur les attaques normales pour elle et ses alliées. */
  function psychicAura(st, card) {
    return st.players[card.owner].terrain.some(function (u) {
      var x = u && st.cards[u];
      return x && x.faceUp && fam(st, x) === 'psychique' && tierC(st, x) >= 1;
    });
  }

  /* Le clone encaisse sa part ; tué seul, il compte comme une carte morte. */
  function hitClone(st, ownerUid, amount) {
    var c = st.cards[ownerUid];
    if (!c || !c.clone) return;
    c.clone.pv -= amount;
    fx(st, { t: 'clonehit', uid: ownerUid, n: amount, at: where(st, ownerUid) });
    if (c.clone.pv <= 0) {
      c.clone = null;
      st.players[c.owner].lost++;
      st.stats.eliminations[1 - c.owner]++;
      log(st, 'ko', $t('Le clone de ') + def(st, c).name + $t(' est détruit (compte comme une carte morte).'));
      fx(st, { t: 'cloneko', uid: ownerUid, at: where(st, ownerUid) });
    } else {
      log(st, 'dmg', $t('Le clone de ') + def(st, c).name + $t(' encaisse ') + amount + $t(' dégâts.'));
    }
  }

  /* Passives déclenchées quand la carte source touche sa cible (coups principaux). */
  function onHitPassives(st, srcUid, tgtUid) {
    var src = st.cards[srcUid], t = st.cards[tgtUid];
    if (!src || !t) return;
    var f = fam(st, src);
    if (f === 'electricite') { if (st.rng() < EV(st, src, 'paralysie', 'hit')) applyStatus(st, tgtUid, 'para'); }
    else if (f === 'feu') applyStatus(st, tgtUid, 'burn', { dmg: EV(st, src, 'brulure', 'dmg'), turns: EFFECTS.brulure.tours[tierC(st, src)] });
    else if (f === 'glace') applyStatus(st, tgtUid, 'freeze', { pct: EV(st, src, 'gel', 'pct') });
    else if (f === 'poison') {
      var x = Math.round(stats(st, t).atk * EV(st, src, 'morsure', 'dr'));
      if (x > 0 && t.faceUp) {
        t.flatAtk = (t.flatAtk || 0) - x; src.flatAtk = (src.flatAtk || 0) + x;
        log(st, 'abil', def(st, src).name + ' — ' + pname(st, src) + $t(' : draine ') + x + $t(' ATK à ') + def(st, t).name + '.');
        fx(st, { t: 'drain', from: where(st, tgtUid), to: where(st, srcUid), n: x });
      }
      if (st.rng() < EV(st, src, 'morsure', 'para')) applyStatus(st, tgtUid, 'para');
    }
  }

  /* Dégâts. Renvoie le montant appliqué.
     opts.kind : 'attack' (attaque normale), 'ability' (capacité), 'effect' (statut, flammes…).
     opts.pierce : ignore tout (Tir de précision, flammes) ; opts.noReduce : ignore les réductions (Incisif). */
  /* Susanoo (passive de Madara) : une carte visible qui protège tout son camp. */
  function susanooOf(st, owner) {
    var out = null;
    st.players[owner].terrain.forEach(function (u) { if (!out && u && hasSig(st, st.cards[u], 'susanoo')) out = u; });
    return out;
  }
  function damage(st, targetUid, amount, sourceUid, opts) {
    opts = opts || {};
    var card = st.cards[targetUid];
    if (!card) return 0;
    if (!where(st, targetUid)) return 0;   // une carte revenue en main ou dans la pioche ne subit plus rien
    var kind = opts.kind || (sourceUid ? 'ability' : 'effect');
    var d = def(st, card);
    var src = sourceUid ? st.cards[sourceUid] : null;
    var dmg = Math.max(0, Math.round(amount));
    var at = where(st, targetUid);
    /* Point faible : dégâts accrus de toutes les sources. */
    if (card.mark && card.mark.until >= st.turnNo && dmg > 0) dmg = Math.round(dmg * (1 + card.mark.pct));
    if (!opts.pierce) {
      var tf = fam(st, card);
      if (!opts.noReduce) {
        if (card.shieldUntil >= st.turnNo) dmg = Math.round(dmg * (1 - card.shield));
        if (card.counter && card.counter.until >= st.turnNo) dmg = Math.round(dmg * (1 - card.counter.r));
        if (tf === 'rempart') dmg = Math.round(dmg * (1 - EV(st, card, 'invincible', 'r')));
        if (opts.taunt) dmg = Math.round(dmg * (1 - opts.taunt));
        if (hasSig(st, card, 'marzban') && kind === 'attack' && src && slotOf(st, sourceUid) !== slotOf(st, targetUid)) dmg = Math.round(dmg * (1 - EV(st, card, 'marzban', 'red')));
        var suso = susanooOf(st, card.owner);
        if (suso && dmg > 0) dmg = Math.round(dmg * (1 - EV(st, st.cards[suso], 'susanoo', 'r')));
        if (kind === 'ability' && tf === 'psychique') dmg = Math.round(dmg * (1 - EV(st, card, 'barriere', 'r')));
        if (kind === 'attack' && psychicAura(st, card)) dmg = Math.round(dmg * 0.9);
      }
      if (kind === 'attack' && tf === 'invocateur' && !card.guardUsed && dmg > 0) {
        card.guardUsed = true;
        var absorbed = Math.round(dmg * EV(st, card, 'familier', 'abs'));
        dmg -= absorbed;
        log(st, 'abil', d.name + ' — ' + pname(st, card) + $t(' : absorbe ') + absorbed + $t(' dégâts.'));
        fx(st, { t: 'guard', uid: targetUid, at: at, nom: pname(st, card) });
      }
      if ((kind === 'attack' || kind === 'ability') && card.clone && card.clone.pv > 0 && dmg > 0) {
        var part = Math.ceil(dmg * 0.5);
        dmg -= part;
        hitClone(st, targetUid, part);
      }
    }
    if (dmg > 0 && !opts.sure && src && (kind === 'attack' || kind === 'ability') && src.owner !== card.owner && hasSig(st, card, 'inebranlable') && st.rng() < EV(st, card, 'inebranlable', 'p')) {
      log(st, 'abil', d.name + ' — ' + snom(st, card, 'inebranlable') + $t(' : aucun dégât.'));
      dmg = 0;
    }
    if (dmg > 0 && kind === 'ability' && (opts.group || !opts.primary) && hasSig(st, card, 'marzban')) {
      log(st, 'abil', d.name + ' — ' + snom(st, card, 'marzban') + $t(' : ne subit pas les dégâts de groupe.'));
      dmg = 0;
    }
    if (dmg <= 0) { fx(st, { t: 'hit', uid: targetUid, n: 0, at: at, kind: kind }); return 0; }
    if (!opts.sure && card.pv - dmg <= 0 && fam(st, card) === 'regeneration' && tierC(st, card) >= 1 && !card.undyingUsed && card.pv > 1) {
      card.undyingUsed = true;
      dmg = card.pv - 1;
      log(st, 'abil', d.name + ' — ' + pname(st, card) + $t(' : survit à 1 PV.'));
      fx(st, { t: 'undying', uid: targetUid, at: at, nom: pname(st, card) });
    }
    var s = stats(st, card);
    card.pv -= dmg;
    st.stats.degats[card.owner] += dmg;
    st.lastDamageTurn = st.turnNo;
    fx(st, { t: 'hit', uid: targetUid, n: dmg, at: at, kind: kind, fam: src ? (famAny(st, src) || '') : '' });
    /* Garde impériale (Daryun) : chance de riposter à 110 % des dégâts initiaux de l'attaque. */
    if (src && kind === 'attack' && src.owner !== card.owner && card.pv > 0 && hasSig(st, card, 'marzban') && st.cards[sourceUid] && where(st, sourceUid) && st.rng() < EV(st, card, 'marzban', 'p')) {
      var mzr = Math.round(amount * EV(st, card, 'marzban', 'rp'));
      log(st, 'abil', d.name + ' — ' + snom(st, card, 'marzban') + $t(' : riposte ') + mzr + $t(' dégâts sur ') + def(st, src).name + '.');
      damage(st, sourceUid, mzr, targetUid, { kind: 'effect' });
    }
    /* Absorption de force vitale (Angel Devil Spéciale) : l'attaquant perd le double des dégâts infligés. */
    if (src && (kind === 'attack' || kind === 'ability') && src.owner !== card.owner && card.faceUp && !sealed(st, card) &&
        d.rarity === 'special' && canonName(d.name) === 'angel devil' && st.cards[sourceUid] && where(st, sourceUid)) {
      var fvd = dmg * 2;
      log(st, 'abil', $t('Angel Devil — Absorption de force vitale : ') + def(st, src).name + $t(' perd ') + fvd + $t(' PV.'));
      damage(st, sourceUid, fvd, null, { kind: 'effect', pierce: true, noReduce: true });
    }
    if (src) {
      if (canonName(def(st, src).name) === 'angel devil') {
        var soinAngel = Math.round(dmg * 0.5);
        var sm = stats(st, src);
        src.pv = Math.min(sm.maxPv, src.pv + soinAngel);
        log(st, 'soin', $t('Angel Devil — Absorption de sang : +') + soinAngel + $t(' PV (50 % des dégâts infligés).'));
        fx(st, { t: 'heal', uid: sourceUid, n: soinAngel, at: where(st, sourceUid) });
      }
      /* Vol de vie (passive de signature) : soin d'une part des dégâts infligés. */
      if (kind !== 'effect' && st.cards[sourceUid] && src.owner !== card.owner && fam(st, src) === 'vampire') {
        var hv = heal(st, sourceUid, Math.round(dmg * EV(st, src, 'drain', 'r')));
        if (hv > 0) log(st, 'soin', def(st, src).name + ' — ' + pname(st, src) + $t(' : +') + hv + $t(' PV.'));
      }
    }
    if (card.pv > 0) {
      if (src && opts.primary) onHitPassives(st, sourceUid, targetUid);
      /* Électricité (passive de la cible) : paralyse la carte qui lui inflige des dégâts. */
      if (src && kind !== 'effect' && fam(st, card) === 'electricite' && src.faceUp && st.cards[sourceUid] && src.owner !== card.owner) {
        if (st.rng() < EV(st, card, 'paralysie', 'back')) applyStatus(st, sourceUid, 'para');
      }
      /* Contre-attaque (posture) : répond aux coups directs d'une carte ennemie, d'où qu'ils viennent. */
      if (src && opts.primary && (kind === 'attack' || kind === 'ability') && card.counter && card.counter.until >= st.turnNo &&
          card.faceUp && st.cards[sourceUid] && where(st, sourceUid) && src.owner !== card.owner) {
        var crp = Math.round(stats(st, card).atk * card.counter.rp);
        log(st, 'abil', d.name + ' — ' + snom(st, card, 'contre') + $t(' : renvoie ') + crp + $t(' dégâts à ') + def(st, src).name + '.');
        fx(st, { t: 'strike', from: at, to: where(st, sourceUid), fam: 'lame', riposte: true });
        damage(st, sourceUid, crp, targetUid, { kind: 'ability' });
      }
    }
    if (card.pv <= 0) {
      log(st, 'ko', d.name + $t(' est éliminé (') + (d.series) + ').');
      fx(st, { t: 'ko', uid: targetUid, at: at, clone: !!card.clone });
      if (card.clone) log(st, 'ko', $t('Son clone disparaît avec lui (ne compte pas comme mort).'));
      st.players[card.owner].lost++;
      st.stats.eliminations[1 - card.owner]++;
      /* Guérison sanguinaire : Denji récupère 25 % de ses PV max après une élimination. */
      if (sourceUid && st.cards[sourceUid] && hasTrait(st, st.cards[sourceUid], 'denji')) {
        var killer = st.cards[sourceUid];
        var ks = stats(st, killer);
        var h = heal(st, sourceUid, Math.round(ks.maxPv * 0.25));
        if (h > 0) log(st, 'soin', $t('Guérison sanguinaire : ') + displayName(st, killer) + $t(' récupère ') + h + $t(' PV.'));
      }
      // Mahoraga : mémorise son dernier attaquant.
      [0, 1].forEach(function (pi) {
        st.players[pi].terrain.forEach(function (u) {
          if (!u) return;
          var mc = st.cards[u];
          if (mc.lastAttacker === targetUid) mc.mahoragaTarget = null;
        });
      });
      removeCard(st, targetUid);
      refreshBonuses(st, false);
      checkEnd(st);
    } else {
      log(st, 'dmg', d.name + $t(' subit ') + dmg + $t(' dégâts (') + Math.max(0, card.pv) + '/' + s.maxPv + $t(' PV).'));
    }
    return dmg;
  }

  function heal(st, uid, amount) {
    var card = st.cards[uid];
    if (!card) return 0;
    if (hasVenom(card)) { log(st, 'status', def(st, card).name + $t(' est empoisonné : le soin est bloqué.')); return 0; }
    var s = stats(st, card);
    var before = card.pv;
    card.pv = Math.min(s.maxPv, card.pv + Math.round(amount));
    if (card.pv > before) fx(st, { t: 'heal', uid: uid, n: card.pv - before, at: where(st, uid) });
    return card.pv - before;
  }

  /* ------------------------------------------------------------------ */
  /* Actions                                                             */
  /* ------------------------------------------------------------------ */
  function fail(msg) { return { ok: false, error: msg }; }
  function ok(msg) { return { ok: true, message: msg }; }

  function spend(st) {
    st.actionsLeft--;
    if (st.actionsLeft <= 0) st.actionsLeft = 0;
  }

  function reveal(st, uid) {
    if (st.over) return fail($t('La partie est terminée.'));
    var card = st.cards[uid];
    if (!card) return fail($t('Carte introuvable.'));
    if (card.owner !== st.turnOwner) return fail($t('Cette carte ne vous appartient pas.'));
    if (card.faceUp) return fail($t('Cette carte est déjà révélée.'));
    if (st.actionsLeft <= 0) return fail($t('Plus de coup disponible.'));
    if (imprisoned(st, card)) return fail($t('Entrave : cette carte ne peut pas être retournée ce tour.'));
    card.faceUp = true;
    fx(st, { t: 'reveal', uid: uid, at: where(st, uid) });
    log(st, 'reveal', def(st, card).name + $t(' est révélé.'));
    refreshBonuses(st, false);
    onReveal(st, uid);
    revealTriggers(st, uid);
    spend(st);
    checkEnd(st);
    return ok($t('Carte révélée.'));
  }

  function placeFromHand(st, handIndex, slot) {
    if (st.over) return fail($t('La partie est terminée.'));
    var p = st.players[st.turnOwner];
    if (handIndex < 0 || handIndex >= p.hand.length) return fail($t('Carte en main invalide.'));
    if (slot < 0 || slot >= colsOf(st)) return fail($t('Case invalide.'));
    if (p.terrain[slot]) return fail($t('Cette case est occupée.'));
    if (st.actionsLeft <= 0) return fail($t('Plus de coup disponible.'));
    var uid = p.hand.splice(handIndex, 1)[0];
    var card = st.cards[uid];
    card.faceUp = true;
    p.terrain[slot] = uid;
    fx(st, { t: 'place', uid: uid, at: { owner: card.owner, slot: slot } });
    log(st, 'pose', def(st, card).name + $t(' est posé face visible en colonne ') + (slot + 1) + '.');
    refreshBonuses(st, false);
    onReveal(st, uid);
    revealTriggers(st, uid);
    spend(st);
    checkEnd(st);
    return ok($t('Carte posée.'));
  }

  /* Mise en place : le joueur pi choisit les 2 cartes de son terrain à retourner.
     Les choix restent secrets jusqu'à ce que les deux joueurs aient choisi. */
  function setupReveal(st, pi, uids) {
    if (st.over) return fail($t('La partie est terminée.'));
    if (st.phase !== 'setup') return fail($t('La mise en place est terminée.'));
    if (pi !== 0 && pi !== 1) return fail($t('Joueur invalide.'));
    if (st.setup[pi]) return fail($t('Vos cartes sont déjà choisies.'));
    var row = st.players[pi].terrain, list = (uids || []).filter(function (u, k, a) { return a.indexOf(u) === k; });
    var need = Math.min(2, row.filter(Boolean).length);
    if (list.length !== need) return fail($t('Choisissez ') + need + $t(' cartes à retourner.'));
    if (list.some(function (u) { return row.indexOf(u) < 0; })) return fail($t('Choisissez des cartes de votre terrain.'));
    st.setup[pi] = list;
    log(st, 'p', st.players[pi].nom === $t('Vous') ? $t('Vous avez choisi vos cartes.') : st.players[pi].nom + $t(' a choisi ses cartes.'));
    if (st.setup[0] && st.setup[1]) finishSetup(st);
    return ok($t('Choix enregistré.'));
  }
  function finishSetup(st) {
    [0, 1].forEach(function (pi) {
      st.setup[pi].forEach(function (u) { var c = st.cards[u]; if (c) { c.faceUp = true; fx(st, { t: 'reveal', uid: u, at: where(st, u) }); } });
    });
    st.phase = 'play';
    refreshBonuses(st, true);
    var first = st.players[st.turnOwner].nom;
    log(st, 'turn', $t('Tour 1 — ') + (first === $t('Vous') ? $t('vous commencez') : first + $t(' commence')) + $t(' (tirage au sort) avec 1 seul coup.'));
    checkFusions(st);
    [0, 1].forEach(function (pi) {
      st.players[pi].terrain.forEach(function (u) { if (u && st.cards[u].faceUp) onReveal(st, u); });
    });
    revealTriggers(st);
    checkEnd(st);
  }

  /* Remplacement : une carte de la main prend la place d'une carte visible, qui part au fond de la pioche. */
  function replaceFromHand(st, handIndex, slot) {
    if (st.over) return fail($t('La partie est terminée.'));
    var p = st.players[st.turnOwner];
    if (handIndex < 0 || handIndex >= p.hand.length) return fail($t('Carte en main invalide.'));
    if (slot < 0 || slot >= colsOf(st)) return fail($t('Case invalide.'));
    var oldUid = p.terrain[slot];
    if (!oldUid) return fail($t('Case vide : posez simplement la carte.'));
    var old = st.cards[oldUid];
    if (!old.faceUp) return fail($t('Seule une carte visible peut être remplacée.'));
    if (st.actionsLeft <= 0) return fail($t('Plus de coup disponible.'));
    var why = moveBlocked(st, old);
    if (why) return fail(why);
    var from = where(st, oldUid), oldName = def(st, old).name;
    p.terrain[slot] = null;
    resetCard(st, old);
    p.deck.unshift(oldUid);
    fx(st, { t: 'project', uid: oldUid, at: from });
    var uid = p.hand.splice(handIndex, 1)[0];
    var card = st.cards[uid];
    card.faceUp = true;
    p.terrain[slot] = uid;
    fx(st, { t: 'place', uid: uid, at: { owner: card.owner, slot: slot } });
    log(st, 'pose', def(st, card).name + $t(' remplace ') + oldName + $t(' en colonne ') + (slot + 1) + $t(' ; ') + oldName + $t(' part au fond de la pioche.'));
    refreshBonuses(st, false);
    onReveal(st, uid);
    revealTriggers(st, uid);
    if (draw(st, p === st.players[0] ? 0 : 1, true)) log(st, 'draw', p.nom + $t(' pioche une carte gratuitement (main : ') + p.hand.length + ').');
    spend(st);
    checkEnd(st);
    return ok($t('Carte remplacée.'));
  }

  function attack(st, attackerUid, targetUid) {
    if (st.over) return fail($t('La partie est terminée.'));
    var a = st.cards[attackerUid], t = st.cards[targetUid];
    if (!a || !t) return fail($t('Carte introuvable.'));
    if (a.owner !== st.turnOwner) return fail($t('Cette carte ne vous appartient pas.'));
    if (!a.faceUp) return fail($t('Une carte cachée ne peut pas attaquer.'));
    if (a.attacked) return fail($t('Cette carte a déjà attaqué ce tour.'));
    if (a.lockedUntil >= st.turnNo) return fail($t('Cette carte est verrouillée pour ce tour.'));
    if (paralysed(st, a)) return fail($t('Cette carte est paralysée : elle ne peut pas attaquer ce tour.'));
    if (imprisoned(st, a)) return fail($t('Entrave : cette carte ne peut pas attaquer ce tour.'));
    if (st.actionsLeft <= 0) return fail($t('Plus de coup disponible.'));
    var why = attackBlocked(st, attackerUid, targetUid);
    if (why) return fail(why);
    a.attacked = true;
    strike(st, attackerUid, targetUid, 1);
    spend(st);
    checkEnd(st);
    return ok($t('Attaque résolue.'));
  }

  /* Raison pour laquelle a ne peut pas viser t par une attaque normale (ou null). */
  function attackBlocked(st, aUid, tUid) {
    var a = st.cards[aUid], t = st.cards[tUid];
    if (!a || !t) return $t('Carte introuvable.');
    if (t.owner === a.owner) return $t('Une carte ne peut pas attaquer un allié.');
    if (!t.faceUp) return $t('Une carte cachée ne peut pas être attaquée.');
    var dist = Math.abs(slotOf(st, aUid) - slotOf(st, tUid));
    if (dist > attackRange(st, a)) return attackRange(st, a) > 1
      ? $t('Cible hors de portée : deux colonnes d’écart au maximum.')
      : $t('Cible hors de portée : même colonne ou colonne adjacente uniquement.');
    if (dist !== 0 && fam(st, t) === 'vol' && fam(st, a) !== 'tireur') return $t('Défense aérienne : cette carte ne peut être attaquée que depuis la colonne d’en face.');
    return null;
  }

  /* Provocation active (Dur à cuire) dans le camp owner. */
  function findTaunter(st, owner) {
    var out = null;
    st.players[owner].terrain.forEach(function (u) {
      var x = u && st.cards[u];
      if (!out && x && x.faceUp && x.taunt && x.taunt.until >= st.turnNo) out = u;
    });
    return out;
  }

  /* Une frappe : attaque normale, Combo ou Ordre tactique (mul = part de l'ATK). */
  function strike(st, aUid, tUid, mul, label) {
    var a = st.cards[aUid], t = st.cards[tUid];
    var atk = stats(st, a).atk * mul;
    var aSlot = slotOf(st, aUid);
    var dist = Math.abs(aSlot - slotOf(st, tUid));
    var aname = def(st, a).name;
    if (dist === 2 && fam(st, a) === 'tireur' && tierC(st, a) === 0) atk *= 0.75;
    if (a.ambush && fam(st, a) === 'assassin') {
      var amb = EV(st, a, 'embuscade', 'b');
      atk *= 1 + amb;
      log(st, 'abil', aname + ' — ' + pname(st, a) + $t(' : frappe à +') + Math.round(amb * 100) + $t(' %.'));
      fx(st, { t: 'ambush', uid: aUid, at: where(st, aUid), nom: pname(st, a) });
    }
    a.ambush = false;
    if (a.doubleNext) { atk *= 2; a.doubleNext = false; log(st, 'abil', $t('Ailes démoniaques : dégâts doublés.')); }

    var tauntRed = 0, taunter = findTaunter(st, t.owner);
    if (taunter) {
      if (taunter !== tUid) {
        log(st, 'abil', def(st, st.cards[taunter]).name + ' — ' + snom(st, st.cards[taunter], 'durcuire') + $t(' : s’interpose à la place de ') + def(st, t).name + '.');
        fx(st, { t: 'taunt', uid: taunter, at: where(st, taunter), from: where(st, tUid) });
        tUid = taunter; t = st.cards[tUid];
      }
      tauntRed = t.taunt.red; t.taunt = null;
    }
    var tSlot = slotOf(st, tUid), tOwner = t.owner;
    fx(st, { t: 'strike', from: where(st, aUid), to: where(st, tUid), fam: famAny(st, a) || '', big: mul >= 1 });

    /* Coup de poing (Saitama) : chance d'éliminer la cible à coup sûr. */
    if (hasSig(st, a, 'onepunch') && st.rng() < EV(st, a, 'onepunch', 'p')) {
      log(st, 'attaque', aname + ' — ' + snom(st, a, 'onepunch') + $t(' : ') + def(st, t).name + $t(' est éliminée d’un seul coup.'));
      t.lastAttacker = aUid;
      damage(st, tUid, t.pv + 9999, aUid, { kind: 'attack', primary: true, pierce: true, noReduce: true, sure: true });
      return;
    }
    var dodge = dodgeOf(st, t);
    if (dodge > 0 && st.rng() < dodge) {
      log(st, 'miss', def(st, t).name + $t(' esquive l’attaque (') + Math.round(dodge * 100) + $t(' %).'));
      fx(st, { t: 'dodge', uid: tUid, at: where(st, tUid) });
      return;
    }
    if (hasSig(st, a, 'blackflash') && st.rng() < EV(st, a, 'blackflash', 'p')) {
      atk = atk * 2;
      log(st, 'abil', aname + ' — ' + snom(st, a, 'blackflash') + $t(' : dégâts doublés !'));
    }
    log(st, 'attaque', aname + (label ? ' — ' + label : '') + $t(' attaque ') + def(st, t).name + ' (' + Math.round(atk) + $t(' dégâts).'));
    t.lastAttacker = aUid;
    damage(st, tUid, atk, aUid, { kind: 'attack', primary: true, taunt: tauntRed });

    /* Explosif : les voisines visibles de la cible sont touchées aussi. */
    if (st.cards[aUid] && fam(st, a) === 'explosifs') {
      var r = EV(st, a, 'explosif', 's'), splash = Math.round(stats(st, a).atk * r);
      [tSlot - 1, tSlot + 1].forEach(function (s2) {
        var u = s2 >= 0 && s2 < colsOf(st) ? st.players[tOwner].terrain[s2] : null;
        if (u && st.cards[u] && st.cards[u].faceUp) {
          fx(st, { t: 'splash', at: { owner: tOwner, slot: s2 } });
          damage(st, u, splash, aUid, { kind: 'attack' });
        }
      });
    }
    /* Riposte (Lame) : la cible survit à une attaque venue de la colonne d'en face. */
    var tc = st.cards[tUid];
    if (tc && st.cards[aUid] && fam(st, tc) === 'lame' && tSlot === aSlot) {
      var rp = Math.round(stats(st, tc).atk * EV(st, tc, 'riposte', 'r'));
      log(st, 'abil', def(st, tc).name + ' — ' + pname(st, tc) + $t(' : renvoie ') + rp + $t(' dégâts.'));
      fx(st, { t: 'strike', from: where(st, tUid), to: where(st, aUid), fam: 'lame', riposte: true });
      damage(st, aUid, rp, tUid, { kind: 'ability' });
    }
    /* Le clone attaque avec son utilisateur. */
    var a2 = st.cards[aUid];
    if (a2 && a2.clone && a2.clone.pv > 0 && st.cards[tUid]) {
      log(st, 'abil', $t('Le clone de ') + aname + $t(' attaque aussi (') + a2.clone.atk + $t(' dégâts).'));
      fx(st, { t: 'strike', from: where(st, aUid), to: where(st, tUid), fam: 'clone' });
      damage(st, tUid, a2.clone.atk, aUid, { kind: 'attack' });
    }

    // Mahoraga : si Megumi survit à une attaque, il prépare sa riposte.
    if (false && st.cards[aUid] && canonName(def(st, st.cards[aUid]).name) === 'megumi fushiguro') {   // Mahoraga retiré (b341)
      var mg = st.cards[aUid];
      mg.mahoraga = true; mg.mahoragaTarget = tUid;
    }
    if (false && st.cards[tUid] && canonName(def(st, st.cards[tUid]).name) === 'megumi fushiguro') {
      var mg2 = st.cards[tUid];
      mg2.mahoraga = true; mg2.mahoragaTarget = aUid;
    }
    // Sukuna « Échange » : déclenchement passif sous 16 % de PV après avoir survécu.
    if (st.cards[tUid] && canonName(def(st, st.cards[tUid]).name) === 'sukuna' && def(st, st.cards[tUid]).rarity === 'special') tryEchange(st, tUid);
  }

  function tryEchange(st, uid) {
    var c = st.cards[uid];
    if (!c || !c.lastAttacker || !st.cards[c.lastAttacker]) return;
    var used = c.usedAbil.echange || 0;
    if (used >= 2) return;
    var s = stats(st, c);
    if (c.pv <= 0 || c.pv / s.maxPv >= 0.16) return;
    var a = st.cards[c.lastAttacker];
    var sa = stats(st, a);
    var pc = c.pv / s.maxPv, pa = Math.max(0, Math.min(1, a.pv / sa.maxPv));
    c.pv = Math.round(pa * s.maxPv);
    a.pv = Math.round(pc * sa.maxPv);
    c.usedAbil.echange = used + 1;
    log(st, 'abil', $t('Réceptacle : ') + def(st, c).name + $t(' et ') + def(st, a).name + $t(' inversent leurs pourcentages de PV.'));
  }

  function moveBlocked(st, c) {
    if (burning(c)) return def(st, c).name + $t(' brûle : elle ne peut être ni déplacée ni remplacée.');
    if (imprisoned(st, c) && c.prison.full) return $t('Entrave : ') + def(st, c).name + $t(' ne peut pas se déplacer ce tour.');
    return null;
  }

  function moveSwap(st, uidA, uidB) {
    if (st.over) return fail($t('La partie est terminée.'));
    var a = st.cards[uidA], b = st.cards[uidB];
    if (!a || !b) return fail($t('Carte introuvable.'));
    if (a.owner !== st.turnOwner || b.owner !== st.turnOwner) return fail($t('Seules vos cartes se déplacent.'));
    if (!a.faceUp || !b.faceUp) return fail($t('Les deux cartes doivent être visibles.'));
    if (st.actionsLeft <= 0) return fail($t('Plus de coup disponible.'));
    var mb = moveBlocked(st, a) || moveBlocked(st, b);
    if (mb) return fail(mb);
    var sa = slotOf(st, uidA), sbb = slotOf(st, uidB);
    var row = st.players[a.owner].terrain;
    row[sa] = uidB; row[sbb] = uidA;
    fx(st, { t: 'move', uid: uidA, at: { owner: a.owner, slot: sbb }, from: { owner: a.owner, slot: sa } });
    fx(st, { t: 'move', uid: uidB, at: { owner: a.owner, slot: sa }, from: { owner: a.owner, slot: sbb } });
    log(st, 'move', def(st, a).name + $t(' et ') + def(st, b).name + $t(' échangent leurs places.'));
    refreshBonuses(st, false);
    spend(st);
    return ok($t('Déplacement effectué.'));
  }

  function moveSingle(st, uid, slot) {
    if (st.over) return fail($t('La partie est terminée.'));
    var card = st.cards[uid];
    if (!card) return fail($t('Carte introuvable.'));
    if (card.owner !== st.turnOwner) return fail($t('Cette carte ne vous appartient pas.'));
    var p = st.players[card.owner];
    if (!card.faceUp) return fail($t('La carte doit être visible.'));
    if (slot < 0 || slot >= colsOf(st) || p.terrain[slot]) return fail($t('Case cible occupée.'));
    if (st.actionsLeft <= 0) return fail($t('Plus de coup disponible.'));
    var mb1 = moveBlocked(st, card);
    if (mb1) return fail(mb1);
    var s = p.terrain.indexOf(uid);
    p.terrain[s] = null; p.terrain[slot] = uid;
    fx(st, { t: 'move', uid: uid, at: { owner: card.owner, slot: slot }, from: { owner: card.owner, slot: s } });
    log(st, 'move', def(st, card).name + $t(' rejoint la colonne ') + (slot + 1) + '.');
    refreshBonuses(st, false);
    spend(st);
    return ok($t('Déplacement effectué.'));
  }

  function draw(st, playerIndex, silent) {
    var p = st.players[playerIndex == null ? st.turnOwner : playerIndex];
    if (!p.deck.length) return null;
    var uid = p.deck.pop();
    p.hand.push(uid);
    if (!silent) log(st, 'draw', p.nom + $t(' pioche une carte (main : ') + p.hand.length + ').');
    return uid;
  }

  function drawAction(st) {
    if (st.over) return fail($t('La partie est terminée.'));
    if (st.actionsLeft <= 0) return fail($t('Plus de coup disponible.'));
    if (!st.players[st.turnOwner].deck.length) return fail($t('Pioche vide.'));
    draw(st);
    spend(st);
    return ok($t('Carte piochée.'));
  }

  /* Déclenchements automatiques à la révélation / pose (Reze, etc.). */
  function revealTriggers(st, onlyUid) {
    var pi = st.turnOwner;
    [0, 1].forEach(function (owner) {
      st.players[owner].terrain.forEach(function (uid, slot) {
        if (!uid || (onlyUid && uid !== onlyUid)) return;
        var c = st.cards[uid];
        if (!c.faceUp) return;
        var d = def(st, c);
        if (canonName(d.name) !== 'reze') return;
        if (c.usedAbil.janedoe) return;
        c.usedAbil.janedoe = 1;
        // Cible : carte ennemie visible la plus proche (colonne), égalité -> la plus à gauche.
        var best = null;
        st.players[1 - owner].terrain.forEach(function (tu, ts) {
          if (!tu) return;
          var tc = st.cards[tu];
          if (!tc.faceUp) return;
          var dist = Math.abs(ts - slot);
          if (!best || dist < best.dist || (dist === best.dist && ts < best.slot)) best = { uid: tu, dist: dist, slot: ts };
        });
        if (best) {
          log(st, 'abil', $t('Jane Doe : ') + d.name + $t(' frappe ') + def(st, st.cards[best.uid]).name + $t(' pour 80 dégâts.'));
          damage(st, best.uid, 80, uid);
        }
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Capacités actives                                                   */
  /* ------------------------------------------------------------------ */
  function abilityState(st, uid, key) {
    var c = st.cards[uid];
    if (!c) return null;
    var list = cardAbilities(st, c);
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return { ab: list[i], used: c.usedAbil[key] || 0 };
    return null;
  }
  /* Capacités d'une carte en jeu : celles de sa définition + la capacité copiée (Copie). */
  function cardAbilities(st, c) {
    var list = abilitiesFor(def(st, c));
    if (c.copy && c.copy.ab) list = list.concat([c.copy.ab]);
    return list;
  }
  /* Capacité active copiable d'une carte (les capacités uniques et la manipulation ne se copient pas). */
  function copyableOf(st, src, byCard) {
    var d = def(st, src);
    if (isNamed(d) || ctrlMythic(d)) return null;
    var own = abilitiesFor(def(st, byCard)).map(function (x) { return x.key; });
    var l = cardAbilities(st, src).filter(function (x) { return x.key !== 'mimetisme' && x.key !== 'controle' && own.indexOf(x.key) < 0; });
    if (!l.length) return null;
    var x = l[0];
    if (x.fam && EFFECTS[x.key]) { var e = sigEntry(def(st, byCard), { key: x.key, nom: x.nom }); e.copied = d.name; return e; }
    var g = Object.assign({}, x); g.copied = d.name; return g;
  }

  function useCopy(st, uid, targetUid) {
    var c = st.cards[uid];
    if (!abilityState(st, uid, 'mimetisme')) return fail($t('Capacité inconnue.'));
    if (sealed(st, c)) return fail($t('Annulation : pas de capacité ce tour.'));
    if (imprisoned(st, c) && c.prison.full) return fail($t('Entrave : pas de capacité ce tour.'));
    var t = targetUid != null ? st.cards[targetUid] : null;
    if (!t || !where(st, targetUid) || !t.faceUp || targetUid === uid) return fail($t('Choisis une carte visible.'));
    var e = copyableOf(st, t, c);
    if (!e) return fail($t('Cette carte n’a pas de capacité copiable.'));
    if (c.copy && c.copy.ab) delete c.usedAbil[c.copy.ab.key];
    c.copy = { ab: e, from: def(st, t).name };
    c.usedAbil[e.key] = 0; c.copyTurn = st.turnNo;
    var nm = def(st, c).name, cn = (abilityState(st, uid, 'mimetisme') || {}).ab;
    log(st, 'abil', nm + ' — ' + (cn ? cn.nom : $t('Copie')) + $t(' : copie « ') + e.nom + $t(' » de ') + def(st, t).name + $t(' (aucun coup dépensé).'));
    fx(st, { t: 'cast', uid: uid, at: where(st, uid), nom: e.nom, fam: 'copie' });
    return ok($t('Capacité copiée.'));
  }
  function useAbility(st, uid, key, targetUid, cell, target2) {
    if (st.over) return fail($t('La partie est terminée.'));
    var c = st.cards[uid];
    if (!c) return fail($t('Carte introuvable.'));
    if (c.owner !== st.turnOwner) return fail($t('Cette carte ne vous appartient pas.'));
    if (!c.faceUp) return fail($t('La carte doit être révélée.'));
    if (key === 'mimetisme') return useCopy(st, uid, targetUid);
    if (st.actionsLeft <= 0) return fail($t('Plus de coup disponible.'));
    var info = abilityState(st, uid, key);
    if (!info) return fail($t('Capacité inconnue.'));
    var ab = info.ab;
    if (info.used >= ab.uses) return fail($t('Capacité épuisée.'));
    var blk = abilityBlocked(st, uid, key);
    if (blk) return fail(blk);
    var name = def(st, c).name;
    if (imprisoned(st, c) && c.prison.full) return fail($t('Entrave : pas de capacité ce tour.'));
    if (sealed(st, c)) return fail($t('Annulation : ') + name + $t(' ne peut pas utiliser de capacité ce tour.'));
    if (ab.fam) {
      var chk = checkFamilyTarget(st, uid, ab, targetUid, cell, target2);
      if (chk) return fail(chk);
      var r = useFamilyAbility(st, uid, ab, targetUid, cell, target2);
      if (r) return fail(r);
      c = st.cards[uid];
      if (c) c.usedAbil[key] = info.used + 1;
      refreshBonuses(st, true);
      spend(st);
      checkEnd(st);
      return ok(ab.nom + $t(' utilisée.'));
    }

    if (ab.cible === 'ennemi' && !targetUid) return fail($t('Choisissez une cible.'));
    if (ab.cible === 'allie' && !targetUid) return fail($t('Choisissez un allié.'));
    if (ab.cible === 'case' && !cell) return fail($t('Choisissez une case.'));
    if (targetUid) {
      var t = st.cards[targetUid];
      if (!t) return fail($t('Cible introuvable.'));
      if (ab.cible === 'ennemi' && t.owner === c.owner) return fail($t('La cible doit être ennemie.'));
      if (ab.cible === 'allie' && t.owner !== c.owner) return fail($t('La cible doit être alliée.'));
      if (ab.cible === 'ennemi' && !t.faceUp) return fail($t('La cible doit être visible.'));
    }

    fx(st, { t: 'cast', uid: uid, at: where(st, uid), nom: ab.nom });
    switch (key) {
      case 'frappe': {
        var dmg = Math.round(stats(st, c).atk * (ab.mult || 0.8));
        log(st, 'abil', name + ' — ' + ab.nom + $t(' : ') + dmg + $t(' dégâts.'));
        damage(st, targetUid, dmg, uid);
        break;
      }
      case 'garde': {
        c.shield = ab.reduction; c.shieldUntil = st.turnNo + 1;
        log(st, 'abil', name + $t(' — Garde : dégâts subis réduits de ') + Math.round(ab.reduction * 100) + $t(' %.'));
        break;
      }
      case 'soin': {
        var h = heal(st, targetUid, ab.soin);
        log(st, 'abil', name + $t(' — Second souffle : +') + h + $t(' PV à ') + def(st, st.cards[targetUid]).name + '.');
        break;
      }
      case 'esquive': {
        c.dodge = ab.esquive; c.dodgeUntil = st.turnNo + 1;
        log(st, 'abil', name + $t(' — Esquive : ') + Math.round(ab.esquive * 100) + $t(' % jusqu’à votre prochain tour.'));
        break;
      }
      case 'analyse': {
        draw(st); log(st, 'abil', name + $t(' — Analyse : une carte piochée.'));
        break;
      }
      case 'adrenaline': {
        c.atkMul *= 1.5; c.buffUntil = st.turnNo; // jusqu'à la fin du tour
        log(st, 'abil', name + $t(' — Poussée d’adrénaline : ATK +50 % ce tour.'));
        break;
      }
      case 'ailes': {
        c.doubleNext = true;
        log(st, 'abil', $t('Angel Devil — Ailes démoniaques : prochaine attaque doublée.'));
        break;
      }
      case 'clivage': {
        var targets = neighborsOf(st, c.owner, slotOf(st, uid)).filter(function (n) {
          var nc = st.cards[n.uid];
          return nc && n.owner !== c.owner && nc.faceUp;
        });
        if (!targets.length) return fail($t('Aucune carte ennemie visible adjacente.'));
        var each = Math.ceil(250 / targets.length);
        log(st, 'abil', $t('Sukuna — Autel démoniaque : 250 dégâts répartis, ') + each + $t(' par cible (') + targets.length + $t(' cibles).'));
        targets.slice().forEach(function (n) { damage(st, n.uid, each, uid); });
        break;
      }
      case 'echange': {
        var s = stats(st, c);
        if (c.pv / s.maxPv >= 0.16) return fail($t('Sukuna doit être sous 16 % de PV.'));
        if (!c.lastAttacker || !st.cards[c.lastAttacker]) return fail($t('Aucun dernier attaquant valide.'));
        tryEchange(st, uid);
        break;
      }
      case 'invocation': {
        c.invoked += 1; c.pvMul *= 1.5;
        var nm = baseMaxPv(st, c);
        c.pv = Math.min(nm, Math.round(c.pv * 1.5));
        log(st, 'abil', $t('Megumi — Jardin des ombres ') + c.invoked + $t('/4 : +50 % de stats.'));
        break;
      }
      case 'manipulation': {
        // Deux cartes ennemies visibles adjacentes s'attaquent mutuellement.
        var foes = [];
        st.players[1 - c.owner].terrain.forEach(function (u, s2) { if (u && st.cards[u].faceUp) foes.push({ uid: u, slot: s2 }); });
        var pair = null;
        for (var i = 0; i < foes.length && !pair; i++)
          for (var j = i + 1; j < foes.length; j++)
            if (Math.abs(foes[i].slot - foes[j].slot) === 1) { pair = [foes[i], foes[j]]; break; }
        if (!pair) return fail($t('Aucune paire de cartes ennemies adjacentes.'));
        var A = st.cards[pair[0].uid], B = st.cards[pair[1].uid];
        var a1 = stats(st, A).atk, a2 = stats(st, B).atk;
        log(st, 'abil', $t('Yoru — Manipulation : ') + def(st, A).name + $t(' et ') + def(st, B).name + $t(' s’attaquent mutuellement.'));
        damage(st, pair[1].uid, a1, pair[0].uid);
        if (st.cards[pair[0].uid]) damage(st, pair[0].uid, a2, pair[1].uid);
        break;
      }
      case 'bombdevil': {
        var spe = def(st, c).rarity === 'special', falls = spe ? [1.1, 0.85, 0.65, 0.45, 0.3] : [1, 0.75, 0.55, 0.35, 0.2];
        var bdOwner = st.cards[targetUid].owner, bdSlot = slotOf(st, targetUid), batk = stats(st, c).atk;
        log(st, 'abil', name + $t(' — Bomb Devil : explosion centrée sur ') + def(st, st.cards[targetUid]).name + $t(' !'));
        fx(st, { t: 'boom', at: where(st, targetUid), from: where(st, uid) });
        st.players[bdOwner].terrain.slice().forEach(function (u, s2) {
          if (!u || !st.cards[u] || !where(st, u)) return;
          var k2 = falls[Math.min(falls.length - 1, Math.abs(s2 - bdSlot))];
          damage(st, u, Math.round(batk * k2), uid, { kind: 'ability', primary: u === targetUid, group: true });
        });
        break;
      }
      case 'kamehameha': {
        if (ab.cible === 'ennemi' && st.cards[targetUid].owner === c.owner) return fail($t('La cible doit être ennemie.'));
        var ss = stats(st, c);
        var frac = ss.pv / ss.maxPv;
        var base = Math.round(ss.atk * (0.5 + frac));
        var zone = [targetUid];
        neighborsOf(st, st.cards[targetUid].owner, slotOf(st, targetUid)).forEach(function (n) {
          if (n.owner === st.cards[targetUid].owner && zone.indexOf(n.uid) < 0) zone.push(n.uid);
        });
        log(st, 'abil', $t('Goku — Kamehameha : ') + base + $t(' dégâts sur ') + zone.length + $t(' carte(s).'));
        zone.slice().forEach(function (u) { if (st.cards[u]) damage(st, u, base, uid); });
        break;
      }
      case 'controle': {
        var tc = st.cards[targetUid];
        if (tc.owner === c.owner) return fail($t('La cible doit être ennemie.'));
        if ((RRANK[def(st, tc).rarity] || 0) > (RRANK[def(st, c).rarity] || 0)) return fail($t('Manipulation : impossible de prendre une carte de rareté supérieure à ') + name + '.');
        var tslot = slotOf(st, targetUid);
        var tp = st.players[tc.owner];
        tp.terrain[tslot] = null;
        tc.owner = c.owner;
        resetCard(st, tc);
        st.players[c.owner].deck.unshift(targetUid); // bas de la pioche = index 0
        if (!st.ctrlUsed) st.ctrlUsed = [0, 0];
        st.ctrlUsed[c.owner] = (st.ctrlUsed[c.owner] || 0) + 1;
        log(st, 'abil', name + ' — ' + ab.nom + $t(' : ') + def(st, tc).name + $t(' rejoint le bas de votre pioche (propriété rendue en fin de partie).'));
        refreshBonuses(st, false);
        checkEnd(st);
        break;
      }
      case 'verrou': {
        var tv = st.cards[targetUid], tvOwner = tv.owner, tvSlot = slotOf(st, targetUid);
        var sbd = Math.round(stats(st, c).atk);
        log(st, 'abil', $t('Gogeta — Stardust Breaker : ') + sbd + $t(' dégâts sur ') + def(st, tv).name + $t(' ; elle et ses voisines ne peuvent pas attaquer à leur prochain tour.'));
        fx(st, { t: 'shot', from: where(st, uid), to: where(st, targetUid), fam: 'force' });
        damage(st, targetUid, sbd, uid, { kind: 'ability', primary: true });
        if (st.cards[targetUid] && where(st, targetUid)) st.cards[targetUid].lockedUntil = st.turnNo + 1;
        neighborsOf(st, tvOwner, tvSlot).forEach(function (n) {
          if (n.owner === tvOwner && st.cards[n.uid]) st.cards[n.uid].lockedUntil = st.turnNo + 1;
        });
        if (st.cards[uid] && def(st, c).rarity === 'mythic') {
          c.lockedUntil = st.turnNo + 2;
          var sbr = Math.round(stats(st, c).maxPv * 0.15);
          log(st, 'abil', $t('Contrecoup : Gogeta perd ') + sbr + $t(' PV et ne pourra pas attaquer à son prochain tour.'));
          damage(st, uid, sbr, null, { kind: 'effect', pierce: true });
        }
        break;
      }
      case 'amaterasu': {
        if (cell.owner < 0 || cell.owner > 1 || cell.slot < 0 || cell.slot >= colsOf(st)) return fail($t('Case invalide.'));
        st.flames.push({ owner: cell.owner, slot: cell.slot });
        log(st, 'abil', $t('Itachi — Amaterasu : les flammes brûlent la colonne ') + (cell.slot + 1) +
          $t(' du terrain ') + (cell.owner === c.owner ? $t('allié') : $t('adverse')) + $t(' (25 dégâts à la fin de chaque tour).'));
        break;
      }
      default:
        return fail($t('Capacité non implémentée.'));
    }

    if (st.cards[uid]) st.cards[uid].usedAbil[key] = info.used + 1;
    refreshBonuses(st, true);
    spend(st);
    checkEnd(st);
    return ok(ab.nom + $t(' utilisée.'));
  }

  /* ---------- capacités de famille ---------- */
  function enemiesInRow(st, owner) {
    var out = [];
    st.players[owner].terrain.forEach(function (u, s2) { if (u) out.push({ uid: u, slot: s2 }); });
    return out;
  }
  /* Cibles possibles d'une capacité : { kind, uids, cells }. */
  function abilityTargets(st, uid, ab, stage1) {
    var c = st.cards[uid];
    if (!c || !ab) return { kind: 'none', uids: [], cells: [] };
    var me = c.owner, foe = 1 - me, mySlot = slotOf(st, uid), out = [];
    if (ab.cible === 'soi' || ab.cible === 'auto' || ab.cible === 'auto-ennemis') return { kind: 'none', uids: [], cells: [] };
    if (ab.cible === 'visible') {
      [me, foe].forEach(function (pi) { st.players[pi].terrain.forEach(function (u) { var x = u && st.cards[u]; if (x && u !== uid && x.faceUp && copyableOf(st, x, c)) out.push(u); }); });
      return { kind: 'any', uids: out, cells: [] };
    }
    if (ab.cible === 'case') {
      var cells = [];
      for (var s2 = 0; s2 < colsOf(st); s2++) {
        if (ab.fam) cells.push({ owner: foe, slot: s2 });
        else { cells.push({ owner: 0, slot: s2 }); cells.push({ owner: 1, slot: s2 }); }
      }
      return { kind: 'cell', uids: [], cells: cells };
    }
    if (ab.cible === 'allie') {
      st.players[me].terrain.forEach(function (u) { if (u && (st.cards[u].faceUp || !ab.fam)) out.push(u); });
      return { kind: 'ally', uids: out, cells: [] };
    }
    if (ab.cible === 'allie-puis-ennemi') {
      if (stage1) return { kind: 'enemy', uids: strikeTargets(st, stage1), cells: [] };
      st.players[me].terrain.forEach(function (u) {
        var x = u && st.cards[u];
        if (x && u !== uid && x.faceUp && x.attacked && !paralysed(st, x) && !imprisoned(st, x) && strikeTargets(st, u).length) out.push(u);
      });
      return { kind: 'ally', uids: out, cells: [] };
    }
    /* ennemi */
    if (ab.key === 'combo' || ab.key === 'fureur') return { kind: 'enemy', uids: strikeTargets(st, uid), cells: [] };
    st.players[foe].terrain.forEach(function (u, s2) {
      if (!u) return;
      var x = st.cards[u];
      if (!x.faceUp && ab.cible !== 'ennemi-cache') return;
      if (!ab.fam) {
        if (ab.key === 'controle' && (RRANK[def(st, x).rarity] || 0) > (RRANK[def(st, c).rarity] || 0)) return;
        out.push(u); return;
      }
      var dist = Math.abs(s2 - mySlot);
      var range = ab.portee === 'libre' ? 99 : (typeof ab.portee === 'number' ? ab.portee : attackRange(st, c));
      if (dist <= range) out.push(u);
    });
    return { kind: 'enemy', uids: out, cells: [] };
  }
  /* Cibles d'une frappe (attaque normale sans tenir compte du drapeau « a déjà attaqué »). */
  function strikeTargets(st, uid) {
    var c = st.cards[uid];
    if (!c) return [];
    var out = [];
    st.players[1 - c.owner].terrain.forEach(function (u) { if (u && !attackBlocked(st, uid, u)) out.push(u); });
    return out;
  }
  function checkFamilyTarget(st, uid, ab, targetUid, cell, target2) {
    var T = abilityTargets(st, uid, ab);
    if (T.kind === 'none') return null;
    if (T.kind === 'cell') {
      if (!cell) return $t('Choisissez une case.');
      if (!T.cells.some(function (x) { return x.owner === cell.owner && x.slot === cell.slot; })) return $t('Case invalide : visez une case adverse.');
      return null;
    }
    if (!targetUid) return T.kind === 'ally' ? $t('Choisissez une alliée.') : $t('Choisissez une cible.');
    if (T.uids.indexOf(targetUid) < 0) return $t('Cible invalide pour ') + ab.nom + '.';
    if (ab.cible === 'allie-puis-ennemi') {
      if (!target2) return $t('Choisissez la cible de l’attaque.');
      if (strikeTargets(st, targetUid).indexOf(target2) < 0) return $t('Cible hors de portée de cette alliée.');
    }
    if (ab.key === 'combo' || ab.key === 'fureur') {
      var cc = st.cards[uid];
      if (cc.attacked) return $t('Cette carte a déjà attaqué ce tour : ') + ab.nom + $t(' remplace son attaque.');
      if (cc.lockedUntil >= st.turnNo) return $t('Cette carte est verrouillée pour ce tour.');
      if (paralysed(st, cc) || imprisoned(st, cc)) return $t('Cette carte ne peut pas attaquer ce tour.');
    }
    return null;
  }

  /* Voisines visibles (colonnes adjacentes, même camp) d'une carte. */
  function visibleNeighbors(st, uid) {
    var c = st.cards[uid], out = [];
    if (!c) return out;
    var s0 = slotOf(st, uid), row = st.players[c.owner].terrain;
    [s0 - 1, s0 + 1].forEach(function (s2) {
      var u = s2 >= 0 && s2 < colsOf(st) ? row[s2] : null;
      if (u && st.cards[u] && st.cards[u].faceUp) out.push(u);
    });
    return out;
  }
  function visibleFoes(st, me) {
    var out = [];
    st.players[1 - me].terrain.forEach(function (u) { if (u && st.cards[u] && st.cards[u].faceUp) out.push(u); });
    return out;
  }
  function useFamilyAbility(st, uid, ab, targetUid, cell, target2) {
    var c = st.cards[uid], k = ab.key, name = def(st, c).name, atk = stats(st, c).atk;
    var T1 = tierC(st, c) >= 1;
    function P(p) { return EV(st, c, k, p); }
    var t = targetUid ? st.cards[targetUid] : null;
    var tname = t ? def(st, t).name : '';
    var me = c.owner, head = name + ' — ' + ab.nom;
    /* Vérifications avant tout effet (aucun coup dépensé en cas de refus). */
    if ((k === 'deferlante' || k === 'pression' || k === 'rafale') && !visibleFoes(st, me).length) return $t('Aucune carte ennemie visible.');
    if (k === 'analyse' && !st.players[me].deck.length) return $t('Pioche vide.');
    if (k === 'clonage' && c.clone) return $t('Un renfort est déjà en jeu.');
    fx(st, { t: 'cast', uid: uid, at: where(st, uid), nom: ab.nom, fam: ab.fam });
    switch (k) {
      case 'tirprecision': {
        var d1 = Math.round(atk * P('m'));
        log(st, 'abil', head + $t(' : ') + d1 + $t(' dégâts sur ') + tname + $t(', rien ne l’arrête.'));
        fx(st, { t: 'shot', from: where(st, uid), to: where(st, targetUid), fam: ab.fam });
        damage(st, targetUid, d1, uid, { kind: 'ability', pierce: true, primary: true });
        break;
      }
      case 'decharge': {
        var tSlot = slotOf(st, targetUid), tOwner = t.owner;
        var main = Math.round(atk * P('m')), sec = Math.round(atk * P('s'));
        var side = [];
        [tSlot - 1, tSlot + 1].forEach(function (s2) {
          var u = s2 >= 0 && s2 < colsOf(st) ? st.players[tOwner].terrain[s2] : null;
          if (u && st.cards[u].faceUp) side.push(u);
        });
        side.sort(function (x, y) { return st.cards[x].pv - st.cards[y].pv; });
        side = side.slice(0, P('n'));
        log(st, 'abil', head + $t(' : ') + main + $t(' sur ') + tname + (side.length ? ', ' + sec + $t(' sur ') + side.length + $t(' voisine(s)') : '') + '.');
        fx(st, { t: 'chain', path: [where(st, uid), where(st, targetUid)].concat(side.map(function (u) { return where(st, u); })) });
        damage(st, targetUid, main, uid, { kind: 'ability', primary: true });
        if (st.cards[targetUid]) { if (T1 || st.rng() < 0.1) applyStatus(st, targetUid, 'para'); }
        side.forEach(function (u) {
          if (!st.cards[u]) return;
          damage(st, u, sec, uid, { kind: 'ability' });
          if (T1 && st.cards[u] && st.rng() < 0.1) applyStatus(st, u, 'para');
        });
        break;
      }
      case 'murflammes': {
        var occ = st.players[cell.owner].terrain[cell.slot], fd = P('dmg'), ft = P('tours'), imm = P('imm');
        st.fires.push({ owner: cell.owner, slot: cell.slot, dmg: fd, left: ft, src: name });
        log(st, 'abil', head + $t(' sur la colonne ') + (cell.slot + 1) + $t(' adverse : ') + fd + $t(' dégâts à la fin de chaque tour pendant ') + ft + $t(' tours.'));
        fx(st, { t: 'firewall', at: { owner: cell.owner, slot: cell.slot }, from: where(st, uid) });
        if (imm > 0 && occ && st.cards[occ] && st.cards[occ].faceUp) damage(st, occ, Math.round(atk * imm), uid, { kind: 'ability' });
        break;
      }
      case 'prison': {
        var ptn = Math.max(1, Math.round(P('tours')));
        t.prison = { until: nextTurnOf(st, t.owner) + 2 * (ptn - 1), full: T1 };
        var pdur = $t(' pendant ses ') + ptn + $t(' prochains tours.');
        log(st, 'abil', head + $t(' : ') + (t.faceUp ? tname + (T1 ? $t(' ne pourra ni attaquer, ni utiliser de capacité, ni se déplacer') : $t(' ne pourra pas attaquer')) + pdur : $t('la carte cachée ne pourra pas être retournée') + pdur));
        fx(st, { t: 'ice', at: where(st, targetUid), from: where(st, uid) });
        break;
      }
      case 'incisif': {
        var base = atk * P('m');
        log(st, 'abil', head + $t(' sur ') + tname + ' (' + Math.round(base) + $t(', réductions ignorées).'));
        fx(st, { t: 'slash', from: where(st, uid), to: where(st, targetUid) });
        damage(st, targetUid, base, uid, { kind: 'ability', noReduce: true, primary: true });
        if (st.cards[uid]) {
          var gb = P('b');
          st.cards[uid].atkBoost = (st.cards[uid].atkBoost || 0) + gb;
          log(st, 'buff', name + $t(' gagne +') + Math.round(gb * 100) + $t(' % d’ATK pour la partie.'));
        }
        break;
      }
      case 'durcuire': {
        var red = P('r');
        c.taunt = { until: st.turnNo + 1, red: red };
        log(st, 'abil', head + $t(' : la prochaine attaque adverse sera pour elle, −') + Math.round(red * 100) + $t(' % de dégâts.'));
        fx(st, { t: 'shield', at: where(st, uid), nom: ab.nom });
        break;
      }
      case 'combo': {
        /* L'attaque du tour, en deux frappes : 100 % puis m. */
        var cm = P('m');
        c.attacked = true;
        log(st, 'abil', head + $t(' : deux attaques d’affilée (100 % puis ') + Math.round(cm * 100) + $t(' %).'));
        fx(st, { t: 'afterimage', at: where(st, uid) });
        strike(st, uid, targetUid, 1, ab.nom + ' (1/2)');
        if (!st.cards[uid] || !where(st, uid) || st.over) break;
        var t2 = st.cards[targetUid] && strikeTargets(st, uid).indexOf(targetUid) >= 0 ? targetUid : null;
        if (!t2) {
          strikeTargets(st, uid).forEach(function (u) {
            if (!t2 || st.cards[u].pv < st.cards[t2].pv) t2 = u;
          });
        }
        if (!t2) { log(st, 'abil', head + $t(' : plus aucune cible à portée pour la seconde attaque.')); break; }
        fx(st, { t: 'afterimage', at: where(st, uid) });
        strike(st, uid, t2, cm, ab.nom + ' (2/2)');
        break;
      }
      case 'ordre': {
        var om = P('m');
        log(st, 'abil', head + $t(' : ') + tname + $t(' attaque de nouveau à ') + Math.round(om * 100) + $t(' %.'));
        fx(st, { t: 'order', from: where(st, uid), to: where(st, targetUid) });
        strike(st, targetUid, target2, om, ab.nom);
        break;
      }
      case 'venin': {
        var dv = Math.round(atk * P('m'));
        log(st, 'abil', head + $t(' sur ') + tname + ' (' + dv + $t(' dégâts).'));
        fx(st, { t: 'venom', from: where(st, uid), to: where(st, targetUid) });
        damage(st, targetUid, dv, uid, { kind: 'ability', primary: true });
        if (st.cards[targetUid]) applyStatus(st, targetUid, 'venom', { seq: T1 ? [6, 18, 54] : [4, 8, 16] });
        break;
      }
      case 'clonage': {
        var cs = stats(st, c), r = P('r');
        c.clone = { atk: Math.round(cs.atk * r), maxPv: Math.max(1, Math.round(cs.maxPv * r)), pv: Math.max(1, Math.round(cs.maxPv * r)) };
        log(st, 'abil', head + $t(' : un renfort (') + c.clone.maxPv + $t(' PV / ') + c.clone.atk + $t(' ATK) se place devant elle.'));
        fx(st, { t: 'clone', at: where(st, uid) });
        break;
      }
      case 'soigneurregen': {
        var amount = Math.round(stats(st, c).maxPv * P('h'));
        if (T1) {
          clearStatus(t); t.prison = null; t.sealUntil = 0; t.mark = null;
          log(st, 'abil', head + $t(' retire tous les statuts de ') + tname + '.');
          fx(st, { t: 'cleanse', at: where(st, targetUid) });
        }
        var hh = heal(st, targetUid, amount);
        log(st, 'abil', head + $t(' : +') + hh + $t(' PV à ') + tname + '.');
        break;
      }
      case 'execution': {
        var es = stats(st, t), de = Math.round(Math.max(atk * P('m'), es.maxPv * P('pc')));
        fx(st, { t: 'slash', from: where(st, uid), to: where(st, targetUid), exec: true });
        log(st, 'abil', head + $t(' sur ') + tname + ' (' + de + $t(' dégâts, point vital).'));
        damage(st, targetUid, de, uid, { kind: 'ability', pierce: true, primary: true });
        break;
      }
      case 'projection': {
        var dp = Math.round(atk * P('m'));
        log(st, 'abil', head + $t(' sur ') + tname + ' (' + dp + $t(' dégâts).'));
        fx(st, { t: 'psy', from: where(st, uid), to: where(st, targetUid) });
        damage(st, targetUid, dp, uid, { kind: 'ability', primary: true });
        var pt = st.cards[targetUid];
        if (pt && where(st, targetUid)) {
          var from = where(st, targetUid);
          var row = st.players[pt.owner].terrain;
          row[row.indexOf(targetUid)] = null;
          resetCard(st, pt);
          st.players[pt.owner].deck.unshift(targetUid);
          log(st, 'abil', tname + $t(' est renvoyé au fond de la pioche adverse (ne compte pas comme mort).'));
          fx(st, { t: 'project', uid: targetUid, at: from });
          refreshBonuses(st, false);
        }
        break;
      }
      case 'bigboom': {
        var bSlot = slotOf(st, targetUid), bOwner = t.owner;
        var r1 = P('r1'), r2 = P('r2'), r3 = P('r3');
        log(st, 'abil', head + $t(' sur ') + tname + $t(' !'));
        fx(st, { t: 'boom', at: where(st, targetUid), from: where(st, uid) });
        var around = [];
        [bSlot - 1, bSlot + 1].forEach(function (s2) {
          var u = s2 >= 0 && s2 < colsOf(st) ? st.players[bOwner].terrain[s2] : null;
          if (u) around.push(u);
        });
        damage(st, targetUid, Math.round(atk * r1), uid, { kind: 'ability', primary: true, group: true });
        around.forEach(function (u) {
          var x = st.cards[u]; if (!x || !where(st, u)) return;
          if (x.faceUp) { damage(st, u, Math.round(atk * r2), uid, { kind: 'ability' }); return; }
          x.faceUp = true;
          log(st, 'reveal', $t('Le souffle retourne ') + def(st, x).name + '.');
          fx(st, { t: 'reveal', uid: u, at: where(st, u) });
          refreshBonuses(st, false);
          onReveal(st, u);
          revealTriggers(st, u);
          if (st.cards[u]) damage(st, u, Math.round(atk * r3), uid, { kind: 'ability' });
        });
        if (st.cards[uid]) {
          var self = Math.round(stats(st, st.cards[uid]).maxPv * P('self'));
          log(st, 'abil', $t('Contrecoup : ') + name + $t(' perd ') + self + $t(' PV.'));
          damage(st, uid, self, null, { kind: 'effect', pierce: true });
        }
        break;
      }
      case 'attaqueaerienne': {
        var da = Math.round(atk * P('m'));
        log(st, 'abil', head + $t(' sur ') + tname + ' (' + da + $t(' dégâts).'));
        fx(st, { t: 'dive', from: where(st, uid), to: where(st, targetUid) });
        damage(st, targetUid, da, uid, { kind: 'ability', primary: true });
        break;
      }
      case 'soinzone': {
        var hz = P('h'), tot = 0;
        st.players[me].terrain.forEach(function (u) {
          var x = u && st.cards[u];
          if (x && x.faceUp) tot += heal(st, u, Math.round(stats(st, x).maxPv * hz));
        });
        log(st, 'abil', head + $t(' : +') + tot + $t(' PV au total pour vos cartes visibles.'));
        break;
      }
      case 'frappe': {
        var df = Math.round(atk * P('m'));
        log(st, 'abil', head + $t(' : ') + df + $t(' dégâts sur ') + tname + '.');
        fx(st, { t: 'slash', from: where(st, uid), to: where(st, targetUid) });
        damage(st, targetUid, df, uid, { kind: 'ability', primary: true });
        break;
      }
      case 'garde': {
        c.shield = P('r'); c.shieldUntil = st.turnNo + 1;
        log(st, 'abil', head + $t(' : dégâts subis réduits de ') + Math.round(c.shield * 100) + $t(' % jusqu’à votre prochain tour.'));
        fx(st, { t: 'barrier', at: where(st, uid) });
        break;
      }
      case 'esquive': {
        c.dodge = P('dd'); c.dodgeUntil = st.turnNo + 1;
        log(st, 'abil', head + $t(' : ') + Math.round(c.dodge * 100) + $t(' % d’esquive jusqu’à votre prochain tour.'));
        fx(st, { t: 'afterimage', at: where(st, uid) });
        break;
      }
      case 'analyse': {
        var n = P('n'), got = 0;
        for (var i = 0; i < n; i++) if (draw(st, me, true)) got++;
        st.actionsLeft += 1;   // la capacité ne dépense pas de coup (le coup est rendu)
        log(st, 'abil', head + $t(' : ') + got + $t(' carte(s) piochée(s) sans dépenser de coup.'));
        break;
      }
      case 'eveil': {
        var before = stats(st, c).maxPv, gain = P('b');
        c.awaken = (c.awaken || 0) + gain;
        var after = stats(st, c).maxPv;
        c.pv = Math.min(after, c.pv + Math.max(0, after - before));
        log(st, 'abil', head + $t(' : +') + Math.round(gain * 100) + $t(' % d’ATK et de PV max pour la partie.'));
        fx(st, { t: 'powerup', at: where(st, uid), nom: ab.nom });
        break;
      }
      case 'deferlante': {
        var dz = Math.round(atk * P('m')), foes = visibleFoes(st, me);
        log(st, 'abil', head + $t(' : ') + dz + $t(' dégâts sur ') + foes.length + $t(' carte(s) ennemie(s).'));
        foes.forEach(function (u) {
          if (!st.cards[u] || !where(st, u)) return;
          fx(st, { t: 'wave', at: where(st, u), fam: ab.fam });
          damage(st, u, dz, uid, { kind: 'ability', group: true });
        });
        break;
      }
      case 'bouclier': {
        t.shield = P('r'); t.shieldUntil = st.turnNo + 1;
        log(st, 'abil', head + $t(' : ') + tname + $t(' subira ') + Math.round(t.shield * 100) + $t(' % de dégâts en moins jusqu’à votre prochain tour.'));
        fx(st, { t: 'barrier', at: where(st, targetUid) });
        break;
      }
      case 'pression': {
        var pz = P('pct');
        log(st, 'abil', head + $t(' : les cartes ennemies visibles perdent ') + Math.round(pz * 100) + $t(' % d’ATK.'));
        visibleFoes(st, me).forEach(function (u) { applyStatus(st, u, 'freeze', { pct: pz }); });
        break;
      }
      case 'tempo': {
        st.actionsLeft += 2;   // le coup de la capacité est rendu, et un coup de plus est gagné
        log(st, 'abil', head + $t(' : un coup supplémentaire ce tour.'));
        fx(st, { t: 'tempo', at: where(st, uid) });
        break;
      }
      case 'sceau': {
        var dsc = Math.round(atk * P('m'));
        log(st, 'abil', head + $t(' sur ') + tname + ' (' + dsc + $t(' dégâts).'));
        fx(st, { t: 'slash', from: where(st, uid), to: where(st, targetUid) });
        damage(st, targetUid, dsc, uid, { kind: 'ability', primary: true });
        var sc = st.cards[targetUid];
        if (sc && where(st, targetUid)) {
          var sct = Math.max(1, Math.round(P('tours')));
          sc.sealUntil = nextTurnOf(st, sc.owner) + 2 * (sct - 1);
          log(st, 'status', tname + $t(' est annulé : pas de capacité active et passive suspendue ') + (sct > 1 ? $t('pendant ses ') + sct + $t(' prochains tours.') : $t('jusqu’à la fin de son prochain tour.')));
          fx(st, { t: 'seal', at: where(st, targetUid) });
        }
        break;
      }
      case 'blizzard': {
        var bzm = Math.round(atk * P('m')), bzs = Math.round(atk * P('s')), bzg = P('g');
        var bzSide = visibleNeighbors(st, targetUid);
        log(st, 'abil', head + $t(' : ') + bzm + $t(' dégâts sur ') + tname + (bzSide.length ? $t(' et ') + bzs + $t(' sur ') + bzSide.length + $t(' voisine(s)') : '') + $t(', gel −') + Math.round(bzg * 100) + $t(' % d’ATK.'));
        fx(st, { t: 'ice', at: where(st, targetUid), from: where(st, uid) });
        damage(st, targetUid, bzm, uid, { kind: 'ability', primary: true });
        if (st.cards[targetUid] && where(st, targetUid)) applyStatus(st, targetUid, 'freeze', { pct: bzg });
        bzSide.forEach(function (u) {
          if (!st.cards[u] || !where(st, u)) return;
          fx(st, { t: 'ice', at: where(st, u), from: where(st, uid) });
          damage(st, u, bzs, uid, { kind: 'ability' });
          if (st.cards[u] && where(st, u)) applyStatus(st, u, 'freeze', { pct: bzg });
        });
        break;
      }
      case 'brasier': {
        var frm = Math.round(atk * P('m')), frb = Math.max(1, Math.round(atk * P('bd')));
        var frAll = [targetUid].concat(visibleNeighbors(st, targetUid));
        log(st, 'abil', head + $t(' : ') + frm + $t(' dégâts sur ') + tname + $t(' ; ') + frAll.length + $t(' carte(s) s’embrasent (') + frb + $t(' PV par tour).'));
        fx(st, { t: 'firewall', at: where(st, targetUid), from: where(st, uid) });
        damage(st, targetUid, frm, uid, { kind: 'ability', primary: true });
        frAll.forEach(function (u) {
          if (!st.cards[u] || !where(st, u)) return;
          if (u !== targetUid) fx(st, { t: 'splash', at: where(st, u) });
          applyStatus(st, u, 'burn', { dmg: frb, turns: EFFECTS.brulure.tours[tierC(st, c)] });
        });
        break;
      }
      case 'rafale': {
        var rfn = P('n'), rfh = Math.round(atk * P('h'));
        log(st, 'abil', head + $t(' : ') + rfn + $t(' tirs de ') + rfh + $t(' dégâts.'));
        for (var rfi = 0; rfi < rfn; rfi++) {
          var rfo = visibleFoes(st, me);
          if (!rfo.length || st.over || !st.cards[uid]) break;
          var rfu = rfo[Math.min(rfo.length - 1, Math.floor(st.rng() * rfo.length))];
          fx(st, { t: 'bullet', from: where(st, uid), to: where(st, rfu) });
          damage(st, rfu, rfh, uid, { kind: 'ability', primary: rfi === 0 });
        }
        break;
      }
      case 'absorption': {
        var abm = Math.round(atk * P('m'));
        log(st, 'abil', head + $t(' sur ') + tname + ' (' + abm + $t(' dégâts).'));
        fx(st, { t: 'slash', from: where(st, uid), to: where(st, targetUid) });
        var abd = damage(st, targetUid, abm, uid, { kind: 'ability', primary: true });
        if (st.cards[uid] && where(st, uid) && abd > 0) {
          var abh = heal(st, uid, Math.round(abd * P('hr')));
          if (abh > 0) log(st, 'soin', name + $t(' récupère ') + abh + $t(' PV.'));
        }
        break;
      }
      case 'marque': {
        var mkm = Math.round(atk * P('m')), mkv = P('v');
        log(st, 'abil', head + $t(' sur ') + tname + ' (' + mkm + $t(' dégâts).'));
        fx(st, { t: 'mark', from: where(st, uid), at: where(st, targetUid) });
        damage(st, targetUid, mkm, uid, { kind: 'ability', primary: true });
        var mkt = st.cards[targetUid];
        if (mkt && where(st, targetUid) && !statusImmune(st, mkt)) {
          mkt.mark = { pct: mkv, until: st.turnNo + 2 };
          log(st, 'status', tname + $t(' : point faible, +') + Math.round(mkv * 100) + $t(' % de dégâts subis jusqu’à la fin de votre prochain tour.'));
        }
        break;
      }
      case 'contre': {
        c.counter = { r: P('r'), rp: P('rp'), until: st.turnNo + 1 };
        log(st, 'abil', head + $t(' : −') + Math.round(c.counter.r * 100) + $t(' % de dégâts et riposte à ') + Math.round(c.counter.rp * 100) + $t(' % de son ATK jusqu’à votre prochain tour.'));
        fx(st, { t: 'shield', at: where(st, uid), nom: ab.nom });
        break;
      }
      case 'eclair': {
        var ecm = Math.round(atk * P('m'));
        log(st, 'abil', head + $t(' sur ') + tname + ' (' + ecm + $t(' dégâts), puis ') + Math.round(P('dd') * 100) + $t(' % d’esquive.'));
        fx(st, { t: 'afterimage', at: where(st, uid) });
        fx(st, { t: 'slash', from: where(st, uid), to: where(st, targetUid) });
        damage(st, targetUid, ecm, uid, { kind: 'ability', primary: true });
        var ecc = st.cards[uid];
        if (ecc && where(st, uid)) { ecc.dodge = Math.max(ecc.dodgeUntil >= st.turnNo ? (ecc.dodge || 0) : 0, P('dd')); ecc.dodgeUntil = st.turnNo + 1; }
        break;
      }
      case 'fureur': {
        c.attacked = true;
        log(st, 'abil', head + $t(' : une attaque à ') + Math.round(P('m') * 100) + $t(' % de son ATK.'));
        fx(st, { t: 'powerup', at: where(st, uid), nom: ab.nom });
        strike(st, uid, targetUid, P('m'), ab.nom);
        var fuc = st.cards[uid];
        if (fuc && where(st, uid) && !st.over) {
          var fus = Math.round(stats(st, fuc).maxPv * P('self'));
          log(st, 'abil', $t('Contrecoup : ') + name + $t(' perd ') + fus + $t(' PV.'));
          damage(st, uid, fus, null, { kind: 'effect', pierce: true });
        }
        break;
      }
      case 'lumiere': {
        var lum = Math.round(atk * P('m')), luh = P('h'), lut = 0;
        log(st, 'abil', head + $t(' sur ') + tname + ' (' + lum + $t(' dégâts).'));
        fx(st, { t: 'slash', from: where(st, uid), to: where(st, targetUid) });
        damage(st, targetUid, lum, uid, { kind: 'ability', primary: true });
        st.players[me].terrain.forEach(function (u) {
          var x = u && st.cards[u];
          if (x && x.faceUp) lut += heal(st, u, Math.round(stats(st, x).maxPv * luh));
        });
        if (lut > 0) log(st, 'soin', '+' + lut + $t(' PV au total pour vos cartes visibles.'));
        break;
      }
      case 'zoltraak': {
        var zom = Math.round(atk * P('m')), zos = Math.round(atk * P('s'));
        var zoOthers = visibleFoes(st, me).filter(function (u) { return u !== targetUid; });
        log(st, 'abil', head + $t(' : ') + zom + $t(' dégâts sur ') + tname + (zoOthers.length ? $t(' et ') + zos + $t(' sur ') + zoOthers.length + $t(' autre(s) ennemie(s)') : '') + $t(', rien ne l’arrête.'));
        fx(st, { t: 'shot', from: where(st, uid), to: where(st, targetUid), fam: ab.fam });
        damage(st, targetUid, zom, uid, { kind: 'ability', pierce: true, primary: true });
        zoOthers.forEach(function (u) {
          if (!st.cards[u] || !where(st, u) || !st.cards[uid]) return;
          fx(st, { t: 'bullet', from: where(st, uid), to: where(st, u) });
          damage(st, u, zos, uid, { kind: 'ability', pierce: true });
        });
        break;
      }
      case 'seisme': {
        var sqm = Math.round(atk * P('m')), sqp = P('p');
        var sqAll = [targetUid].concat(visibleNeighbors(st, targetUid));
        log(st, 'abil', head + $t(' : ') + sqm + $t(' dégâts sur ') + sqAll.length + $t(' carte(s).'));
        sqAll.forEach(function (u, i) {
          if (!st.cards[u] || !where(st, u)) return;
          fx(st, { t: 'wave', at: where(st, u), fam: 'seisme' });
          damage(st, u, sqm, uid, { kind: 'ability', primary: i === 0 });
          if (st.cards[u] && where(st, u) && st.rng() < sqp) applyStatus(st, u, 'para');
        });
        break;
      }
      default: return $t('Capacité non implémentée.');
    }
    return null;
  }

  /* Une carte qui quitte le terrain sans mourir (Projection, Contrôle) perd ses statuts et bonus. */
  function resetCard(st, c) {
    var d = def(st, c);
    c.faceUp = false; c.bonus = 0; c.status = {}; c.prison = null; c.taunt = null; c.clone = null; c.copy = null; c.auraUntil = null; c.manaAt = null;
    c.atkMul = 1; c.pvMul = 1; c.buffUntil = 0; c.attacked = false; c.ambush = false; c.awaken = 0; c.sealUntil = 0; c.mark = null; c.counter = null;
    /* Renvoyée dans la pioche, la carte ne se régénère pas : elle garde ses dégâts (bonus de PV retirés). */
    c.pv = Math.max(1, Math.min(c.pv, d.pv)); c.lockedUntil = 0;
  }

  /* Assimilation : Denji entre sur le terrain -> fusion sur SA case.
     Pochita reste Pochita tant que Denji n'est pas sur le terrain. */
  function findCard(st, pi, key) {
    var out = { terrain: null, hand: null };
    st.players[pi].terrain.forEach(function (u, slot) {
      if (u && st.cards[u] && !out.terrain && canonName(def(st, st.cards[u]).name) === key) out.terrain = { uid: u, slot: slot };
    });
    st.players[pi].hand.forEach(function (u, idx) {
      if (!out.hand && st.cards[u] && canonName(def(st, st.cards[u]).name) === key) out.hand = { uid: u, idx: idx };
    });
    return out;
  }

  /* Résonance des âmes : Soul (capacité de fusion) + Maka sur le terrain -> une carte sur la case de Maka. */
  function checkSoulFusion(st, pi) {
    var p = st.players[pi], soul = null, maka = null;
    p.terrain.forEach(function (u, slot) {
      var x = u && st.cards[u]; if (!x) return;
      var n = normName(def(st, x).name);
      if (!soul && sigOf(def(st, x)).some(function (sg) { return sg.key === 'fusionsoul'; })) soul = { uid: u, slot: slot };
      else if (!maka && n === 'maka albarn' && !x.fusion) maka = { uid: u, slot: slot };
    });
    if (!soul || !maka) return;
    var sc = st.cards[soul.uid], mc = st.cards[maka.uid];
    mc.flatPv = (mc.flatPv || 0) + baseMaxPv(st, sc);   // stats de base de Soul (hors bonus de série)
    mc.flatAtk = (mc.flatAtk || 0) + Math.round(baseAtk(st, sc));
    mc.pv += Math.max(0, sc.pv);
    mc.fusion = 'soul';
    mc.faceUp = !!(mc.faceUp || sc.faceUp);
    p.terrain[soul.slot] = null;
    delete st.cards[soul.uid];                       // Soul est absorbé (pas compté comme mort)
    log(st, 'abil', $t('Résonance des âmes : Maka et Soul fusionnent sur la case de Maka (colonne ') + (maka.slot + 1) + $t(') — stats additionnées, capacité de Maka conservée.'));
    fx(st, { t: 'powerup', at: where(st, maka.uid), nom: $t('Résonance des âmes') });
    refreshBonuses(st, false);
  }

  function checkFusions(st) {
    [0, 1].forEach(function (pi) { checkSoulFusion(st, pi); });
    [0, 1].forEach(function (pi) {
      var p = st.players[pi];
      var den = findCard(st, pi, 'denji');
      if (!den.terrain) return;                    // Denji doit être entré sur le terrain
      var denCard = st.cards[den.terrain.uid];
      if (!denCard || denCard.fusion) return;

      var po = findCard(st, pi, 'pochita');
      var src = po.terrain || po.hand;             // Pochita en main ou sur le terrain
      if (!src) return;
      var host = st.cards[src.uid];
      if (!host || host.fusion) return;

      /* La carte Pochita quitte sa place et prend celle de Denji. */
      if (po.terrain) p.terrain[po.terrain.slot] = null;
      else p.hand.splice(po.hand.idx, 1);
      p.terrain[den.terrain.slot] = src.uid;

      host.flatPv += 60;
      host.flatAtk += 30;
      host.fusion = true;
      host.traits = host.traits || [];
      if (host.traits.indexOf('denji') < 0) host.traits.push('denji');
      host.faceUp = !!denCard.faceUp;              // hérite de la visibilité de la case de Denji
      host.attacked = denCard.attacked;

      delete st.cards[den.terrain.uid];            // Denji est absorbé (pas compté comme mort)
      log(st, 'abil', $t('Assimilation : Pochita et Denji fusionnent en Chainsaw Man sur la case de Denji') +
        (host.faceUp ? $t(' (colonne ') + (den.terrain.slot + 1) + ')' : $t(' (face cachée)')) +
        $t(' — +60 PV, +30 ATK, aptitudes de Denji conservées.'));
      refreshBonuses(st, false);
    });
  }

  /* Déclenchements à la révélation d'une carte (SSJ Blue passif). */
  function onReveal(st, uid) {
    var c = st.cards[uid];
    if (!c) return;
    var k = canonName(def(st, c).name);
    var f0 = fam(st, c);
    if (f0 === 'assassin' && !hasSig(st, c, 'mana')) c.ambush = true;
    if (hasSig(st, c, 'presence') && !(c.auraUntil >= st.turnNo)) {
      c.auraUntil = nextTurnOf(st, 1 - c.owner) + 2;
      log(st, 'abil', def(st, c).name + ' — ' + snom(st, c, 'presence') + $t(' : les ennemies visibles perdent ') + Math.round(EV(st, c, 'presence', 'pct') * 100) + $t(' % d’ATK pendant 2 tours.'));
    }
    if (hasSig(st, c, 'mana') && c.manaAt == null) {
      c.manaAt = nextTurnOf(st, c.owner) + (st.turnOwner === c.owner ? 0 : 2);
      log(st, 'abil', def(st, c).name + ' — ' + snom(st, c, 'mana') + $t(' : mana dissimulé (−20 % d’ATK ce tour), puis +105 % d’ATK.'));
    }
    if (f0 === 'copie' && tierC(st, c) === 0 && !c.copySeries) {
      var sl = slotOf(st, uid), row0 = st.players[c.owner].terrain;
      [sl - 1, sl + 1].some(function (s2) {
        var u = s2 >= 0 && s2 < colsOf(st) ? row0[s2] : null;
        if (u && st.cards[u] && st.cards[u].faceUp) {
          c.copySeries = normName(def(st, st.cards[u]).series);
          log(st, 'abil', def(st, c).name + ' — ' + pname(st, c) + $t(' : compte comme ') + def(st, st.cards[u]).series + '.');
          return true;
        }
        return false;
      });
      refreshBonuses(st, false);
    }
    if (k === 'gogeta' && !c.ssjDone) {
      c.ssjDone = true;
      c.atkMul *= 2; c.pvMul *= 2;
      c.buffUntil = st.turnNo + 6;
      var sm = stats(st, c);
      c.pv = Math.min(sm.maxPv, Math.round(c.pv * 2));
      log(st, 'abil', $t('SSJ Blue (passif) : Gogeta double ses stats de base pour trois tours.'));
    }
    checkFusions(st);
  }

  /* Abilités automatiques déclenchées au début du tour du propriétaire. */
  function startOfTurnTriggers(st, pi) {
    st.players[pi].terrain.forEach(function (uid) {
      if (!uid) return;
      var c = st.cards[uid];
      if (!c.faceUp) return;
      var d = def(st, c);
      if (c.buffUntil && st.turnNo > c.buffUntil) {
        // Fin d'un bonus temporaire : retour aux stats de base.
        c.atkMul = 1; c.pvMul = 1; c.buffUntil = 0;
        var s = stats(st, c);
        c.pv = Math.min(c.pv, s.maxPv);
        log(st, 'buff', $t('Fin du bonus temporaire de ') + d.name + '.');
      }
      var f1 = fam(st, c);
      if (f1 === 'soigneur') {
        var sl1 = slotOf(st, uid), amt = EV(st, c, 'aura', 'h');
        [sl1 - 1, sl1 + 1].forEach(function (s2) {
          var u = s2 >= 0 && s2 < colsOf(st) ? st.players[pi].terrain[s2] : null;
          if (u && st.cards[u] && st.cards[u].faceUp) {
            var hh = heal(st, u, amt);
            if (hh > 0) log(st, 'soin', d.name + ' — ' + pname(st, c) + $t(' : +') + hh + $t(' PV à ') + def(st, st.cards[u]).name + '.');
          }
        });
      }
      if (f1 === 'regeneration') {
        var hr = heal(st, uid, Math.round(stats(st, c).maxPv * EV(st, c, 'regen', 'h')));
        if (hr > 0) log(st, 'soin', d.name + ' — ' + pname(st, c) + $t(' : récupère ') + hr + $t(' PV.'));
      }
      if (c.mahoraga && c.mahoragaTarget && st.cards[c.mahoragaTarget] && where(st, c.mahoragaTarget)) {
        log(st, 'abil', $t('Megumi — Mahoraga riposte et élimine ') + def(st, st.cards[c.mahoragaTarget]).name + '.');
        var tgt = c.mahoragaTarget;
        c.mahoraga = false; c.mahoragaTarget = null;
        damage(st, tgt, 99999, uid, { pierce: true });
      } else if (c.mahoraga) { c.mahoraga = false; c.mahoragaTarget = null; }
    });
    refreshBonuses(st, false);
  }

  /* Remplissage des cases vides (carte morte ou renvoyée) au début du tour de leur propriétaire :
     le joueur choisit pour chaque case une carte de sa main ou la carte du dessus de sa pioche (gratuit, face cachée). */
  function refillTerrain(st, pi) {
    var p = st.players[pi], slots = [];
    for (var s = 0; s < colsOf(st); s++) if (!p.terrain[s]) slots.push(s);
    st.refill = null;
    if (!slots.length || (!p.hand.length && !p.deck.length)) return;
    if (!p.hand.length) {            // main vide : la pioche remplit sans choix
      slots.forEach(function (sl) { refillOne(st, pi, sl, 'deck'); });
      afterRefill(st, pi);
      return;
    }
    st.refill = { owner: pi, slots: slots };
    var nb = slots.length + (slots.length > 1 ? $t(' cases vides') : $t(' case vide'));
    log(st, 'refill', (p.nom === $t('Vous') ? $t('Vous devez remplir ') : p.nom + $t(' doit remplir ')) + nb + $t(' : carte de la main ou de la pioche.'));
  }
  function refillOne(st, pi, slot, from, handIndex) {
    var p = st.players[pi], uid = null;
    if (from === 'hand') uid = p.hand.splice(handIndex, 1)[0];
    else uid = p.deck.pop();
    if (!uid) return false;
    var c = st.cards[uid];
    c.faceUp = false; c.bonus = 0;
    p.terrain[slot] = uid;
    fx(st, { t: 'place', uid: uid, at: { owner: pi, slot: slot } });
    log(st, 'refill', (p.nom === $t('Vous') ? $t('Vous remplissez') : p.nom + $t(' remplit')) + $t(' la colonne ') + (slot + 1) + $t(' depuis ') + (from === 'hand' ? (p.nom === $t('Vous') ? $t('votre main') : $t('sa main')) : (p.nom === $t('Vous') ? $t('votre pioche') : $t('sa pioche'))) + $t(' (face cachée).'));
    return true;
  }
  function afterRefill(st, pi) {
    st.refill = null;
    refreshBonuses(st, false);
    checkFusions(st);
    checkEnd(st);
  }
  function refillAction(st, slot, from, handIndex) {
    var R = st.refill;
    if (!R) return fail($t('Aucune case à remplir.'));
    if (R.owner !== st.turnOwner) return fail($t('Ce n’est pas à vous de remplir.'));
    if (R.slots.indexOf(slot) < 0) return fail($t('Cette case n’est pas à remplir.'));
    var p = st.players[R.owner];
    if (from === 'hand') { if (!(handIndex >= 0 && handIndex < p.hand.length)) return fail($t('Carte en main invalide.')); }
    else if (from === 'deck') { if (!p.deck.length) return fail($t('Pioche vide : choisissez une carte de votre main.')); }
    else return fail($t('Choix invalide.'));
    refillOne(st, R.owner, slot, from, handIndex);
    R.slots = R.slots.filter(function (x) { return x !== slot; });
    if (!R.slots.length || (!p.hand.length && !p.deck.length)) afterRefill(st, R.owner);
    else if (!p.hand.length) { R.slots.slice().forEach(function (sl) { refillOne(st, R.owner, sl, 'deck'); }); afterRefill(st, R.owner); }
    return ok($t('Case remplie.'));
  }

  /* Amaterasu : 25 dégâts à la carte présente sur chaque case en flammes. */
  function applyFlames(st) {
    if (!st.flames || !st.flames.length) return;
    st.flames.slice().forEach(function (f) {
      var uid = st.players[f.owner].terrain[f.slot];
      if (!uid) return;
      log(st, 'flame', $t('Amaterasu : 25 dégâts à ') + def(st, st.cards[uid]).name + $t(' (colonne ') + (f.slot + 1) + ').');
      damage(st, uid, 25, null, { pierce: true });
    });
  }

  /* Brûlure et Venin : à la fin de chacun des tours de la carte touchée. */
  function tickStatuses(st, pi) {
    st.players[pi].terrain.slice().forEach(function (uid) {
      var c = uid && st.cards[uid];
      if (!c || !c.status) return;
      var nm = def(st, c).name, s = c.status;
      if (s.burn && s.burn.left > 0) {
        s.burn.left--;
        log(st, 'flame', $t('Brûlure : ') + s.burn.dmg + $t(' dégâts à ') + nm + '.');
        fx(st, { t: 'burntick', at: where(st, uid) });
        damage(st, uid, s.burn.dmg, null, { kind: 'effect', pierce: true });
      }
      c = st.cards[uid];
      if (c && c.status.venom && c.status.venom.length) {
        var maxPv = stats(st, c).maxPv, tot = 0;
        c.status.venom.forEach(function (v) { if (v.i < v.seq.length) { tot += Math.ceil(maxPv * v.seq[v.i] / 100); v.i++; } });
        c.status.venom = c.status.venom.filter(function (v) { return v.i < v.seq.length; });
        if (tot > 0) {
          log(st, 'status', $t('Venin : ') + tot + $t(' dégâts à ') + nm + '.');
          fx(st, { t: 'venomtick', at: where(st, uid) });
          damage(st, uid, tot, null, { kind: 'effect', pierce: true });
        }
      }
    });
  }
  /* Mur de flammes : la carte visible de la case brûle à la fin de chaque tour. */
  function applyFires(st) {
    if (!st.fires || !st.fires.length) return;
    st.fires.forEach(function (f) {
      var uid = st.players[f.owner].terrain[f.slot];
      f.left--;
      if (!uid || !st.cards[uid] || !st.cards[uid].faceUp) return;
      log(st, 'flame', $t('Mur de flammes : ') + f.dmg + $t(' dégâts à ') + def(st, st.cards[uid]).name + $t(' (colonne ') + (f.slot + 1) + ').');
      fx(st, { t: 'burntick', at: { owner: f.owner, slot: f.slot } });
      damage(st, uid, f.dmg, null, { kind: 'effect', pierce: true });
    });
    st.fires = st.fires.filter(function (f) { return f.left > 0; });
  }

  function endTurn(st) {
    if (st.over) return fail($t('La partie est terminée.'));
    var me = st.turnOwner;
    applyFlames(st);
    if (st.over) return ok($t('Fin de tour.'));
    tickStatuses(st, me);
    if (st.over) return ok($t('Fin de tour.'));
    applyFires(st);
    if (st.over) return ok($t('Fin de tour.'));
    st.players[me].terrain.forEach(function (uid) { if (uid) st.cards[uid].attacked = false; });
    st.turnOwner = 1 - st.turnOwner;
    st.turnNo++;
    st.actionsLeft = 2;
    var p = st.players[st.turnOwner];
    checkFusions(st);
    startOfTurnTriggers(st, st.turnOwner);
    refillTerrain(st, st.turnOwner);
    if (!st.refill) checkFusions(st);
    p.terrain.forEach(function (uid) { if (uid) st.cards[uid].attacked = false; });
    log(st, 'turn', $t('Tour ') + Math.ceil(st.turnNo / 2) + ' — ' + p.nom + ' (' + st.actionsLeft + $t(' coups).'));
    st.stats.tours++;
    if (!st.over && st.turnNo - st.lastDamageTurn > 40) {
      st.over = { winner: -1, reason: $t('Aucun dégât infligé pendant 20 tours : nulle (limite anti-blocage du prototype).') };
      log(st, 'end', st.over.reason);
    }
    checkEnd(st);
    return ok($t('Au tour de ') + p.nom + '.');
  }

  /* Réinitialise les drapeaux de fin de tour du joueur courant. */
  function endOfPlayerTurn(st) {
    st.players[st.turnOwner].terrain.forEach(function (uid) { if (uid) st.cards[uid].attacked = false; });
  }

  /* ------------------------------------------------------------------ */
  /* Aides pour l'interface et l'IA                                      */
  /* ------------------------------------------------------------------ */
  function legalTargetsForAttack(st, uid) {
    var c = st.cards[uid];
    if (!c) return [];
    var out = [];
    st.players[1 - c.owner].terrain.forEach(function (u) {
      if (u && !attackBlocked(st, uid, u)) out.push(u);
    });
    return out;
  }

  function canAct(st, uid) {
    var c = st.cards[uid];
    if (!c) return false;
    return c.owner === st.turnOwner && c.faceUp && !c.attacked && c.lockedUntil < st.turnNo && !paralysed(st, c) && !imprisoned(st, c);
  }

  global.Arena = {
    COLS: COLS,
    MODES: MODES,
    CTRL_MAX: CTRL_MAX,
    colsOf: colsOf,
    ctrlLeft: ctrlLeft,
    abilityBlocked: abilityBlocked,
    RULES: RULES,
    INTERPRETATIONS: INTERPRETATIONS,
    RARITY_FR: RARITY_FR,
    RARITY_ORDER: RARITY_ORDER,
    newGame: newGame,
    stats: stats,
    def: def,
    abilitiesFor: abilitiesFor,
    passivesFor: passivesFor,
    passivesOf: function (st, uid) { var c = st.cards[uid]; return c ? passivesFor(def(st, c)) : []; },
    displayName: displayName,
    dodgeOf: dodgeOf,
    hasTrait: hasTrait,
    flames: function (st) { return st.flames || []; },
    fires: function (st) { return st.fires || []; },
    FAMILIES: FAMILIES,
    EFFECTS: EFFECTS,
    TIER_FR: TIER_FR,
    SETTINGS: SETTINGS,
    familyOfDef: familyOfDef,
    signatureOf: function (d) { return sigOf(d).map(function (x) { return sigEntry(d, x); }); },
    sealed: sealed,
    famOf: function (st, uid) { var c = st.cards[uid]; return c ? familyOfDef(def(st, c)) : null; },
    statusList: statusList,
    insight: insight,
    attackRange: attackRange,
    abilityTargets: abilityTargets,
    strikeTargets: strikeTargets,
    paralysed: paralysed,
    imprisoned: imprisoned,
    findTaunter: findTaunter,
    canMove: function (st, uid) { var c = st.cards[uid]; return !!c && !moveBlocked(st, c); },
    canReveal: function (st, uid) { var c = st.cards[uid]; return !!c && !imprisoned(st, c); },
    burning: burning,
    abilitiesOf: function (st, uid) { var c = st.cards[uid]; return c ? cardAbilities(st, c) : []; },
    slotOf: slotOf,
    neighborsOf: neighborsOf,
    legalTargetsForAttack: legalTargetsForAttack,
    canAct: canAct,
    totalCards: totalCards,
    refreshBonuses: refreshBonuses,
    actions: {
      reveal: reveal, placeFromHand: placeFromHand, replaceFromHand: replaceFromHand, setupReveal: setupReveal, refill: refillAction, attack: attack,
      moveSwap: moveSwap, moveSingle: moveSingle, drawAction: drawAction,
      useAbility: useAbility, endTurn: endTurn
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = global.Arena;
})(typeof globalThis !== 'undefined' ? globalThis : this);
