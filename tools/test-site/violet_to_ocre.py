"""Version test : repère dans les feuilles de style les déclarations violettes de l'interface et les réécrit en ocre.
Usage : python3 violet_to_ocre.py fichier.css [...] > theme-ocre.css"""
import re,colorsys,sys
def hsl(r,g,b): return colorsys.rgb_to_hls(r/255,g/255,b/255)
def vio(r,g,b):
    hh,l,s=hsl(r,g,b); return 0.68<=hh<=0.86 and s>0.30 and l>0.12
def parse_hex(h):
    h=h.lstrip('#'); a=''
    if len(h) in (3,4): h=''.join(c*2 for c in h)
    if len(h)==8: a=h[6:]; h=h[:6]
    return int(h[0:2],16),int(h[2:4],16),int(h[4:6],16),a
def to_ocre(r,g,b):
    # garde la luminosité, passe la teinte à l'ocre (h≈0.105) en gardant une saturation chaude
    hh,l,s=hsl(r,g,b); nr,ng,nb=colorsys.hls_to_rgb(0.105,l,min(1,max(0.55,s*0.9)))
    return round(nr*255),round(ng*255),round(nb*255)
def fix(body):
    def hx(m):
        r,g,b,a=parse_hex(m.group(0))
        if not vio(r,g,b): return m.group(0)
        nr,ng,nb=to_ocre(r,g,b); return '#%02x%02x%02x%s'%(nr,ng,nb,a)
    def rg(m):
        r,g,b=int(m.group(2)),int(m.group(3)),int(m.group(4))
        if not vio(r,g,b): return m.group(0)
        nr,ng,nb=to_ocre(r,g,b); return '%s(%d,%d,%d'%(m.group(1),nr,ng,nb)
    body=re.sub(r'#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3,4}\b',hx,body)
    body=re.sub(r'(rgba?)\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)',rg,body)
    return body
SKIP=re.compile(r'rarit|epic|mythic|myth\b|is-myth|gem|undercover|codename|cn-|data-game|hoshi|strongest|\.gm\b|\.gm\[|\.gm |pack|portal|pi-|pp-|rank|tier|r-epic|legend|special|holo|spy|mask|mrwhite|petal|flower|chat-|bomb|blur|hotcold|race|saku-stars|lv-|card-v2|ac-back|showcase|show-|\.ac-|acard|fusion|famc|fam-|st-|status|venom|seal|prison|para|burn|freeze|mark|taunt|counter|fx-|aura|eveil|psych|rkstep|rwprize|bigplay\.casual\.friend|sakuraBg|sk-browse|sk-draw-gauge|skf-bar|sk-door-coll|player-pop-bar|ac-prog-bar|anime-bar|edition|@keyframes|^from$|^to$|\d+%$|ln-beta|trade-mine-lv|notif-kind|game-|guess|battle|snapshot|wanted|detective|codenames|\.r-|level-|xp',re.I)
out=[]
for f in sys.argv[1:]:
    s=open(f).read()
    # retirer les blocs @keyframes
    s=re.sub(r'@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}','',s)
    for r in re.findall(r'[^{}]+\{[^{}]*\}',s):
        head=r.split('{',1)[0]; body=r[len(head):]
        h=re.sub(r'/\*.*?\*/','',head,flags=re.S).strip()
        if not h or h.startswith('@') or SKIP.search(h): continue
        nb=fix(body)
        if nb!=body:
            # ne garder que les déclarations modifiées
            decls=[d for d in nb.strip('{}').split(';') if d.strip()]
            olds=[d for d in body.strip('{}').split(';') if d.strip()]
            ch=[n.strip() for n,o in zip(decls,olds) if n!=o]
            if ch: out.append(h+'{'+';'.join(c if '!important' in c else c+'!important' for c in ch)+'}')
print('\n'.join(out))
