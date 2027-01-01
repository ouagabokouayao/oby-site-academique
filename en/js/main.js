// Produit par scripts/anglais.py depuis assets/js/main.js : ne pas modifier ici.
const navToggle = document.querySelector("[data-nav-toggle]");
const navMenu = document.querySelector("[data-nav-menu]");

// Accueil : le premier écran se cale sur la hauteur réelle de l'en-tête, qui
// varie selon la largeur et la taille du texte. La valeur sert à
// oby-accueil-missions-20261228.css. Un script en ligne serait bloqué par la CSP.
if (document.body.dataset.page === "accueil" && "ResizeObserver" in window) {
  const entete = document.querySelector(".site-header");
  if (entete) {
    const caler = () =>
      document.documentElement.style.setProperty("--oby-header-hauteur", `${entete.offsetHeight}px`);
    caler();
    new ResizeObserver(caler).observe(entete);
  }
}

// Annonces temporaires. Une annonce porte un identifiant (data-annonce) et, au
// besoin, une date de début et de fin (data-annonce-debut, data-annonce-fin,
// "AAAA-MM-JJ", jours inclus). Une seule s'affiche à la fois : la première, dans
// l'ordre de la page, qui est en cours et que le visiteur n'a pas masquée. Son
// choix reste dans son navigateur et ne vaut que pour cette annonce.
{
  const lire = (annonce) => {
    try {
      return window.localStorage.getItem(`oby:annonce-masquee:${annonce.dataset.annonce}`) === "1";
    } catch {
      return false;
    }
  };
  const enCours = ({ dataset }) =>
    (!dataset.annonceDebut || Date.now() >= new Date(`${dataset.annonceDebut}T00:00:00`).getTime()) &&
    (!dataset.annonceFin || Date.now() <= new Date(`${dataset.annonceFin}T23:59:59`).getTime());
  const annonces = [...document.querySelectorAll("[data-annonce]")];
  const retenue = annonces.find((annonce) => enCours(annonce) && !lire(annonce));
  annonces.forEach((annonce) => {
    annonce.hidden = annonce !== retenue;
  });
  const fermer = retenue?.querySelector("[data-annonce-fermer]");
  if (fermer) {
    // Sans JavaScript, le bouton ne ferait rien : il n'apparaît qu'ici.
    fermer.hidden = false;
    fermer.addEventListener("click", () => {
      retenue.hidden = true;
      try {
        window.localStorage.setItem(`oby:annonce-masquee:${retenue.dataset.annonce}`, "1");
      } catch {
        // Le choix vaut alors pour la page affichée.
      }
      // Le clavier reste sur place : dernier lien qui précède l'annonce.
      const liens = [...(retenue.parentElement?.querySelectorAll("a[href]") || [])].filter((lien) => !lien.closest("[data-annonce]"));
      liens.at(-1)?.focus({ preventScroll: true });
    });
  }
}

// Les formulaires du site sont des filtres instantanés : ils réagissent à la
// saisie. La touche Entrée ne doit pas les envoyer, ce qui rechargerait la
// page et effacerait la recherche en cours.
document
  .querySelectorAll(
    "form[data-library-controls], form[data-map-controls], form[data-search-controls], " +
      "form[data-watch-controls], form[data-public-media-controls], form[data-analyses-controls]"
  )
  .forEach((formulaire) => {
    formulaire.addEventListener("submit", (event) => event.preventDefault());
  });

