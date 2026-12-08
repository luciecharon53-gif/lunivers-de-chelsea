// Lecture et validation du contenu : réglages du site, thèmes, ressources.
import fs from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yaml';
import { slugify, norm, dateIso } from './util.mjs';

/** Les trois types de ressources. `cle` = valeur stockée dans les fiches (sans accent). */
export const TYPES = {
  coloriage: {
    cle: 'coloriage',
    libelle: 'Coloriage',
    pluriel: 'Coloriages',
    chemin: 'coloriages',
    h1: 'Coloriages à imprimer',
    nomCourt: 'coloriages',
  },
  activite: {
    cle: 'activite',
    libelle: 'Activité',
    pluriel: 'Activités',
    chemin: 'activites',
    h1: 'Activités à imprimer',
    nomCourt: 'activités',
  },
  jeu: {
    cle: 'jeu',
    libelle: 'Jeu',
    pluriel: 'Jeux',
    chemin: 'jeux',
    h1: 'Jeux à imprimer',
    nomCourt: 'jeux',
  },
};

const EXTENSIONS = { '.png': 'png', '.jpg': 'jpg', '.jpeg': 'jpg', '.webp': 'webp', '.gif': 'gif', '.avif': 'avif' };
export const MIME = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif' };

/** Accumulateur d'avertissements/erreurs de contenu. En mode strict (STRICT=1), toute erreur fait échouer le build. */
export class Rapport {
  constructor() {
    this.avertissements = [];
    this.erreurs = [];
  }
  avertir(msg) {
    this.avertissements.push(msg);
    console.warn(`⚠️  ${msg}`);
  }
  erreur(msg) {
    this.erreurs.push(msg);
    console.error(`❌ ${msg}`);
  }
}

export async function lireReglages(racine) {
  const brut = JSON.parse(await fs.readFile(path.join(racine, 'site.config.json'), 'utf8'));
  return {
    nom: brut.nom || 'Mon site',
    slogan: brut.slogan || '',
    siteUrl: (brut.siteUrl || '').replace(/\/+$/, ''),
    depotGithub: brut.depotGithub || '',
    masquerDroitsAVerifier: brut.masquerDroitsAVerifier === true,
    analytics: { ga4: brut.analytics?.ga4 || '', gtm: brut.analytics?.gtm || '' },
  };
}

export async function lireThemes(racine, rapport) {
  let doc;
  try {
    doc = YAML.parse(await fs.readFile(path.join(racine, 'content/themes.yml'), 'utf8'));
  } catch {
    rapport.avertir('content/themes.yml est introuvable ou illisible : aucun thème.');
    return [];
  }
  const themes = [];
  const vus = new Set();
  for (const t of doc?.themes ?? []) {
    const nom = typeof t === 'string' ? t.trim() : String(t?.nom ?? '').trim();
    if (!nom) continue;
    const slug = slugify(nom);
    if (!slug || vus.has(slug)) {
      rapport.avertir(`Thème en double ou invalide ignoré : « ${nom} ».`);
      continue;
    }
    vus.add(slug);
    themes.push({ nom, slug });
  }

  // Les thèmes dont un kit a besoin (page gratuite, encart commercial) sont créés automatiquement s'ils manquent :
  // une mise à jour n'a ainsi jamais besoin de remplacer content/themes.yml (qui peut avoir été modifié dans l'administration).
  try {
    const dossierProduits = path.join(racine, 'content/produits');
    for (const f of (await fs.readdir(dossierProduits)).filter((n) => /\.(ya?ml)$/i.test(n))) {
      let p;
      try { p = YAML.parse(await fs.readFile(path.join(dossierProduits, f), 'utf8')); } catch { continue; }
      if (!p || p.actif === false) continue;
      const voulus = [p.page_gratuite?.theme, ...(Array.isArray(p.themes_encart) ? p.themes_encart : [])];
      for (const v of voulus) {
        const nom = typeof v === 'string' ? v.trim() : '';
        const slug = slugify(nom);
        if (!slug || vus.has(slug)) continue;
        vus.add(slug);
        themes.push({ nom, slug });
      }
    }
  } catch {
    /* pas de dossier content/produits : rien à ajouter */
  }
  return themes;
}

/**
 * Lit toutes les fiches de content/ressources/*.yml.
 * Une fiche invalide est signalée puis ignorée (le reste du site se construit quand même).
 */
