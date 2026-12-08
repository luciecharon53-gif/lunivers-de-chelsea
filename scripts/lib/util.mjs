// Petits utilitaires partagés par le générateur de site.

/** Texte → identifiant d'URL : minuscules, sans accents, tirets. « Pat’ Patrouille » → « pat-patrouille ». */
export function slugify(texte) {
  return String(texte)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[’'`´]/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Texte → forme de recherche (sans accents ni ponctuation). Doit rester identique à `norm` dans src/assets/site.js. */
export function norm(texte) {
  return String(texte)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[’'`´]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Échappe le texte pour l'insérer dans du HTML (contenu ou attribut). */
export function esc(texte) {
  return String(texte)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** JSON sûr à placer dans une balise <script> (neutralise « </script> »). */
export function jsonPourScript(objet) {
  return JSON.stringify(objet)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

const nf = new Intl.NumberFormat('fr-FR');
export const entier = (n) => nf.format(n);

/** 1 572 864 → « 1,5 Mo » ; 850 000 → « 830 Ko ». */
export function taille(octets) {
  if (octets >= 1024 * 1024) return `${(octets / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`;
  return `${Math.max(1, Math.round(octets / 1024))} Ko`;
}

/** Date ISO (YYYY-MM-DD) ou null si la date est absente/invalide. */
export function dateIso(valeur) {
  if (!valeur) return null;
  const d = new Date(valeur);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** « un coloriage », « une activité »… pour les descriptions. */
export const MOT_AVEC_ARTICLE = {
  coloriage: 'un coloriage',
  activite: 'une activité',
  jeu: 'un jeu',
};
