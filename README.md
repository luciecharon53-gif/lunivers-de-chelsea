# L’Univers de Chelsea

Catalogue statique de **coloriages, activités et jeux à imprimer** : 71 images fournies, classées par type et par thème, avec une fiche et un bouton de téléchargement par ressource, une **page de vente** pour le kit numérique « La Boîte à Malices du Petit Lutin » (paiement et livraison par Payhip), et une **administration privée** pour ajouter ou corriger des ressources et des produits sans toucher au code.

- Site : pages HTML générées à l’avance (rapide, sans base de données, lisible par les moteurs de recherche).
- Administration : [Sveltia CMS](https://github.com/sveltia/sveltia-cms) sur `/admin/`, qui enregistre les images et les fiches **dans un dépôt GitHub** ; Netlify reconstruit alors le site tout seul.

> **À lire d’abord : ce qui est testé, ce qui ne l’est pas** (section 1), puis **vos actions** (section 2).

---

## 1. État réel de la livraison

### Testé ici (en local, avec un vrai navigateur)

| Vérification | Résultat |
|---|---|
| Génération du site (71 fiches → 69 publiées, 2 doublons masqués) | OK, quelques secondes |
| Contrôle automatique `npm run verify` : 90 pages, ≈ 5 200 liens internes, ≈ 600 images (alt + dimensions), JSON-LD valides, sitemap (89 adresses), robots.txt, **aucun PDF/ZIP/document dans le site public**, liens Payhip (adresse officielle, nouvel onglet, UTM), page produit (H1, title, meta, Product + Offer sans avis ni note), bannière, page gratuite (10 coloriages) | aucun problème (et chaque contrôle a été vérifié en provoquant volontairement l’anomalie) |
| Fichiers à télécharger **identiques octet pour octet** aux originaux | oui, pour toutes les fiches publiées |
| Filtres type / thème, recherche (sans accents), combinaison, adresse partageable, message « aucun résultat », bouton de réinitialisation | OK (32 tests automatisés) |
| Affichage mobile : pas de défilement horizontal sur 9 pages × 5 largeurs d’écran | OK |
| Administration réelle (Sveltia 5.0.4) chargée en français, **ajout d’une ressource** avec une image au nom « sale » (`Mon Dessin ÉLÉPHANT été.PNG` → `mon-dessin-elephant-ete.png`), titre, type, deux thèmes, enregistrement ; puis build du site : la fiche, la carte, les pages de catégorie, le sitemap et le téléchargement (identique à l’original) apparaissent | OK |
| Administration : **correction d’un titre et masquage** d’une fiche existante | OK, seul le fichier concerné change |
| Bandeau de consentement : rien n’est chargé avant le choix, Accepter / Refuser / Gérer, mémorisation (identifiants Google **fictifs**, requêtes simulées) | OK |
| Mise à jour commerciale : page produit, bannière d’accueil, encarts sous les fiches de Noël, page « 10 coloriages de lutins farceurs », 10 nouvelles fiches, thème « Lutin farceur », anciens thèmes et adresses conservés | OK (40 tests automatisés, dont 4 anciens parcours inchangés) |
| Événements `view_product`, `click_buy`, `download_coloring`, `click_christmas_banner` : envoyés **seulement après consentement**, en mode GA4 et en mode GTM (identifiants **fictifs**, Google simulé) | OK (20 tests par mode) |
| Administration : nouvelle section **Produits (kits payants)** chargée, fiche du kit ouverte, prix modifié et enregistré : seul le prix change dans le fichier | OK |

### Non testé (impossible depuis mon environnement, à confirmer par vous)

L’administration a été testée contre un **dépôt local factice**, pas contre GitHub. Ces points ne peuvent être validés que de votre côté :

1. **Connexion à GitHub avec votre jeton** et enregistrement réel d’un commit.
2. **Déploiement automatique sur Netlify** après un commit (durée de build réelle, crédits consommés).
3. **Chargement des ressources externes de l’administration** depuis votre navigateur (voir § 6).
4. L’affichage sur de vrais téléphones (testé seulement avec l’émulation d’écrans de Chromium).
5. **Le bouton d’achat vers Payhip** (le lien `https://payhip.com/b/ubtx0` est celui de votre brief ; je n’ai pas pu l’ouvrir depuis mon environnement) : cliquez dessus vous-même après la mise en ligne et vérifiez le prix, le produit et les paramètres reçus.
6. **Les événements dans un vrai compte Google Analytics / Tag Manager** : testés avec des identifiants fictifs seulement. Un clic vers Payhip est une **intention d’achat**, jamais une vente : les ventes se lisent dans Payhip.
7. Le **site en ligne** (https://lunivers-de-chelsea.netlify.app/) n’était pas lisible depuis mon environnement : j’ai travaillé sur le projet, pas sur la copie déjà publiée.

Tant que le test de la section 3.4 n’est pas fait chez vous, considérez l’ajout par l’administration comme **« testé en local, pas encore validé en production »**.

---

## 2. Ce qui demande une action de votre part

| # | Action | Pourquoi | Obligatoire ? |
|---|---|---|---|
| 1 | Créer un compte **GitHub** (gratuit) et un dépôt **privé** | Les images et fiches y sont stockées | oui |
| 2 | Créer un compte **Netlify** (gratuit) et le relier au dépôt | Publie le site et le met à jour | oui |
| 3 | Créer un **jeton d’accès GitHub** limité à ce dépôt | Connexion à l’administration | oui, pour utiliser l’admin |
| 4 | **Vérifier les droits** sur les personnages connus | Voir § 8 | oui, avant toute diffusion publique ou commerciale |
| 5 | Fournir un **identifiant Google Analytics (G-…) ou Tag Manager (GTM-…)** | Mesure d’audience | non : désactivée tant qu’aucun identifiant n’est renseigné |
| 6 | Nom de domaine personnalisé | Adresse du site | non (Netlify fournit une adresse en `.netlify.app`) |
| 7 | Rédiger les **mentions légales / politique de confidentialité** | Voir § 10 | à vérifier selon votre situation |
| 8 | Fournir **2 à 4 captures de vraies pages du kit** (PNG ou JPG, pas le PDF) | Galerie d’aperçus de la page produit : seul le visuel de couverture m’a été remis | non, mais recommandé : la page est plus rassurante avec de vrais aperçus (voir § 4 bis) |
| 9 | **Relire les textes** de la page produit (avantages, FAQ, étapes) | Ils reprennent vos messages et la liste du contenu ; je n’ai pas vu le PDF | oui, avant de publier |
| 10 | Tester le **bouton d’achat Payhip** après la mise en ligne | Voir § 1 | oui |

---

## 2 bis. Appliquer la mise à jour commerciale à un site déjà en ligne

Le zip `mise-a-jour-commerciale-seo.zip` ne contient **que les fichiers nouveaux ou modifiés** (code du générateur, styles, scripts, configuration de l’administration, fiche du kit, 10 fiches et images de coloriages, README). Il ne touche **pas** à vos 61 fiches ni à leurs images, ni à `site.config.json` (adresse et identifiants de mesure d’audience éventuels), ni à `content/themes.yml` (que l’administration a pu modifier) : le thème « Lutin farceur » est créé automatiquement par le kit. Pour pouvoir aussi le choisir dans l’administration lors de futurs ajouts, ajoutez-le une fois : **Réglages → Thèmes → Lutin farceur**.

1. Décompressez-le sur votre ordinateur.
2. Sur GitHub, dans votre dépôt : **Add file → Upload files**, glissez le **contenu** du dossier décompressé (les dossiers `scripts`, `src`, `admin`, `content`, `uploads`, `README.md`), puis **Commit changes**. GitHub fusionne ces fichiers avec l’existant, sans rien supprimer.
3. Netlify reconstruit tout seul (un déploiement : voir § 7). Aucun réglage Netlify à changer.
4. Vérifiez : `/`, `/kit-lutin-farceur-noel/`, `/coloriages-lutin-farceur-noel/`, puis cliquez une fois sur le bouton d’achat.

Si vous préférez ne rien envoyer à GitHub à la main, dites-le-moi : je prépare un zip complet à déposer sur Netlify (poids à vérifier : les images originales font environ 100 Mo).

---

## 3. Mise en ligne, pas à pas

### 3.1 Mettre le projet sur GitHub

> **Projet reçu en plusieurs zips ?** Décompressez-les **tous au même endroit** : `1-projet-sans-images.zip` (code, contenu, README) puis les 4 zips `2-images-partie-…` (les images se rangent seules dans `univers-de-chelsea/uploads/`). Contrôle : ce dossier doit contenir **71 images** (61 d’origine + les 10 coloriages de lutins) (`ls uploads | wc -l`, ou l’onglet des propriétés du dossier).

1. Créez un compte sur <https://github.com>, puis **New repository** : nom au choix (ex. `univers-de-chelsea`), visibilité **Private**.
2. Envoyez-y le contenu du dossier du projet. **Ne pas envoyer** `node_modules/`, `dist/` ni `.cache/` (déjà exclus par `.gitignore` si vous utilisez Git ou GitHub Desktop).
   - *Avec GitHub Desktop (le plus simple)* : ajoutez le dossier, « Publish repository », cochez « Keep this code private ».
   - *Avec l’interface web (« Add file → Upload files »)* : le projet compte plus de fichiers que la limite d’un envoi (environ 100 fichiers par lot) : envoyez-le **en plusieurs lots**, par dossier (`uploads/` en 1 ou 2 lots, puis `content/`, `scripts/`, `src/`, `admin/`, puis les fichiers à la racine). Chaque lot est enregistré par un « Commit changes ».
3. Vérifiez que la racine du dépôt contient bien `package.json`, `netlify.toml`, `content/`, `uploads/`, `scripts/`, `src/`, `admin/`.

### 3.2 Publier avec Netlify

1. Sur <https://app.netlify.com> : **Add new project → Import an existing project → GitHub** (les intitulés de l’interface Netlify peuvent évoluer), autorisez Netlify à lire votre dépôt privé, choisissez-le.
2. Les réglages sont lus dans `netlify.toml` (commande `npm run build`, dossier publié `dist`, Node 22). Cliquez sur **Deploy**.
3. À la fin, Netlify donne une adresse `https://xxxx.netlify.app`. Le site est en ligne.
4. **Recommandé** : ouvrez `site.config.json` (via GitHub, crayon « Edit ») et renseignez `siteUrl` avec l’adresse définitive du site (ex. `"https://xxxx.netlify.app"`). Cette adresse sert aux liens canoniques, au sitemap et aux aperçus de partage. À défaut, Netlify fournit une adresse automatiquement, mais la renseigner évite toute surprise avec un nom de domaine personnalisé.

Le dépôt GitHub est **détecté automatiquement** par le build (variable Netlify `REPOSITORY_URL`) : rien à saisir pour l’administration. S’il ne l’est pas, le build l’indique et il suffit de renseigner `depotGithub` dans `site.config.json` (ex. `"mon-compte/univers-de-chelsea"`).

### 3.3 Connecter l’administration

1. Sur GitHub : **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Nom au choix (ex. « Administration du site »), **expiration** de votre choix (plus court = plus sûr, à renouveler), **Repository access → Only select repositories** → choisissez **uniquement** le dépôt du site.
3. **Repository permissions → Contents : Read and write** (les autres permissions restent à « No access »). Générez, **copiez le jeton** (il ne s’affiche qu’une fois).
4. Ouvrez `https://votre-site/admin/`, choisissez la connexion par jeton, collez-le.

Le jeton est **conservé dans le navigateur de cet ordinateur** (stockage local du navigateur) : n’utilisez pas un ordinateur partagé ou public, ou déconnectez-vous ensuite. S’il est perdu ou divulgué : **révoquez-le** dans GitHub (même écran), l’accès est coupé immédiatement.

### 3.4 Test de réception (à faire une fois, 10 minutes)

1. Connectez-vous à `/admin/` (§ 3.3).
2. Ajoutez une ressource d’essai (§ 4) avec la mention « TEST » dans le titre.
3. Attendez la fin du déploiement dans Netlify (onglet **Deploys**), ouvrez le site : la fiche doit apparaître, avec son bouton de téléchargement.
4. Dans l’admin, décochez « Publiée sur le site » (ou supprimez la fiche) et enregistrez : après le déploiement suivant, elle disparaît.

Si une étape échoue, notez le message affiché et reportez-vous au § 11.

---

## 4. Ajouter une ressource (sans toucher au code)

1. `https://votre-site/admin/` → **Ressources → Créer une entrée**.
2. **Image à télécharger** : *Parcourir* → *Importer* → choisissez le fichier (PNG, JPG ou WebP, 15 Mo maximum). Le nom est nettoyé automatiquement (majuscules, accents et espaces retirés). **L’original est conservé tel quel** pour le téléchargement ; les miniatures et aperçus sont créés au build.
3. **Titre** : court et précis, avec les accents. Ne décrivez que ce que vous voyez avec certitude.
4. **Type** : Coloriage, Activité ou Jeu.
5. **Thèmes** : un ou deux, dans la liste. Pour un nouveau thème : **Réglages → Thèmes**, ajoutez-le, enregistrez.
6. *Facultatif* : texte alternatif (sinon généré à partir du titre), **Droits à vérifier** (à cocher si un personnage connu apparaît), note interne (jamais publiée).
7. **Enregistrer**. Netlify reconstruit le site (durée non mesurée sur Netlify : en local, la construction complète prend une dizaine de secondes) et la ressource apparaît : carte dans le catalogue, fiche, page de catégorie et de thème, sitemap.

**Modifier / corriger** : ouvrez la fiche dans la liste, changez ce qu’il faut, *Enregistrer*. L’adresse (`/ressources/<nom>/`) **ne change pas** quand on corrige le titre.
**Masquer** : décochez « Publiée sur le site » (la fiche reste dans l’admin).
**Supprimer** : bouton de suppression de la fiche. L’image envoyée peut rester dans le dossier `uploads/` du dépôt (elle n’est alors plus utilisée) : supprimez-la sur GitHub si vous voulez la retirer complètement.

> Chaque **enregistrement** crée une modification dans GitHub, donc **un déploiement Netlify** : voir § 7 avant d’ajouter beaucoup de fiches une par une.

### Autre méthode (sans l’admin)
Sur GitHub, déposez l’image dans `uploads/` et ajoutez un fichier `content/ressources/<type>-<titre>.yml` en recopiant une fiche existante. L’admin est simplement un formulaire qui écrit ces mêmes fichiers.

---

## 4 bis. Kits numériques payants (Payhip)

**Le PDF payant n’est jamais dans le site.** Il reste sur Payhip, qui gère le paiement et la livraison. Le site ne contient que des images de présentation (PNG, JPG, WebP). Deux garde-fous : le build **échoue** si un PDF, ZIP, document ou ebook se retrouve dans le site public, ou si un visuel de produit est un PDF.

**Ce qui a été ajouté** pour « La Boîte à Malices du Petit Lutin » (3,50 €, fiche `content/produits/kit-lutin-farceur-noel.yml`) :

| Élément | Adresse | Détail |
|---|---|---|
| Page de vente | `/kit-lutin-farceur-noel/` | H1, title et meta demandés dans le brief ; prix ; bouton « Acheter mon kit – 3,50 € » ; contenu détaillé ; avantages ; téléchargement en 3 étapes ; FAQ ; mention « fichier numérique » ; données structurées Product + Offer (**sans** avis, note, réduction ni compteur) |
| Bannière d’accueil | `/` | Au-dessus du catalogue ; ne masque aucune ressource gratuite ; bouton « Découvrir le kit de Noël » vers la page de vente |
| Encart discret | fiches et pages de Noël / Lutin farceur | Couverture, prix, bouton « Découvrir les 30 farces du lutin » ; **ne bloque jamais** un téléchargement gratuit, aucune inscription |
| Page gratuite | `/coloriages-lutin-farceur-noel/` | « 10 coloriages de lutins farceurs gratuits à imprimer » : les coloriages et leurs boutons de téléchargement sont visibles tout de suite. Elle prend la place de l’ancienne page de thème `/themes/lutin-farceur/` (qui n’a jamais existé en ligne : pas de lien cassé) |
| 10 fiches | `/ressources/coloriage-lutin-…/` | Thèmes « Noël » et « Lutin farceur » ; titre, description et texte alternatif propres à chaque dessin ; nom de fichier descriptif |

**Tous les boutons d’achat** mènent à `https://payhip.com/b/ubtx0`, dans un nouvel onglet, avec des paramètres de suivi :
`utm_source=lunivers-de-chelsea&utm_medium=site&utm_campaign=kit-lutin-farceur-noel&utm_content=<origine>` où `<origine>` vaut `accueil` (visiteur arrivé par la bannière), `coloriage` (par un encart sous un coloriage) ou `page-produit` (arrivée directe). L’origine n’est retenue qu’**après consentement** ; sans consentement, l’adresse garde `page-produit`.

**Ajouter ou modifier un kit** : administration → **Produits (kits payants)**. Un autre kit se crée en dupliquant le fichier `content/produits/…yml` : nouvelle page, bannière, encart et page gratuite optionnels, sans toucher au code. Pas de panier, pas d’espace membre, pas d’autre système de paiement.
- **Retirer un kit du site** sans le supprimer : décochez « Affiché sur le site ».
- **Galerie d’aperçus** : dans la fiche produit, « Aperçus du produit » → ajoutez des captures de vraies pages (jamais le PDF).
- Les titres des pages peuvent contenir `{prix}` et `{n}` (nombre de coloriages publiés) : ils sont remplacés automatiquement.
- Attention : quand l’administration enregistre une fiche, elle **réécrit le fichier sans les commentaires** (les remarques en tête du fichier disparaissent). Le contenu, lui, est conservé à l’identique (testé).

**Pour Google** : ajoutez ces adresses dans Search Console (inspection d’URL → demander l’indexation) et vérifiez que `sitemap.xml` est bien soumis : `/`, `/kit-lutin-farceur-noel/`, `/coloriages-lutin-farceur-noel/`, `/themes/noel/` et les 10 fiches `/ressources/coloriage-lutin-…/`. Le site fait le nécessaire (titres uniques, descriptions, balises canoniques, sitemap avec les images, Open Graph, texte alternatif), mais **aucun classement ni délai d’indexation ne peut être promis**.

---

## 5. Où sont les données, et comment l’administration est protégée

| Quoi | Où |
|---|---|
| Images originales | dépôt GitHub, dossier `uploads/` |
| Fiches (titre, type, thèmes, droits, date…) | dépôt GitHub, un fichier par ressource dans `content/ressources/` |
| Liste des thèmes | dépôt GitHub, `content/themes.yml` |
| Réglages du site | `site.config.json` |
| Site publié (HTML, miniatures, téléchargements) | **généré par Netlify** à chaque déploiement (`dist/`), il n’est pas stocké dans GitHub |

**Pourquoi GitHub ?** Un hébergement statique Netlify seul ne peut pas enregistrer un fichier envoyé par un visiteur ou par vous : il ne sait que servir des fichiers déjà construits. Le dépôt GitHub (gratuit) sert donc de « base de données » : l’admin y écrit, Netlify reconstruit. C’est la solution la plus simple réellement compatible avec Netlify.

**Protection de l’administration**
- La page `/admin/` est **publique mais inerte** : elle ne contient aucun secret et ne peut rien enregistrer sans jeton.
- Écrire dans le dépôt exige un **jeton GitHub avec droit d’écriture sur ce dépôt privé**. La vérification est faite par GitHub, pas par le site : sans jeton valide, tout est refusé.
- La page est exclue des moteurs de recherche (`noindex`, `robots.txt`, en-tête `X-Robots-Tag`) ; ce n’est **pas** une protection, juste de la discrétion.
- Pas de mot de passe propre au site : la sécurité repose sur le jeton (limité à un seul dépôt, avec expiration, révocable à tout moment).
- Sauvegarde : le dépôt GitHub contient tout (sauf le site généré, reconstructible). Gardez aussi une copie locale des images originales.

---

## 6. Dépendances externes de l’administration

Au moment où vous l’ouvrez, le navigateur de l’administration charge quelques petits fichiers depuis des CDN publics (unpkg.com et jsDelivr : traduction française, polices, icônes) et interroge githubstatus.com. Si ces adresses sont bloquées (réseau d’entreprise, bloqueur de publicité strict), l’admin reste utilisable mais peut s’afficher en anglais avec des icônes remplacées par du texte. **Les visiteurs du site, eux, ne chargent rien d’externe** : polices et scripts sont hébergés avec le site.

---

## 7. Limites de l’offre gratuite Netlify (à connaître)

Chiffres relevés dans la documentation Netlify les 28–29 novembre 2026 ; **ils peuvent changer, vérifiez sur la page des tarifs de Netlify** :

- 300 crédits par mois, **limite stricte** : à 0, les projets du compte sont mis en pause jusqu’au mois suivant.
- 15 crédits par déploiement en production → au plus une vingtaine de déploiements par mois s’il n’y a aucun trafic.
- 20 crédits par Go de bande passante (les PNG font environ 1,5 Mo) ; 2 crédits par tranche de 10 000 requêtes.
- Ces crédits sont **partagés par tous les sites du compte Netlify**.

Conséquences pratiques : **regroupez vos ajouts** (préparez titres et images, puis ajoutez les fiches en une séance plutôt qu’une par jour), et utilisez si possible un compte Netlify dédié à ce site. Si le trafic grandit, le site (dossier `dist/`) peut être hébergé ailleurs (par exemple Cloudflare Pages) ; l’administration resterait la même, mais cette bascule n’a pas été testée.

---

## 8. Droits sur les personnages : à vérifier avant toute diffusion

Les images fournies montrent ou citent, d’après leurs noms de fichier, des personnages de séries et dessins animés connus : **Dora l’exploratrice (Diego, Babouche…), Pat’ Patrouille (Sky, Liberty, Chase…), Yakari (Petit Tonnerre)**, ainsi que **Gabby / Pandy** et **Minnie** d’après certains titres. L’image `jeu-de-societe-a-imprimer` semble contenir des personnages de Pat’ Patrouille (non confirmé par son titre).

**Ce site ne prétend pas que ces images sont sous licence, libres de droits ou commercialisables.** Avant toute diffusion publique ou utilisation commerciale, il faut vérifier les droits sur chacune (auteur de l’image, titulaires des personnages, éventuelles conditions). Je n’ai pas procédé à cette vérification et je ne peux pas la faire à votre place.

- 33 fiches sur 71 sont marquées `droits_a_verifier` (31 publiées, 2 doublons masqués) ; la commande `npm run droits` les **regroupe par personnage** : Dora l’exploratrice (15), Pat’ Patrouille (9), Gabby (5), Yakari (3), Minnie (1). Dans l’admin, le filtre **« Droits à vérifier »** fait de même.
- **Retrait du catalogue public sans rien supprimer** : le fichier original reste dans le dépôt, seule sa publication change.
  - fiche par fiche : décochez « Publiée sur le site » dans l’administration ;
  - **toutes les fiches « droits à vérifier » d’un coup** : variable Netlify `MASQUER_DROITS_A_VERIFIER=1` (ou `"masquerDroitsAVerifier": true` dans `site.config.json`), puis redéploiement. Cette option est **désactivée par défaut** : c’est vous qui décidez, personnage par personnage, après avoir vérifié (ou obtenu l’autorisation).
- Les **10 nouveaux coloriages de lutins** sont présentés comme des illustrations originales dans votre brief : je les ai donc marqués « sans droits à vérifier », sans pouvoir le confirmer moi-même.
- Cet outil signale ; il ne donne pas d’avis juridique, et je ne suis pas juriste. Ce que je sais : le kit payant ne reprend, d’après les éléments que vous m’avez remis, aucun de ces personnages (je n’ai pas vu le PDF : à confirmer de votre côté). Ce que je ne peux pas établir : si la diffusion gratuite des autres fiches est autorisée. Pour cela, adressez-vous aux titulaires des droits ou à un professionnel ; en cas de doute, retirez la fiche.
- Tant que ce n’est pas réglé, le plus prudent est de garder le dépôt privé et de ne pas diffuser l’adresse du site.
- Les titres viennent des noms de fichier ; je n’ai pas inventé de détails sur les dessins. Les fiches dont le type a été **déduit de l’image** (pas du nom) portent une note interne ; `image-sky-et-liberty-copines` est une image déjà coloriée dont le type est à confirmer.

---

## 9. Mesure d’audience (Google Analytics / Tag Manager)

**Désactivée par défaut, aucun identifiant n’est inventé.** Un emplacement repéré est présent dans le `<head>` des pages (commentaire « Mesure d’audience »).

Pour l’activer, fournissez **un seul** identifiant :
- Google Analytics 4 : `G-XXXXXXXXXX`, ou Google Tag Manager : `GTM-XXXXXXX` (si les deux sont renseignés, Tag Manager est utilisé).
- Soit dans Netlify (**Site configuration → Environment variables**) : `GA_MEASUREMENT_ID` ou `GTM_CONTAINER_ID`,
- soit dans `site.config.json` (`analytics.ga4` / `analytics.gtm`).
Puis redéployez.

Quand un identifiant est présent, le site affiche un **bandeau de consentement** (boutons « Accepter » et « Refuser » de même importance) : **rien n’est chargé avant l’acceptation**, le choix est mémorisé 6 mois et modifiable via « Gérer la mesure d’audience » en bas de page. Sans identifiant, aucun bandeau ni script n’est publié.

**Événements de la mise à jour commerciale** (envoyés seulement si la mesure est active, c’est-à-dire après consentement ; aucun identifiant n’a été inventé, vous gardez votre configuration actuelle) :

| Événement | Quand | Paramètres principaux |
|---|---|---|
| `view_product` | affichage de la page produit | `product_name`, `product_id`, `product_price`, `currency` |
| `click_buy` | clic sur un bouton vers Payhip | idem + `placement` (haut / milieu / bas / encart / bannière), `origin` (accueil / coloriage / page-produit), `link_url` |
| `download_coloring` | téléchargement d’un coloriage gratuit | `coloring_title`, `coloring_id`, `file_name`, `placement` |
| `click_christmas_banner` | clic sur la bannière de l’accueil | `product_name`, `product_id`, `banner_location` |

`click_buy` est une **intention d’achat**, pas une vente : il n’envoie ni `transaction_id` ni montant encaissé. Les ventes réelles se lisent dans Payhip ; croisez-les avec `utm_campaign` / `utm_content` si vous voulez savoir d’où viennent les acheteurs.

Ce mécanisme a été testé en local avec des identifiants **fictifs** et des requêtes Google simulées : aucun chargement avant le choix, chargement après « Accepter » (GA4 ou GTM), aucun chargement après « Refuser », choix mémorisé et modifiable. Il n’a pas été testé avec un vrai compte Google. La conformité complète (information des visiteurs, configuration de Google) reste à vérifier de votre côté : voir [CNIL : mesurer la fréquentation](https://www.cnil.fr/fr/mesurer-la-frequentation-de-vos-sites-web-et-de-vos-applications) et [CNIL : les règles à respecter](https://www.cnil.fr/cookies-et-autres-traceurs/regles).

---

## 10. Mentions légales et politique de confidentialité : à compléter par vous

Le site ne contient **pas** de page de mentions légales ni de politique de confidentialité : leur contenu dépend de votre situation (particulier, association, entreprise), que je ne connais pas, et je n’ai pas voulu inventer de texte juridique. Pour savoir ce qui s’applique à vous : [Mentions obligatoires sur le site internet d’une entreprise (service-public.fr)](https://entreprendre.service-public.gouv.fr/vosdroits/F37351?lang=fr) ; je ne suis pas juriste et n’ai pas analysé ces pages en détail.

---

## 11. Dépannage

| Problème | Piste |
|---|---|
| Le build Netlify échoue | Ouvrez le journal du déploiement : une fiche invalide (titre manquant, image introuvable, thème inconnu) est signalée par son nom. Corrigez-la dans l’admin ou sur GitHub. |
| L’admin affiche une erreur de dépôt | Vérifiez `depotGithub` dans `site.config.json` (forme `compte/depot`) ou la détection automatique (message du build). |
| Connexion refusée / « Not Found » dans l’admin | Le jeton n’a pas accès à ce dépôt, a expiré, ou n’a pas « Contents : Read and write ». Recréez-le (§ 3.3). |
| Ajout fait mais rien ne change sur le site | Attendez la fin du déploiement (Netlify → Deploys) ; vérifiez que le quota de crédits n’est pas épuisé (§ 7) ; actualisez sans cache (Ctrl/Cmd + Maj + R). |
| Image refusée | Format non pris en charge ou plus de 15 Mo. |
| Le build échoue : « fichier payant … interdit » | Un PDF, ZIP ou document se trouve dans le site : retirez-le (le PDF du kit reste sur Payhip). |
| Le build échoue : « une ligne de liste contient : » | Dans un fichier `.yml`, une ligne contenant « : » doit être mise entre guillemets. |
| Une miniature semble ancienne | Les images sont mises en cache 1 jour par le navigateur. |

---

## 12. Utilisation en local (optionnel)

Prérequis : [Node.js](https://nodejs.org) 20 ou plus (22 recommandé, voir `.nvmrc`).

```bash
npm install        # une seule fois
npm run build      # génère le site dans dist/
npm start          # prévisualise sur http://localhost:8080
npm run verify     # contrôle liens, images, SEO, intégrité des téléchargements
npm run droits     # liste les fiches « droits à vérifier »
STRICT=1 npm run build   # le build échoue au moindre avertissement
```

Variables facultatives : `SITE_URL`, `ADMIN_GITHUB_REPO` (compte/depot), `GA_MEASUREMENT_ID`, `GTM_CONTAINER_ID`, `MASQUER_DROITS_A_VERIFIER` (`1` : retire du site public les fiches « droits à vérifier »).

### Structure du projet

```
content/ressources/   une fiche (.yml) par ressource
content/produits/     un fichier (.yml) par kit numérique vendu sur Payhip
content/themes.yml    liste des thèmes
uploads/              images originales (téléchargées telles quelles)
uploads/produits/     visuels de présentation des kits (jamais le PDF payant)
src/assets/           CSS, JavaScript, polices (hébergées avec le site)
scripts/              génération du site, contrôles (build.mjs, verify.mjs, droits.mjs)
admin/                modèle de configuration de l’administration
site.config.json      nom, adresse, dépôt GitHub, identifiants de mesure d’audience
netlify.toml          réglages Netlify (build, en-têtes de sécurité, cache)
```

Le dossier `uploads/` pèse environ 100 Mo pour 71 images (les originaux restent intacts pour l’impression) ; le catalogue reste fluide jusqu’à plusieurs centaines de ressources (la page d’accueil pèse environ 96 Ko de HTML pour 69 fiches : à surveiller au-delà de quelques centaines).

## Licences des composants
Polices Nunito et Fredoka (SIL Open Font License, textes dans `src/assets/fonts/`), Sveltia CMS (MIT), sharp (Apache-2.0), yaml (ISC).
