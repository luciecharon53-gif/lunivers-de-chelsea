// Liste les fiches dont les droits sont à vérifier avant toute diffusion publique ou commerciale,
// regroupées par personnage ou univers repéré dans la note de la fiche.
// Usage : npm run droits
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lireThemes, lireRessources, Rapport } from './lib/content.mjs';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rapport = new Rapport();
const themes = await lireThemes(racine, rapport);
const toutes = await lireRessources(racine, themes, rapport);
const aVerifier = toutes.filter((r) => r.droitsAVerifier);

const PERSONNAGES = [
  ['Dora l’exploratrice', /\bdora\b|\bdiego\b|babouche/i],
  ['Pat’ Patrouille', /pat[’' ]?\s?patrouille|\bsky\b|\bchase\b|\bliberty\b/i],
  ['Gabby et la Maison magique', /gabby|pandy/i],
  ['Yakari', /yakari/i],
  ['Minnie / Disney', /minnie|mickey|disney/i],
];

// Regroupement par personnage : un personnage = un thème dans le catalogue (Dora, Pat’ Patrouille, Yakari…).
const groupes = new Map();
for (const r of aVerifier) {
  // Personnage reconnu dans le titre ou la note ; à défaut, le premier thème de la fiche.
  const texte = `${r.titre} ${r.note ?? ''}`;
  const connu = PERSONNAGES.find(([, motif]) => motif.test(texte));
  const cle = connu ? connu[0] : (r.themes ?? []).map((t) => t.nom ?? t)[0] || 'Sans thème';
  if (!groupes.has(cle)) groupes.set(cle, []);
  groupes.get(cle).push(r);
}

const publiees = aVerifier.filter((r) => r.publie).length;
console.log(`${aVerifier.length} fiche(s) sur ${toutes.length} sont marquées « droits à vérifier » (${publiees} publiée(s), ${aVerifier.length - publiees} masquée(s)).\n`);
for (const [groupe, fiches] of [...groupes].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`■ ${groupe} — ${fiches.length} fiche(s)`);
  for (const r of fiches) console.log(`   - ${r.titre}${r.publie ? '' : ' (masquée)'}  [${r.slug}]`);
}

console.log(`
Comment retirer ces fiches du catalogue public SANS rien supprimer :
  • fiche par fiche : dans l'administration, décochez « Publié » (le fichier source reste dans le dépôt) ;
  • toutes les fiches « droits à vérifier » d'un coup : variable Netlify MASQUER_DROITS_A_VERIFIER=1
    (ou "masquerDroitsAVerifier": true dans site.config.json), puis relancer un déploiement.
    Le fichier original reste dans le dépôt ; seul le site public ne les affiche plus.

Rappel : ce site ne prétend pas que ces images sont sous licence ni commercialisables. Cet outil signale, il ne
donne pas d'avis juridique : en cas de doute, demandez l'autorisation du titulaire des droits ou retirez la fiche.`);
