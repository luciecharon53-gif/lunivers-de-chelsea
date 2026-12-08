/* Consentement + chargement de la mesure d’audience (Google Analytics 4 ou Google Tag Manager).
   Ce fichier n’est publié que si un identifiant est configuré (voir README.md, « Mesure d’audience »).
   Principe : AUCUN script Google n’est chargé avant un clic sur « Accepter ». Le refus est conservé
   et le choix est redemandé au bout de 6 mois. Le lien « Gérer la mesure d’audience » (pied de page)
   permet de changer d’avis à tout moment. */
(() => {
  'use strict';
  const balise = document.getElementById('analytics-config');
  if (!balise) return;
  let config;
  try {
    config = JSON.parse(balise.textContent);
  } catch {
    return;
  }
  if (!config || !config.id || !/^(G|GTM)-[A-Z0-9]+$/.test(config.id)) return;

  // Interface de mesure utilisée par site.js (événements). Inactive tant que le visiteur n'a pas accepté.
  const mesure = {
    actif: false,
    envoyer(nom, params) {
      const donnees = params || {};
      if (config.fournisseur === 'gtm') {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push(Object.assign({ event: nom }, donnees));
      } else if (typeof window.gtag === 'function') {
        window.gtag('event', nom, Object.assign({}, donnees, { transport_type: 'beacon' }));
      }
    },
  };
  window.chelseaMesure = mesure;

  const CLE = 'chelsea-consentement';
  const DUREE = 180 * 24 * 3600 * 1000; // 6 mois
  let charge = false;
  let enMemoire = null; // si le stockage du navigateur est indisponible

  const lireChoix = () => {
    let brut = enMemoire;
    try {
      brut = JSON.parse(localStorage.getItem(CLE) || 'null') || enMemoire;
    } catch {
      /* stockage bloqué : on retombe sur la mémoire de la page */
    }
    return brut && Date.now() - brut.ts < DUREE ? brut.choix : null;
  };
  const ecrireChoix = (choix) => {
    enMemoire = { choix, ts: Date.now() };
    try {
      localStorage.setItem(CLE, JSON.stringify(enMemoire));
    } catch {
      /* ignoré */
    }
  };

  function charger() {
    if (charge) return;
    charge = true;
    window.dataLayer = window.dataLayer || [];
    const script = document.createElement('script');
    script.async = true;
    if (config.fournisseur === 'gtm') {
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(config.id)}`;
    } else {
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
      window.gtag('js', new Date());
      window.gtag('config', config.id);
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.id)}`;
    }
    document.head.appendChild(script);
    mesure.actif = true;
    document.dispatchEvent(new CustomEvent('chelsea:mesure-active'));
  }

  function purgerCookies() {
    const hote = location.hostname.split('.');
    const domaines = [location.hostname];
    if (hote.length > 2) domaines.push(`.${hote.slice(-2).join('.')}`);
    for (const morceau of document.cookie.split(';')) {
      const nom = morceau.split('=')[0].trim();
      if (!/^_ga|^_gid|^_gat|^_gcl/.test(nom)) continue;
      document.cookie = `${nom}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
      for (const d of domaines) document.cookie = `${nom}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${d}`;
    }
  }

  function bandeau() {
    if (document.querySelector('.consent')) return;
    const zone = document.createElement('div');
    zone.className = 'consent';
    zone.setAttribute('role', 'region');
    zone.setAttribute('aria-label', 'Mesure d’audience');
    zone.innerHTML =
      '<p>Ce site peut compter ses visites avec un outil Google. Rien n’est chargé sans votre accord, et vous pouvez changer d’avis à tout moment (lien en bas de page).</p>' +
      '<div class="consent__actions">' +
      '<button type="button" class="btn btn--refuse" data-choix="refuse">Refuser</button>' +
      '<button type="button" class="btn" data-choix="accepte">Accepter</button>' +
      '</div>';
    zone.addEventListener('click', (e) => {
      const b = e.target.closest('[data-choix]');
      if (!b) return;
      const choix = b.dataset.choix;
      ecrireChoix(choix);
      zone.remove();
      if (choix === 'accepte') charger();
      else if (charge) {
        mesure.actif = false;
        purgerCookies();
        location.reload();
      }
    });
    document.body.appendChild(zone);
  }

  const choix = lireChoix();
  if (choix === 'accepte') charger();
  else if (choix === null) bandeau();

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-cookie-settings]')) bandeau();
  });
})();
