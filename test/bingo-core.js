/* Sakugame — Bingo, moteur (aucun affichage, testé par tools/test_bingo.js).
   Une grille commune : chacun son tour, un personnage coche toutes les cases encore libres qui lui correspondent.
   Une case est désignée par un texte court (« h_pink », « g_isekai », « d:90 », « l:K »…) que chaque appareil sait retrouver. */
(function (global) {
  'use strict';
  const W = global.WordbombCore || (typeof require !== 'undefined' ? require('./wordbomb-core.js') : null);
  const SIZES = [3, 4, 5, 6], SHOW = 2200, LAST_OK = 450;
  const unpack = s => { const o = []; let p = 0; const [n, ...x] = (s || '').split('!'); if (n) n.split('.').forEach(x => { p += parseInt(x, 36); o.push(p); }); return o.concat(x); };
  const same = t => [t, t, t];
  /* id : [type, poids, [fr, en, es]]. Le tiret mou (\u00ad) dit où couper un mot dans une petite case. */
  const CELLS = {
    h_white: ['look', 1, ['Cheveux blancs ou gris', 'White or gray hair', 'Pelo blanco o gris']], h_blond: ['look', 1, ['Cheveux blonds', 'Blond hair', 'Pelo rubio']], h_pink: ['look', 1, ['Cheveux roses', 'Pink hair', 'Pelo rosa']],
    h_blue: ['look', 1, ['Cheveux bleus', 'Blue hair', 'Pelo azul']], h_red: ['look', 1, ['Cheveux roux ou rouges', 'Red or orange hair', 'Pelo rojo o naranja']], h_green: ['look', 1, ['Cheveux verts', 'Green hair', 'Pelo verde']],
    h_black: ['look', .8, ['Cheveux noirs', 'Black hair', 'Pelo negro']], h_brown: ['look', .8, ['Cheveux bruns', 'Brown hair', 'Pelo castaño']],
    h_purple: ['look', 1, ['Cheveux violets', 'Purple hair', 'Pelo morado']], h_two: ['look', .7, ['Cheveux deux couleurs', 'Two-color hair', 'Pelo de dos colores']],
    e_red: ['look', .8, ['Yeux rouges', 'Red eyes', 'Ojos rojos']], e_gold: ['look', .8, ['Yeux dorés', 'Golden eyes', 'Ojos dorados']], e_purple: ['look', .8, ['Yeux violets', 'Purple eyes', 'Ojos morados']], e_green: ['look', .8, ['Yeux verts', 'Green eyes', 'Ojos verdes']], e_blue: ['look', .8, ['Yeux bleus', 'Blue eyes', 'Ojos azules']], e_brown: ['look', .7, ['Yeux marron ou noirs', 'Brown or black eyes', 'Ojos marrones o negros']], hetero: ['look', .7, ['Yeux de 2 couleurs', 'Two eye colors', 'Ojos de 2 colores']],
    glasses: ['look', 1, ['Lunettes', 'Glasses', 'Gafas']], scar: ['look', 1, ['Cica\u00adtrice', 'Scar', 'Cica\u00adtriz']], eyepatch: ['look', .8, ['Cache-œil ou borgne', 'Eye\u00adpatch or one eye', 'Parche o tuerto']],
    twintails: ['look', .8, ['Couettes', 'Twin\u00adtails', 'Dos coletas']], ponytail: ['look', .8, ['Queue-de-cheval', 'Pony\u00adtail', 'Coleta']], braid: ['look', .8, ['Tresse', 'Braid', 'Trenza']], bald: ['look', .7, ['Chauve', 'Bald', 'Calvo']], beard: ['look', 1, ['Barbe ou mousta\u00adche', 'Beard or mus\u00adtache', 'Barba o bigote']],
    ears: ['look', 1, ['Oreilles d’animal', 'Animal ears', 'Orejas de animal']], pointy: ['look', .8, ['Oreilles pointues', 'Pointy ears', 'Orejas puntia\u00adgudas']], horns: ['look', 1, ['Cornes', 'Horns', 'Cuernos']], wings: ['look', .8, ['Ailes', 'Wings', 'Alas']],
    tattoo: ['look', .6, ['Tatou\u00adage ou marque', 'Tattoo or mark', 'Tatuaje o marca']], smoke: ['look', .8, ['Fumeur', 'Smoker', 'Fuma']], dark: ['look', .8, ['Peau foncée', 'Dark skin', 'Piel oscura']], muscle: ['look', .8, ['Très musclé', 'Very muscu\u00adlar', 'Muy muscu\u00adloso']], mask: ['look', .6, ['Masque', 'Mask', 'Máscara']],
    hat: ['look', .6, ['Chapeau ou casquet\u00adte', 'Hat or cap', 'Sombrero o gorra']], mole: ['look', .6, ['Grain de beauté', 'Beauty mark', 'Lunar']],
    g_romance: ['anime', 1.2, ['Romance', 'Romance', 'Romance']], g_school: ['anime', 1.1, ['Lycée ou école', 'School life', 'Vida escolar']], g_slice: ['anime', 1, ['Tranche de vie', 'Slice of life', 'Recuen\u00adtos de la vida']], g_fantasy: ['anime', 1.1, ['Fantasy', 'Fantasy', 'Fantasía']], g_isekai: ['anime', 1.4, same('Isekai')], g_mecha: ['anime', 1.3, ['Mecha', 'Mecha', 'Mechas']], g_sports: ['anime', 1.4, ['Sport', 'Sports', 'Depor\u00adtes']], g_music: ['anime', 1, ['Musique', 'Music', 'Música']], g_horror: ['anime', 1, ['Horreur', 'Horror', 'Terror']], g_mahou: ['anime', 1, ['Magical girls', 'Magical girls', 'Magical girls']],
    g_idol: ['anime', .8, same('Idols')], g_detective: ['anime', .9, ['Policier ou mystère', 'Crime or mystery', 'Policíaco o misterio']], g_postapo: ['anime', .9, ['Post-apo\u00adcalypse', 'Post-apo\u00adcalypse', 'Post-apoca\u00adlipsis']], g_cyber: ['anime', .8, ['Cyber\u00adpunk', 'Cyber\u00adpunk', 'Ciber\u00adpunk']], g_mafia: ['anime', .5, ['Mafia ou gangs', 'Mafia or gangs', 'Mafia o bandas']],
    g_game: ['anime', .9, ['Jeux vidéo', 'Video games', 'Video\u00adjuegos']], g_death: ['anime', .8, ['Jeu mortel', 'Death game', 'Juego mortal']], g_shoujo: ['anime', 1, ['Shôjo', 'Shoujo', 'Shoujo']], g_histo: ['anime', .9, ['Histo\u00adrique', 'Histo\u00adrical', 'Histó\u00adrico']],
    'a:pirate': ['anime', .8, ['Pirates', 'Pirates', 'Piratas']], 'a:ninja': ['anime', .8, same('Ninjas')], 'a:space': ['anime', .9, ['Dans l’espace', 'In space', 'En el espacio']], 'a:hero': ['anime', .9, ['Super-héros', 'Super\u00adheroes', 'Super\u00adhéroes']],
    'd:0': ['era', 1, ['Avant 1990', 'Before 1990', 'Antes de 1990']], 'd:90': ['era', 1, ['Années 90', 'The 90s', 'Años 90']], 'd:00': ['era', 1, ['Années 2000', 'The 2000s', 'Años 2000']], 'd:10': ['era', 1, ['De 2010 à 2014', '2010 to 2014', 'De 2010 a 2014']], 'd:15': ['era', 1, ['De 2015 à 2019', '2015 to 2019', 'De 2015 a 2019']], 'd:20': ['era', 1, ['Depuis 2020', 'Since 2020', 'Desde 2020']],
    s_mappa: ['studio', 1.3, same('MAPPA')], s_wit: ['studio', 1.1, same('Wit Studio')], s_ufotable: ['studio', 1.2, same('ufotable')], s_madhouse: ['studio', 1.1, same('Mad\u00adhouse')], s_bones: ['studio', 1.1, same('Bones')], s_kyotoanimation: ['studio', 1.1, same('Kyoto Anima\u00adtion')], s_a1pictures: ['studio', 1, same('A\u20111 Pictures')], s_cloverworks: ['studio', 1, same('Clover\u00adWorks')], s_ghibli: ['studio', 1.2, same('Ghibli')], s_trigger: ['studio', 1, same('Trigger')], s_shaft: ['studio', .7, same('Shaft')], s_sunrise: ['studio', .7, same('Sunrise')], s_productionig: ['studio', .7, same('Produc\u00adtion I.G')], s_jcstaff: ['studio', .6, same('J.C.Staff')], s_toeianimation: ['studio', 1.1, same('Toei Anima\u00adtion')], s_pierrot: ['studio', 1, same('Pierrot')], s_davidproduction: ['studio', 0.9, same('David Produc\u00adtion')], s_tmsentertainment: ['studio', 0.7, same('TMS Enter\u00adtain\u00adment')], s_deen: ['studio', 0.7, same('Studio Deen')], s_whitefox: ['studio', 0.7, same('White Fox')], s_paworks: ['studio', 0.7, same('P.A. Works')], s_dogakobo: ['studio', 0.7, same('Doga Kobo')], s_olm: ['studio', 0.6, same('OLM')], s_sciencesaru: ['studio', 0.7, same('Science SARU')], s_lerche: ['studio', 0.5, same('Lerche')], s_8bit: ['studio', 0.5, same('8bit')], s_lidenfilms: ['studio', 0.6, same('LIDEN\u00adFILMS')], s_silverlink: ['studio', 0.5, same('Silver Link')],
    x_uchiha: ['special', 1, ['Clan Uchiha', 'Uchiha clan', 'Clan Uchiha']], x_akatsuki: ['special', 1, same('Akatsuki')], x_kage: ['special', .8, same('Kage')], x_shinigami: ['special', 1, same('Shini\u00adgami')], x_hashira: ['special', 1, ['Pilier (Hashi\u00adra)', 'Hashira', 'Hashira']], x_lunes: ['special', .8, ['Démon de Demon Slayer', 'Demon Slayer demon', 'Demonio de Demon Slayer']],
    x_mugiwara: ['special', 1, ['Équi\u00adpage de Luffy', 'Luffy’s crew', 'Banda de Luffy']], x_marine: ['special', .7, ['Marine (One Piece)', 'Marine (One Piece)', 'Marine (One Piece)']], x_saiyan: ['special', 1, ['Saiyan', 'Saiyan', 'Saiyajin']], x_homunculus: ['special', .6, ['Homon\u00adculus', 'Homun\u00adculus', 'Homún\u00adculo']], x_alchimiste: ['special', .7, ['Alchi\u00admiste', 'Alche\u00admist', 'Alqui\u00admista']],
    x_brigade: ['special', .9, ['Brigade fantôme', 'Phantom Troupe', 'Genei Ryodan']], x_zoldyck: ['special', .8, ['Famille Zoldyck', 'Zoldyck family', 'Familia Zoldyck']], x_stand: ['special', .9, ['A un Stand (JoJo)', 'Has a Stand (JoJo)', 'Tiene un Stand (JoJo)']], x_1a: ['special', .8, ['Classe 1\u2011A', 'Class 1\u2011A', 'Clase 1\u2011A']], x_vilains: ['special', .8, ['Vilain (MHA)', 'Villain (MHA)', 'Villano (MHA)']],
    x_titans: ['special', .8, ['Devient un Titan', 'Can turn Titan', 'Se vuelve titán']], x_bataillon: ['special', .8, ['Bataillon d’explo\u00adration', 'Survey Corps', 'Legión de Recono\u00adcimiento']], x_exorciste: ['special', .9, ['Exor\u00adciste (JJK)', 'Sorcerer (JJK)', 'Hechi\u00adcero (JJK)']], x_fleau: ['special', .6, ['Ennemi (JJK)', 'Enemy (JJK)', 'Enemigo (JJK)']], x_demonscsm: ['special', .7, ['Démon de Chain\u00adsaw Man', 'Chain\u00adsaw Man devil', 'Demonio de Chain\u00adsaw Man']],
    x_servant: ['special', .7, ['Servant (Fate)', 'Servant (Fate)', 'Servant (Fate)']], x_karasuno: ['special', .8, ['Équipe Kara\u00adsuno', 'Kara\u00adsuno team', 'Equipo Kara\u00adsuno']], x_dragonslayer: ['special', .6, same('Dragon Slayer')], x_mascotte: ['special', .7, ['Mas\u00adcotte', 'Mascot', 'Mascota']], x_detective: ['special', .5, ['Détec\u00adtive', 'Detec\u00adtive', 'Detec\u00adtive']], x_vampire: ['special', .8, ['Vampire', 'Vampire', 'Vampiro']],
    x_robot: ['special', .6, ['Robot ou androïde', 'Robot or android', 'Robot o androide']], x_elfe: ['special', .7, ['Elfe', 'Elf', 'Elfo']], x_prof: ['special', .5, ['Prof', 'Teacher', 'Profesor']], x_jumeaux: ['special', .7, ['Jumeaux ou plus', 'Twin or more', 'Gemelos o más']], x_samourai: ['special', .5, ['Sabreur', 'Swords\u00adman', 'Espa\u00addachín']], x_assassin: ['special', .5, ['Assassin', 'Assassin', 'Asesino']], x_roi: ['special', .6, ['Roi, reine, prince…', 'King, queen, prince…', 'Rey, reina, prín\u00adcipe…']], x_cuisinier: ['special', .5, ['Cuisinier', 'Cook', 'Cocinero']], x_webtoon: ['special', .7, ['Webtoon ou manhwa', 'Webtoon or manhwa', 'Webtoon o manhwa']], 'n:a': ['special', .6, ['Jamais adapté en animé', 'Never made into an anime', 'Nunca adap\u00adtado al anime']], x_dieu: ['special', .6, ['Dieu ou déesse', 'God or goddess', 'Dios o diosa']]
  };
  'ABCDEFGHIJKLMNORSTUVWYZ'.split('').forEach(l => { CELLS['l:' + l] = ['letter', .3, ['Initiale ' + l, 'Starts with ' + l, 'Empieza por ' + l]]; });
  /* Explication affichée quand on touche une case : ce que la case demande vraiment, avec des exemples. */
  const INFO = {
    g_romance: ['une histoire d’amour y est importante (Horimiya, Your Name.)', 'a love story matters in it (Horimiya, Your Name.)', 'una historia de amor es importante (Horimiya, Your Name.)'],
    g_school: ['l’école ou le lycée y tient une vraie place (My Hero Academia, K-ON!)', 'school plays a real part in it (My Hero Academia, K-ON!)', 'la escuela tiene un papel real (My Hero Academia, K-ON!)'],
    g_slice: ['il raconte la vie de tous les jours (Laid-Back Camp, Barakamon)', 'it is about everyday life (Laid-Back Camp, Barakamon)', 'cuenta la vida cotidiana (Laid-Back Camp, Barakamon)'],
    g_fantasy: ['magie, démons ou créatures y existent (Frieren, FAIRY TAIL)', 'magic, demons or creatures exist in it (Frieren, FAIRY TAIL)', 'hay magia, demonios o criaturas (Frieren, FAIRY TAIL)'],
    g_isekai: ['quelqu’un y passe dans un autre monde (Re:ZERO, KonoSuba)', 'someone ends up in another world (Re:ZERO, KonoSuba)', 'alguien acaba en otro mundo (Re:ZERO, KonoSuba)'],
    g_detective: ['enquête, crime ou mystère à résoudre ; le personnage n’a pas besoin d’enquêter (DEATH NOTE, MONSTER)', 'there is a crime or mystery to solve; the character need not be a detective (DEATH NOTE, MONSTER)', 'hay un crimen o misterio que resolver; el personaje no tiene que investigar (DEATH NOTE, MONSTER)'],
    g_game: ['tirée d’un jeu vidéo, sur les jeux vidéo ou dans un monde de jeu (Final Fantasy, Pokémon, Sword Art Online)', 'based on a video game, about games or set in a game world (Final Fantasy, Pokémon, Sword Art Online)', 'basada en un videojuego, sobre videojuegos o en un mundo de juego (Final Fantasy, Pokémon, Sword Art Online)'],
    g_death: ['un jeu ou une épreuve où l’on risque sa vie (Danganronpa, Mirai Nikki)', 'a game or trial where lives are at stake (Danganronpa, Mirai Nikki)', 'un juego o prueba en que se arriesga la vida (Danganronpa, Mirai Nikki)'],
    g_mafia: ['mafia, yakuzas, gangs ou criminels (Black Lagoon, Tokyo Revengers)', 'mafia, yakuza, gangs or criminals (Black Lagoon, Tokyo Revengers)', 'mafia, yakuzas, bandas o criminales (Black Lagoon, Tokyo Revengers)'],
    g_postapo: ['le monde s’est effondré (Attack on Titan, Dr. STONE)', 'the world has collapsed (Attack on Titan, Dr. STONE)', 'el mundo se ha derrumbado (Attack on Titan, Dr. STONE)'],
    g_cyber: ['un futur très technologique et sombre (Cyberpunk: Edgerunners, Ghost in the Shell)', 'a dark high-tech future (Cyberpunk: Edgerunners, Ghost in the Shell)', 'un futuro oscuro y tecnológico (Cyberpunk: Edgerunners, Ghost in the Shell)'],
    g_histo: ['il se passe dans une époque passée (Vinland Saga, Kingdom)', 'it is set in the past (Vinland Saga, Kingdom)', 'ocurre en una época pasada (Vinland Saga, Kingdom)'],
    g_shoujo: ['un manga publié pour un public de jeunes filles (Fruits Basket, Sailor Moon)', 'from a manga aimed at girls (Fruits Basket, Sailor Moon)', 'de un manga dirigido a chicas (Fruits Basket, Sailor Moon)'],
    x_detective: ['le personnage lui-même enquête (L, Conan Edogawa)', 'the character investigates (L, Conan Edogawa)', 'el propio personaje investiga (L, Conan Edogawa)']
  }, INTRO = ['Série du personnage : ', 'The character’s series: ', 'Serie del personaje: '];
  const help = (id, l) => INFO[id] ? (id[0] === 'g' ? INTRO[l] : '') + INFO[id][l] : CELLS[id] ? HELP[CELLS[id][0]][l] : '';
  const HELP = { look: ['Apparence', 'Appearance', 'Apariencia'], anime: ['Type d’animé du personnage', 'Type of anime the character is from', 'Tipo de anime del personaje'], era: ['Année du premier animé du personnage', 'Year of the character’s first anime', 'Año del primer anime del personaje'], studio: ['Studio d’un animé du personnage', 'Studio behind one of the character’s anime', 'Estudio de un anime del personaje'], special: ['Très particulier', 'Very specific', 'Muy específica'], letter: ['Première lettre du prénom ou du nom', 'First letter of the first or last name', 'Primera letra del nombre o del apellido'] };
  // Parts de chaque type dans une grille (les restes sont complétés au hasard).
  const MIX = { look: .33, anime: .24, special: .18, era: .11, studio: .10, letter: .04 };
  const CROSS = new Set(['Isekai Quartet', 'Isekai Quartet 2', 'Re:CREATORS', 'Isekai Suicide Squad', 'Uchuu Patrol Luluco', 'Carnival Phantasm', 'JUMP Festa']);

  /* dict : WordbombCore.build(...) · data : NICHE_DATA · charAnimes : CHAR_ANIME_IDS · animes : ANIME_COVERS */
  function build(dict, data, charAnimes, animes) {
    const chars = dict.entries.filter(e => e.kind === 'char').sort((a, b) => a.k - b.k), byId = new Map(chars.map(e => [e.key.slice(1), e])), sets = {};
    const year = new Map(), label = new Map(), cross = new Set();
    animes.forEach(a => { const id = Number(a.id); if (CROSS.has(a.name)) { cross.add(id); return; } year.set(id, Number(a.year) || 0); [a.name].concat(a.al || []).forEach(n => { const c = W.canon(n); if (c) { if (!label.has(c)) label.set(c, []); label.get(c).push(id); } }); });
    const own = new Map(), all = new Map();
    chars.forEach(e => { const o = label.get(W.canon(e.series)) || [], l = ((charAnimes || {})[e.key.slice(1)] || []).map(Number).filter(i => year.has(i)); own.set(e, o); all.set(e, Array.from(new Set(l.concat(o)))); });
    const era = e => { const y = all.get(e).map(i => year.get(i)).filter(Boolean); const f = (data.y || {})[e.series]; if (f) y.push(f); if (!y.length) return ''; const m = Math.min(...y); return m < 1990 ? '0' : m < 2000 ? '90' : m < 2010 ? '00' : m < 2015 ? '10' : m < 2020 ? '15' : '20'; };
    const eras = new Map(chars.map(e => [e, era(e)]));
    function keys(id) {
      if (sets[id]) return sets[id]; const p = id.slice(2); let l = [];
      if (id.startsWith('d:')) l = chars.filter(e => eras.get(e) === p);
      else if (id === 'n:a') l = chars.filter(e => !eras.get(e) && e.series !== 'Utaite');
      else if (id.startsWith('l:')) l = chars.filter(e => W.norm(e.name).split(' ').some(w => w[0] === p.toLowerCase()));
      else if (id.startsWith('a:')) { const s = new Set(unpack(data.a[p])), plus = new Set(unpack((data.ax || {})[p] || '').map(String)); l = chars.filter(e => { if (plus.has(e.key.slice(1))) return true; const o = own.get(e), a = all.get(e); return o.some(i => s.has(i)) || (!o.length && a.length && a.filter(i => s.has(i)).length * 2 >= a.length); }); }
      else l = unpack(data.c[id]).map(i => byId.get(String(i))).filter(Boolean);
      return (sets[id] = new Set(l.map(e => e.key)));
    }
    const list = id => Array.from(keys(id)).map(k => dict.byKey.get(k)).sort((a, b) => a.k - b.k);
    // Une case jouable : assez de réponses, dont plusieurs vraiment connues, et jamais la majorité des personnages connus.
    const top = chars.slice(0, 1500), known = {}, KN = id => known[id] || (known[id] = new Set(top.filter(e => keys(id).has(e.key)).map(e => e.key)));
    let pool = null; const playable = () => pool || (pool = Object.keys(CELLS).filter(id => { const n = KN(id).size; return keys(id).size >= 8 && n >= 4 && n <= top.length * (CELLS[id][0] === 'anime' ? .52 : .38); }));
    const alike = (a, b) => { const A = KN(a), B = KN(b); let n = 0; A.forEach(k => { if (B.has(k)) n++; }); return n / (A.size + B.size - n) > .4 || n / Math.min(A.size, B.size) > .92; };
    function pick(size, rnd, avoid) {
      rnd = rnd || Math.random; const total = size * size, out = [], old = new Set(avoid || []), P = playable(), n = {}, max = { letter: Math.max(1, Math.round(total / 18)), era: size < 4 ? 1 : size < 5 ? 2 : size < 6 ? 3 : 4 };
      const draw = t => { // tirage au poids parmi les cases du type demandé
        const l = P.filter(id => (!t || CELLS[id][0] === t) && !out.includes(id) && (n[CELLS[id][0]] || 0) < (max[CELLS[id][0]] || 99) && !out.some(o => alike(o, id))), w = id => CELLS[id][1] * (old.has(id) ? .15 : 1);
        let x = rnd() * l.reduce((s, id) => s + w(id), 0); const id = l.find(i => (x -= w(i)) <= 0) || l[l.length - 1]; if (!id) return false; out.push(id); n[CELLS[id][0]] = (n[CELLS[id][0]] || 0) + 1; return true;
      };
      Object.keys(MIX).forEach(t => { for (let i = Math.floor(total * MIX[t] + rnd() * .99); i > 0 && out.length < total; i--) draw(t); });
      while (out.length < total && draw()) ;
      for (const id of P) if (out.length < total && !out.includes(id)) out.push(id);
      for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
      return out;
    }
    /* Texte → fiches possibles, de la plus connue à la moins connue. */
    function find(text) {
      const cn = W.canon(text), q = W.norm(text), ws = q.split(' '), good = l => l.list.filter(e => e.kind === 'char'); let f = []; if (cn.length < 2) return { list: [], why: 'short' };
      const ex = dict.map.get(cn); if (ex) f = good(ex); const full = f.filter(e => W.canon(e.name) === cn || W.canon(W.norm(e.name).split(' ').reverse().join('')) === cn);
      if (!f.length && cn.length >= 6) dict.forms.forEach(([x, l]) => { if (x[0] === cn[0] && x.length >= 5 && W.near(cn, x)) f = f.concat(good(l)); });
      if (!f.length) ws.forEach(w => { const l = w.length > 2 && dict.map.get(W.canon(w)); if (l) f = f.concat(good(l).filter(e => !W.norm(e.name).includes(' ') && e.k < 3000)); });
      if (!f.length && ws.length > 1) f = chars.filter(e => { const n = W.norm(e.name).split(' '); return n.length > ws.length && ws.every(w => n.includes(w)); });
      return { list: Array.from(new Set(ws.length > 1 && full.length ? full : f)).sort((a, b) => a.k - b.k), why: f.length ? '' : ex ? 'kind' : 'unknown' };
    }
    const free = st => (st.cells || []).map((_, i) => i).filter(i => !(st.own || {})['x' + i]);
    const gains = (st, key) => free(st).filter(i => keys(st.cells[i]).has(key));
    /* Réponse d'un joueur : la fiche la plus connue, pas encore jouée, qui coche au moins une case libre. */
    function check(st, text) {
      const r = find(text); if (!r.list.length) return { ok: 0, why: r.why };
      const left = r.list.filter(e => !(st.used || {})[e.key]), hit = left.find(e => gains(st, e.key).length);
      return hit ? { ok: 1, entry: hit, cells: gains(st, hit.key) } : { ok: 0, why: left.length ? 'none' : 'used', entry: left[0] || r.list[0] };
    }
    /* Fiche choisie dans les propositions. */
    const checkEntry = (st, e) => { if ((st.used || {})[e.key]) return { ok: 0, why: 'used', entry: e }; const g = gains(st, e.key); return g.length ? { ok: 1, entry: e, cells: g } : { ok: 0, why: 'none', entry: e }; };
    const example = (st, i) => list(st.cells[i]).find(e => !(st.used || {})[e.key]) || null;
    return { keys, list, playable, pick, find, check, checkEntry, chars, gains, free, example, known: id => KN(id).size, alike };
  }

  /* ----- Déroulement (état partagé rooms/<code>/bi) ----- seconds 0 : sans limite de temps */
  const FAR = 1e12;
  const copy = o => JSON.parse(JSON.stringify(o));
  function start(cells, pids, o, now) {
    return { gameId: o.gameId, phase: 'playing', solo: pids.length === 1, order: pids, turn: pids[Math.floor((o.rnd || Math.random)() * pids.length)], turnNo: 0, size: o.size, cells, seconds: o.seconds, passes: 0, startAt: now, deadline: now + (o.seconds ? o.seconds * 1000 + 1500 : FAR), count: Object.fromEntries(pids.map(p => [p, 0])), plays: 0 };
  }
  function finish(st, act) {
    const l = (st.order || []).filter(p => !act || act.includes(p)), m = Math.max(0, ...l.map(p => (st.count || {})[p] || 0));
    st.phase = 'over'; st.deadline = null; st.winners = m ? l.filter(p => st.count[p] === m) : null; return st;
  }
  function advance(st, now, act) {
    const l = st.order || [], i = l.indexOf(st.turn), live = l.filter(p => act.includes(p)); st.turnNo++;
    if (!live.length || (!st.solo && live.length < 2) || st.passes >= live.length * 2) return finish(st, act);
    for (let k = 1; k <= l.length; k++) { const p = l[(i + k) % l.length]; if (act.includes(p)) { st.turn = p; break; } }
    st.startAt = now; st.deadline = now + (st.seconds ? SHOW + st.seconds * 1000 : FAR); return st;
  }
  function answer(B, cur, pid, key, now, act) {
    if (cur.phase !== 'playing' || cur.turn !== pid || (cur.used || {})[key]) return null; const g = B.gains(cur, key); if (!g.length) return null;
    const st = copy(cur); st.own = st.own || {}; st.used = st.used || {}; st.used[key] = st.turnNo + 1; g.forEach(i => { st.own['x' + i] = { p: pid, k: key }; });
    st.count = st.count || {}; st.count[pid] = (st.count[pid] || 0) + g.length; st.plays = (st.plays || 0) + 1; st.passes = 0; st.last = { n: st.turnNo, pid, key, cells: g };
    if (Object.keys(st.own).length >= st.cells.length) { st.turnNo++; return finish(st, act); }
    return advance(st, now, act);
  }
  function pass(cur, pid, now, act, why) {
    if (cur.phase !== 'playing' || cur.turn !== pid) return null; const st = copy(cur); st.passes = (st.passes || 0) + 1; st.last = { n: st.turnNo, pid, pass: why || 'pass' }; return advance(st, now, act);
  }
  /* Un joueur est parti : la main passe si c'était son tour, la partie s'arrête s'il ne reste qu'une personne. */
  function prune(cur, act, now) {
    if (cur.phase !== 'playing') return null; const live = (cur.order || []).filter(p => act.includes(p)); if (live.length === cur.order.length) return null;
    const st = copy(cur); if (!live.length || (!st.solo && live.length < 2)) { st.turnNo++; const o = finish(st, act); o.order = live.length ? live : cur.order; return o; }
    if (!live.includes(st.turn)) { advance(st, now, act); st.last = null; }
    st.order = live; return st;
  }
  const ranking = st => (st.order || []).slice().sort((a, b) => ((st.count || {})[b] || 0) - ((st.count || {})[a] || 0));
  /* Record solo : grille complète avec le moins de personnages, sinon le plus de cases. */
  const better = (a, b) => !b || a.c > b.c || (a.c === b.c && a.n < b.n);
  const api = { build, start, answer, pass, prune, finish, ranking, better, CELLS, HELP, INFO, help, SIZES, SHOW, LAST_OK };
  global.BingoCore = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
