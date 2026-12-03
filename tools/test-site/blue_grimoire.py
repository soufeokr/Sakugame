"""Version test : 6e portail « Grimoire rare » (gemme bleue). Appliqué par build_test.py sur les copies de test/.
Taux par carte : rare 55 %, épique 25 %, légendaire 15 %, mythique 4,9 %, spéciale 0,1 % (serveur : summon_blue)."""
import os, re

BLUE_COLORS = [('#e6ccff', '#d6f0ff'), ('#b17cf0', '#5fb6f2'), ('#7a3fd0', '#2a7bd4'), ('#3e1a7a', '#123b78'), ('#d9b8ff', '#abdfff')]


def patch(path, pairs, replace_once):
    with open(path, encoding='utf-8') as fh:
        s = fh.read()
    for old, new, label in pairs:
        s = replace_once(s, old, new, 'blue:' + label)
    with open(path, 'w', encoding='utf-8') as fh:
        fh.write(s)


def apply(test, replace_once):
    j = lambda f: os.path.join(test, f)

    patch(j('portal-rates.js'), [
        ("window.sakuPortalRates=Object.freeze([ordinary,special,ordinary,special,gem]);",
         "const blue=Object.freeze([0,0,55000,25000,15000,4900,100]);\n window.sakuPortalRates=Object.freeze([ordinary,special,ordinary,special,gem,blue]);", 'rates'),
    ], replace_once)

    patch(j('portal-timer.js'), [
        ("const KEYS=['basic','strongest','retro','cinema','gem'];", "const KEYS=['basic','strongest','retro','cinema','gem','blue'];", 'timer'),
    ], replace_once)

    patch(j('app.js'), [("const SUMMON_N = 5;", "const SUMMON_N = 6;", 'n')], replace_once)

    patch(j('lang.js'), [
        ('  "Special grimoire": {fr: "Grimoire spécial",es:"Grimorio especial"},\n',
         '  "Special grimoire": {fr: "Grimoire spécial",es:"Grimorio especial"},\n  "Rare grimoire": {fr: "Grimoire rare",es:"Grimorio raro"},\n'
         '  "Blue gem": {fr: "Gemme bleue",es:"Gema azul"},\n  "Rare to special cards only": {fr: "Uniquement des cartes rares à spéciales",es:"Solo cartas raras a especiales"},\n', 'lang'),
    ], replace_once)

    patch(j('portal-grimoire.js'), [
        ("const THEMES=['basic','strongest','retro','cinema','gem'];", "const THEMES=['basic','strongest','retro','cinema','gem','blue'];", 'themes'),
        ("gem:'Grimoire spécial'};", "gem:'Grimoire spécial',blue:'Grimoire rare'};", 'names'),
        ("gem:'SPÉCIAL'};", "gem:'SPÉCIAL',blue:'RARE'};", 'titles'),
        ("if(theme==='gem'){", "if(theme==='gem'||theme==='blue'){", 'mount'),
    ], replace_once)

    # Moteur des invocations : la gemme bleue suit le même chemin que la gemme d'invocation (index 4).
    patch(j('portal-summon.js'), [
        ("const keys=['basic','strongest','retro','cinema','gem'], names=['Basic','The Strongest','Retro','Cinéma','Grimoire spécial']",
         "const keys=['basic','strongest','retro','cinema','gem','blue'], names=['Basic','The Strongest','Retro','Cinéma','Grimoire spécial','Grimoire rare']", 'keys'),
        ("let gems=0,gemsUser=null,mythicPacks=0;", "let gems=0,gemsUser=null,mythicPacks=0,blueGems=0;\nconst gemsOf=i=>i===5?blueGems:gems;", 'vars'),
        ("setGems(inv&&inv.summon_gem);return gems}", "blueGems=Math.max(0,Number(inv&&inv.blue_gem)||0);setGems(inv&&inv.summon_gem);return gems}", 'inv'),
        ("window.sakuPortalGems=()=>uid()?gems:null;", "window.sakuPortalGems=()=>uid()?gems:null;window.sakuPortalBlueGems=()=>uid()?blueGems:null;", 'expose'),
        ("const gem=i===4,", "const gem=i>=4,", 'confirm-gem'),
        ("row(L3('Coût','Cost','Coste'),escH(L3('1 gemme d’invocation','1 summoning gem','1 gema de invocación')))+row(L3('Gemmes restantes','Gems left','Gemas restantes'),nfmt(gems)+' → '+nfmt(Math.max(0,gems-1)));",
         "row(L3('Coût','Cost','Coste'),escH(i===5?L3('1 gemme bleue','1 blue gem','1 gema azul'):L3('1 gemme d’invocation','1 summoning gem','1 gema de invocación')))+row(L3('Gemmes restantes','Gems left','Gemas restantes'),nfmt(gemsOf(i))+' → '+nfmt(Math.max(0,gemsOf(i)-1)));", 'confirm-rows'),
        ("const what=gem?L3(", "const what=i===5?L3('1 booster · 10 cartes rares ou mieux','1 booster · 10 rare or better cards','1 sobre · 10 cartas raras o mejores'):gem?L3(", 'confirm-what'),
        ("(gem?escH(L3('Utiliser 1 gemme','Use 1 gem','Usar 1 gema')):", "(gem?escH(i===5?L3('Utiliser 1 gemme bleue','Use 1 blue gem','Usar 1 gema azul'):L3('Utiliser 1 gemme','Use 1 gem','Usar 1 gema')):", 'confirm-btn'),
        ("if(![0,1,2,3,4].includes(i)||![1,5].includes(n)||(i===4&&n!==1))", "if(![0,1,2,3,4,5].includes(i)||![1,5].includes(n)||(i>=4&&n!==1))", 'buy-check'),
        ("if(i===4){await refreshGems();if(gems<1){notice('nogem');return}}", "if(i>=4){await refreshGems();if(gemsOf(i)<1){notice(i===5?'noblue':'nogem');return}}", 'buy-gems'),
        ("if(result.portal==='gem'&&Number.isInteger(Number(result.gems)))setGems(Number(result.gems));",
         "if(result.portal==='gem'&&Number.isInteger(Number(result.gems)))setGems(Number(result.gems));if(result.portal==='blue'&&Number.isInteger(Number(result.blue_gems))){blueGems=Number(result.blue_gems);refreshDashboard();}", 'buy-result'),
        ("e&&e.message==='no_gem'?'nogem':'error');if(i===4)", "e&&e.message==='no_gem'?(i===5?'noblue':'nogem'):'error');if(i>=4)", 'buy-error'),
        ("if(result.portal!=='gem')pity=", "if(result.portal!=='gem'&&result.portal!=='blue')pity=", 'pity'),
        ("nogem:'Il te faut une gemme d’invocation pour ouvrir le grimoire spécial.',", "nogem:'Il te faut une gemme d’invocation pour ouvrir le grimoire spécial.',noblue:'Il te faut une gemme bleue pour ouvrir le grimoire rare. Gagne-la dans les récompenses d’Arena.',", 'msg-fr'),
        ("nogem:'You need a summoning gem to open the special grimoire.',", "nogem:'You need a summoning gem to open the special grimoire.',noblue:'You need a blue gem to open the rare grimoire. Earn it in the Arena rewards.',", 'msg-en'),
        ("nogem:'Necesitas una gema de invocación para abrir el grimorio especial.',", "nogem:'Necesitas una gema de invocación para abrir el grimorio especial.',noblue:'Necesitas una gema azul para abrir el grimorio raro. Gánala en las recompensas de Arena.',", 'msg-es'),
    ], replace_once)

    # Appel serveur : 'blue' -> summon_blue (même forme de réponse que summon_gem).
    patch(j('supabase-client.js'), [
        ('t==="gem"?await L.rpc("summon_gem",{p_request:i.request})', 't==="gem"||t==="blue"?await L.rpc(t==="blue"?"summon_blue":"summon_gem",{p_request:i.request})', 'rpc'),
    ], replace_once)

    # Panneau et fenêtre d'infos du portail.
    with open(j('portal-info.js'), encoding='utf-8') as fh:
        s = fh.read()
    s = replace_once(s, "names=['Basic','The Strongest','Retro','Cinéma','Grimoire spécial'], keys=['basic','strongest','retro','cinema','gem'], desc=['basic','strong','retro','cinema','gem'];",
                     "names=['Basic','The Strongest','Retro','Cinéma','Grimoire spécial','Grimoire rare'], keys=['basic','strongest','retro','cinema','gem','blue'], desc=['basic','strong','retro','cinema','gem','blue'];", 'blue:info-names')
    words = {
        "tags:['Classic','Special edition','Before 2000','Cinema','Summoning gem'],":
            "tags:['Classic','Special edition','Before 2000','Cinema','Summoning gem','Blue gem'],blue:'The rare grimoire holds rare cards or better, from every portal. Blue gems are earned in the Arena rewards.',blueGems:'Blue gems',blueOne:'Summon · 1 blue gem',blueSub:'10 cards, rare or better',blueHow:'How to get blue gems: top tier of the weekly Arena rewards, or top 100 of the month in ranked Arena.',blueRatesNote:'Fixed rates, no guarantee. 10 cards per blue gem.',",
        "tags:['Classique','Édition spéciale','Avant 2000','Cinéma','Gemme d’invocation'],":
            "tags:['Classique','Édition spéciale','Avant 2000','Cinéma','Gemme d’invocation','Gemme bleue'],blue:'Le grimoire rare ne contient que des cartes rares ou mieux, de tous les portails. Les gemmes bleues se gagnent dans les récompenses d’Arena.',blueGems:'Gemmes bleues',blueOne:'Invoquer · 1 gemme bleue',blueSub:'10 cartes, rares ou mieux',blueHow:'Comment obtenir des gemmes bleues : dernier palier des récompenses de la semaine d’Arena, ou top 100 du mois en partie classée.',blueRatesNote:'Taux fixes, sans garantie. 10 cartes par gemme bleue.',",
        "tags:['Clásico','Edición especial','Antes de 2000','Cine','Gema de invocación'],":
            "tags:['Clásico','Edición especial','Antes de 2000','Cine','Gema de invocación','Gema azul'],blue:'El grimorio raro solo contiene cartas raras o mejores, de todos los portales. Las gemas azules se ganan en las recompensas de Arena.',blueGems:'Gemas azules',blueOne:'Invocar · 1 gema azul',blueSub:'10 cartas, raras o mejores',blueHow:'Cómo conseguir gemas azules: último nivel de las recompensas semanales de Arena, o top 100 del mes en partidas clasificatorias.',blueRatesNote:'Probabilidades fijas, sin garantía. 10 cartas por gema azul.',",
    }
    for old, new in words.items():
        s = replace_once(s, old, new, 'blue:info-words')
    s = replace_once(s, "  function pool(i){\n    if(typeof ENCYCLOPEDIA==='undefined'||!ENCYCLOPEDIA.list)return null;\n    if(i===GEM){",
                     "  const BLUE_SVG=" + "".join(".replace(/%s/g,'%s')" % c for c in BLUE_COLORS).join(['GEM_SVG', ';\n']) +
                     "  function pool(i){\n    if(typeof ENCYCLOPEDIA==='undefined'||!ENCYCLOPEDIA.list)return null;\n"
                     "    if(i===5){const seen=new Set(),out=[];[0,1,2,3].forEach(k=>(pool(k)||[]).forEach(c=>{if(['rare','epic','legendary','mythic','special'].includes(c.rarity)&&!seen.has(c.id)){seen.add(c.id);out.push(c);}}));return out;}\n"
                     "    if(i===GEM){", 'blue:info-pool')
    old_block = s[s.index('  function gemBlock(){'):s.index('  function renderPanel(i){')]
    new_block = ("  function gemBlock(i){\n    const B=i===5,w=get(),n=B?(window.sakuPortalBlueGems?window.sakuPortalBlueGems():null):gemCount(),have=signed()&&n>0;\n"
                 "    return '<div class=\"pp-gems'+(B?' pp-gems-blue':'')+'\">'+(B?BLUE_SVG:GEM_SVG)+'<div><small>'+esc(B?w.blueGems:w.gems)+'</small><b>'+(signed()&&n!==null?num(n):'—')+'</b><span>'+esc(have?w.gemHave:w.gemNone)+'</span></div></div>'+\n"
                 "      '<button type=\"button\" class=\"pp-buy-btn pp-gem-buy'+(B?' pp-blue-buy':'')+'\"'+(have?'':' disabled')+' onclick=\"sakuPortalBuy('+(B?5:GEM)+',1)\"><span class=\"pp-buy-n\">×1</span><span class=\"pp-buy-main\"><b>'+esc(B?w.blueOne:w.gemOne)+'</b><small>'+esc(B?w.blueSub:w.gemSub)+'</small></span></button>'+\n"
                 "      '<p class=\"pp-gem-how'+(B?' pp-blue-how':'')+'\">'+ic('i-sparkle')+'<span>'+esc(B?w.blueHow:w.gemHow)+'</span></p>';\n  }\n")
    s = s.replace(old_block, new_block, 1)
    s = replace_once(s, "(i===GEM?gemBlock()+", "(i>=GEM?gemBlock(i)+", 'blue:info-panel')
    s = replace_once(s, "if(i===GEM)return '<section class=\"pi-pane\" data-pane=\"rates\"", "if(i>=GEM)return '<section class=\"pi-pane\" data-pane=\"rates\"", 'blue:info-rates')
    s = replace_once(s, "esc(w.gemRatesNote)+'</p><p class=\"pi-note\">'+esc(w.gemHow)", "esc(i===5?w.blueRatesNote:w.gemRatesNote)+'</p><p class=\"pi-note\">'+esc(i===5?w.blueHow:w.gemHow)", 'blue:info-notes')
    s = replace_once(s, "(i===GEM?GEM_SVG.replace(", "(i>=GEM?(i===5?BLUE_SVG:GEM_SVG).replace(", 'blue:info-hero')
    if 'i===GEM' in s.replace("if(i===GEM){const seen", ''):
        raise SystemExit('build_test: i===GEM restant dans portal-info.js')
    with open(j('portal-info.js'), 'w', encoding='utf-8') as fh:
        fh.write(s)

    # Styles : on reprend les règles du grimoire spécial en bleu.
    with open(j('style.css'), encoding='utf-8') as fh:
        css = fh.read()
    sel = re.compile(r"(data-theme=gem|data-portal=gem|bg-gem)")
    out = []
    for rule in re.findall(r'[^{}]+\{[^{}]*\}', css):
        rule = re.sub(r'/\*.*?\*/', '', rule, flags=re.S)
        head = rule.split('{')[0]
        if sel.search(head):
            r = rule.strip().replace('data-theme=gem', 'data-theme=blue').replace('data-portal=gem', 'data-portal=blue').replace('.bg-gem', '.bg-blue')
            r = r.replace('177,124,240', '92,182,242').replace('201,162,255', '130,200,255')
            for a, b in [('#2a1748', '#132a52'), ('#120a24', '#08142b'), ('#24123f', '#112449'), ('#4a2a7a', '#1d4a86'), ('#120a22', '#07122a'),
                         ('#1f1238', '#0f2246'), ('#c9a2ff', '#8fd0ff'), ('#2f1857', '#123a6b'), ('#e2bd63', '#d9e6f2'), ('#8e6a24', '#6f86a3'), ('#f0d48a', '#e6f3ff')]:
                r = r.replace(a, b)
            out.append(r)
    out.append(".pp-gems-blue{border-color:rgba(130,200,255,.35);background:linear-gradient(120deg,rgba(42,123,212,.24),rgba(12,24,42,.6))}"
               ".pp-gems-blue svg{filter:drop-shadow(0 0 10px rgba(92,182,242,.7))}.pp-gems-blue small{color:#a9d3f2}.pp-gems-blue span{color:#c3dcef}"
               ".pp-blue-how{border-color:rgba(130,200,255,.35);color:#cfe3f2}.pp-blue-how .ic{color:#8fd0ff}"
               ".gm[data-theme=blue] .gm-hexgem polygon{filter:hue-rotate(-62deg) saturate(1.1)}"
               ".portal-tabs{grid-template-columns:repeat(6,minmax(0,1fr))}.portal-tab .portal-tab-text b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}")
    css += "\n/* Version test : grimoire rare (gemme bleue), copié du grimoire spécial. */\n" + "\n".join(out) + "\n"
    with open(j('style.css'), 'w', encoding='utf-8') as fh:
        fh.write(css)


