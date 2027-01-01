// Produit par scripts/anglais.py depuis assets/js/pages/bibliotheque.js : ne pas modifier ici.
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
    if (status === "confirmed") {
      return "confirmed";
    }
    if (status === "partial") {
      return "partial";
    }
    return "verify";
  };

  const renderReference = (item) => {
    const contributors = [...(item.auteurs || []), ...(item.direction || [])].join(" · ");
    const metadata = [item.editeur, item.collection, item.annee, item.edition].filter(Boolean).join(" · ");
    const sourceLink = /^https?:\/\//i.test(item.sourceVerification || "")
      ? `<p class="card-link"><a href="${escapeHtml(item.sourceVerification)}" target="_blank" rel="noopener">Record or verification source (in French)</a></p>`
      : "";

    return `
      <article class="library-card">
        <div class="library-card-top">
          <span class="library-domain">${escapeHtml(item.sousCategorie || item.categorie || "Resource")}</span>
          <span class="library-status ${statusClass(item.statutMetadata)}">${escapeHtml(item.statutMetadata || "to be checked")}</span>
        </div>
        <h3 lang="fr">${escapeHtml(item.titre || "")}</h3>
        ${contributors ? `<p class="library-authors">${escapeHtml(contributors)}</p>` : ""}
        ${metadata ? `<p class="library-meta">${escapeHtml(metadata)}</p>` : ""}
        ${item.isbn ? `<p class="library-isbn">ISBN ${escapeHtml(item.isbn)}</p>` : ""}
        ${item.note ? `<p class="library-note">${escapeHtml(item.note)}</p>` : ""}
        ${sourceLink}
      </article>
    `;
  };

  fetch("data/bibliotheque-oby.json")
    .then((response) => {
      if (!response.ok) {
        throw new Error("Library data unavailable");
      }
      return response.json();
    })
    .then((references) => {
      [...new Set(references.map((item) => item.categorie).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "en"))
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
        const status = statusSelect?.value ?? "confirmed";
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
          count.textContent = `${filtered.length} reference${filtered.length > 1 ? "s" : ""} shown out of ${references.length}`;
        }
        if (note) {
          note.textContent = status ? `Bibliographic status: ${status}. Titles are given in their original language.` : "All bibliographic statuses.";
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
          moreButton.textContent = `Show ${reste} more reference${reste > 1 ? "s" : ""}`;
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
        count.textContent = "Library unavailable";
      }
      if (note) {
        note.textContent = "This selection cannot be displayed in this context.";
      }
    });
})();
