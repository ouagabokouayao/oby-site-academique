// Produit par scripts/anglais.py depuis assets/js/analyses.js : ne pas modifier ici.
// Rubrique « Idées & Analyses ».
//
// Deux écrans, un seul catalogue : `ideas-analyses.html` affiche les collections
// et la liste filtrable, `analysis.html?id=<slug>` rend un texte complet. Comme
// pour les participations, aucune page HTML n'est créée par article : tout est
// rendu depuis `assets/data/analyses-oby.json`.
//
// Schéma d'une entrée de `analyses` (le catalogue peut rester vide : les deux
// écrans gèrent ce cas) :
//
//   id                 slug unique, minuscules, tirets      — obligatoire
//   titre              titre public                         — obligatoire
//   collection         id de collection déclaré ci-dessus   — obligatoire
//   statut             "publie" — seule valeur admise       — obligatoire
//   chapeau            résumé d'accroche, une phrase        — recommandé
//   date_publication   "AAAA-MM-JJ"                         — facultatif
//   lecture_minutes    entier                               — facultatif
//   axes               ["…", "…"] mots-clés affichés        — facultatif
//   sections           [{ titre, paragraphes: ["…"] }]      — corps du texte
//   references         [{ libelle, url }]                   — facultatif
//   liens              [{ libelle, url }] renvois internes  — facultatif
//   ordre              entier, tri décroissant d'importance — facultatif
//   format             analyse (par défaut), article, ressource, recit, video,
//                      podcast, webinaire ou lettre         — facultatif
//
// Vidéo, podcast et webinaire vivent seuls : aucun texte ne leur est exigé.
//   media              { type: "video" | "audio", fichier, affiche, sous_titres,
//                        url, duree_secondes, legende }     — vidéo, podcast, replay
//   transcription      ["…"]                                — ou sous_titres
//   evenement          { debut, lieu, acces: { libelle, url },
//                        intervenants: [{ nom, fonction }], programme: ["…"] }
//                                                           — webinaire
// scripts/qa_site.py refuse un média sans fichier réel, sans durée ou sans
// transcription ni sous-titres, et un article sans référence de parution.
//
// Aucun champ de travail, de brouillon ou de back-office ne doit entrer dans ce
// fichier : le dépôt est public, ce qui y est servi est lisible.