export async function lireRessources(racine, themes, rapport) {
  const dossier = path.join(racine, 'content/ressources');
  const fichiers = (await fs.readdir(dossier)).filter((f) => /\.(ya?ml)$/i.test(f)).sort();
  const parSlugTheme = new Map(themes.map((t) => [t.slug, t]));
  const ressources = [];
  const slugsVus = new Set();

  for (const fichier of fichiers) {
    const origine = `content/ressources/${fichier}`;
    let doc;
    try {
      doc = YAML.parse(await fs.readFile(path.join(dossier, fichier), 'utf8'));
    } catch (e) {
      rapport.erreur(`${origine} : YAML illisible (${e.message.split('\n')[0]}).`);
      continue;
    }
    if (!doc || typeof doc !== 'object') {
      rapport.erreur(`${origine} : fiche vide.`);
      continue;
    }

    const slug = slugify(fichier.replace(/\.(ya?ml)$/i, ''));
    const titre = String(doc.titre ?? '').trim().replace(/\s+/g, ' ');
    const type = String(doc.type ?? '').trim();
    const publie = doc.publie !== false; // publiée par défaut

    if (!slug) { rapport.erreur(`${origine} : nom de fichier invalide.`); continue; }
    if (slugsVus.has(slug)) { rapport.erreur(`${origine} : identifiant « ${slug} » déjà utilisé.`); continue; }
    if (!titre) { rapport.erreur(`${origine} : titre manquant.`); continue; }
    if (!TYPES[type]) { rapport.erreur(`${origine} : type « ${type} » inconnu (attendu : coloriage, activite ou jeu).`); continue; }

    // Résolution de l'image, sans jamais sortir du dépôt.
    const valeurImage = String(doc.image ?? '').trim();
    if (!valeurImage) { rapport.erreur(`${origine} : image manquante.`); continue; }
    const cheminImage = path.resolve(racine, valeurImage.replace(/^\/+/, ''));
    if (!cheminImage.startsWith(path.resolve(racine) + path.sep)) {
      rapport.erreur(`${origine} : chemin d'image non autorisé.`);
      continue;
    }
    const ext = EXTENSIONS[path.extname(cheminImage).toLowerCase()];
    if (!ext) { rapport.erreur(`${origine} : format d'image non pris en charge (${path.extname(cheminImage) || 'sans extension'}).`); continue; }
    try {
      await fs.access(cheminImage);
    } catch {
      rapport.erreur(`${origine} : fichier image introuvable (${valeurImage}).`);
      continue;
    }

    // Thèmes : on retrouve chaque nom dans themes.yml (insensible aux accents/apostrophes).
    const themesRessource = [];
    for (const nom of Array.isArray(doc.themes) ? doc.themes : []) {
      const t = parSlugTheme.get(slugify(nom));
      if (!t) {
        rapport.avertir(`${origine} : thème « ${nom} » absent de content/themes.yml, ignoré.`);
        continue;
      }
      if (!themesRessource.includes(t)) themesRessource.push(t);
    }

    slugsVus.add(slug);
    ressources.push({
      slug,
      titre,
      type,
      themes: themesRessource,
      cheminImage,
      ext,
      alt: String(doc.alt ?? '').trim(),
      titreSeo: String(doc.titre_seo ?? '').trim(),
      description: String(doc.description ?? '').trim().replace(/\s+/g, ' '),
      date: dateIso(doc.date),
      publie,
      droitsAVerifier: doc.droits_a_verifier === true,
      note: String(doc.note ?? '').trim(),
      recherche: norm([titre, TYPES[type].libelle, ...themesRessource.map((t) => t.nom)].join(' ')),
      source: origine,
    });
  }

  // Tri : plus récentes d'abord, puis ordre alphabétique des titres.
  ressources.sort((a, b) => {
    const da = a.date ?? '';
    const db = b.date ?? '';
    if (da !== db) return da < db ? 1 : -1;
    return a.titre.localeCompare(b.titre, 'fr');
  });
  return ressources;
}


// ---------------------------------------------------------------------------
// Produits numériques (kits payants vendus sur Payhip) : content/produits/*.yml
// Le PDF payant n'est JAMAIS dans ce dépôt public : seuls les visuels de présentation y figurent.
// ---------------------------------------------------------------------------

