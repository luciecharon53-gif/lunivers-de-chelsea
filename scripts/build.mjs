// Générateur du site « L’Univers de Chelsea ».
// Lit content/ + uploads/ → écrit le site complet dans dist/.
// Usage : npm run build        (STRICT=1 npm run build : échoue au moindre avertissement)
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { lireReglages, lireThemes, lireRessources, Rapport, TYPES } from './lib/content.mjs';
import { traiterImage, enParallele, mosaiqueAccueil, icones } from './lib/images.mjs';
import { creerRendu } from './lib/templates.mjs';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(racine, 'dist');
const strict = process.env.STRICT === '1';
const debut = Date.now();
const rapport = new Rapport();

const ecrire = async (chemin, contenu) => {
  const cible = path.join(dist, chemin);
  await fs.mkdir(path.dirname(cible), { recursive: true });
  await fs.writeFile(cible, contenu);
};
const empreinte = async (fichier) => crypto.createHash('sha1').update(await fs.readFile(fichier)).digest('hex').slice(0, 8);

/** « owner/repo » extrait d'une adresse GitHub (https ou ssh), sans jamais conserver d'identifiants éventuels. */
function depotDepuisUrl(url) {
  const m = String(url || '').match(/github\.com[:/]+([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/);
  return m ? `${m[1]}/${m[2]}` : null;
}
const depotValide = (v) => /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(String(v || ''));

async function construireAdmin(site, reglages) {
  const depot =
    [process.env.ADMIN_GITHUB_REPO, reglages.depotGithub].find(depotValide) || depotDepuisUrl(process.env.REPOSITORY_URL);
  if (!depot) {
    rapport.avertir(
      'Administration : dépôt GitHub non détecté (pas de variable Netlify REPOSITORY_URL). ' +
        'Renseignez « depotGithub » dans site.config.json (ex. "mon-compte/univers-de-chelsea") — voir README.md.',
    );
  }
  const modele = await fs.readFile(path.join(racine, 'admin/config.template.yml'), 'utf8');
  const config = modele
    .replaceAll('__DEPOT_GITHUB__', depot || 'A-RENSEIGNER/depot-github')
    .replaceAll('__URL_DU_SITE__', site.url)
    .replaceAll('__NOM_DU_SITE__', site.nom);
  await ecrire('admin/config.yml', config);
  await fs.copyFile(path.join(racine, 'admin/index.html'), path.join(dist, 'admin/index.html'));

  // Sveltia CMS : fichier principal + modules chargés à la demande (les fichiers .map ne sont pas publiés).
  const sourceCms = path.join(racine, 'node_modules/@sveltia/cms/dist');
  await fs.copyFile(path.join(sourceCms, 'sveltia-cms.js'), path.join(dist, 'admin/sveltia-cms.js'));
  await fs.cp(path.join(sourceCms, 'chunks'), path.join(dist, 'admin/chunks'), {
    recursive: true,
    filter: (src) => !src.endsWith('.map'),
  });
  return depot;
}

async function main() {
  const reglages = await lireReglages(racine);
  const themesDef = await lireThemes(racine, rapport);
  const toutes = await lireRessources(racine, themesDef, rapport);
  const publiees = toutes.filter((r) => r.publie);
  const masquees = toutes.length - publiees.length;

  await fs.rm(dist, { recursive: true, force: true });
  await fs.mkdir(dist, { recursive: true });

  // 1. Images : miniatures/aperçus + copie fidèle des originaux
  await enParallele(publiees, 4, (r) => traiterImage(r, { racine, dist }));

  // 2. Regroupements (seuls les types et thèmes qui contiennent au moins une ressource ont une page)
  const types = Object.values(TYPES)
    .map((t) => ({ ...t, ressources: publiees.filter((r) => r.type === t.cle) }))
    .filter((t) => t.ressources.length);
  const themes = themesDef
    .map((t) => ({ ...t, ressources: publiees.filter((r) => r.themes.includes(t)) }))
    .filter((t) => t.ressources.length);
  for (const t of themesDef) if (!themes.some((x) => x.slug === t.slug)) rapport.avertir(`Thème « ${t.nom} » sans ressource publiée : aucune page générée.`);

  // 3. Réglages dérivés de l'environnement
  const url = (process.env.SITE_URL || reglages.siteUrl || process.env.URL || 'http://localhost:8080').replace(/\/+$/, '');
  const ga4 = process.env.GA_MEASUREMENT_ID || reglages.analytics.ga4;
  const gtm = process.env.GTM_CONTAINER_ID || reglages.analytics.gtm;
  let analytics = null;
  if (gtm) {
    if (/^GTM-[A-Z0-9]{4,}$/.test(gtm)) analytics = { fournisseur: 'gtm', id: gtm };
    else rapport.avertir('GTM_CONTAINER_ID invalide (format attendu : GTM-XXXXXXX) : mesure d’audience désactivée.');
  } else if (ga4) {
    if (/^G-[A-Z0-9]{4,}$/.test(ga4)) analytics = { fournisseur: 'ga4', id: ga4 };
    else rapport.avertir('GA_MEASUREMENT_ID invalide (format attendu : G-XXXXXXX) : mesure d’audience désactivée.');
  }

  // 4. Ressources statiques (CSS, JS, polices) avec empreinte pour le cache
  await fs.cp(path.join(racine, 'src/assets'), path.join(dist, 'assets'), { recursive: true });
  if (!analytics) await fs.rm(path.join(dist, 'assets/consent.js'), { force: true });
  const site = {
    nom: reglages.nom,
    slogan: reglages.slogan,
    url,
    analytics,
    versionCss: await empreinte(path.join(dist, 'assets/style.css')),
    versionJs: await empreinte(path.join(dist, 'assets/site.js')),
    versionConsent: analytics ? await empreinte(path.join(dist, 'assets/consent.js')) : '',
  };

  // 5. Pages
  const rendu = creerRendu({ site, themes, types, ressources: publiees });
  await mosaiqueAccueil(publiees, dist);
  await icones(path.join(racine, 'src/favicon.svg'), dist);
  await ecrire('index.html', rendu.accueil());
  for (const t of types) await ecrire(`${t.chemin}/index.html`, rendu.pageType(t));
  for (const t of themes) await ecrire(`themes/${t.slug}/index.html`, rendu.pageTheme(t));
  for (const r of publiees) await ecrire(`ressources/${r.slug}/index.html`, rendu.fiche(r));
  await ecrire('404.html', rendu.introuvable());
  await ecrire('sitemap.xml', rendu.sitemap());
  await ecrire('robots.txt', rendu.robots());

  // 6. Administration
  const depot = await construireAdmin(site, reglages);

  // 7. Bilan
  const droits = toutes.filter((r) => r.droitsAVerifier).length;
  console.log(
    [
      '',
      `✅ Site construit dans dist/ en ${((Date.now() - debut) / 1000).toFixed(1)} s`,
      `   ${publiees.length} ressources publiées (${types.map((t) => `${t.ressources.length} ${t.nomCourt}`).join(', ')}) · ${themes.length} thèmes`,
      `   ${masquees ? `${masquees} fiche(s) masquée(s) (publie: false)` : 'aucune fiche masquée'} · ${droits} fiche(s) avec droits à vérifier`,
      `   Adresse du site : ${url}${url.startsWith('http://localhost') ? ' (provisoire : définie automatiquement sur Netlify)' : ''}`,
      `   Mesure d'audience : ${analytics ? `${analytics.fournisseur.toUpperCase()} (${analytics.id}), après consentement` : 'non configurée'}`,
      `   Administration : ${depot ? `dépôt ${depot}` : 'dépôt non détecté'}`,
    ].join('\n'),
  );

  if (rapport.erreurs.length) {
    console.error(`\n${rapport.erreurs.length} fiche(s) ignorée(s) pour erreur — voir les messages ❌ ci-dessus.`);
  }
  if (strict && (rapport.erreurs.length || rapport.avertissements.length)) {
    console.error('Mode STRICT : build en échec.');
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
