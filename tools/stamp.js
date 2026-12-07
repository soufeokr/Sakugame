#!/usr/bin/env node
/* 🔢 SAKUGAME — release stamper (run from the repo root: node tools/stamp.js)
   Bumps the build number EVERYWHERE it must stay in sync:
     • index.html  <meta name="saku-build" content="N">
     • index.html  every ?v=N cache-buster (css/js/favicon)
     • app.js      const SAKU_BUILD = 'N';
     • arena/index.html  ses ?v=N (Arena, ouverte dans une iframe)
     • index.html  numéro de version affiché sous SAKUGAME (#betaBadge) : 1.1.(N − 352)
     • sitemap.xml <lastmod>YYYY-MM-DD</lastmod>  (today — fresh signal for Google)
   Usage:  node tools/stamp.js            → auto-increment (49 → 50)
           node tools/stamp.js 51         → set explicitly
           node tools/stamp.js --check    → verify only (CI): exit 1 if inconsistent
*/
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const crypto = require('crypto');
// b355 : dans index.html, chaque ?v= est l'empreinte (hash) du fichier lui-même, plus le numéro de build.
// Ainsi une mise à jour ne fait retélécharger que les fichiers réellement modifiés (avant : les ~60 fichiers,
// soit ~2 Mo, à chaque version). Un fichier modifié sans relancer le stamper fait échouer --check.
const TAG_RE = /([A-Za-z0-9_.\/-]+\.(?:js|css|json|webmanifest|ico|png|webp|svg|jpg))\?v=([0-9a-f]+)/g;
const hashOf = f => { const p = path.join(ROOT, f); return fs.existsSync(p) ? crypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex').slice(0, 8) : null; };
const stampTags = h => h.replace(TAG_RE, (m, f, v) => { const x = hashOf(f); return x ? `${f}?v=${x}` : m; });
const badTags = h => [...h.matchAll(TAG_RE)].filter(m => { const x = hashOf(m[1]); return x && x !== m[2]; }).map(m => `${m[1]}?v=${m[2]} (attendu ${hashOf(m[1])})`);

const htmlPath = path.join(ROOT, 'index.html');
const appPath = path.join(ROOT, 'app.js');
const mapPath = path.join(ROOT, 'sitemap.xml');
const arenaPath = path.join(ROOT, 'arena', 'index.html');   // Arena : mêmes ?v=N que le site

let html = fs.readFileSync(htmlPath, 'utf8');
let app = fs.readFileSync(appPath, 'utf8');
let map = fs.readFileSync(mapPath, 'utf8');
let arena = fs.existsSync(arenaPath) ? fs.readFileSync(arenaPath, 'utf8') : null;

// Version publique : la b314 est le lancement de la 1.0 (22/11/2026), chaque
// mise à jour publiée ajoute 1 au dernier chiffre (b338 = 1.0.24, b339 = 1.0.25…).
// Pour changer de version (1.2…), change VERSION_MAJOR et mets VERSION_BASE au build de départ.
// 1.1 : à partir du build 352 (04/12/2026), 1.1.0, puis 1.1.1, 1.1.2…
const VERSION_MAJOR = '1.1';
const VERSION_BASE = 352;
const versionOf = n => VERSION_MAJOR + '.' + (n - VERSION_BASE);
const BADGE_RE = /(<span id="betaBadge" title="Sakugame )[^"]*(" data-noi18n>)[^<]*(<\/span>)/;

const metaMatch = html.match(/<meta name="saku-build" content="(\d+)">/);
const appMatch = app.match(/const SAKU_BUILD = '(\d+)';/);
const tags = [...html.matchAll(TAG_RE)];

if (!metaMatch || !appMatch) { console.error('❌ could not find build stamps'); process.exit(2); }

const cur = parseInt(metaMatch[1], 10);
const arg = process.argv[2];
const today = new Date().toISOString().slice(0, 10);

// ---------- CHECK mode (CI) ----------
if (arg === '--check') {
  const bad = [];
  const badge = html.match(BADGE_RE);
  if (!badge) bad.push('index.html : badge de version (#betaBadge) introuvable');
  else if (!badge[0].includes('Sakugame ' + versionOf(cur) + '"') || !badge[0].includes('>' + versionOf(cur) + '<')) bad.push(`index.html badge de version ≠ ${versionOf(cur)}`);
  if (appMatch[1] !== String(cur)) bad.push(`app.js SAKU_BUILD='${appMatch[1]}' ≠ meta '${cur}'`);
  badTags(html).forEach(t => bad.push('index.html ' + t + ' : relance node tools/stamp.js'));
  if (arena) [...arena.matchAll(/\?v=(\d+)/g)].forEach(m => { if (m[1] !== String(cur)) bad.push(`arena/index.html ?v=${m[1]} ≠ meta '${cur}'`); });
  const lm = (map.match(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/) || [])[1];
  if (!lm) bad.push('sitemap.xml has no <lastmod>');
  if (bad.length) { console.error('❌ STAMPS OUT OF SYNC:\n - ' + bad.join('\n - ')); process.exit(1); }
  console.log(`✅ stamps coherent — build ${cur}, version ${versionOf(cur)}${lm ? `, sitemap lastmod ${lm}` : ''}`);
  process.exit(0);
}

// ---------- BUMP mode ----------
const next = arg ? parseInt(arg, 10) : cur + 1;
if (!Number.isFinite(next) || next <= 0) { console.error('❌ bad build number: ' + arg); process.exit(2); }

html = html.replace(/(<meta name="saku-build" content=")\d+(">)/, `$1${next}$2`);
if (!BADGE_RE.test(html)) { console.error('❌ badge de version (#betaBadge) introuvable dans index.html'); process.exit(2); }
html = html.replace(BADGE_RE, `$1${versionOf(next)}$2${versionOf(next)}$3`);
app = app.replace(/const SAKU_BUILD = '\d+';/, `const SAKU_BUILD = '${next}';`);
map = map.replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${today}</lastmod>`);

fs.writeFileSync(appPath, app);   // app.js d'abord : son empreinte entre dans index.html
html = stampTags(html);
fs.writeFileSync(htmlPath, html);
fs.writeFileSync(mapPath, map);
if (arena) fs.writeFileSync(arenaPath, arena.replace(/\?v=\d+/g, `?v=${next}`));
console.log(`✅ build ${cur} → ${next} · version ${versionOf(next)} · ${tags.length} cache-busters · sitemap lastmod=${today}`);
