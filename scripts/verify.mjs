// Contrôle du site généré (dist/) : liens internes, images, titres/descriptions, données structurées,
// sitemap, robots.txt et intégrité des fichiers à télécharger (identiques aux originaux).
// Usage : npm run build && npm run verify
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { lireThemes, lireRessources, Rapport } from './lib/content.mjs';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(racine, 'dist');
const problemes = [];
const probleme = (page, msg) => problemes.push(`${page} : ${msg}`);
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

async function* fichiers(dossier) {
  for (const e of await fs.readdir(dossier, { withFileTypes: true })) {
    const chemin = path.join(dossier, e.name);
    if (e.isDirectory()) yield* fichiers(chemin);
    else yield chemin;
  }
}
const existe = async (chemin) => !!(await fs.stat(chemin).catch(() => null));

/** Une adresse interne (« /ressources/x/ », « /assets/a.css?v=1 ») pointe-t-elle vers un fichier de dist ? */
async function cibleExiste(href) {
  const propre = decodeURIComponent(href.split('#')[0].split('?')[0]);
  if (!propre) return true;
  const chemin = path.join(dist, propre);
  if (!chemin.startsWith(dist)) return false;
  const st = await fs.stat(chemin).catch(() => null);
  if (!st) return false;
  return st.isDirectory() ? existe(path.join(chemin, 'index.html')) : true;
}

const pagesHtml = [];
for await (const f of fichiers(dist)) if (f.endsWith('.html') && !f.includes(`${path.sep}admin${path.sep}`)) pagesHtml.push(f);

const titres = new Map();
let nbLiens = 0, nbImages = 0, nbJsonLd = 0;
for (const f of pagesHtml) {
  const rel = path.relative(dist, f);
  const html = await fs.readFile(f, 'utf8');
  const nom = rel === 'index.html' ? '/' : `/${rel.replace(/index\.html$/, '')}`;

  if (!/<html lang="fr">/.test(html)) probleme(nom, 'attribut lang="fr" manquant');
  const h1 = html.match(/<h1[\s>]/g) || [];
  if (h1.length !== 1) probleme(nom, `${h1.length} balises h1 (attendu : 1)`);
  const titre = html.match(/<title>([^<]+)<\/title>/)?.[1]?.trim();
  if (!titre) probleme(nom, 'title manquant');
  else {
    if (titres.has(titre)) probleme(nom, `title identique à celui de ${titres.get(titre)}`);
    titres.set(titre, nom);
  }
  if (!/<meta name="description" content="[^"]{20,}"/.test(html)) probleme(nom, 'meta description absente ou trop courte');
  if (rel !== '404.html' && !/<link rel="canonical" href="https?:\/\/[^"]+"/.test(html)) probleme(nom, 'canonical absolue manquante');

  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    nbImages++;
    const balise = m[0];
    const alt = balise.match(/\balt="([^"]*)"/);
    if (!alt || !alt[1].trim()) probleme(nom, `image sans texte alternatif : ${balise.slice(0, 80)}`);
    if (!/\bwidth="\d+"/.test(balise) || !/\bheight="\d+"/.test(balise)) probleme(nom, 'image sans width/height (décalage de mise en page)');
  }
  for (const m of html.matchAll(/\b(?:href|src)="(\/[^"]*)"/g)) {
    nbLiens++;
    if (!(await cibleExiste(m[1]))) probleme(nom, `lien ou fichier introuvable : ${m[1]}`);
  }
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    nbJsonLd++;
    try {
      JSON.parse(m[1]);
    } catch {
      probleme(nom, 'JSON-LD invalide');
    }
  }
}

// Sitemap et robots.txt
const sitemap = await fs.readFile(path.join(dist, 'sitemap.xml'), 'utf8');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
for (const loc of locs) {
  const chemin = new URL(loc).pathname;
  if (!(await cibleExiste(chemin))) probleme('sitemap.xml', `adresse sans page : ${chemin}`);
}
const robots = await fs.readFile(path.join(dist, 'robots.txt'), 'utf8');
if (!/^Sitemap: https?:\/\/\S+\/sitemap\.xml$/m.test(robots)) probleme('robots.txt', 'ligne Sitemap manquante');
if (!/^Disallow: \/admin\/$/m.test(robots)) probleme('robots.txt', 'Disallow /admin/ manquant');

// Intégrité : chaque fichier à télécharger est identique à l'original du dépôt
const rapport = new Rapport();
const themes = await lireThemes(racine, rapport);
const ressources = (await lireRessources(racine, themes, rapport)).filter((r) => r.publie);
let identiques = 0;
const noms = new Set();
for (const r of ressources) {
  const cible = path.join(dist, 'telechargements', `${r.slug}.${r.ext}`);
  if (!(await existe(cible))) { probleme(r.slug, 'fichier de téléchargement absent'); continue; }
  if (sha(await fs.readFile(cible)) !== sha(await fs.readFile(r.cheminImage))) probleme(r.slug, 'le fichier à télécharger diffère de l’original');
  else identiques++;
  if (!(await existe(path.join(dist, 'ressources', r.slug, 'index.html')))) probleme(r.slug, 'fiche absente');
  if (!sitemap.includes(`/ressources/${r.slug}/`)) probleme(r.slug, 'absente du sitemap');
  if (noms.has(`${r.slug}.${r.ext}`)) probleme(r.slug, 'nom de fichier en double');
  noms.add(`${r.slug}.${r.ext}`);
}

// Poids
let poidsMin = 0, maxMin = 0;
for (const r of ressources) {
  const t = (await fs.stat(path.join(dist, 'medias/miniatures', `${r.slug}.webp`))).size;
  poidsMin += t;
  maxMin = Math.max(maxMin, t);
}
const poidsAccueil = (await fs.stat(path.join(dist, 'index.html'))).size;
const ko = (n) => `${Math.round(n / 1024)} Ko`;

console.log(`Pages HTML contrôlées : ${pagesHtml.length} · liens/fichiers internes : ${nbLiens} · images : ${nbImages} · blocs JSON-LD : ${nbJsonLd}`);
console.log(`Sitemap : ${locs.length} adresses · originaux identiques : ${identiques}/${ressources.length}`);
console.log(`Poids : accueil ${ko(poidsAccueil)} (HTML) · miniatures ${ko(poidsMin)} au total (plus lourde : ${ko(maxMin)})`);
if (problemes.length) {
  console.error(`\n❌ ${problemes.length} problème(s) :\n- ${problemes.join('\n- ')}`);
  process.exit(1);
}
console.log('✅ Aucun problème détecté.');