// Le menu et l'état actif sont écrits dans le HTML par scripts/navigation.py ;
// ce script n'ajoute que l'ouverture des sous-menus et du panneau mobile.
if (navMenu) {
  const subToggles = [...navMenu.querySelectorAll("[data-nav-sub-toggle]")];

  const closeSubMenu = (toggle) => {
    toggle.setAttribute("aria-expanded", "false");
    toggle.closest(".nav-group")?.classList.remove("is-open");
  };

  const openSubMenu = (toggle) => {
    subToggles.forEach((other) => {
      if (other !== toggle) {
        closeSubMenu(other);
      }
    });
    toggle.setAttribute("aria-expanded", "true");
    toggle.closest(".nav-group")?.classList.add("is-open");
  };

  subToggles.forEach((toggle) => {
    toggle.addEventListener("click", () => {
      if (toggle.getAttribute("aria-expanded") === "true") {
        closeSubMenu(toggle);
      } else {
        openSubMenu(toggle);
        // La rubrique précédente se replie au-dessus : celle qui s'ouvre reste à l'écran.
        toggle.scrollIntoView({ block: "nearest" });
      }
    });

    // Dans la barre, quitter une rubrique au clavier referme son sous-menu. Pas dans le
    // panneau du téléphone : la rubrique s'y replierait dès l'appui sur la suivante, qui
    // remonterait sous le doigt, et le clic se perdrait.
    toggle.closest(".nav-group")?.addEventListener("focusout", (event) => {
      if (!navMenu.classList.contains("is-open") && !event.currentTarget.contains(event.relatedTarget)) {
        closeSubMenu(toggle);
      }
    });
  });

  const closeMainMenu = () => {
    subToggles.forEach(closeSubMenu);
    navMenu.classList.remove("is-open");
    navToggle?.setAttribute("aria-expanded", "false");
  };

  navToggle?.addEventListener("click", () => {
    const isOpen = navMenu.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
    // Sur mobile, la rubrique de la page affichée s'ouvre d'emblée.
    const current = navMenu.querySelector(".nav-group.is-current [data-nav-sub-toggle]");
    if (isOpen && current) {
      openSubMenu(current);
    }
  });

  navMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      closeMainMenu();
    });
  });

  document.addEventListener("click", (event) => {
    if (!navMenu.contains(event.target) && !navToggle?.contains(event.target)) {
      closeMainMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }
    const openToggle = subToggles.find((toggle) => toggle.getAttribute("aria-expanded") === "true");
    if (openToggle && !navMenu.classList.contains("is-open")) {
      closeSubMenu(openToggle);
      openToggle.focus();
    } else if (navMenu.classList.contains("is-open")) {
      closeMainMenu();
      navToggle?.focus();
    }
  });
}

// Sélecteur FR | EN : le lien mène à la page équivalente ; on y ajoute ce que le
// visiteur regarde — la fiche ou la recherche de l'adresse, et la partie de la page
// affichée. Sans JavaScript, le lien conduit simplement au haut de la même page.
(() => {
  const lien = document.querySelector("[data-langue-lien]");
  if (!lien) {
    return;
  }
  const page = lien.getAttribute("href");
  const valeurs = JSON.parse(lien.dataset.langueValeurs || "{}");

  // L'en-tête ne suit pas le défilement : arrivé en haut, c'est le dernier bloc
  // ouvert par le visiteur (album, compétence, lieu) qu'il s'attend à retrouver.
  let ouvert = "";
  document.querySelector("main")?.addEventListener("click", (event) => {
    const bloc = event.target.closest("summary, button")?.closest("main article[id], main details[id], main li[id]");
    if (bloc) {
      ouvert = `#${bloc.id}`;
    }
  });
  const partieLue = () => {
    const ligne = window.innerHeight * 0.4;
    const lue = window.scrollY < 80
      ? null
      : [...document.querySelectorAll("main section[id], main article[id], main details[id]")].filter((bloc) => {
          const { top, bottom } = bloc.getBoundingClientRect();
          return top <= ligne && bottom > ligne;
        }).at(-1);
    const choisie = document.body.dataset.ancreOuverte;
    return choisie ? `#${choisie}` : lue ? `#${lue.id}` : ouvert || window.location.hash;
  };

  const actualiser = () => {
    const parametres = new URLSearchParams(window.location.search);
    [...parametres].forEach(([nom, valeur]) => {
      if (Object.hasOwn(valeurs, valeur)) parametres.set(nom, valeurs[valeur]);
    });
    const requete = parametres.toString();
    lien.href = page + (requete ? `?${requete}` : "") + partieLue();
  };
  ["pointerdown", "pointerenter", "focus", "click"].forEach((geste) => lien.addEventListener(geste, actualiser));
})();

