// Traitement des images : l'ORIGINAL est copié tel quel (octet pour octet) pour le téléchargement ;
// seules les versions d'affichage (miniature, aperçu, image de partage) sont réduites.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const VERSION = 'v1'; // à changer si les réglages ci-dessous changent (invalide le cache)

export const TAILLES = {
  miniature: { max: 520, qualite: 80 }, // grille du catalogue
  apercu: { max: 1000, qualite: 82 }, // fiche détaillée
  social: { largeur: 1200, hauteur: 630, qualite: 82 }, // aperçu Facebook / WhatsApp (JPEG)
};

async function genererDerives(ressource, dossierSortie) {
  const entree = () => sharp(ressource.cheminImage, { limitInputPixels: 120e6 }).rotate();

  const meta = await sharp(ressource.cheminImage).metadata();
  const pivote = (meta.orientation ?? 1) >= 5;
  const original = { largeur: pivote ? meta.height : meta.width, hauteur: pivote ? meta.width : meta.height };

  const miniature = await entree()
    .resize({ width: TAILLES.miniature.max, height: TAILLES.miniature.max, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: TAILLES.miniature.qualite, effort: 5 })
    .toFile(path.join(dossierSortie, 'miniature.webp'));

  const apercu = await entree()
    .resize({ width: TAILLES.apercu.max, height: TAILLES.apercu.max, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: TAILLES.apercu.qualite, effort: 5 })
    .toFile(path.join(dossierSortie, 'apercu.webp'));

  // Image de partage : l'image entière, centrée sur fond blanc (pas de recadrage).
  await entree()
    .resize({ width: TAILLES.social.largeur, height: TAILLES.social.hauteur, fit: 'contain', background: '#ffffff' })
    .flatten({ background: '#ffffff' })
    .jpeg({ quality: TAILLES.social.qualite, mozjpeg: true })
    .toFile(path.join(dossierSortie, 'social.jpg'));

  const info = {
    original,
    miniature: { largeur: miniature.width, hauteur: miniature.height },
    apercu: { largeur: apercu.width, hauteur: apercu.height },
  };
  await fs.writeFile(path.join(dossierSortie, 'info.json'), JSON.stringify(info));
  return info;
}

/** Produit les fichiers d'une ressource dans dist/ (avec cache local dans .cache/). */
export async function traiterImage(ressource, { racine, dist }) {
  const octets = await fs.readFile(ressource.cheminImage);
  const empreinte = crypto.createHash('sha1').update(octets).update(VERSION).digest('hex').slice(0, 16);
  const dossierCache = path.join(racine, '.cache', 'images', empreinte);

  let info;
  try {
    info = JSON.parse(await fs.readFile(path.join(dossierCache, 'info.json'), 'utf8'));
  } catch {
    await fs.mkdir(dossierCache, { recursive: true });
    info = await genererDerives(ressource, dossierCache);
  }

  const s = ressource.slug;
  const cibles = [
    ['miniature.webp', `medias/miniatures/${s}.webp`],
    ['apercu.webp', `medias/apercus/${s}.webp`],
    ['social.jpg', `medias/social/${s}.jpg`],
  ];
  for (const [source, cible] of cibles) {
    await fs.mkdir(path.dirname(path.join(dist, cible)), { recursive: true });
    await fs.copyFile(path.join(dossierCache, source), path.join(dist, cible));
  }
  // Original : copie fidèle, nom propre.
  const cibleOriginal = `telechargements/${s}.${ressource.ext}`;
  await fs.mkdir(path.join(dist, 'telechargements'), { recursive: true });
  await fs.writeFile(path.join(dist, cibleOriginal), octets);

  Object.assign(ressource, {
    largeur: info.original.largeur,
    hauteur: info.original.hauteur,
    octets: octets.length,
    miniature: { url: `/medias/miniatures/${s}.webp`, ...info.miniature },
    apercu: { url: `/medias/apercus/${s}.webp`, ...info.apercu },
    socialUrl: `/medias/social/${s}.jpg`,
    telechargement: `/${cibleOriginal}`,
    nomFichier: `${s}.${ressource.ext}`,
  });
}

/** Exécute `fn` sur chaque élément avec au plus `n` traitements simultanés. */
export async function enParallele(elements, n, fn) {
  let i = 0;
  const travailleurs = Array.from({ length: Math.min(n, elements.length) }, async () => {
    while (i < elements.length) {
      const element = elements[i++];
      await fn(element);
    }
  });
  await Promise.all(travailleurs);
}

