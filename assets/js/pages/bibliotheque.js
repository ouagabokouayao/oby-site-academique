// Bibliothèque : notices et filtres. Chargé après main.js, par cette seule page.
(() => {
  const libraryRoot = document.querySelector("[data-library]");

  if (!libraryRoot) {
    return;
  }

  const controls = libraryRoot.querySelector("[data-library-controls]");
  const results = libraryRoot.querySelector("[data-library-results]");
  const count = libraryRoot.querySelector("[data-library-count]");
  const note = libraryRoot.querySelector("[data-library-note]");
  const empty = libraryRoot.querySelector("[data-library-empty]");
  const searchInput = controls?.elements.q;
  const categorySelect = controls?.elements.categorie;
  const statusSelect = controls?.elements.statut;
  const moreButton = libraryRoot.querySelector("[data-library-more]");
  // Sur téléphone, un premier lot plus court : le reste vient à la demande.
  const NOTICES_PAR_LOT = window.matchMedia("(max-width: 760px)").matches ? 5 : 9;
  let limite = NOTICES_PAR_LOT;

  const escapeHtml = (value) =>
    String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const normalize = (value) =>
    String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  const statusClass = (status) => {
    if (status === "confirmé") {
      return "confirmed";
    }
    if (status === "partiel") {
      return "partial";
    }
    return "verify";
  };

  const renderReference = (item) => {
    const contributors = [...(item.auteurs || []), ...(item.direction || [])].join(" · ");
    const metadata = [item.editeur, item.collection, item.annee, item.edition].filter(Boolean).join(" · ");
    const sourceLink = /^https?:\/\//i.test(item.sourceVerification || "")
      ? `<p class="card-link"><a href="${escapeHtml(item.sourceVerification)}" target="_blank" rel="noopener">Notice ou source de vérification</a></p>`
      : "";

    return `
      <article class="library-card">
        <div class="library-card-top">
          <span class="library-domain">${escapeHtml(item.sousCategorie || item.categorie || "Ressource")}</span>
          <span class="library-status ${statusClass(item.statutMetadata)}">${escapeHtml(item.statutMetadata || "à vérifier")}</span>
        </div>
        <h3>${escapeHtml(item.titre || "Référence de travail")}</h3>
        ${contributors ? `<p class="library-authors">${escapeHtml(contributors)}</p>` : ""}
        ${metadata ? `<p class="library-meta">${escapeHtml(metadata)}</p>` : ""}
        ${item.isbn ? `<p class="library-isbn">ISBN ${escapeHtml(item.isbn)}</p>` : ""}
        ${item.note ? `<p class="library-note">${escapeHtml(item.note)}</p>` : ""}
        ${sourceLink}
      </article>
    `;
  };

  fetch("assets/data/bibliotheque-oby.json")
    .then((response) => {
      if (!response.ok) {
        throw new Error("Library data unavailable");
      }
      return response.json();
    })
    .then((references) => {
      [...new Set(references.map((item) => item.categorie).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "fr"))
        .forEach((category) => {
          const option = document.createElement("option");
          option.value = category;
          option.textContent = category;
          categorySelect?.appendChild(option);
        });

      const params = new URLSearchParams(window.location.search);
      if (searchInput && params.get("q")) {
        searchInput.value = params.get("q");
      }
      if (categorySelect && params.get("categorie")) {
        categorySelect.value = params.get("categorie");
      }
      if (statusSelect && params.has("statut")) {
        statusSelect.value = params.get("statut");
      }

      const render = () => {
        const query = normalize(searchInput?.value || "");
        const category = categorySelect?.value || "";
        const status = statusSelect?.value ?? "confirmé";
        const filtered = references.filter((item) => {
          const searchable = normalize(
            [
              item.titre,
              ...(item.auteurs || []),
              ...(item.direction || []),
              item.editeur,
              item.collection,
              item.categorie,
              item.sousCategorie,
              item.annee,
              item.isbn,
              item.note,
            ].join(" ")
          );

          return (
            (!query || searchable.includes(query)) &&
            (!category || item.categorie === category) &&
            (!status || item.statutMetadata === status)
          );
        });

        if (count) {
          count.textContent = `${filtered.length} référence${filtered.length > 1 ? "s" : ""} affichée${filtered.length > 1 ? "s" : ""} sur ${references.length}`;
        }
        if (note) {
          note.textContent = status ? `Statut documentaire : ${status}.` : "Tous les statuts documentaires.";
        }
        if (results) {
          results.innerHTML = filtered.slice(0, limite).map(renderReference).join("");
        }
        if (empty) {
          empty.hidden = filtered.length > 0;
        }
        if (moreButton) {
          const reste = filtered.length - Math.min(limite, filtered.length);
          moreButton.hidden = reste === 0;
          moreButton.textContent = `Afficher ${reste} référence${reste > 1 ? "s" : ""} de plus`;
        }
      };
      const relancer = () => {
        limite = NOTICES_PAR_LOT;
        render();
      };

      render();
      revenirALAncre();
      controls?.addEventListener("input", relancer);
      controls?.addEventListener("change", relancer);
      controls?.addEventListener("reset", () => window.setTimeout(relancer, 0));
      moreButton?.addEventListener("click", () => {
        limite = Number.POSITIVE_INFINITY;
        render();
      });
    })
    .catch(() => {
      if (count) {
        count.textContent = "Bibliothèque indisponible";
      }
      if (note) {
        note.textContent = "Cette sélection ne peut pas être affichée dans ce contexte.";
      }
    });
})();