const revealTargets = document.querySelectorAll(
  ".section, .card, .feature, .proof, .pillar, .path, .contact-path, .media-placeholder, .notice"
);

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.01 }
  );

  // Ce qui est déjà à l'écran reste visible : le masquer pour l'animer
  // retarderait la lecture et ferait clignoter le premier écran.
  const horsEcran = [...revealTargets].filter((target) => target.getBoundingClientRect().top >= window.innerHeight);
  horsEcran.forEach((target) => {
    target.classList.add("reveal");
    observer.observe(target);
  });
} else {
  revealTargets.forEach((target) => target.classList.add("is-visible"));
}

// Pages longues : un retour au sommaire apparaît après deux écrans.
(() => {
  const sommaire = document.getElementById("sommaire");
  if (!sommaire) {
    return;
  }
  const retour = document.createElement("a");
  retour.className = "retour-sommaire";
  retour.href = "#sommaire";
  retour.textContent = "Contents";
  document.querySelector("main")?.append(retour);
  const actualiser = () => retour.classList.toggle("is-visible", window.scrollY > window.innerHeight * 2);
  window.addEventListener("scroll", actualiser, { passive: true });
  actualiser();
})();

// Blocs repliables : ouverts sur grand écran, repliés sur téléphone. L'état est
// gardé dans l'historique du navigateur : revenir sur la page la retrouve telle
// qu'elle était, donc à la même position.
(() => {
  const blocs = [...document.querySelectorAll("main details")];
  if (!blocs.length) {
    return;
  }
  const memoire = window.history.state?.ouverts;
  if (Array.isArray(memoire)) {
    blocs.forEach((bloc, rang) => {
      bloc.open = memoire.includes(rang);
    });
  } else if (window.matchMedia("(max-width: 760px)").matches) {
    document.querySelectorAll("details[data-repli]").forEach((bloc) => {
      bloc.open = false;
    });
  }
  window.addEventListener("pagehide", () => {
    const ouverts = blocs.flatMap((bloc, rang) => (bloc.open ? [rang] : []));
    window.history.replaceState({ ...window.history.state, ouverts }, "");
  });
  // À l'impression, rien ne doit manquer.
  window.addEventListener("beforeprint", () => blocs.forEach((bloc) => { bloc.open = true; }));
})();

const revealHashTarget = () => {
  if (!window.location.hash) {
    return;
  }

  const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
  const disclosure =
    target?.matches("details")
      ? target
      : target?.closest("details") || target?.querySelector("details");

  if (disclosure) {
    disclosure.open = true;
  }
};

revealHashTarget();
window.addEventListener("hashchange", revealHashTarget);

// Une liste chargée après le saut du navigateur repousse la rubrique demandée.
// Le saut est alors refait, sauf si le visiteur a déjà commencé à lire.
let lectureCommencee = false;
["wheel", "touchstart", "pointerdown", "keydown"].forEach((geste) =>
  window.addEventListener(geste, () => { lectureCommencee = true; }, { once: true, passive: true })
);
function revenirALAncre() {
  if (!lectureCommencee && window.location.hash) {
    document
      .getElementById(decodeURIComponent(window.location.hash.slice(1)))
      ?.scrollIntoView({ block: "start", behavior: "instant" });
  }
}


