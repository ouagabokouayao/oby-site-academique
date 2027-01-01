// Fiche d’une participation. Chargé après main.js, par cette seule page.
// Détail d'une participation : participation.html?id=<slug>.
// La page de liste ne porte plus que l'essentiel ; tout le contexte, les
// thématiques, les sources et la couverture sont rendus ici depuis le JSON
// canonique, ce qui évite une page HTML par événement.
(() => {
  const racine = document.querySelector("[data-participation]");

  if (!racine) {
    return;
  }

  const titre = racine.querySelector("[data-participation-titre]");
  const meta = racine.querySelector("[data-participation-meta]");
  const resume = racine.querySelector("[data-participation-resume]");
  const contexte = racine.querySelector("[data-participation-contexte]");
  const vide = racine.querySelector("[data-participation-vide]");
  const couverture = racine.querySelector("[data-participation-couverture]");
  const retour = racine.querySelector("[data-participation-retour]");

  const proteger = (valeur) =>
    String(valeur ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  // Noms des compétences de axes-recherche.html, contrôlés par qa_site.py.
  const DOMAINES = {
    "comp-droit-mer": "Droit international de la mer",
    "comp-securite-maritime": "Sécurité maritime et action de l’État en mer",
    "comp-gouvernance-cotiere": "Gouvernance côtière et gestion intégrée du littoral",
    "comp-geographie-littorale": "Géographie du littoral et environnement marin",
    "comp-mediation": "Médiation et règlement amiable",
    "comp-droit-affaires": "Droit international des affaires et pratique juridique",
    "comp-prospective": "Prospective et recherche interdisciplinaire",
    "comp-innovation": "Innovation, propriété intellectuelle et entrepreneuriat",
    "comp-logistique": "Logistique et opérations",
  };

  // Trois fiches du même domaine, les plus proches par leurs thématiques.
  const montrerFichesLiees = (fiche, fiches) => {
    const section = racine.querySelector("[data-participation-section-liees]");
    const nom = DOMAINES[fiche.domaine];
    if (!section || !nom) {
      return;
    }
    const themes = (entree) => String(entree.themes || "").toLowerCase().split("·").map((theme) => theme.trim()).filter(Boolean);
    const annee = (entree) => Number(String(entree.meta || "").match(/(?:19|20)\d{2}(?!.*(?:19|20)\d{2})/)?.[0] || 0);
    const propres = new Set(themes(fiche));
    const liees = fiches
      .filter((entree) => entree.id !== fiche.id && entree.affichage_participations !== false && entree.domaine === fiche.domaine)
      .map((entree) => ({ entree, communs: themes(entree).filter((theme) => propres.has(theme)).length }))
      .sort((a, b) => b.communs - a.communs || annee(b.entree) - annee(a.entree))
      .slice(0, 3);
    section.querySelector("[data-participation-domaine]").innerHTML =
      `Cette participation relève du domaine <a href="axes-recherche.html#${proteger(fiche.domaine)}">${proteger(nom)}</a>&nbsp;: expérience, travaux et preuves y sont réunis.`;
    section.querySelector("[data-participation-liees]").innerHTML = liees
      .map(({ entree }) => `<a href="participation.html?id=${encodeURIComponent(entree.id)}"><strong>${proteger(entree.titre)}</strong><span>${proteger(entree.meta)}</span></a>`)
      .join("");
    section.hidden = false;
    section.classList.add("is-visible");
  };

  const identifiant = new URLSearchParams(window.location.search).get("id") || "";

  // Tant que la fiche n'est pas là, la page n'affiche que son attente : rien
  // ne se déplace sous les yeux quand le contenu arrive.
  const prete = () => racine.classList.remove("en-attente");

  const introuvable = (message) => {
    prete();
    if (titre) titre.textContent = "Participation introuvable";
    if (meta) meta.textContent = "";
    if (resume) resume.textContent = message;
    if (contexte) contexte.innerHTML = "";
    if (vide) vide.hidden = true;
    if (retour) retour.hidden = false;
  };

  if (!identifiant) {
    introuvable("Aucune participation n’est désignée dans l’adresse. La liste complète reste accessible depuis la page des participations.");
    return;
  }

  fetch("assets/data/participations-oby.json?v=oby-v4-1")
    .then((reponse) => {
      if (!reponse.ok) {
        throw new Error("Participations indisponibles");
      }
      return reponse.json();
    })
    .then((fiches) => {
      const fiche = fiches.find((entree) => entree.id === identifiant);

      // Une fiche retirée de la liste ne doit pas rester lisible par son adresse.
      if (!fiche || fiche.affichage_participations === false) {
        introuvable("Cette participation n’existe pas ou n’est plus publiée.");
        return;
      }

      document.title = `${fiche.titre} — Participations — OUAGA Bokoua Yao`;
      if (titre) titre.textContent = fiche.titre;
      if (meta) meta.textContent = fiche.meta || "";
      if (resume) resume.textContent = fiche.resume || fiche.ligne || "";

      const blocs = [];
      const intertitres = Array.isArray(fiche.intertitres) ? fiche.intertitres : [];
      (fiche.contexte || []).forEach((paragraphe, position) => {
        const intertitre = intertitres.find((item) => item.avant === position);
        if (intertitre && intertitre.titre) {
          blocs.push(`<h2 class="event-story-heading">${proteger(intertitre.titre)}</h2>`);
        }
        blocs.push(`<p>${proteger(paragraphe)}</p>`);
      });
      if (fiche.themes) {
        blocs.push(`<p class="event-themes"><strong>Thématiques associées :</strong> ${proteger(fiche.themes)}</p>`);
      }
      if ((fiche.sources || []).length) {
        const liens = fiche.sources
          .map((source) => `<a href="${proteger(source.url)}" target="_blank" rel="noopener">${proteger(source.libelle)}</a>`)
          .join(" · ");
        blocs.push(`<p class="event-sources"><strong>Sources officielles :</strong> ${liens}</p>`);
      }
      const renvois = [...(fiche.liens || [])];
      const image = fiche.couverture;
      const nombre = Number(fiche.photos_album) || 0;
      // L'album est la référence photographique : la fiche n'en montre que la
      // couverture et y conduit. Sans couverture, un simple lien suffit.
      if (image && fiche.mediatheque && couverture) {
        const dimensions = image.largeur && image.hauteur ? ` width="${image.largeur}" height="${image.hauteur}"` : "";
        const libelle = nombre > 1 ? `Voir l’album — ${nombre} photographies` : "Voir l’album";
        couverture.innerHTML = `
          <figure class="fiche-couverture">
            <img src="${proteger(image.fichier)}" alt="${proteger(image.alt)}"${dimensions}>
            ${image.legende ? `<figcaption>${proteger(image.legende)}</figcaption>` : ""}
          </figure>
          <a class="button secondary" href="${proteger(fiche.mediatheque)}">${libelle}</a>`;
        couverture.hidden = false;
        couverture.parentElement.classList.add("fiche-avec-couverture");
      } else if (fiche.mediatheque) {
        renvois.push({ libelle: fiche.mediathequeLibelle || "Voir la galerie dans la médiathèque", url: fiche.mediatheque });
      }
      if (renvois.length) {
        const liens = renvois
          .map((renvoi) => `<a href="${proteger(renvoi.url)}">${proteger(renvoi.libelle)}</a>`)
          .join(" · ");
        blocs.push(`<p class="card-link">${liens}</p>`);
      }

      if (contexte) {
        contexte.innerHTML = blocs.length ? `<div class="event-context-body">${blocs.join("")}</div>` : "";
      }
      if (vide) {
        vide.hidden = blocs.length > 0;
      }
      montrerFichesLiees(fiche, fiches);
      prete();

      // Lien à partager : sa page porte le titre et le résumé de cette fiche.
      const copier = racine.querySelector("[data-participation-partage]");
      if (copier) {
        const etat = racine.querySelector("[data-participation-partage-etat]");
        const adresse = new URL(`partage/${encodeURIComponent(fiche.id)}.html`, window.location.href).href;
        copier.hidden = false;
        copier.addEventListener("click", () => {
          Promise.resolve(navigator.clipboard?.writeText(adresse) ?? Promise.reject(new Error("Presse-papiers indisponible")))
            .then(() => { etat.textContent = "Lien copié."; })
            .catch(() => { etat.textContent = adresse; });
        });
      }
    })
    .catch(() => {
      introuvable("La fiche ne peut pas être affichée dans ce contexte.");
    });
})();