def index(s, replace_once):
    """Ajoute le 6e portail dans test/index.html."""
    s = replace_once(s, '<div class="summon-bg bg-gem"></div></div>', '<div class="summon-bg bg-gem"></div><div class="summon-bg bg-blue"></div></div>', 'blue:bg')
    s = replace_once(s, '<span class="portal-tab-text"><b>Special grimoire</b><small>Summoning gem</small></span></button>\n',
                     '<span class="portal-tab-text"><b>Special grimoire</b><small>Summoning gem</small></span></button>\n'
                     '        <button type="button" class="portal-tab portal-tab-gem portal-tab-blue" data-portal="blue" onclick="summonSelect(5)" aria-current="false"><span class="portal-tab-glow" aria-hidden="true"></span><span class="portal-tab-text"><b>Rare grimoire</b><small>Blue gem</small></span></button>\n', 'blue:tab')
    s = replace_once(s, '<button type="button" class="summon-machine-button" data-theme="gem" onclick="summonSelect(4)" aria-label="Special grimoire" aria-current="false"></button>\n          </div>',
                     '<button type="button" class="summon-machine-button" data-theme="gem" onclick="summonSelect(4)" aria-label="Special grimoire" aria-current="false"></button>\n          </div>\n'
                     '          <div class="summon-slide" id="summon-blue" data-index="5">\n            <button type="button" class="summon-machine-button" data-theme="blue" onclick="summonSelect(5)" aria-label="Rare grimoire" aria-current="false"></button>\n          </div>', 'blue:slide')
    s = replace_once(s, '<h2>Special grimoire</h2><p>Epic to special cards only</p></div>',
                     '<h2>Special grimoire</h2><p>Epic to special cards only</p></div>\n'
                     '          <div class="summon-caption" data-index="5" hidden><div class="summon-caption-meta"><span>06 / 06</span><span>Blue gem</span></div><h2>Rare grimoire</h2><p>Rare to special cards only</p></div>', 'blue:caption')
    s = s.replace(' / 05</span>', ' / 06</span>')
    i = s.index('<div class="summon-pagination"')
    k = s.index('</div>', i)
    block = s[i:k]
    last = block.rindex('<button')
    s = s[:k] + block[last:].replace('summonSelect(4)', 'summonSelect(5)').replace('Special grimoire', 'Rare grimoire') + s[k:] if 'summonSelect(4)' in block[last:] else s
    if 'summonSelect(5)' not in s[i:s.index('</div>', i)]:
        raise SystemExit('build_test: pagination du grimoire rare introuvable')
    return s
