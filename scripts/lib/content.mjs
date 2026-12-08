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
