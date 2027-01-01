// Produit par scripts/anglais.py depuis assets/js/pages/carte-parcours.js : ne pas modifier ici.
// Carte du parcours, sur l'accueil. Sans JavaScript, les huit textes restent lisibles à la suite.
(() => {
  const carte = document.querySelector("[data-carte]");
  const escales = document.querySelector("[data-escales]");
  if (!carte || !escales) return;

  const MEMOIRE = "oby:carte";
  const articles = [...escales.querySelectorAll(".escale")];
  const boutons = [...carte.querySelectorAll(".carte-lieu")];
  const barre = escales.querySelector(".escales-barre");
  const pas = [...escales.querySelectorAll("[data-pas]")];
  const remonter = escales.querySelector("[data-remonter]");
  const lister = escales.querySelector("[data-lister]");
  const annonce = document.querySelector("[data-annonce-lieu]");
  const fil = carte.querySelector(".carte-fil");
  // L'ordre des textes est celui des dates ; la zone étudiée n'a pas de date, elle n'est pas sur le fil.
  const etapes = articles.map((a) => a.dataset.lieu).filter((lieu) => lieu !== "golfe-de-guinee");
  const doux = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
  let choisi = "";

  // Place de la carte sous le haut de l'écran : calculée ici, et non confiée à scroll-margin-top.
  // `body` et la carte sont eux-mêmes des conteneurs de défilement : selon la version du
  // navigateur, la marge s'arrête à eux et la carte se colle au bord. La valeur reste celle du style.
  const montrerCarte = (behavior) => {
    const voulue = parseFloat(getComputedStyle(carte).scrollMarginTop) || 0;
    const reste = window.innerHeight - carte.offsetHeight;
    const marge = reste > 0 ? Math.min(voulue, reste / 2) : 8;
    const ecart = carte.getBoundingClientRect().top - marge;
    if (Math.abs(ecart) > 1) window.scrollTo({ top: window.scrollY + ecart, behavior });
  };

  const bouton = (lieu) => boutons.find((b) => b.dataset.lieu === lieu);
  const article = (lieu) => articles.find((a) => a.dataset.lieu === lieu);

  // Le fil relie les lieux à leur position réelle à l'écran, donc aussi d'une vue à l'autre.
  const tracer = () => {
    const cadre = carte.getBoundingClientRect();
    if (!cadre.width) return;
    fil.setAttribute("viewBox", `0 0 ${cadre.width} ${cadre.height}`);
    const points = etapes.map((lieu) => {
      const r = bouton(lieu).querySelector(".carte-point").getBoundingClientRect();
      return [r.left + r.width / 2 - cadre.left, r.top + r.height / 2 - cadre.top];
    });
    const rang = etapes.indexOf(choisi);
    fil.replaceChildren(...points.slice(1).map(([x, y], i) => {
      const [x0, y0] = points[i];
      const creux = Math.min(46, Math.hypot(x - x0, y - y0) * 0.22);
      const chemin = document.createElementNS("http://www.w3.org/2000/svg", "path");
      const n = Math.hypot(x - x0, y - y0) || 1;
      chemin.setAttribute("d", `M${x0} ${y0}Q${(x0 + x) / 2 + ((y - y0) / n) * creux} ${(y0 + y) / 2 - ((x - x0) / n) * creux} ${x} ${y}`);
      if (i < rang) chemin.classList.add("est-parcouru");
      return chemin;
    }));
  };

  // Aucun nom ne sort du cadre, quelle que soit la police du visiteur ou la langue.
  const recaler = () => {
    const cadre = carte.getBoundingClientRect();
    boutons.forEach((b) => {
      const nom = b.querySelector(".carte-nom");
      nom.style.translate = "";
      const r = nom.getBoundingClientRect();
      const ecart = Math.max(cadre.left + 4 - r.left, 0) + Math.min(cadre.right - 4 - r.right, 0);
      if (ecart) nom.style.translate = `${ecart}px 0`;
    });
  };

  const memoriser = () => {
    window.history.replaceState({ ...window.history.state, lieu: choisi }, "");
    try {
      if (!choisi) return window.sessionStorage.removeItem(MEMOIRE);
      window.sessionStorage.setItem(MEMOIRE, JSON.stringify({ lieu: choisi }));
    } catch { /* navigation privée : le bouton de retour ramènera à la carte, sans lieu choisi */ }
  };

  const choisir = (lieu, { montrer = false } = {}) => {
    choisi = article(lieu) ? lieu : "";
    escales.classList.toggle("a-choisi", Boolean(choisi));
    barre.hidden = remonter.hidden = !choisi;
    boutons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lieu === choisi)));
    articles.forEach((a) => a.classList.toggle("est-choisie", a.dataset.lieu === choisi));
    articles.forEach((a) => a.querySelector("[data-ouvrir]").setAttribute("aria-expanded", String(a.dataset.lieu === choisi)));
    if (annonce) annonce.textContent = montrer && choisi ? `${annonce.dataset.texte} ${article(choisi).dataset.nom}` : "";
    const rang = articles.findIndex((a) => a.dataset.lieu === choisi);
    pas.forEach((b) => {
      const voisin = rang < 0 ? "" : articles[rang + Number(b.dataset.pas)]?.dataset.lieu || "";
      b.disabled = !voisin;
      b.dataset.vers = voisin;
      b.querySelector("[data-pas-nom]").textContent = voisin ? article(voisin).dataset.nom : "";
    });
    tracer();
    memoriser();
    // Le sélecteur FR | EN (main.js) rouvre ce lieu dans l'autre langue.
    document.body.dataset.ancreOuverte = choisi ? `lieu-${choisi}` : "";
    if (montrer && choisi) {
      const a = article(choisi);
      a.focus({ preventScroll: true });
      // On ne déplace la page que si la question n'est pas déjà lisible en entier.
      const r = escales.getBoundingClientRect();
      if (r.top < 0 || r.top + Math.min(r.height, 420) > window.innerHeight) {
        escales.scrollIntoView({ behavior: doux(), block: r.height > window.innerHeight - 90 ? "start" : "end" });
      }
    }
  };

  const revenir = () => {
    montrerCarte(doux());
    (bouton(choisi) || boutons[0]).focus({ preventScroll: true });
  };

  const deplier = (oui = true) => {
    escales.classList.toggle("est-depliee", oui);
    lister.setAttribute("aria-expanded", String(oui));
  };
  // Fermer un lieu ramène à la liste, sur la question que l'on vient de lire.
  const fermer = () => {
    const question = article(choisi)?.querySelector("[data-ouvrir]");
    deplier();
    choisir("");
    question?.focus({ preventScroll: true });
    question?.scrollIntoView({ behavior: doux(), block: "nearest" });
  };

  boutons.forEach((b) => {
    b.hidden = false;
    b.setAttribute("aria-pressed", "false");
    b.setAttribute("aria-controls", `lieu-${b.dataset.lieu}`);
    b.addEventListener("click", () => choisir(b.dataset.lieu, { montrer: true }));
  });
  escales.addEventListener("click", ({ target }) => {
    const b = target.closest("button");
    if (!b) return;
    if (b.dataset.ouvrir === choisi) fermer();
    else if (b.dataset.ouvrir) choisir(b.dataset.ouvrir, { montrer: true });
    if (b.dataset.vers) choisir(b.dataset.vers, { montrer: true });
    if (b === lister) { deplier(); articles[0].querySelector("button").focus({ preventScroll: true }); }
    if (b.matches("[data-toutes]")) fermer();
    if (b.matches("[data-remonter]")) revenir();
  });
  escales.addEventListener("keydown", ({ key }) => { if (key === "Escape" && choisi) revenir(); });

  escales.classList.add("est-active");

  // Retour sur l'accueil. Les défilements du site sont animés : selon le navigateur,
  // l'animation se perd pendant le chargement. La place est donc notée au départ, puis
  // reprise ici sans animation, jusqu'à ce que la page soit stable ou que l'on touche l'écran.
  const POSITIONS = "oby:positions";
  const lire = (cle) => { try { return JSON.parse(window.sessionStorage.getItem(cle)) || {}; } catch { return {}; } };
  const etat = window.history.state || {};
  const visite = etat.visite || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const quittee = { ...etat.depart, ...lire(POSITIONS)[visite] };
  const connue = Number.isFinite(quittee.y);
  const versCarte = !connue && window.location.hash === "#carte-vues";
  window.history.replaceState({ ...etat, visite }, "");
  if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";

  const noter = () => {
    const depart = { y: window.scrollY, liste: escales.classList.contains("est-depliee") };
    try { window.sessionStorage.setItem(POSITIONS, JSON.stringify({ ...lire(POSITIONS), [visite]: depart })); } catch { /* l'historique suffit */ }
    return depart;
  };
  document.addEventListener("click", ({ target }) => {
    if (target.closest("a[href]")) window.history.replaceState({ ...window.history.state, depart: noter() }, "");
  }, true);
  window.addEventListener("pagehide", noter);

  deplier(Boolean(quittee.liste));
  // Une adresse peut désigner un lieu (#lieu-monaco) : il s'ouvre, et la carte vient à l'écran.
  const demande = !connue && window.location.hash.match(/^#lieu-(.+)$/)?.[1];
  const versLieu = articles.some((a) => a.dataset.lieu === demande) ? demande : "";
  choisir(etat.lieu ?? (versLieu || (versCarte && lire(MEMOIRE).lieu) || ""));

  if (connue || versCarte || versLieu) {
    let libre = false;
    const replacer = () => {
      if (libre) return;
      if (versCarte || versLieu) montrerCarte("instant");
      else if (Math.abs(window.scrollY - quittee.y) > 1) window.scrollTo({ top: quittee.y, behavior: "instant" });
    };
    const liberer = () => { libre = true; };
    ["wheel", "touchstart", "pointerdown", "keydown"].forEach((geste) => window.addEventListener(geste, liberer, { once: true, passive: true }));
    const suivre = () => {
      const fin = performance.now() + 800;
      const pas = () => { replacer(); if (!libre && performance.now() < fin) window.requestAnimationFrame(pas); else liberer(); };
      pas();
    };
    replacer();
    if (document.readyState === "complete") suivre();
    else window.addEventListener("load", suivre, { once: true });
  }
  new ResizeObserver(() => { recaler(); tracer(); }).observe(carte);
  document.fonts?.ready.then(recaler);
})();
