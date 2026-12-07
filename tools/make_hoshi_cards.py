#!/usr/bin/env python3
"""Ajoute des cartes Hoshi à hoshi-data.js à partir du modèle d'une carte existante (Chihiro).
Usage : python3 tools/make_hoshi_cards.py   (idempotent : une carte déjà présente est ignorée)
Chaque entrée : (nom, série, n° spécial). La photo doit exister dans Sakugame-pics/Hoshi/<nom>.jpg.
`FROM` : les nouvelles cartes n'apparaissent dans le site qu'à partir de cette date (début du Super Cinéma)."""
import re, json, os, sys
from urllib.parse import quote
ROOT = os.path.join(os.path.dirname(__file__), '..')
PATH = os.path.join(ROOT, 'hoshi-data.js')
FROM = '2026-12-07T23:00:00Z'          # 08/12/2026 00:00 heure de Paris
NEW = [
  ('Akaza',          'DEMON SLAYER',                  45),
  ('Fujino',         'LOOK BACK',                     46),
  ('Hobie Brown',    'SPIDER-MAN: SPIDER-VERSE',      47),
  ('Kaoru Touno',    "LE TUNNEL VERS L'ÉTÉ",          48),
  ('Mai Sakurajima', 'BUNNY GIRL SENPAI',             49),
  ('Maomao',         "LES CARNETS DE L'APOTHICAIRE",  50),
  ('Mima Kirigoe',   'PERFECT BLUE',                  51),
  ('Nagi Seishiro',  'BLUE LOCK',                     52),
  ('Rei Ayanami',    'EVANGELION',                    53),
  ('Ryusui Nanami',  'DR. STONE',                     54),
]
def slug(n): return 'hoshi_' + re.sub(r'[^a-z0-9]+', '_', n.lower()).strip('_')
def esc(t): return t.replace('&', '&amp;').replace('<', '&lt;')
# tailles de texte, déduites des 22 cartes existantes (largeur ≈ constante)
def name_fit(n, mini):
    if mini: return (min(31, 360 // n), '1.2')
    return (min(24, 300 // n), '3' if n <= 15 else '1.5')
def series_fit(n, mini):
    if mini: return ('15', '.6') if n <= 20 else ('12', '.6')
    return ('9', '2.3') if n <= 20 else (('9', '1.2') if n <= 26 else ('8', '1.2'))

s = open(PATH, encoding='utf8').read()
lines = s.split('\n')
m1 = re.match(r'var CARD_HOSHI=(\[.*\]);(.*)$', lines[1], re.S)
cards = json.loads(m1.group(1)); tail1 = m1.group(2)
m3 = re.match(r'var templates=(\{.*\});$', lines[3], re.S)
tpl = json.loads(m3.group(1))
base = tpl['hoshi_chihiro']; bc = next(c for c in cards if c['id'] == 'hoshi_chihiro')
have = {c['id'] for c in cards}
used = {c['specialNumber'] for c in cards}
added = 0
for name, series, num in NEW:
    cid = slug(name)
    if cid in have: continue
    assert num not in used, num
    cards.append({'id': cid, 'name': name, 'series': series,
      'image': 'https://raw.githubusercontent.com/soufeokr/Sakugame-pics/main/Hoshi/' + quote(name) + '.jpg',
      'rarity': 'special', 'edition': 'hoshi', 'collectibleOnly': True, 'specialNumber': num, 'from': FROM})
    out = []
    for idx, svg in enumerate(base):
        mini = idx == 1
        def fix(mt):
            attrs, txt = mt.group(1), mt.group(2)
            if txt == bc['name'].upper():
                sz, ls = name_fit(len(name), mini)
                attrs = re.sub(r'font-size="[^"]*"', 'font-size="%s"' % sz, attrs)
                attrs = re.sub(r'letter-spacing="[^"]*"', 'letter-spacing="%s"' % ls, attrs)
                return '<text%s>%s</text>' % (attrs, esc(name.upper()))
            if txt == bc['series'].upper():
                sz, ls = series_fit(len(series), mini)
                attrs = re.sub(r'font-size="[^"]*"', 'font-size="%s"' % sz, attrs)
                attrs = re.sub(r'letter-spacing="[^"]*"', 'letter-spacing="%s"' % ls, attrs)
                return '<text%s>%s</text>' % (attrs, esc(series))
            if re.fullmatch(r'#S-\d+', txt): return '<text%s>#S-%03d</text>' % (attrs, num)
            return mt.group(0)
        svg2 = re.sub(r'<text([^>]*)>([^<]*)</text>', fix, svg)
        svg2 = svg2.replace('Carte spéciale Hoshi : %s, %s' % (bc['name'], bc['series']), 'Carte spéciale Hoshi : %s, %s' % (name, esc(series)))
        assert svg2 != svg and name.upper() in svg2 and series.replace('&', '&amp;') in svg2
        out.append(svg2)
    tpl[cid] = out; added += 1
if not added: print('rien à ajouter'); sys.exit(0)
lines[1] = 'var CARD_HOSHI=' + json.dumps(cards, ensure_ascii=False, separators=(',', ':')) + ';' + tail1
# Cartes pas encore ouvertes : retirées de CARD_HOSHI (cartes, collection, jeux) tant que la date n'est pas passée.
GATE = "var HOSHI_PENDING=CARD_HOSHI.filter(function(c){return c.from&&Date.now()<Date.parse(c.from);});CARD_HOSHI=CARD_HOSHI.filter(function(c){return HOSHI_PENDING.indexOf(c)<0;});"
if GATE not in lines[1]: lines[1] += GATE
lines[3] = 'var templates=' + json.dumps(tpl, ensure_ascii=False, separators=(',', ':')) + ';'
open(PATH, 'w', encoding='utf8').write('\n'.join(lines))
print('ajoutées :', added)
