// Gabarits HTML des pages. Chaque fonction renvoie une chaîne HTML complète ou un fragment.
import { esc, jsonPourScript, entier, taille, MOT_AVEC_ARTICLE } from './util.mjs';
import { TYPES, MIME } from './content.mjs';

export function creerRendu(ctx) {
  const { site } = ctx;
  const abs = (chemin) => `${site.url}${chemin}`;
  const NOM = site.nom;

  const produits = ctx.produits || [];
  const altDe = (r) => r.alt || `${TYPES[r.type].libelle} : ${r.titre}`;
  /** Adresse de la page d'un thème (une page « gratuite » de produit peut en prendre la place). */
  const hrefTheme = (t) => t.href || `/themes/${t.slug}/`;
  const json = (o) => esc(JSON.stringify(o));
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

  function enTete({ titre, description, chemin, imageSocial, imageAlt, jsonld, robots, ogType, ogExtra }) {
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
<meta property="og:type" content="${ogType || 'website'}">
<meta property="og:title" content="${esc(titre)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(imageAlt)}">
${ogExtra || ''}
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
    const themes = ctx.themes.map((t) => `<li><a href="${hrefTheme(t)}">${esc(t.nom)}</a></li>`).join('');
    const kits = produits.map((x) => `<li><a href="/${x.slug}/">${esc(x.nomCourt)}</a></li>`).join('');
    return `<footer class="site-footer">
  <div class="wrap site-footer__in">
    <p class="site-footer__brand">${esc(NOM)}</p>
    <div class="site-footer__col">
      <nav aria-label="Types de ressources"><p class="site-footer__title">Types</p><ul>${types}</ul></nav>
      ${kits ? `<nav aria-label="Kits à imprimer"><p class="site-footer__title">Kits à imprimer</p><ul>${kits}</ul></nav>` : ''}
    </div>
    ${ctx.themes.length ? `<nav aria-label="Thèmes"><p class="site-footer__title">Thèmes</p><ul>${themes}</ul></nav>` : ''}
    ${site.analytics ? '<p class="site-footer__cookies"><button class="link-btn" type="button" data-cookie-settings>Gérer la mesure d’audience</button></p>' : ''}
  </div>
</footer>`;
  }

  function page({ titre, description, chemin, imageSocial, imageAlt, jsonld, robots, corps, section, typePage, ogType, ogExtra }) {
    return `<!doctype html>
<html lang="fr">
<head>
${enTete({ titre, description, chemin, imageSocial: imageSocial || '/medias/social/accueil.jpg', imageAlt: imageAlt || `${NOM} : catalogue de coloriages, d’activités et de jeux à imprimer`, jsonld, robots, ogType, ogExtra })}
</head>
<body data-page="${typePage || ''}">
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
    <a class="btn btn--small" href="${r.telechargement}" download="${r.nomFichier}" data-dl="${r.type}" aria-label="Télécharger : ${esc(r.titre)}">${ICONE_TELECHARGER}<span>Télécharger</span></a>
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
      ${ctx.themes.map((t) => chipTheme(t.slug, hrefTheme(t), t.nom)).join('\n      ')}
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
      typePage: 'accueil',
      jsonld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: NOM, url: abs('/'), inLanguage: 'fr' }],
      corps: `<section class="hero"><div class="wrap">
  <h1>${esc(site.slogan)}</h1>
  <p class="hero__lead">Parcourez le catalogue, filtrez par type ou par thème, puis téléchargez la ressource de votre choix.</p>
</div></section>
${banniere(produits.find((x) => x.banniere))}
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
      typePage: 'type',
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
    const chemin = hrefTheme(theme);
    const typesPresents = ctx.types.filter((t) => liste.some((r) => r.type === t.cle)).map((t) => t.nomCourt);
    const typesTexte = typesPresents.length > 1 ? `${typesPresents.slice(0, -1).join(', ')} et ${typesPresents.at(-1)}` : typesPresents[0];
    const maillons = [{ nom: 'Accueil', href: '/' }, { nom: theme.nom, href: chemin }];
    return page({
      titre: `${theme.nom} : ${typesTexte} à imprimer | ${NOM}`,
      description: couper(`${pluriel(liste.length, 'ressource', 'ressources')} à imprimer sur le thème « ${theme.nom} » : ${typesTexte}. Téléchargement direct.`, 158),
      chemin,
      typePage: 'theme',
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
</section>
${encartPour([theme])}`,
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
    const titre = r.titreSeo || (`${base} | ${NOM}`.length <= 68 ? `${base} | ${NOM}` : base);
    const themesTexte = r.themes.length ? ` (${r.themes.map((t) => t.nom).join(', ')})` : '';
    const description = r.description ? couper(r.description, 158) : couper(`Téléchargez « ${r.titre} », ${MOT_AVEC_ARTICLE[r.type]} à imprimer${themesTexte}. Image ${r.ext.toUpperCase()} de ${entier(r.largeur)} × ${entier(r.hauteur)} px.`, 158);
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
      typePage: 'fiche',
      imageSocial: r.socialUrl,
      imageAlt: altDe(r),
      jsonld: [{ '@context': 'https://schema.org', ...image }, jsonFil(maillons)],
      corps: `<div class="wrap">${fil(maillons)}</div>
<article class="wrap fiche">
  <header class="fiche__head">
    <h1>${esc(r.titre)}</h1>
    ${r.description ? `<p class="fiche__desc">${esc(r.description)}</p>` : ''}
    <ul class="tags tags--big"><li><a class="tag tag--${r.type}" href="/${type.chemin}/">${esc(type.libelle)}</a></li>${r.themes.map((t) => `<li><a class="tag tag--theme" href="${hrefTheme(t)}">${esc(t.nom)}</a></li>`).join('')}</ul>
  </header>
  <div class="fiche__action">
    <a class="btn btn--big" href="${r.telechargement}" download="${r.nomFichier}" data-dl="${r.type}">${ICONE_TELECHARGER}<span>Télécharger l’image</span></a>
    <p class="fileinfo">${r.ext.toUpperCase()} · ${entier(r.largeur)} × ${entier(r.hauteur)} px · ${taille(r.octets)}</p>
    <button class="btn btn--ghost" type="button" data-share hidden>Partager cette page</button>
  </div>
  <figure class="fiche__figure"><img src="${r.apercu.url}" width="${r.apercu.largeur}" height="${r.apercu.hauteur}" alt="${esc(altDe(r))}" fetchpriority="high" decoding="async"></figure>
</article>
${encartPour(r.themes)}
${autres.length ? `<section class="wrap related" aria-labelledby="titre-related">
  <h2 id="titre-related">À découvrir aussi</h2>
  <ul class="grid grid--related">\n${autres.map((x) => carte(x, 99)).join('\n')}\n</ul>
</section>` : ''}`,
    });
  }

  // ---------- Produits numériques (kits payants) ----------

  /** Encart commercial discret : couverture, prix et bouton vers la page produit. */
  function encart(p) {
    const e = p.encart;
    if (!e) return '';
    const c = p.couverture.web;
    return `<aside class="wrap inset-wrap" aria-labelledby="encart-titre">
  <div class="inset">
    <div class="inset__media"><img src="${c.url}" width="${c.largeur}" height="${c.hauteur}" alt="${esc(p.couverture.alt)}" loading="lazy" decoding="async"></div>
    <div class="inset__texte">
      <h2 class="inset__titre" id="encart-titre">${esc(e.titre)}</h2>
      <p>${esc(e.texte)}</p>
      <p class="inset__prix"><strong>${esc(p.prixTexte)}</strong> <span>${esc(p.format)}</span></p>
      <a class="btn btn--noel" href="/${p.slug}/" data-origine="coloriage">${esc(e.bouton)}</a>
    </div>
  </div>
</aside>`;
  }

  /** Encart du premier produit lié à l'un de ces thèmes (fiche ou page de thème). */
  const encartPour = (themesListe) => {
    const slugs = new Set(themesListe.map((t) => t.slug));
    const p = produits.find((x) => x.encart && x.themesEncart.some((t) => slugs.has(t)));
    return p ? encart(p) : '';
  };

  /** Bannière de Noël en haut du catalogue (le catalogue gratuit reste entièrement visible dessous). */
  function banniere(p) {
    if (!p || !p.banniere) return '';
    const b = p.banniere;
    const c = p.couverture.web;
    return `<section class="wrap promo-wrap" aria-labelledby="promo-titre">
  <div class="promo">
    <div class="promo__texte">
      <p class="promo__label">Kit de Noël à imprimer</p>
      <h2 class="promo__titre" id="promo-titre">${esc(b.titre)}</h2>
      <p class="promo__sous">${esc(b.sousTitre)}</p>
      <p class="promo__ligne">${esc(b.ligne)}</p>
      <a class="btn btn--noel" href="/${p.slug}/" data-origine="accueil" data-evt="click_christmas_banner" data-evt-params="${json({ product_name: p.nom, product_id: p.slug, banner_location: 'accueil' })}">${esc(b.bouton)}</a>
    </div>
    <div class="promo__media"><img src="${c.url}" width="${c.largeur}" height="${c.hauteur}" alt="${esc(p.couverture.alt)}" decoding="async"></div>
  </div>
</section>`;
  }

  /** Page de vente d'un produit numérique. Tous les boutons d'achat mènent à la même fiche Payhip (avec UTM). */
  function produit(p) {
    const chemin = `/${p.slug}/`;
    const maillons = [{ nom: 'Accueil', href: '/' }, { nom: p.nomCourt, href: chemin }];
    const base = { product_name: p.nom, product_id: p.slug, product_price: p.prix, currency: p.devise };
    const acheter = (emplacement) =>
      `<a class="btn btn--noel btn--big" href="${esc(p.lienAchat('page-produit'))}" target="_blank" rel="noopener" data-payhip data-evt="click_buy" data-evt-params="${json({ ...base, placement: emplacement })}">${esc(p.boutonAchat)}</a>`;
    const v = p.visuel.web;
    const gratuits = p.pageGratuite ? p.pageGratuite.theme.ressources.slice(0, 4) : [];
    const v2 = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.nom,
      description: p.descriptionSeo || p.accroche,
      url: abs(chemin),
      image: [abs(v.url), abs(p.couverture.web.url)],
      brand: { '@type': 'Brand', name: NOM },
      ...(p.ageMin != null ? { audience: { '@type': 'PeopleAudience', suggestedMinAge: p.ageMin, ...(p.ageMax != null ? { suggestedMaxAge: p.ageMax } : {}) } } : {}),
      offers: {
        '@type': 'Offer',
        url: abs(chemin),
        price: p.prix.toFixed(2),
        priceCurrency: p.devise,
        availability: 'https://schema.org/InStock',
        seller: { '@type': 'Organization', name: NOM },
      },
    };
    return page({
      titre: p.titreSeo,
      description: couper(p.descriptionSeo || p.accroche, 158),
      chemin,
      typePage: 'produit',
      imageSocial: p.partageUrl,
      imageAlt: p.visuel.alt,
      ogType: 'product',
      ogExtra: `<meta property="product:price:amount" content="${p.prix.toFixed(2)}">\n<meta property="product:price:currency" content="${esc(p.devise)}">`,
      jsonld: [v2, jsonFil(maillons)],
      corps: `<div class="wrap">${fil(maillons)}</div>
<article class="produit" data-vue-produit="${json(base)}">
  <header class="produit__hero">
    <div class="wrap produit__hero-in">
      <div class="produit__texte">
        <p class="produit__eyebrow">Kit de Noël · ${esc(p.format)}</p>
        <h1>${esc(p.h1)}</h1>
        ${p.accroche ? `<p class="produit__accroche">${esc(p.accroche)}</p>` : ''}
        <ul class="produit__faits">
          ${p.public ? `<li>${esc(p.public)}</li>` : ''}
          <li>Fichier numérique à imprimer</li>
        </ul>
        <p class="produit__prix"><strong>${esc(p.prixTexte)}</strong></p>
        ${acheter('haut')}
        ${p.mention ? `<p class="produit__note">${esc(p.mention)}</p>` : ''}
      </div>
      <figure class="produit__visuel"><img src="${v.url}" width="${v.largeur}" height="${v.hauteur}" alt="${esc(p.visuel.alt)}" fetchpriority="high" decoding="async"></figure>
    </div>
  </header>

  ${p.contenu.length ? `<section class="wrap produit__bloc" aria-labelledby="p-contenu">
    <h2 id="p-contenu">Ce que contient le kit</h2>
    <ul class="produit__contenu">${p.contenu.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
  </section>` : ''}

  ${p.apercus.length ? `<section class="wrap produit__bloc" aria-labelledby="p-apercus">
    <h2 id="p-apercus">Aperçus du kit</h2>
    <ul class="produit__galerie">${p.apercus.map((a) => `<li><figure><img src="${a.web.url}" width="${a.web.largeur}" height="${a.web.hauteur}" alt="${esc(a.alt || `Aperçu du kit ${p.nom}`)}" loading="lazy" decoding="async"></figure></li>`).join('')}</ul>
  </section>` : ''}

  ${p.avantages.length ? `<section class="wrap produit__bloc" aria-labelledby="p-avantages">
    <h2 id="p-avantages">Pourquoi ce kit aide les parents</h2>
    <ul class="produit__avantages">${p.avantages.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>
    <p class="produit__cta">${acheter('milieu')}</p>
  </section>` : ''}

  ${p.etapes.length ? `<section class="wrap produit__bloc" aria-labelledby="p-etapes">
    <h2 id="p-etapes">Comment recevoir le kit</h2>
    <ol class="produit__etapes">${p.etapes.map((e) => `<li>${esc(e)}</li>`).join('')}</ol>
  </section>` : ''}

  ${p.faq.length ? `<section class="wrap produit__bloc" aria-labelledby="p-faq">
    <h2 id="p-faq">Questions fréquentes</h2>
    <div class="produit__faq">${p.faq.map((q) => `<details><summary>${esc(q.question)}</summary><p>${esc(q.reponse)}</p></details>`).join('')}</div>
  </section>` : ''}

  <section class="wrap produit__bloc produit__fin" aria-labelledby="p-fin">
    <h2 id="p-fin">${esc(p.nom)}</h2>
    <p class="produit__prix"><strong>${esc(p.prixTexte)}</strong> · ${esc(p.format)}</p>
    <p class="produit__cta">${acheter('bas')}</p>
    ${p.mention ? `<p class="produit__note">${esc(p.mention)}</p>` : ''}
  </section>
</article>
${gratuits.length ? `<section class="wrap related" aria-labelledby="titre-gratuits">
  <h2 id="titre-gratuits">Envie d’essayer d’abord ? Des coloriages de lutins gratuits</h2>
  <ul class="grid grid--related">\n${gratuits.map((x) => carte(x, 99)).join('\n')}\n</ul>
  <p class="related__plus"><a class="btn btn--ghost" href="/${p.pageGratuite.url}/">Voir tous les coloriages de lutins gratuits</a></p>
</section>` : ''}`,
    });
  }

  /** Page gratuite d'entrée (Google / Google Images) : les coloriages du thème lié, avec leurs boutons de téléchargement. */
  function pageGratuite(p) {
    const pg = p.pageGratuite;
    const liste = pg.theme.ressources;
    const n = liste.length;
    const fmt = (t) => t.replaceAll('{n}', String(n));
    const h1 = fmt(pg.h1);
    const chemin = `/${pg.url}/`;
    const maillons = [{ nom: 'Accueil', href: '/' }, { nom: pg.nomCourt, href: chemin }];
    const autresThemes = p.themesEncart.filter((t) => t !== pg.theme.slug).map((t) => ctx.themes.find((x) => x.slug === t)).filter(Boolean);
    return page({
      titre: fmt(pg.titreSeo) || `${h1} | ${NOM}`,
      description: couper(fmt(pg.descriptionSeo) || `${h1}. Téléchargement gratuit, sans inscription, au format A4.`, 158),
      chemin,
      typePage: 'selection',
      imageSocial: `/medias/social/${pg.url}.jpg`,
      imageAlt: `${h1} : aperçu de plusieurs coloriages`,
      jsonld: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: h1,
          url: abs(chemin),
          inLanguage: 'fr',
          mainEntity: { '@type': 'ItemList', numberOfItems: n, itemListElement: liste.map((r, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/ressources/${r.slug}/`), name: r.titre })) },
        },
        jsonFil(maillons),
      ],
      corps: `<div class="wrap">${fil(maillons)}</div>
<section class="wrap catalogue selection">
  <h1 class="page-title">${esc(h1)}</h1>
  ${pg.intro.length ? `<div class="selection__intro">${pg.intro.map((t) => `<p>${esc(fmt(t))}</p>`).join('')}</div>` : ''}
  <ul class="grid" data-grid>\n${liste.map((r, i) => carte(r, i)).join('\n')}\n</ul>
</section>
${encart(p)}
<section class="wrap related" aria-labelledby="titre-plus">
  <h2 id="titre-plus">Pour aller plus loin</h2>
  <ul class="liens-utiles">
    ${autresThemes.map((t) => `<li><a href="${hrefTheme(t)}">Toutes les ressources « ${esc(t.nom)} »</a></li>`).join('\n    ')}
    <li><a href="/coloriages/">Tous les coloriages à imprimer</a></li>
    <li><a href="/">Tout le catalogue gratuit</a></li>
  </ul>
</section>`,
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
    for (const t of ctx.themes) {
      if (!t.href) lignes.push(entree(`/themes/${t.slug}/`, t.ressources.map((r) => r.date).filter(Boolean).sort().at(-1)));
    }
    for (const p of produits) {
      lignes.push(entree(`/${p.slug}/`, p.date, `<image:image><image:loc>${esc(abs(p.visuel.web.url))}</image:loc></image:image>`));
      if (p.pageGratuite) {
        const liste = p.pageGratuite.theme.ressources;
        const images = liste.slice(0, 10).map((r) => `<image:image><image:loc>${esc(abs(r.apercu.url))}</image:loc></image:image>`).join('');
        lignes.push(entree(`/${p.pageGratuite.url}/`, liste.map((r) => r.date).filter(Boolean).sort().at(-1), images));
      }
    }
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

  return { accueil, pageType, pageTheme, fiche, produit, pageGratuite, introuvable, sitemap, robots, altDe };
}