const EXT_VISUELS = { '.png': 'png', '.jpg': 'jpg', '.jpeg': 'jpg', '.webp': 'webp' };
/** Adresses qu'un produit ne peut pas prendre (elles existent déjà ou sont réservées par le site). */
const RESERVEES = new Set(['admin', 'assets', 'medias', 'telechargements', 'ressources', 'themes', '404', 'sitemap', 'robots', 'favicon', 'index', 'uploads', ...Object.values(TYPES).map((t) => t.chemin)]);

/** Liste de textes. Un élément qui n'est pas du texte (ex. une phrase contenant « : » non entre guillemets, lue comme un champ) est signalé. */
let alerteListe = null;
const liste = (v) =>
  (Array.isArray(v) ? v : [])
    .map((x) => {
      if (x !== null && typeof x === 'object' && alerteListe) alerteListe();
      return String(x ?? '').trim();
    })
    .filter(Boolean);
const texte = (v) => String(v ?? '').trim().replace(/\s+/g, ' ');

async function resoudreVisuel(racine, valeur, origine, rapport, etiquette) {
  const brut = String(valeur ?? '').trim();
  if (!brut) return null;
  const chemin = path.resolve(racine, brut.replace(/^\/+/, ''));
  if (!chemin.startsWith(path.resolve(racine) + path.sep)) {
    rapport.erreur(`${origine} : chemin d'image non autorisé (${etiquette}).`);
    return null;
  }
  const extension = path.extname(chemin).toLowerCase();
  if (!EXT_VISUELS[extension]) {
    rapport.erreur(`${origine} : « ${etiquette} » doit être une image PNG, JPG ou WebP (reçu : ${extension || 'sans extension'}). Un PDF payant ne doit jamais être placé dans ce dépôt public.`);
    return null;
  }
  try {
    await fs.access(chemin);
  } catch {
    rapport.erreur(`${origine} : fichier introuvable pour « ${etiquette} » (${brut}).`);
    return null;
  }
  return chemin;
}