// Tout le fichier vit dans une portée close : `main.js` est chargé sur les mêmes
// pages et aucun nom ne doit fuir dans la portée globale.
(() => {
const CATALOGUE_ANALYSES = "data/analyses-oby.json?v=oby-v4-1";

const proteger = (valeur) =>
  String(valeur ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const normaliser = (valeur) =>
  String(valeur ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

// Une entrée n'est affichée que si elle est explicitement publiable et rattachée
// à une collection connue : un identifiant de collection obsolète masque le
// texte plutôt que de produire une rubrique fantôme.
const estPubliee = (analyse, collections) =>
  Boolean(analyse) &&
  analyse.statut === "publie" &&
  Boolean(analyse.id) &&
  collections.some((collection) => collection.id === analyse.collection);

const chargerCatalogue = () =>
  fetch(CATALOGUE_ANALYSES)
    .then((reponse) => {
      if (!reponse.ok) {
        throw new Error("Catalogue of analyses unavailable");
      }
      return reponse.json();
    })
    .then((donnees) => {
      const collections = Array.isArray(donnees?.collections) ? donnees.collections : [];
      const brutes = Array.isArray(donnees?.analyses) ? donnees.analyses : [];
      const analyses = brutes
        .filter((analyse) => estPubliee(analyse, collections))
        .sort((a, b) => (a.ordre || 999) - (b.ordre || 999));
      return {
        collections: [...collections].sort((a, b) => (a.ordre || 999) - (b.ordre || 999)),
        analyses,
      };
    });

const titreCollection = (collections, identifiant) =>
  collections.find((collection) => collection.id === identifiant)?.titre || "";

const dateLisible = (valeur) => {
  if (!valeur) {
    return "";
  }
  const date = new Date(valeur);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(date);
};

const FORMATS = {
  analyse: "Analysis",
  article: "Published article",
  ressource: "Teaching resource",
  recit: "Story",
  video: "Video",
  podcast: "Podcast",
  webinaire: "Webinar",
  lettre: "OBY Letter",
};
const formatDe = (analyse) => (FORMATS[analyse.format] ? analyse.format : "analyse");

const dureeLisible = (secondes) => {
  const total = Math.round(Number(secondes) || 0);
  if (!total) {
    return "";
  }
  const minutes = Math.floor(total / 60);
  const reste = total % 60;
  return [minutes ? `${minutes} min` : "", reste ? `${reste} s` : ""].filter(Boolean).join(" ");
};

const reperesTemps = (analyse) => [
  dateLisible(analyse.evenement?.debut || analyse.date_publication),
  dureeLisible(analyse.media?.duree_secondes),
  analyse.lecture_minutes ? `${analyse.lecture_minutes} min read` : "",
];

const ligneMeta = (analyse, collections) =>
  [
    formatDe(analyse) === "analyse" ? "" : FORMATS[formatDe(analyse)],
    titreCollection(collections, analyse.collection),
    ...reperesTemps(analyse),
  ]
    .filter(Boolean)
    .join(" · ");

// --- Catalogue : idees-analyses.html ----------------------------------------
(() => {
  const racine = document.querySelector("[data-analyses]");

  if (!racine) {
    return;
  }

  const grilleCollections = document.querySelector("[data-analyses-collections]");
  const controles = racine.querySelector("[data-analyses-controls]");
  const resultats = racine.querySelector("[data-analyses-results]");
  const vide = racine.querySelector("[data-analyses-empty]");
  const compteur = racine.querySelector("[data-analyses-count]");
  const annonce = document.querySelector("[data-collections-note]");
  const reinitialiser = racine.querySelector("[data-analyses-reset]");
  const champRecherche = controles?.elements.q;
  const selectCollection = controles?.elements.collection;
  const selectFormat = controles?.elements.format;
  // Tant que tout est une analyse, on compte des analyses ; ensuite, des contenus.
  let nom = "analysis";

  const compte = (nombre) =>
    nombre === 0 ? (nom === "analysis" ? "No analysis" : "No content") : `${nombre} ${nombre > 1 ? (nom === "analysis" ? "analyses" : "items") : nom}`;

  const carte = (analyse, collections) => {
    const secondaire = [
      formatDe(analyse) === "analyse" ? "" : FORMATS[formatDe(analyse)],
      ...reperesTemps(analyse),
    ]
      .filter(Boolean)
      .join(" · ");
    const axes = Array.isArray(analyse.axes)
      ? analyse.axes.map((axe) => `<span class="map-pill">${proteger(axe)}</span>`).join("")
      : "";
    const adresse = `analysis.html?id=${encodeURIComponent(analyse.id)}`;

    return `
      <article class="card analysis-card">
        <span class="tagline">${proteger(titreCollection(collections, analyse.collection))}</span>
        <h3><a href="${adresse}">${proteger(analyse.titre)}</a></h3>
        ${analyse.chapeau ? `<p>${proteger(analyse.chapeau)}</p>` : ""}
        ${axes ? `<div class="map-tags">${axes}</div>` : ""}
        ${secondaire ? `<p class="analysis-card-meta">${proteger(secondaire)}</p>` : ""}
      </article>
    `;
  };

  // Trois états possibles pour une collection : elle porte des textes, elle n'en
  // porte pas encore alors que d'autres en ont, ou le catalogue entier est vide.
  // Dans ce dernier cas la carte ne dit rien : une seule phrase, sous la grille,
  // vaut mieux que la même annonce répétée cinq fois.
  const carteCollection = (collection, analyses, catalogueVide) => {
    const nombre = analyses.filter((analyse) => analyse.collection === collection.id).length;
    const corps = `
      <span class="tagline">Collection</span>
      <h3>${proteger(collection.titre)}</h3>
      <p>${proteger(collection.resume || "")}</p>
      ${catalogueVide ? "" : `<p class="analysis-card-meta">${compte(nombre)}</p>`}
    `;

    // En attendant ses premiers textes, une collection mène à ce qui existe déjà.
    const aLire = nombre
      ? ""
      : (collection.a_lire || [])
          .map((lien) => `<li><a href="${proteger(lien.url)}">${proteger(lien.libelle)}</a></li>`)
          .join("");

    // Quand la collection a des textes, la carte entière devient la cible :
    // un seul geste à la souris comme au clavier.
    return nombre
      ? `<a class="card analysis-collection is-open" href="#catalogue" data-analyses-filter="${proteger(collection.id)}">${corps}</a>`
      : `<article class="card analysis-collection">${corps}${aLire ? `<p class="collection-a-lire">Read now</p><ul class="collection-liens">${aLire}</ul>` : ""}</article>`;
  };

  const rendre = ({ collections, analyses }) => {
    const requete = normaliser(champRecherche?.value || "");
    const collection = selectCollection?.value || "";
    const format = selectFormat?.value || "";
    const filtrees = analyses.filter((analyse) => {
      const texte = normaliser(
        [
          analyse.titre,
          analyse.chapeau,
          titreCollection(collections, analyse.collection),
          ...(analyse.axes || []),
        ].join(" ")
      );
      const correspondRequete = !requete || texte.includes(requete);
      const correspondCollection = !collection || analyse.collection === collection;
      const correspondFormat = !format || formatDe(analyse) === format;
      return correspondRequete && correspondCollection && correspondFormat;
    });

    if (compteur) {
      compteur.textContent = compte(filtrees.length);
    }

    if (resultats) {
      resultats.innerHTML = filtrees.map((analyse) => carte(analyse, collections)).join("");
    }

    if (vide) {
      vide.hidden = filtrees.length > 0;
      vide.textContent = analyses.length
        ? "No analysis matches this search. Try another keyword or go back to all collections."
        : "The five collections are open; the first analyses will be published in them gradually. The working library, the mapping and the ideas notebook can already be consulted.";
    }

    if (reinitialiser) {
      reinitialiser.hidden = !requete && !collection && !format;
    }
  };

  chargerCatalogue()
    .then(({ collections, analyses }) => {
      const catalogueVide = analyses.length === 0;
      // Le filtre par format n'apparaît que lorsqu'il a de quoi filtrer.
      const presents = Object.keys(FORMATS).filter((format) => analyses.some((analyse) => formatDe(analyse) === format));
      if (presents.some((format) => format !== "analyse")) {
        nom = "item";
      }
      if (selectFormat && presents.length > 1) {
        presents.forEach((format) => {
          const option = document.createElement("option");
          option.value = format;
          option.textContent = FORMATS[format];
          selectFormat.appendChild(option);
        });
        racine.querySelector("[data-analyses-format]").hidden = false;
      }

      if (grilleCollections) {
        grilleCollections.innerHTML = collections
          .map((collection) => carteCollection(collection, analyses, catalogueVide))
          .join("");
      }

      // Une seule ligne sous la grille : une annonce éditoriale tant que rien
      // n'est publié, le décompte réel ensuite. Le compteur public ne décompte
      // que les analyses réellement publiées.
      if (annonce) {
        annonce.innerHTML = catalogueVide
          ? "The five collections are open: the first analyses will appear in them as they are published."
          : `<strong data-collections-total>${collections.length}</strong> collections · <strong data-analyses-total>${analyses.length}</strong> ${analyses.length > 1 ? (nom === "analysis" ? "analyses" : "items") : nom} online.`;
      }

      if (selectCollection) {
        collections.forEach((collection) => {
          const option = document.createElement("option");
          option.value = collection.id;
          option.textContent = collection.titre;
          selectCollection.appendChild(option);
        });
      }

      const parametres = new URLSearchParams(window.location.search);
      const demandee = parametres.get("collection");
      if (selectCollection && demandee && collections.some((item) => item.id === demandee)) {
        selectCollection.value = demandee;
      }

      rendre({ collections, analyses });

      controles?.addEventListener("input", () => rendre({ collections, analyses }));
      controles?.addEventListener("change", () => rendre({ collections, analyses }));
      controles?.addEventListener("reset", () =>
        window.setTimeout(() => rendre({ collections, analyses }), 0)
      );

      // Les liens de collection filtrent la liste sans recharger la page.
      grilleCollections?.addEventListener("click", (evenement) => {
        const declencheur = evenement.target.closest("[data-analyses-filter]");
        if (!declencheur || !selectCollection) {
          return;
        }
        selectCollection.value = declencheur.dataset.analysesFilter;
        rendre({ collections, analyses });
      });
    })
    .catch(() => {
      if (resultats) {
        resultats.innerHTML = "";
      }
      if (compteur) {
        compteur.textContent = "—";
      }
      if (vide) {
        vide.hidden = false;
        vide.textContent = "The catalogue of analyses cannot be accessed in this context.";
      }
    });
})();

// --- Lecture : analysis.html?id=<slug> ---------------------------------------
(() => {
  const racine = document.querySelector("[data-analyse]");

  if (!racine) {
    return;
  }

  const titre = racine.querySelector("[data-analyse-titre]");
  const meta = racine.querySelector("[data-analyse-meta]");
  const chapeau = racine.querySelector("[data-analyse-chapeau]");
  const corps = racine.querySelector("[data-analyse-corps]");
  const vide = racine.querySelector("[data-analyse-vide]");
  const sectionVoisins = racine.querySelector("[data-analyse-section-voisins]");
  const voisins = racine.querySelector("[data-analyse-voisins]");
  const miseEnPage = racine.querySelector("[data-analyse-layout]");
  const sommaire = racine.querySelector("[data-analyse-toc]");
  const sommaireRepli = racine.querySelector("[data-analyse-toc-shell]");
  const sommaireListe = racine.querySelector("[data-analyse-toc-list]");

  // Un sommaire ne se justifie qu'au-delà d'un certain nombre de parties :
  // en dessous, il double la lecture au lieu de l'aider.
  const SEUIL_SOMMAIRE = 4;

  const identifiant = new URLSearchParams(window.location.search).get("id") || "";

  const prete = () => racine.classList.remove("en-attente");

  const introuvable = (message) => {
    prete();
    if (titre) titre.textContent = "Analysis not found";
    if (meta) meta.textContent = "";
    if (chapeau) chapeau.textContent = message;
    if (corps) corps.innerHTML = "";
    if (vide) vide.hidden = true;
    if (sectionVoisins) sectionVoisins.hidden = true;
    if (sommaire) sommaire.hidden = true;
    const retour = document.querySelector("[data-analyse-retour]");
    if (retour) retour.hidden = false;
  };

  if (!identifiant) {
    introuvable(
      "The address does not name an analysis. The full catalogue remains available from the Ideas & analyses section."
    );
    return;
  }

  chargerCatalogue()
    .then(({ collections, analyses }) => {
      const analyse = analyses.find((entree) => entree.id === identifiant);

      if (!analyse) {
        introuvable("This analysis does not exist or is not published.");
        return;
      }

      document.title = `${analyse.titre} — Ideas & analyses — Bokoua Yao (Joseph) OUAGA`;
      if (titre) titre.textContent = analyse.titre;
      if (meta) meta.textContent = ligneMeta(analyse, collections);
      if (chapeau) chapeau.textContent = analyse.chapeau || "";

      const blocs = [];
      const parties = [];

      const media = analyse.media;
      if (media?.fichier || media?.url) {
        const source = proteger(media.fichier || "");
        const pistes = media.sous_titres
          ? `<track kind="subtitles" srclang="fr" label="Français" src="${proteger(media.sous_titres)}" default>`
          : "";
        const lecteur = !media.fichier
          ? ""
          : media.type === "audio"
            ? `<audio controls preload="metadata" src="${source}"></audio>`
            : `<video controls preload="metadata" playsinline src="${source}"${media.affiche ? ` poster="${proteger(media.affiche)}"` : ""}>${pistes}</video>`;
        const ailleurs = media.url
          ? `<a href="${proteger(media.url)}" target="_blank" rel="noopener">${media.fichier ? "See also on its platform" : "Open on its platform"}</a>`
          : "";
        const legende = [media.legende ? proteger(media.legende) : "", ailleurs].filter(Boolean).join(" · ");
        blocs.push(`<figure class="analyse-media">${lecteur}${legende ? `<figcaption>${legende}</figcaption>` : ""}</figure>`);
      }

      const evenement = analyse.evenement;
      if (evenement) {
        const liste = (valeurs) => `<ul>${valeurs.map((valeur) => `<li>${valeur}</li>`).join("")}</ul>`;
        const lignes = [
          ["Date", evenement.debut ? proteger(dateLisible(evenement.debut)) : ""],
          ["Place", proteger(evenement.lieu || "")],
          ["Access", evenement.acces?.url ? `<a href="${proteger(evenement.acces.url)}">${proteger(evenement.acces.libelle)}</a>` : proteger(evenement.acces?.libelle || "")],
          ["Speakers", (evenement.intervenants || []).length ? liste(evenement.intervenants.map((personne) => [personne.nom, personne.fonction].filter(Boolean).map(proteger).join(", "))) : ""],
          ["Programme", (evenement.programme || []).length ? liste(evenement.programme.map(proteger)) : ""],
        ].filter(([, valeur]) => valeur);
        blocs.push(`<dl class="analyse-pratique">${lignes.map(([terme, valeur]) => `<div><dt>${terme}</dt><dd>${valeur}</dd></div>`).join("")}</dl>`);
      }
      (analyse.sections || []).forEach((section, position) => {
        if (section?.titre) {
          // L'ancre est dérivée du rang, pas du titre : elle reste stable même si
          // deux parties portent le même intitulé, et ne casse pas à la relecture.
          const ancre = `partie-${position + 1}`;
          parties.push({ ancre, titre: section.titre });
          blocs.push(`<h2 class="analysis-heading" id="${ancre}">${proteger(section.titre)}</h2>`);
        }
        (section?.paragraphes || []).forEach((paragraphe) => {
          blocs.push(`<p>${proteger(paragraphe)}</p>`);
        });
      });

      if (Array.isArray(analyse.transcription) && analyse.transcription.length) {
        blocs.push(
          `<details class="collection-disclosure"><summary><span>Accessibility</span><strong>Read the transcript</strong></summary><div class="disclosure-body">${analyse.transcription.map((paragraphe) => `<p>${proteger(paragraphe)}</p>`).join("")}</div></details>`
        );
      }

      if (Array.isArray(analyse.axes) && analyse.axes.length) {
        const pastilles = analyse.axes
          .map((axe) => `<span class="map-pill">${proteger(axe)}</span>`)
          .join("");
        blocs.push(
          `<div class="analysis-themes"><p class="analysis-aside-title">Related topics</p><div class="map-tags">${pastilles}</div></div>`
        );
      }

      if (Array.isArray(analyse.references) && analyse.references.length) {
        const liste = analyse.references
          .map((reference) =>
            reference?.url
              ? `<li><a href="${proteger(reference.url)}" target="_blank" rel="noopener">${proteger(reference.libelle)}</a></li>`
              : `<li>${proteger(reference?.libelle)}</li>`
          )
          .join("");
        blocs.push(
          `<div class="analysis-references"><p class="analysis-aside-title">References</p><ol>${liste}</ol></div>`
        );
      }

      if (Array.isArray(analyse.liens) && analyse.liens.length) {
        const renvois = analyse.liens
          .map((lien) => `<a href="${proteger(lien.url)}">${proteger(lien.libelle)}</a>`)
          .join(" · ");
        blocs.push(`<p class="analysis-links">${renvois}</p>`);
      }

      if (corps) {
        corps.innerHTML = blocs.length ? `<div class="analysis-body">${blocs.join("")}</div>` : "";
      }
      if (vide) {
        vide.hidden = blocs.length > 0;
      }

      // Sommaire : il n'apparaît que pour un texte assez long pour en avoir besoin.
      if (sommaire && sommaireListe && parties.length >= SEUIL_SOMMAIRE) {
        sommaireListe.innerHTML = parties
          .map((partie) => `<li><a href="#${partie.ancre}">${proteger(partie.titre)}</a></li>`)
          .join("");
        sommaire.hidden = false;
        miseEnPage?.classList.add("has-toc");
        // Déplié d'emblée là où il tient dans la marge, replié sur petit écran
        // pour ne pas repousser le début du texte.
        if (sommaireRepli) {
          sommaireRepli.open = window.matchMedia("(min-width: 1180px)").matches;
        }
      }

      prete();

      // Navigation de lecture : les textes voisins de la même collection.
      const famille = analyses.filter((entree) => entree.collection === analyse.collection);
      const position = famille.findIndex((entree) => entree.id === analyse.id);
      const cartes = [famille[position - 1], famille[position + 1]]
        .filter(Boolean)
        .map(
          (entree, index) => `
            <a class="card" href="analysis.html?id=${encodeURIComponent(entree.id)}">
              <span class="tagline">${index === 0 && position > 0 ? "Previous" : "Next"}</span>
              <h3>${proteger(entree.titre)}</h3>
              ${entree.chapeau ? `<p>${proteger(entree.chapeau)}</p>` : ""}
            </a>
          `
        )
        .join("");

      if (cartes && voisins && sectionVoisins) {
        voisins.innerHTML = cartes;
        sectionVoisins.hidden = false;
        // La section était masquée quand l'observateur de révélation a enregistré
        // ses cibles : on la marque visible pour ne pas dépendre d'un défilement.
        sectionVoisins.classList.add("is-visible");
      }
    })
    .catch(() => {
      introuvable("The analysis cannot be displayed in this context.");
    });
})();
})();
