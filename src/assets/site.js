/* L’Univers de Chelsea — scripts du navigateur (filtres, recherche, partage).
   Sans JavaScript, le site reste utilisable : toutes les ressources sont dans la page
   et les filtres sont de vrais liens vers des pages de catégories. */
(() => {
  'use strict';

  // Doit rester identique à `norm` dans scripts/lib/util.mjs
  const norm = (s) =>
    String(s)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/œ/g, 'oe')
      .replace(/æ/g, 'ae')
      .replace(/[’'`´]/g, ' ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

  function initCatalogue(racine) {
    const modeFiltre = racine.dataset.mode === 'filtre'; // accueil : filtres instantanés ; autres pages : recherche seule
    const cartes = [...racine.querySelectorAll('.card')];
    const grille = racine.querySelector('[data-grid]');
    const champ = racine.querySelector('[data-search-input]');
    const chipsType = [...racine.querySelectorAll('[data-filter-type]')];
    const chipsTheme = [...racine.querySelectorAll('[data-filter-theme]')];
    const vide = racine.querySelector('[data-empty]');
    const nombre = racine.querySelector('[data-count]');
    const libelle = racine.querySelector('[data-count-label]');
    const boutonsReset = [...racine.querySelectorAll('[data-reset]')];
    const resetBarre = racine.querySelector('.results-bar [data-reset]');
    const fmt = new Intl.NumberFormat('fr-FR');

    const types = new Set(chipsType.map((c) => c.dataset.filterType).filter(Boolean));
    const themes = new Set(chipsTheme.map((c) => c.dataset.filterTheme).filter(Boolean));
    const etat = { type: '', theme: '', q: '' };

    if (modeFiltre) {
      const p = new URLSearchParams(location.search);
      if (types.has(p.get('type'))) etat.type = p.get('type');
      if (themes.has(p.get('theme'))) etat.theme = p.get('theme');
      etat.q = (p.get('q') || '').slice(0, 80);
      if (champ) champ.value = etat.q;
    } else {
      boutonsReset.forEach((b) => (b.textContent = 'Effacer la recherche'));
    }

    function majChips(chips, valeur, cle) {
      for (const c of chips) {
        const actif = c.dataset[cle] === valeur;
        c.setAttribute('aria-pressed', String(actif));
      }
    }

    function appliquer() {
      const mots = norm(etat.q).split(' ').filter(Boolean);
      let n = 0;
      for (const c of cartes) {
        const ok =
          (!etat.type || c.dataset.type === etat.type) &&
          (!etat.theme || c.dataset.themes.split(' ').includes(etat.theme)) &&
          mots.every((m) => c.dataset.search.includes(m));
        c.hidden = !ok;
        if (ok) n++;
      }
      nombre.textContent = n === 0 ? 'Aucune' : fmt.format(n);
      libelle.textContent = n > 1 ? 'ressources' : 'ressource';
      vide.hidden = n !== 0;
      grille.hidden = n === 0;
      const actifs = modeFiltre ? etat.type || etat.theme || etat.q : etat.q;
      if (resetBarre) resetBarre.hidden = !actifs;
      if (modeFiltre) {
        majChips(chipsType, etat.type, 'filterType');
        majChips(chipsTheme, etat.theme, 'filterTheme');
        const p = new URLSearchParams();
        if (etat.type) p.set('type', etat.type);
        if (etat.theme) p.set('theme', etat.theme);
        if (etat.q.trim()) p.set('q', etat.q.trim());
        const suite = p.toString();
        try {
          history.replaceState(null, '', suite ? `?${suite}` : location.pathname);
        } catch {
          /* adresse non modifiable : sans importance */
        }
      }
    }

    if (modeFiltre) {
      const brancher = (chips, cle, champEtat) => {
        for (const chip of chips) {
          chip.setAttribute('role', 'button');
          chip.removeAttribute('aria-current');
          chip.addEventListener('click', (e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // laisse ouvrir dans un nouvel onglet
            e.preventDefault();
            etat[champEtat] = chip.dataset[cle];
            appliquer();
          });
          chip.addEventListener('keydown', (e) => {
            if (e.key === ' ') {
              e.preventDefault();
              chip.click();
            }
          });
        }
      };
      brancher(chipsType, 'filterType', 'type');
      brancher(chipsTheme, 'filterTheme', 'theme');
    }

    if (champ) {
      champ.addEventListener('input', () => {
        etat.q = champ.value.slice(0, 80);
        appliquer();
      });
    }
    for (const b of boutonsReset) {
      b.addEventListener('click', () => {
        etat.q = '';
        if (modeFiltre) {
          etat.type = '';
          etat.theme = '';
        }
        if (champ) {
          champ.value = '';
          champ.focus();
        }
        appliquer();
      });
    }

    appliquer();
    // Thème choisi via l'adresse : on le rend visible dans la rangée défilante.
    if (modeFiltre && etat.theme) {
      const actif = chipsTheme.find((c) => c.dataset.filterTheme === etat.theme);
      if (actif && actif.scrollIntoView) actif.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
  }

  function initPartage() {
    const bouton = document.querySelector('[data-share]');
    if (!bouton) return;
    const lien = () => (document.querySelector('link[rel="canonical"]') || {}).href || location.href;
    if (navigator.share) {
      bouton.hidden = false;
      bouton.addEventListener('click', () => {
        navigator.share({ title: document.title, url: lien() }).catch(() => {});
      });
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      bouton.hidden = false;
      bouton.textContent = 'Copier le lien';
      bouton.addEventListener('click', () => {
        navigator.clipboard.writeText(lien()).then(
          () => {
            bouton.textContent = 'Lien copié ✓';
            setTimeout(() => (bouton.textContent = 'Copier le lien'), 2500);
          },
          () => {},
        );
      });
    }
  }

  /* ---------- Mesure des clics (facultative) ----------
     Rien n'est envoyé tant que le visiteur n'a pas accepté la mesure d'audience : assets/consent.js
     (publié seulement si un identifiant Google est configuré) expose alors `window.chelseaMesure`.
     Événements : view_product, click_buy, download_coloring, click_christmas_banner.
     « click_buy » = clic vers Payhip : une intention d'achat, jamais une vente. */
  const mesureActive = () => !!(window.chelseaMesure && window.chelseaMesure.actif);
  const suivre = (nom, params) => {
    if (mesureActive()) window.chelseaMesure.envoyer(nom, params || {});
  };
  const lireJson = (texte) => {
    try {
      return JSON.parse(texte || '{}');
    } catch {
      return {};
    }
  };

  // Origine du clic vers la page produit (accueil / coloriage), gardée le temps de la visite et seulement après accord.
  const CLE_ORIGINE = 'chelsea-origine';
  const memoriserOrigine = (origine) => {
    if (!mesureActive()) return;
    try {
      sessionStorage.setItem(CLE_ORIGINE, origine);
    } catch {
      /* stockage indisponible : sans importance */
    }
  };
  const lireOrigine = () => {
    if (!mesureActive()) return 'page-produit';
    try {
      const o = sessionStorage.getItem(CLE_ORIGINE);
      return o === 'accueil' || o === 'coloriage' ? o : 'page-produit';
    } catch {
      return 'page-produit';
    }
  };

  function initMesure() {
    // Page produit : view_product (dès que la mesure est active, y compris si l'accord est donné après l'arrivée).
    const vue = document.querySelector('[data-vue-produit]');
    if (vue) {
      let fait = false;
      const envoyer = () => {
        if (fait) return;
        fait = true;
        suivre('view_product', lireJson(vue.dataset.vueProduit));
      };
      if (mesureActive()) envoyer();
      else document.addEventListener('chelsea:mesure-active', envoyer, { once: true });
    }

    document.addEventListener('click', (e) => {
      const lien = e.target.closest('a');
      if (!lien) return;

      const origine = lien.closest('[data-origine]') || lien;
      if (origine.dataset.origine) memoriserOrigine(origine.dataset.origine);

      // Bouton d'achat : l'adresse Payhip reçoit l'origine du visiteur dans utm_content.
      if (lien.hasAttribute('data-payhip')) {
        const o = lireOrigine();
        try {
          const u = new URL(lien.href);
          u.searchParams.set('utm_content', o);
          lien.href = u.toString();
        } catch {
          /* adresse inchangée */
        }
        const params = lireJson(lien.dataset.evtParams);
        suivre('click_buy', { ...params, origin: o, link_url: lien.href });
        return;
      }
      if (lien.dataset.evt === 'click_christmas_banner') {
        suivre('click_christmas_banner', lireJson(lien.dataset.evtParams));
        return;
      }
      // Téléchargement d'un coloriage (catalogue, fiche ou page de sélection).
      if (lien.dataset.dl === 'coloriage') {
        const carte = lien.closest('.card');
        const titre = carte ? (carte.querySelector('.card__title a') || {}).textContent : (document.querySelector('h1') || {}).textContent;
        const adresse = carte ? (carte.querySelector('.card__title a') || {}).getAttribute('href') : location.pathname;
        const identifiant = String(adresse || '').split('/').filter(Boolean).pop() || '';
        suivre('download_coloring', {
          coloring_title: (titre || '').trim(),
          coloring_id: identifiant,
          file_name: (lien.getAttribute('download') || '').trim(),
          placement: (document.body.dataset.page || '') + (carte ? '-carte' : ''),
        });
      }
    });
  }

  const racine = document.querySelector('[data-catalogue]');
  if (racine) initCatalogue(racine);
  initPartage();
  initMesure();
})();
