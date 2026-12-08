// Contrôle du site généré (dist/) : liens internes, images, titres/descriptions, données structurées,
// sitemap, robots.txt et intégrité des fichiers à télécharger (identiques aux originaux).
// Usage : npm run build && npm run verify
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { lireThemes, lireRessources, lireProduits, Rapport } from './lib/content.mjs';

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

// Aucun fichier payant ou « documentaire » dans le site public (le PDF du kit reste sur Payhip)
const INTERDITES = /\.(pdf|zip|rar|7z|epub|mobi|docx?|xlsx?|pptx?)$/i;
let nbFichiers = 0;
for await (const f of fichiers(dist)) {
  nbFichiers++;
  if (INTERDITES.test(f)) probleme(path.relative(dist, f), 'fichier payant ou document interdit dans le site public (dist/)');
}

// Produits numériques : page de vente, liens Payhip, données structurées, bannière, page gratuite d'entrée
const decoder = (t) => t.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const lirePage = async (adresse) => fs.readFile(path.join(dist, adresse, 'index.html'), 'utf8').catch(() => null);
const produits = await lireProduits(racine, themes, rapport);
const ressourcesPubliees = ressources;
const accueil = await fs.readFile(path.join(dist, 'index.html'), 'utf8');
let nbLiensPayhip = 0;
for (const p of produits) {
  const nom = `/${p.slug}/`;
  const html = await lirePage(p.slug);
  if (!html) { probleme(nom, 'page produit absente'); continue; }
  if (!sitemap.includes(`${nom}`)) probleme(nom, 'absente du sitemap');
  const h1 = decoder(html.match(/<h1[^>]*>([^<]*)<\/h1>/)?.[1] ?? '');
  if (h1 !== p.h1) probleme(nom, `H1 « ${h1} » différent de celui attendu « ${p.h1} »`);
  const titre = decoder(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  if (titre !== p.titreSeo) probleme(nom, `title « ${titre} » différent de celui attendu`);
  const meta = decoder(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');
  if (p.descriptionSeo && meta !== p.descriptionSeo) probleme(nom, 'meta description différente de celle attendue');
  if (!html.includes(`>${p.boutonAchat}<`)) probleme(nom, `bouton « ${p.boutonAchat} » introuvable`);
  if (!/<link rel="canonical" href="https?:\/\/[^"]+\/[^"]*"/.test(html) || !html.includes(`${nom}"`)) probleme(nom, 'canonical de la page produit absente');
  if (!/<meta property="og:image" content="https?:\/\/[^"]+"/.test(html)) probleme(nom, 'image Open Graph absente');

  // Product + Offer, sans avis ni note inventés
  const jsonld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const produitLd = jsonld.flatMap((o) => (Array.isArray(o?.['@graph']) ? o['@graph'] : [o])).find((o) => o?.['@type'] === 'Product');
  if (!produitLd) probleme(nom, 'données structurées Product absentes');
  else {
    const o = produitLd.offers;
    if (!o || o['@type'] !== 'Offer') probleme(nom, 'Offer absente du Product');
    else {
      if (Number(o.price) !== p.prix) probleme(nom, `prix structuré ${o.price} ≠ ${p.prix}`);
      if (o.priceCurrency !== p.devise) probleme(nom, 'devise structurée incorrecte');
      if (new URL(String(o.url || 'x:')).pathname !== nom) probleme(nom, 'url de l’Offer ≠ page produit (Google attend l’adresse de la page qui affiche l’offre)');
    }
    for (const interdit of ['aggregateRating', 'review', 'ratingValue', 'reviewCount', 'priceValidUntil'])
      if (JSON.stringify(produitLd).includes(`"${interdit}"`)) probleme(nom, `« ${interdit} » présent dans les données structurées (rien ne doit être inventé)`);
  }

  // Images du produit
  for (const m of html.matchAll(/<img\b[^>]*\bsrc="(\/medias\/produits\/[^"]+)"/g)) if (!(await cibleExiste(m[1]))) probleme(nom, `visuel introuvable : ${m[1]}`);

  // Page gratuite d'entrée
  if (p.pageGratuite) {
    const g = p.pageGratuite;
    const gh = await lirePage(g.url);
    const gnom = `/${g.url}/`;
    if (!gh) probleme(gnom, 'page gratuite absente');
    else {
      if (!sitemap.includes(gnom)) probleme(gnom, 'absente du sitemap');
      const attendu = ressourcesPubliees.filter((r) => (r.themes ?? []).some((t) => (t.slug ?? t.nom ?? t) === g.theme.slug || (t.nom ?? t) === g.theme.nom)).length;
      const cartes = (gh.match(/<li class="card"|<article class="card"|class="card"/g) || []).length;
      if (cartes !== attendu) probleme(gnom, `${cartes} coloriage(s) affiché(s), ${attendu} attendu(s)`);
      const dl = (gh.match(/data-dl="coloriage"/g) || []).length;
      if (dl < attendu) probleme(gnom, `${dl} lien(s) de téléchargement direct, ${attendu} attendu(s)`);
      if (!/<a [^>]*href="\/kit-lutin-farceur-noel\/"/.test(gh) && !gh.includes(`href="${nom}"`)) probleme(gnom, 'aucun lien vers la page produit');
      if (!/"@type":"CollectionPage"|"@type":"ItemList"/.test(gh)) probleme(gnom, 'données structurées de collection absentes');
    }
    // Les fiches du thème renvoient vers la page gratuite (pas vers un ancien /themes/… supprimé)
    if (!accueil.includes(`href="/${g.url}/"`)) probleme('/', `aucun lien vers /${g.url}/`);
  }
  if (p.banniere && !accueil.includes(`href="${nom}"`)) probleme('/', `bannière : lien vers ${nom} absent de l’accueil`);
  if (p.banniere && accueil.indexOf('class="grid') !== -1 && accueil.indexOf(p.banniere.titre.replace(/&/g, '&amp;')) > accueil.indexOf('class="grid')) probleme('/', 'la bannière doit se trouver au-dessus du catalogue');
}

// Tous les liens Payhip du site : adresse officielle, nouvel onglet, UTM cohérents
const officiels = new Set(produits.map((p) => new URL(p.lienBase).origin + new URL(p.lienBase).pathname));
const origines = new Map();
for (const f of pagesHtml) {
  const html = await fs.readFile(f, 'utf8');
  const nom = '/' + path.relative(dist, f).replace(/index\.html$/, '');
  for (const m of html.matchAll(/<a\b[^>]*href="(https:\/\/payhip\.com[^"]*)"[^>]*>/g)) {
    nbLiensPayhip++;
    const url = new URL(decoder(m[1]));
    if (!officiels.has(url.origin + url.pathname)) probleme(nom, `lien Payhip non officiel : ${url.href}`);
    if (!/\btarget="_blank"/.test(m[0]) || !/\brel="[^"]*noopener/.test(m[0])) probleme(nom, 'lien Payhip sans target="_blank" rel="noopener"');
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) if (!url.searchParams.get(k)) probleme(nom, `lien Payhip sans ${k}`);
    const c = url.searchParams.get('utm_content');
    origines.set(c, (origines.get(c) || 0) + 1);
  }
}
if (produits.length && !nbLiensPayhip) probleme('site', 'aucun lien d’achat Payhip trouvé');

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
console.log(`Produits : ${produits.length} · liens Payhip : ${nbLiensPayhip} (${[...origines].map(([k, v]) => `${k} ${v}`).join(', ') || 'aucun'}) · ${nbFichiers} fichiers publics, aucun PDF/ZIP/document`);
console.log(`Poids : accueil ${ko(poidsAccueil)} (HTML) · miniatures ${ko(poidsMin)} au total (plus lourde : ${ko(maxMin)})`);
if (problemes.length) {
  console.error(`\n❌ ${problemes.length} problème(s) :\n- ${problemes.join('\n- ')}`);
  process.exit(1);
}
console.log('✅ Aucun problème détecté.');
