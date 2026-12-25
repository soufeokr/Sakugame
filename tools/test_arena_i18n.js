/* Arena : chaque texte marqué $t('…') ou $v('…') doit avoir sa traduction anglaise et espagnole,
   et chaque technique (signatures.js) écrite en français aussi. Lancer : node tools/test_arena_i18n.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..', 'arena'), read = f => fs.readFileSync(path.join(dir, f), 'utf8');
const w = {}; w.window = w; vm.createContext(w);
vm.runInContext(read('i18n-en.js'), w); vm.runInContext(read('i18n-es.js'), w); vm.runInContext(read('signatures.js'), w);
const D = w.ARENA_I18N, bad = [], has = (l, s) => Object.prototype.hasOwnProperty.call(D[l], s);
let n = 0;
for (const f of ['engine.js', 'ui.js', 'apply.js']) {
  const src = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''), rx = /\$[tv]\(('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")\)/g; let m;
  while ((m = rx.exec(src))) { const s = vm.runInNewContext(m[1]); n++; for (const l of ['en', 'es']) if (!has(l, s)) bad.push(f + ' [' + l + '] ' + s.slice(0, 90)); }
  // texte français accentué oublié hors $t / $v (les règles du prototype, jamais affichées, sont exclues)
  const body = src.split('\n').filter(l => !/\b(titre|etat|texte): /.test(l)).join('\n').replace(rx, '');
  (body.match(/'(?:[^'\\\n]|\\.)*[éèêàùç](?:[^'\\\n]|\\.)*'/g) || []).forEach(s => bad.push(f + ' [non marqué] ' + s.slice(0, 90)));
}
for (const v of Object.values(w.ARENA_SIG)) for (const p of Array.isArray(v[0]) ? v : [v]) if (/[éèêàùç]|\b(de|du|des|le|la|les)\b| : /.test(p[1])) for (const l of ['en', 'es']) if (!has(l, p[1])) bad.push('signatures.js [' + l + '] ' + p[1]);
if (bad.length) { console.error('❌ Arena : ' + bad.length + ' texte(s) sans traduction\n' + [...new Set(bad)].join('\n')); process.exit(1); }
console.log('✅ Arena : ' + n + ' textes traduits en anglais et en espagnol');
