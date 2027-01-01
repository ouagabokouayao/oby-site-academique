(() => {
  'use strict';
  const site = 'https://www.ouagabokouayao.com';
  const key = 'oby:opposition-mesure-audience:v1';
  if (location.origin !== site || window.top !== window.self) return;

  const signals = () => navigator.globalPrivacyControl === true ||
    [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack]
      .some((value) => value === '1' || value === 'yes' || value === true);

  const getOpposition = () => {
    try { return localStorage.getItem(key) === '1'; }
    catch { return null; }
  };

  const control = document.getElementById('opposition-mesure-audience');
  if (control) {
    const status = document.getElementById('etat-mesure-audience');
    const render = () => {
      const opposition = getOpposition();
      control.checked = opposition === true;
      control.disabled = opposition === null;
      if (opposition === null) {
        status.textContent = 'Le stockage local est indisponible : la mesure reste désactivée.';
      } else if (signals()) {
        status.textContent = 'La mesure reste désactivée selon le signal de confidentialité de votre navigateur.';
      } else {
        status.textContent = opposition ? 'Opposition enregistrée pour ce navigateur.' : 'Aucune opposition enregistrée dans ce navigateur.';
      }
    };
    control.addEventListener('change', () => {
      try {
        if (control.checked) localStorage.setItem(key, '1');
        else localStorage.removeItem(key);
      } catch {
        status.textContent = 'Impossible d’enregistrer ce choix dans ce navigateur.';
        return;
      }
      render();
    });
    render();
    return; // Aucune mesure sur la page qui permet de s’y opposer.
  }

  if (signals() || getOpposition() !== false) return;
  const canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) return;
  const uri = new URL(canonical.href);
  const publicPath = /^\/en\/(?:ersuma-alumni-2026\/)?(?:[a-z][a-z0-9-]*\.html)?$/.test(uri.pathname) || /^\/(?:[a-z][a-z0-9-]*\.html)?$/.test(uri.pathname) ||
    /^\/alumni-ersuma-2026\/(?:[a-z][a-z0-9-]*\.html)?$/.test(uri.pathname);
  const localAlias = uri.pathname.endsWith('/') ? uri.pathname + 'index.html' : null;
  if (uri.origin !== site || uri.search || uri.hash || !publicPath ||
      ['/404.html', '/mentions-legales.html'].includes(uri.pathname) ||
      ![uri.pathname, localAlias].includes(location.pathname)) return;

  const script = document.createElement('script');
  script.type = 'module';
  script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  script.referrerPolicy = 'no-referrer';
  const publicSiteId = '2ff94b84956b4449af4fd7d90951c473'; // Public Cloudflare Web Analytics site identifier.
  script.dataset.cfBeacon = JSON.stringify({token: publicSiteId, spa: false});
  document.head.appendChild(script);
})();