// Retour vers la carte de l'accueil. Le bouton apparaît sur la page ouverte depuis un
// lieu choisi, et y reste quand le visiteur change de langue, recharge ou revient en
// arrière. Une fiche ouverte autrement n'en a pas.
//
// Une même page a deux noms, un par langue : elle est désignée par son nom français.
// scripts/anglais.py remplit cette table dans la version anglaise.
const PAGES_FRANCAISES = {
  "profile.html": "profil.html",
  "journey-stories.html": "parcours-recits.html",
  "professional-experience.html": "experiences-professionnelles.html",
  "events.html": "interventions.html",
  "event.html": "participation.html",
  "grants-distinctions.html": "distinctions-bourses.html",
  "networks-engagements.html": "ecosysteme.html",
  "expertise.html": "axes-recherche.html",
  "assignments-contributions.html": "expertise-missions-contributions.html",
  "teaching-mentoring.html": "enseignement-transmission-accompagnement.html",
  "works-publications.html": "travaux-publications.html",
  "research-law-of-the-sea-gulf-of-guinea.html": "recherche-droit-mer-golfe-guinee.html",
  "library-resources.html": "bibliotheque-ressources.html",
  "mapping.html": "cartographie.html",
  "ideas-analyses.html": "idees-analyses.html",
  "analysis.html": "analyse.html",
  "ideas-notebook.html": "carnet-idees.html",
  "media-library.html": "mediatheque.html",
  "watch-agenda.html": "veille-agenda.html",
  "search.html": "recherche.html",
  "legal-notice.html": "mentions-legales.html"
};
function cleDePage(adresse) {
  const { pathname, search, hash } = new URL(adresse, window.location.href);
  const nom = pathname.split("/").pop() || "index.html";
  return (PAGES_FRANCAISES[nom] || nom) + search + hash;
}

(() => {
  // Le nom affiché suit la langue de la page ; seul l'identifiant du lieu est retenu.
  const LIEUX = {
    lome: "Lomé", "grand-lahou": "Grand-Lahou", abidjan: "Abidjan", hambourg: "Hamburg",
    "la-haye": "The Hague", estaque: "L’Estaque", monaco: "Monaco", "golfe-de-guinee": "Gulf of Guinea",
  };
  const PASSAGE = "oby:carte-passage";
  const lire = (cle) => { try { return JSON.parse(window.sessionStorage.getItem(cle)); } catch { return null; } };
  const ecrire = (cle, valeur) => { try { window.sessionStorage.setItem(cle, JSON.stringify(valeur)); } catch { /* seul le bouton manquera */ } };
  const sansAncre = (cle) => cle.split("#")[0];

  // Le passage est écrit au clic qui mène à cette page, et ne sert qu'une fois : il est
  // ensuite gardé dans l'historique de la page, donc propre à cette visite.
  const passage = lire(PASSAGE);
  try { window.sessionStorage.removeItem(PASSAGE); } catch { return; }
  const ici = cleDePage(window.location.href);
  const carte = window.history.state?.carte
    || (passage?.vers && sansAncre(passage.vers) === sansAncre(ici) ? { lieu: passage.lieu, pages: passage.pages } : null);
  const surLaCarte = document.querySelector("[data-escales]");

  document.addEventListener("click", (event) => {
    const lien = event.target.closest("a[href]");
    if (!lien || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    if (surLaCarte) {
      const escale = lien.closest(".escale");
      if (escale) {
        const pages = [...escale.querySelectorAll("a[href]")].map((a) => cleDePage(a.href));
        ecrire(PASSAGE, { vers: cleDePage(lien.href), lieu: escale.dataset.lieu, pages });
      }
    } else if (carte && (lien.matches("[data-langue-lien]") || carte.pages.includes(cleDePage(lien.href)))) {
      ecrire(PASSAGE, { ...carte, vers: lien.matches("[data-langue-lien]") ? ici : cleDePage(lien.href) });
    }
  });

  if (surLaCarte || !carte || !LIEUX[carte.lieu]) {
    return;
  }
  window.history.replaceState({ ...window.history.state, carte }, "");
  const retour = document.createElement("a");
  retour.className = "retour-carte";
  retour.href = "index.html#carte-vues";
  retour.textContent = `← Map: ${LIEUX[carte.lieu]}`;
  retour.addEventListener("click", () => ecrire("oby:carte", { lieu: carte.lieu }));
  document.querySelector("main")?.append(retour);
})();