/** Image de partage par défaut (accueil et pages de catégories) : mosaïque de miniatures sur fond crème. */
export async function mosaiqueAccueil(ressources, dist, nomSortie = 'accueil') {
  const choix = [];
  const pas = Math.max(1, Math.floor(ressources.length / 8));
  for (let i = 0; i < ressources.length && choix.length < 8; i += pas) choix.push(ressources[i]);
  const L = 1200, H = 630, cols = 4, lignes = 2, marge = 24, gout = 18;
  const cote = Math.floor((L - 2 * marge - (cols - 1) * gout) / cols); // ≈ 270
  const calques = [];
  for (let i = 0; i < choix.length; i++) {
    const r = choix[i];
    const tuile = await sharp(path.join(dist, r.miniature.url.slice(1)))
      .resize({ width: cote - 16, height: cote - 16, fit: 'inside' })
      .flatten({ background: '#ffffff' })
      .toBuffer();
    const fond = await sharp({ create: { width: cote, height: cote, channels: 3, background: '#ffffff' } })
      .composite([{ input: tuile, gravity: 'centre' }])
      .png()
      .toBuffer();
    const x = marge + (i % cols) * (cote + gout);
    const y = Math.floor((H - lignes * cote - (lignes - 1) * gout) / 2) + Math.floor(i / cols) * (cote + gout);
    calques.push({ input: fond, left: x, top: y });
  }
  await fs.mkdir(path.join(dist, 'medias/social'), { recursive: true });
  await sharp({ create: { width: L, height: H, channels: 3, background: '#fff1dc' } })
    .composite(calques)
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(path.join(dist, `medias/social/${nomSortie}.jpg`));
}

/** Icônes du site : favicon.ico (PNG 32 px emballé en ICO) et apple-touch-icon.png. */
export async function icones(sourceSvg, dist) {
  const svg = await fs.readFile(sourceSvg);
  const png32 = await sharp(svg, { density: 384 }).resize(32, 32).png().toBuffer();
  const entete = Buffer.alloc(22);
  entete.writeUInt16LE(0, 0); // réservé
  entete.writeUInt16LE(1, 2); // type : icône
  entete.writeUInt16LE(1, 4); // une image
  entete.writeUInt8(32, 6); // largeur
  entete.writeUInt8(32, 7); // hauteur
  entete.writeUInt16LE(1, 10); // plans
  entete.writeUInt16LE(32, 12); // bits par pixel
  entete.writeUInt32LE(png32.length, 14); // taille des données
  entete.writeUInt32LE(22, 18); // décalage des données
  await fs.writeFile(path.join(dist, 'favicon.ico'), Buffer.concat([entete, png32]));
  await sharp(svg, { density: 384 }).resize(180, 180).flatten({ background: '#fff4e0' }).png().toFile(path.join(dist, 'apple-touch-icon.png'));
  await fs.copyFile(sourceSvg, path.join(dist, 'favicon.svg'));
}

/** Visuels d'un produit numérique : version web du visuel, couverture (bannière/encart), aperçus et image de partage.
 *  Seules des versions d'affichage sont publiées : aucun fichier payant n'est copié dans dist/. */
export async function traiterImagesProduit(p, { dist }) {
  const s = p.slug;
  const sortie = async (nom) => {
    const cible = path.join(dist, 'medias/produits', nom);
    await fs.mkdir(path.dirname(cible), { recursive: true });
    return cible;
  };
  const webp = async (chemin, nom, max, qualite) => {
    const info = await sharp(chemin, { limitInputPixels: 120e6 })
      .rotate()
      .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: qualite, effort: 5 })
      .toFile(await sortie(nom));
    return { url: `/medias/produits/${nom}`, largeur: info.width, hauteur: info.height };
  };
  p.visuel.web = await webp(p.visuel.chemin, `${s}-visuel.webp`, 1200, 84);
  p.couverture.web = await webp(p.couverture.chemin, `${s}-couverture.webp`, 560, 84);
  for (const [i, a] of p.apercus.entries()) a.web = await webp(a.chemin, `${s}-apercu-${i + 1}.webp`, 1000, 82);

  // Image de partage : le visuel entier, centré sur le fond vert sapin du kit (pas de recadrage).
  const fond = '#235039';
  await sharp(p.visuel.chemin, { limitInputPixels: 120e6 })
    .rotate()
    .resize({ width: 1200, height: 630, fit: 'contain', background: fond })
    .flatten({ background: fond })
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(await sortie(`${s}-partage.jpg`));
  p.partageUrl = `/medias/produits/${s}-partage.jpg`;
}
