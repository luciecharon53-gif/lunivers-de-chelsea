// Gabarits HTML des pages. Chaque fonction renvoie une chaîne HTML complète ou un fragment.
import { esc, jsonPourScript, entier, taille, MOT_AVEC_ARTICLE } from './util.mjs';
import { TYPES, MIME } from './content.mjs';

export function creerRendu(ctx) {
  const { site } = ctx;
  const abs = (chemin) => `${site.url}${chemin}`;
  const NOM = site.nom;

  const altDe = (r) => r.alt || `${TYPES[r.type].libelle} : ${r.titre}`;
  const pluriel = (n, un, plusieurs) => `${entier(n)} ${n > 1 ? plusieurs : un}`;
  const couper = (texte, max) => {
    if (texte.length <= max) return texte;
    const coupe = texte.slice(0, max - 1);
    return `${coupe.slice(0, coupe.lastIndexOf(' ')).replace(/[,;:(\s]+$/, '')}…`;
  };

  const LOGO = `<svg class="brand__logo" viewBox="0 0 48 48" width="44" height="44" aria-hidden="true" focusable="false">
  <circle cx="24" cy="24" r="23" fill="#ffe7b0"/>
  <g transform="rotate(-20 24 25)"><path d="M5 25a19 6 0 0 1 38 0" fill="none" stroke="#d6336c" stroke-width="3" stroke-linecap="round"/></g>
  <circle cx="24" cy="25" r="10.5" fill="#ffc83d"/>
  <g transform="rotate(-20 24 25)"><path d="M5 25a19 6 0 0 0 38 0" fill="none" stroke="#d6336c" stroke-width="3" stroke-linecap="round"/></g>
  <path d="M38 8l1.3 3.2L42.5 12.5l-3.2 1.3L38 17l-1.3-3.2L33.5 12.5l3.2-1.3z" fill="#5b3fc4"/>
</svg>`;
  const ICONE_TELECHARGER = `<svg class="ico" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M12 3v11m0 0l-4.5-4.5M12 14l4.5-4.5M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  // ---------- Éléments communs ----------

  function enTete({ titre, description, chemin, imageSocial, imageAlt, jsonld, robots }) {
    const url = abs(chemin);
    const image = abs(imageSocial);
    const graphe = jsonld?.length ? `<script type="application/ld+json">${jsonPourScript(jsonld.length === 1 ? jsonld[0] : { '@context': 'https://schema.org', '@graph': jsonld.map(({ '@context': _c, ...reste }) => reste) })}</script>` : '';
    return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titre)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${robots || 'index, follow, max-image-preview:large'}">
<link rel="canonical" href="${esc(url)}">
<meta name="theme-color" content="#fff4e0">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:site_name" content="${esc(NOM)}">
<meta property="og:locale" content="fr_FR">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(titre)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(imageAlt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/nunito-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/fredoka-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/style.css?v=${site.versionCss}">
<script>document.documentElement.classList.add('js')</script>
${graphe}
<!-- ============================================================================
     EMPLACEMENT MESURE D'AUDIENCE — Google Analytics 4 / Google Tag Manager
     Aucun identifiant n'est configuré par défaut : rien n'est chargé, aucun bandeau affiché.
     Pour activer : renseigner GA_MEASUREMENT_ID (G-XXXXXXX) ou GTM_CONTAINER_ID (GTM-XXXXXXX)
     dans les variables d'environnement Netlify (ou dans site.config.json) — voir README.md.
     Le script ne se charge qu'APRÈS acceptation du visiteur (assets/consent.js).
     ============================================================================ -->`;
  }

  /** `courant` : adresse exacte de la page (aria-current="page") ; `section` : rubrique parente d'une fiche (aria-current="true"). */
  function navPrincipale(courant, section) {
    const liens = [['/', 'Catalogue'], ...ctx.types.map((t) => [`/${t.chemin}/`, t.pluriel])];
    return `<nav class="main-nav" aria-label="Navigation principale"><ul>${liens
      .map(([href, texte]) => {
        const attr = href === courant ? ' aria-current="page"' : href === section ? ' aria-current="true"' : '';
        return `<li><a href="${href}"${attr}>${esc(texte)}</a></li>`;
      })
      .join('')}</ul></nav>`;
  }

  function pied() {
    const types = ctx.types.map((t) => `<li><a href="/${t.chemin}/">${esc(t.pluriel)}</a></li>`).join('');
    const themes = ctx.themes.map((t) => `<li><a href="/themes/${t.slug}/">${esc(t.nom)}</a></li>`).join('');
    return `<footer class="site-footer">
  <div class="wrap site-footer__in">
    <p class="site-footer__brand">${esc(NOM)}</p>
    <nav aria-label="Types de ressources"><p class="site-footer__title">Types</p><ul>${types}</ul></nav>
    ${ctx.themes.length ? `<nav aria-label="Thèmes"><p class="site-footer__title">Thèmes</p><ul>${themes}</ul></nav>` : ''}
    ${site.analytics ? '<p class="site-footer__cookies"><button class="link-btn" type="button" data-cookie-settings>Gérer la mesure d’audience</button></p>' : ''}
  </div>
</footer>`;
  }

  function page({ titre, description, chemin, imageSocial, imageAlt, jsonld, robots, corps, section }) {
    return `<!doctype html>
<html lang="fr">
<head>
${enTete({ titre, description, chemin, imageSocial: imageSocial || '/medias/social/accueil.jpg', imageAlt: imageAlt || `${NOM} : catalogue de coloriages, d’activités et de jeux à imprimer`, jsonld, robots })}
</head>
<body>
<a class="skip" href="#contenu">Aller au contenu</a>
<header class="site-header">
  <div class="wrap site-header__in">
    <a class="brand" href="/">${LOGO}<span class="brand__name">${esc(NOM)}</span></a>
    ${navPrincipale(chemin, section)}
  </div>
</header>
<main id="contenu" tabindex="-1">
${corps}
</main>
${pied()}
<script src="/assets/site.js?v=${site.versionJs}" defer></script>
${site.analytics ? `<script type="application/json" id="analytics-config">${jsonPourScript(site.analytics)}</script>\n<script src="/assets/consent.js?v=${site.versionConsent}" defer></script>` : ''}
</body>
</html>
`;
  }

  // ---------- Cartes et filtres ----------

  function carte(r, rang = 99) {
    const url = `/ressources/${r.slug}/`;
    const type = TYPES[r.type];
    const priorite = rang < 2 ? 'fetchpriority="high"' : 'loading="lazy"';
    return `<li class="card" data-type="${r.type}" data-themes="${r.themes.map((t) => t.slug).join(' ')}" data-search="${esc(r.recherche)}">
  <div class="card__media"><img src="${r.miniature.url}" width="${r.miniature.largeur}" height="${r.miniature.hauteur}" alt="${esc(altDe(r))}" ${priorite} decoding="async"></div>
  <div class="card__body">
    <h3 class="card__title"><a href="${url}">${esc(r.titre)}</a></h3>
    <ul class="tags"><li class="tag tag--${r.type}">${esc(type.libelle)}</li>${r.themes.map((t) => `<li class="tag tag--theme">${esc(t.nom)}</li>`).join('')}</ul>
    <a class="btn btn--small" href="${r.telechargement}" download="${r.nomFichier}" aria-label="Télécharger : ${esc(r.titre)}">${ICONE_TELECHARGER}<span>Télécharger</span></a>
  </div>
</li>`;
  }

  const grille = (liste) => `<ul class="grid" data-grid>\n${liste.map((r, i) => carte(r, i)).join('\n')}\n</ul>`;

  /** Rangées de filtres. Ce sont de vrais liens (explorables, utilisables sans JavaScript) ;
   *  sur l'accueil, site.js les transforme en filtres instantanés. */
  function filtres({ typeActif = '', themeActif = '' }) {
    const chipType = (cle, href, texte) =>
      `<li><a class="chip" href="${href}" data-filter-type="${cle}"${typeActif === cle ? ' aria-current="page"' : ''}>${esc(texte)}</a></li>`;
    const chipTheme = (slug, href, texte) =>
      `<li><a class="chip" href="${href}" data-filter-theme="${slug}"${themeActif === slug ? ' aria-current="page"' : ''}>${esc(texte)}</a></li>`;
    return `<div class="filters">
  <div class="search js-only">
    <label class="sr-only" for="recherche">Rechercher par titre</label>
    <input id="recherche" type="search" placeholder="Rechercher un titre…" autocomplete="off" enterkeyhint="search" data-search-input>
  </div>
  <div class="filter-group">
    <p class="filter-title" id="f-type">Type</p>
    <ul class="chips" aria-labelledby="f-type">
      ${chipType('', '/', 'Tout')}
      ${ctx.types.map((t) => chipType(t.cle, `/${t.chemin}/`, t.pluriel)).join('\n      ')}
    </ul>
  </div>
  ${ctx.themes.length ? `<div class="filter-group">
    <p class="filter-title" id="f-theme">Thème</p>
    <ul class="chips chips--scroll" aria-labelledby="f-theme">
      ${chipTheme('', '/', 'Tous les thèmes')}
      ${ctx.themes.map((t) => chipTheme(t.slug, `/themes/${t.slug}/`, t.nom)).join('\n      ')}
    </ul>
  </div>` : ''}
</div>`;
  }

  function resultats(n, libelle) {
    return `<div class="results-bar">
  <p class="count" role="status" aria-live="polite"><span data-count>${entier(n)}</span> <span data-count-label>${esc(libelle)}</span></p>
  <button class="link-btn" type="button" data-reset hidden>Réinitialiser les filtres</button>
</div>`;
  }

  const vide = `<div class="empty" data-empty hidden>
  <p class="empty__title">Aucune ressource ne correspond à votre recherche.</p>
  <p>Essayez un autre mot ou retirez un filtre.</p>
  <button class="btn" type="button" data-reset>Voir toutes les ressources</button>
</div>`;

  const fil = (maillons) =>
    `<nav class="breadcrumb" aria-label="Fil d’Ariane"><ol>${maillons
      .map((m, i) => (i === maillons.length - 1 ? `<li aria-current="page">${esc(m.nom)}</li>` : `<li><a href="${m.href}">${esc(m.nom)}</a></li>`))
      .join('')}</ol></nav>`;

  const jsonFil = (maillons) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: maillons.map((m, i) => ({ '@type': 'ListItem', position: i + 1, name: m.nom, item: abs(m.href) })),
  });

  // ---------- Pages ----------

  function accueil() {
    const n = ctx.ressources.length;
    return page({
      titre: `${NOM} – ${site.slogan}`,
      description: 'Catalogue de coloriages, d’activités et de jeux à imprimer pour enfants. Filtrez par type ou par thème, puis téléchargez chaque ressource.',
      chemin: '/',
      jsonld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: NOM, url: abs('/'), inLanguage: 'fr' }],
      corps: `<section class="hero"><div class="wrap">
  <h1>${esc(site.slogan)}</h1>
  <p class="hero__lead">Parcourez le catalogue, filtrez par type ou par thème, puis téléchargez la ressource de votre choix.</p>
</div></section>
<section class="wrap catalogue" data-catalogue data-mode="filtre" aria-labelledby="titre-catalogue">
  <h2 class="sr-only" id="titre-catalogue">Catalogue des ressources</h2>
  ${filtres({})}
  ${resultats(n, n > 1 ? 'ressources' : 'ressource')}
  ${grille(ctx.ressources)}
  ${vide}
</section>`,
    });
  }

  function pageType(type) {
    const liste = type.ressources;
    const chemin = `/${type.chemin}/`;
    const maillons = [{ nom: 'Accueil', href: '/' }, { nom: type.pluriel, href: chemin }];
    return page({
      titre: `${type.h1} | ${NOM}`,
      description: couper(`${entier(liste.length)} ${type.nomCourt} à imprimer dans le catalogue ${NOM}. Filtrez par thème et téléchargez chaque fichier.`, 158),
      chemin,
      imageSocial: liste[0]?.socialUrl,
      imageAlt: liste[0] ? altDe(liste[0]) : undefined,
      jsonld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: type.h1, url: abs(chemin), inLanguage: 'fr' }, jsonFil(maillons)],
      corps: `<div class="wrap">${fil(maillons)}</div>
<section class="wrap catalogue" data-catalogue data-mode="liste">
  <h1 class="page-title">${esc(type.h1)}</h1>
  ${filtres({ typeActif: type.cle })}
  ${resultats(liste.length, liste.length > 1 ? 'ressources' : 'ressource')}
  ${grille(liste)}
  ${vide}
</section>`,
    });
  }

  function pageTheme(theme) {
    const liste = theme.ressources;
    const chemin = `/themes/${theme.slug}/`;
    const typesPresents = ctx.types.filter((t) => liste.some((r) => r.type === t.cle)).map((t) => t.nomCourt);
    const typesTexte = typesPresents.length > 1 ? `${typesPresents.slice(0, -1).join(', ')} et ${typesPresents.at(-1)}` : typesPresents[0];
    const maillons = [{ nom: 'Accueil', href: '/' }, { nom: theme.nom, href: chemin }];
    return page({
      titre: `${theme.nom} : ${typesTexte} à imprimer | ${NOM}`,
      description: couper(`${pluriel(liste.length, 'ressource', 'ressources')} à imprimer sur le thème « ${theme.nom} » : ${typesTexte}. Téléchargement direct.`, 158),
      chemin,
      imageSocial: liste[0]?.socialUrl,
      imageAlt: liste[0] ? altDe(liste[0]) : undefined,
      jsonld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${theme.nom} : ${typesTexte} à imprimer`, url: abs(chemin), inLanguage: 'fr' }, jsonFil(maillons)],
      corps: `<div class="wrap">${fil(maillons)}</div>
<section class="wrap catalogue" data-catalogue data-mode="liste">
  <h1 class="page-title">${esc(theme.nom)} <span class="page-title__sub">${esc(typesTexte)} à imprimer</span></h1>
  ${filtres({ themeActif: theme.slug })}
  ${resultats(liste.length, liste.length > 1 ? 'ressources' : 'ressource')}
  ${grille(liste)}
  ${vide}
</section>`,
    });
  }

  function apparentees(r) {
    const mes = new Set(r.themes.map((t) => t.slug));
    return ctx.ressources
      .filter((x) => x !== r)
      .map((x) => ({ x, score: x.themes.filter((t) => mes.has(t.slug)).length * 10 + (x.type === r.type ? 1 : 0) }))
      .filter((e) => e.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((e) => e.x);
  }

  function fiche(r) {
    const type = TYPES[r.type];
    const chemin = `/ressources/${r.slug}/`;
    const maillons = [{ nom: 'Accueil', href: '/' }, { nom: type.pluriel, href: `/${type.chemin}/` }, { nom: r.titre, href: chemin }];
    const base = `${r.titre} – ${type.libelle} à imprimer`;
    const titre = `${base} | ${NOM}`.length <= 68 ? `${base} | ${NOM}` : base;
    const themesTexte = r.themes.length ? ` (${r.themes.map((t) => t.nom).join(', ')})` : '';
    const description = couper(`Téléchargez « ${r.titre} », ${MOT_AVEC_ARTICLE[r.type]} à imprimer${themesTexte}. Image ${r.ext.toUpperCase()} de ${entier(r.largeur)} × ${entier(r.hauteur)} px.`, 158);
    const autres = apparentees(r);
    const image = {
      '@type': 'ImageObject',
      '@id': `${abs(chemin)}#image`,
      name: r.titre,
      description: altDe(r),
      contentUrl: abs(r.telechargement),
      thumbnailUrl: abs(r.miniature.url),
      encodingFormat: MIME[r.ext],
      width: { '@type': 'QuantitativeValue', value: r.largeur, unitCode: 'E37' },
      height: { '@type': 'QuantitativeValue', value: r.hauteur, unitCode: 'E37' },
      inLanguage: 'fr',
      ...(r.date ? { datePublished: r.date } : {}),
    };
    return page({
      titre,
      description,
      chemin,
      section: `/${type.chemin}/`,
      imageSocial: r.socialUrl,
      imageAlt: altDe(r),
      jsonld: [{ '@context': 'https://schema.org', ...image }, jsonFil(maillons)],
      corps: `<div class="wrap">${fil(maillons)}</div>
<article class="wrap fiche">
  <header class="fiche__head">
    <h1>${esc(r.titre)}</h1>
    <ul class="tags tags--big"><li><a class="tag tag--${r.type}" href="/${type.chemin}/">${esc(type.libelle)}</a></li>${r.themes.map((t) => `<li><a class="tag tag--theme" href="/themes/${t.slug}/">${esc(t.nom)}</a></li>`).join('')}</ul>
  </header>
  <div class="fiche__action">
    <a class="btn btn--big" href="${r.telechargement}" download="${r.nomFichier}">${ICONE_TELECHARGER}<span>Télécharger l’image</span></a>
    <p class="fileinfo">${r.ext.toUpperCase()} · ${entier(r.largeur)} × ${entier(r.hauteur)} px · ${taille(r.octets)}</p>
    <button class="btn btn--ghost" type="button" data-share hidden>Partager cette page</button>
  </div>
  <figure class="fiche__figure"><img src="${r.apercu.url}" width="${r.apercu.largeur}" height="${r.apercu.hauteur}" alt="${esc(altDe(r))}" fetchpriority="high" decoding="async"></figure>
</article>
${autres.length ? `<section class="wrap related" aria-labelledby="titre-related">
  <h2 id="titre-related">À découvrir aussi</h2>
  <ul class="grid grid--related">\n${autres.map((x) => carte(x, 99)).join('\n')}\n</ul>
</section>` : ''}`,
    });
  }

  function introuvable() {
    return page({
      titre: `Page introuvable | ${NOM}`,
      description: 'Cette page n’existe pas ou a été déplacée.',
      chemin: '/404.html',
      robots: 'noindex',
      corps: `<section class="wrap notfound">
  <h1>Oups, cette page n’existe pas</h1>
  <p>Elle a peut-être été déplacée. Retrouvez toutes les ressources dans le catalogue.</p>
  <a class="btn btn--big" href="/">Voir le catalogue</a>
</section>`,
    });
  }

  // ---------- Fichiers techniques ----------

  function sitemap() {
    const derniere = ctx.ressources.map((r) => r.date).filter(Boolean).sort().at(-1);
    const lm = (d) => (d ? `<lastmod>${d.slice(0, 10)}</lastmod>` : '');
    const entree = (chemin, date, images = '') => `  <url><loc>${esc(abs(chemin))}</loc>${lm(date)}${images}</url>`;
    const lignes = [entree('/', derniere)];
    for (const t of ctx.types) lignes.push(entree(`/${t.chemin}/`, t.ressources.map((r) => r.date).filter(Boolean).sort().at(-1)));
    for (const t of ctx.themes) lignes.push(entree(`/themes/${t.slug}/`, t.ressources.map((r) => r.date).filter(Boolean).sort().at(-1)));
    for (const r of ctx.ressources) lignes.push(entree(`/ressources/${r.slug}/`, r.date, `<image:image><image:loc>${esc(abs(r.apercu.url))}</image:loc></image:image>`));
    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${lignes.join('\n')}
</urlset>
`;
  }

  function robots() {
    return `User-agent: *
Allow: /
Disallow: /admin/

Sitemap: ${abs('/sitemap.xml')}
`;
  }

  return { accueil, pageType, pageTheme, fiche, introuvable, sitemap, robots, altDe };
}
