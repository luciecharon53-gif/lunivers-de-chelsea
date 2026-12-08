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

  const racine = document.querySelector('[data-catalogue]');
  if (racine) initCatalogue(racine);
  initPartage();
})();
