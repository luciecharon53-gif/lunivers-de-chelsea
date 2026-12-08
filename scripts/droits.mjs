// Liste les fiches dont les droits sont à vérifier avant toute diffusion publique ou commerciale.
// Usage : npm run droits
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lireThemes, lireRessources, Rapport } from './lib/content.mjs';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rapport = new Rapport();
const themes = await lireThemes(racine, rapport);
const toutes = await lireRessources(racine, themes, rapport);
const aVerifier = toutes.filter((r) => r.droitsAVerifier);

console.log(`${aVerifier.length} fiche(s) sur ${toutes.length} sont marquées « droits à vérifier » :\n`);
for (const r of aVerifier) console.log(`- ${r.titre}${r.publie ? '' : ' (masquée)'}  [${r.slug}]${r.note ? `\n    ${r.note}` : ''}`);
console.log('\nRappel : ce site ne prétend pas que ces images sont sous licence ni commercialisables.');