/** Lit content/produits/*.yml. Un produit invalide est signalé puis ignoré. */
export async function lireProduits(racine, themes, rapport) {
  const dossier = path.join(racine, 'content/produits');
  let fichiers;
  try {
    fichiers = (await fs.readdir(dossier)).filter((f) => /\.(ya?ml)$/i.test(f)).sort();
  } catch {
    return [];
  }
  const parSlugTheme = new Map(themes.map((t) => [t.slug, t]));
  const produits = [];
  const adresses = new Set();

  for (const fichier of fichiers) {
    const origine = `content/produits/${fichier}`;
    alerteListe = () => rapport.erreur(`${origine} : une ligne de liste contient « : » et doit être mise entre guillemets.`);
    let doc;
    try {
      doc = YAML.parse(await fs.readFile(path.join(dossier, fichier), 'utf8'));
    } catch (e) {
      rapport.erreur(`${origine} : YAML illisible (${e.message.split('\n')[0]}).`);
      continue;
    }
    if (!doc || typeof doc !== 'object') { rapport.erreur(`${origine} : fiche produit vide.`); continue; }
    if (doc.actif === false) continue; // produit désactivé : aucune page, aucune bannière

    const nom = texte(doc.nom);
    if (!nom) { rapport.erreur(`${origine} : nom du produit manquant.`); continue; }
    const slug = slugify(doc.url || nom);
    if (!slug || RESERVEES.has(slug) || adresses.has(slug)) { rapport.erreur(`${origine} : adresse « /${slug}/ » invalide ou déjà utilisée.`); continue; }

    const prix = Number(String(doc.prix ?? '').replace(',', '.'));
    if (!Number.isFinite(prix) || prix < 0) { rapport.erreur(`${origine} : prix invalide.`); continue; }
    const devise = texte(doc.devise || 'EUR').toUpperCase();
    const prixTexte = devise === 'EUR' ? `${prix.toFixed(2).replace('.', ',')} €` : `${prix.toFixed(2)} ${devise}`;

    let lien;
    try {
      lien = new URL(String(doc.lien_achat ?? '').trim());
      if (lien.protocol !== 'https:') throw new Error('https requis');
    } catch {
      rapport.erreur(`${origine} : lien_achat invalide (adresse https complète attendue, ex. https://payhip.com/b/xxxxx).`);
      continue;
    }
    const campagne = slugify(doc.campagne || slug);

    const visuel = await resoudreVisuel(racine, doc.visuel, origine, rapport, 'visuel');
    if (!visuel) { if (!doc.visuel) rapport.erreur(`${origine} : visuel du produit manquant.`); continue; }
    const couverture = (await resoudreVisuel(racine, doc.couverture, origine, rapport, 'couverture')) || visuel;
    const apercus = [];
    for (const [i, a] of (Array.isArray(doc.apercus) ? doc.apercus : []).entries()) {
      const chemin = await resoudreVisuel(racine, a?.image, origine, rapport, `apercus[${i + 1}]`);
      if (chemin) apercus.push({ chemin, alt: texte(a?.alt) });
    }

    const themesEncart = [];
    for (const n of liste(doc.themes_encart)) {
      const t = parSlugTheme.get(slugify(n));
      if (t) themesEncart.push(t.slug);
      else rapport.avertir(`${origine} : thème « ${n} » (themes_encart) absent de content/themes.yml, ignoré.`);
    }

    const ban = doc.banniere && typeof doc.banniere === 'object' ? doc.banniere : null;
    const enc = doc.encart && typeof doc.encart === 'object' ? doc.encart : null;
    const pg = doc.page_gratuite && typeof doc.page_gratuite === 'object' ? doc.page_gratuite : null;
    const remplacer = (t) => texte(t).replaceAll('{prix}', prixTexte);

    let pageGratuite = null;
    if (pg) {
      const urlPage = slugify(pg.url || '');
      const theme = parSlugTheme.get(slugify(pg.theme || ''));
      if (!urlPage || RESERVEES.has(urlPage) || adresses.has(urlPage) || urlPage === slug) rapport.erreur(`${origine} : page_gratuite.url « /${urlPage}/ » invalide ou déjà utilisée : page ignorée.`);
      else if (!theme) rapport.erreur(`${origine} : page_gratuite.theme « ${pg.theme ?? ''} » absent de content/themes.yml : page ignorée.`);
      else {
        adresses.add(urlPage);
        pageGratuite = {
          url: urlPage,
          theme,
          nomCourt: texte(pg.nom_court) || theme.nom,
          h1: texte(pg.titre_h1) || `Coloriages gratuits : ${theme.nom}`,
          titreSeo: texte(pg.titre_seo),
          descriptionSeo: texte(pg.description_seo),
          intro: liste(pg.intro),
        };
      }
    }
    adresses.add(slug);

    const lienAchat = (origineClic) => {
      const u = new URL(lien);
      const defauts = { utm_source: 'lunivers-de-chelsea', utm_medium: 'site', utm_campaign: campagne, utm_content: origineClic };
      for (const [k, v] of Object.entries(defauts)) if (!u.searchParams.has(k)) u.searchParams.set(k, v);
      return u.toString();
    };

    produits.push({
      slug,
      nom,
      nomCourt: texte(doc.nom_court) || nom,
      prix,
      devise,
      prixTexte,
      lienBase: lien.toString(),
      lienAchat,
      boutonAchat: remplacer(doc.bouton_achat || 'Acheter mon kit – {prix}'),
      public: texte(doc.public),
      format: texte(doc.format),
      accroche: texte(doc.accroche),
      date: dateIso(doc.date),
      h1: texte(doc.titre_h1) || nom,
      titreSeo: texte(doc.titre_seo) || nom,
      descriptionSeo: texte(doc.description_seo),
      ageMin: Number.isFinite(Number(doc.age_min)) ? Number(doc.age_min) : null,
      ageMax: Number.isFinite(Number(doc.age_max)) ? Number(doc.age_max) : null,
      visuel: { chemin: visuel, alt: texte(doc.visuel_alt) || nom },
      couverture: { chemin: couverture, alt: texte(doc.couverture_alt) || texte(doc.visuel_alt) || nom },
      apercus,
      contenu: liste(doc.contenu),
      avantages: liste(doc.avantages),
      etapes: liste(doc.telechargement),
      faq: (Array.isArray(doc.faq) ? doc.faq : []).map((q) => ({ question: texte(q?.question), reponse: texte(q?.reponse) })).filter((q) => q.question && q.reponse),
      mention: texte(doc.mention_numerique),
      themesEncart,
      banniere: ban && ban.actif !== false ? { titre: texte(ban.titre), sousTitre: texte(ban.sous_titre), ligne: remplacer(ban.ligne), bouton: texte(ban.bouton) || 'Découvrir le kit' } : null,
      encart: enc ? { titre: texte(enc.titre), texte: texte(enc.texte), bouton: texte(enc.bouton) || 'Découvrir le kit' } : null,
      pageGratuite,
      source: origine,
    });
  }
  return produits;
}
