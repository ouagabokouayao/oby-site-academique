// Produit par scripts/anglais.py depuis assets/js/pages/cartographie.js : ne pas modifier ici.
// Cartographie : territoires et sujets. Chargé après main.js, par cette seule page.
(() => {
  const mapRoot = document.querySelector("[data-cartographie]");

  if (!mapRoot) {
    return;
  }

  const controls = mapRoot.querySelector("[data-map-controls]");
  const results = mapRoot.querySelector("[data-map-results]");
  const empty = mapRoot.querySelector("[data-map-empty]");
  const count = mapRoot.querySelector("[data-map-count]");
  const total = mapRoot.querySelector("[data-map-total]");
  const totalInline = mapRoot.querySelector("[data-map-total-inline]");
  const mapNote = mapRoot.querySelector("[data-map-note]");
  const showMoreButton = mapRoot.querySelector("[data-map-show-all]");
  const resetButton = mapRoot.querySelector("[data-map-reset]");
  const axisSelect = controls?.elements.axe;
  const typeSelect = controls?.elements.type;
  const searchInput = controls?.elements.q;
  const cardsIncrement = 6;
  const featuredSubjectIds = [
    "onu-obligations-maritimes-etats",
    "gouvernance-maritime-action-etat-mer",
    "peche-inn-droit-international",
    "gouvernance-economique-espaces-maritimes",
    "mediation-gouvernance-internationale",
    "blockchain-intermediation",
  ];
  let visibleLimit = cardsIncrement;
  let hasInteracted = false;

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

  const uniqueValues = (items, key) =>
    [...new Set(items.map((item) => item[key]).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "en")
    );

  const fillSelect = (select, values) => {
    if (!select) {
      return;
    }

    values.forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    });
  };

  const subjectText = (subject) =>
    normalize(
      [
        subject.titre,
        subject.titreOriginal,
        subject.axe,
        subject.dossier,
        subject.statut,
        subject.publication,
      ].join(" ")
    );

  const renderSubject = (subject) => {
    const title = escapeHtml(subject.titre || subject.titreOriginal || "Research subject");
    const axis = escapeHtml(subject.axe || "Theme not specified");
    const status = escapeHtml(subject.statut || "Research subject");
    const dossier = escapeHtml(subject.dossier || "");
    const summary = subject.resume || subject.description || "";

    return `
      <article class="map-card">
        <div class="map-card-meta">
          <span class="map-pill">${axis}</span>
          <span class="map-pill status">${status}</span>
        </div>
        <h3>${title}</h3>
        ${summary ? `<p>${escapeHtml(summary)}</p>` : ""}
        <div class="map-tags">
          ${dossier ? `<span class="map-pill">${dossier}</span>` : ""}
        </div>
        <div class="map-card-links">
          <a href="expertise.html">Themes</a>
          <a href="works-publications.html">Works</a>
        </div>
      </article>
    `;
  };

  const render = (subjects) => {
    const query = normalize(searchInput?.value || "");
    const axis = axisSelect?.value || "";
    const type = typeSelect?.value || "";
    const hasFilter = Boolean(query || axis || type);
    const filtered = subjects.filter((subject) => {
      const matchesQuery = !query || subjectText(subject).includes(query);
      const matchesAxis = !axis || subject.axe === axis;
      const matchesType = !type || subject.statut === type;
      return matchesQuery && matchesAxis && matchesType;
    });
    const ordered = hasFilter
      ? filtered
      : [
          ...featuredSubjectIds
            .map((id) => subjects.find((subject) => subject.id === id))
            .filter(Boolean),
          ...filtered.filter((subject) => !featuredSubjectIds.includes(subject.id)),
        ];
    const currentLimit = Math.max(cardsIncrement, visibleLimit);
    const visible = ordered.slice(0, currentLimit);

    if (count) {
      count.textContent = String(visible.length);
    }

    if (mapNote) {
      mapNote.textContent = hasFilter
        ? `${filtered.length} subject${filtered.length === 1 ? " matches" : "s match"} the active criteria.`
        : "Initial selection — use the filters, the search or Show more to keep exploring.";
    }

    if (showMoreButton) {
      showMoreButton.hidden = ordered.length <= visible.length;
      showMoreButton.textContent = "Show more";
    }

    if (resetButton) {
      resetButton.hidden = !hasFilter && !hasInteracted;
    }

    if (results) {
      results.innerHTML = visible.map(renderSubject).join("");
    }

    if (empty) {
      empty.hidden = !hasFilter || visible.length > 0;
    }
  };

  // Les nombres de références et d'albums sont écrits dans la page et vérifiés
  // par scripts/qa_site.py : les compter ici chargeait deux registres entiers.
  fetch("data/sujets-recherche-oby.json")
    .then((response) => response.json())
    .then((subjects) => {
      if (total) {
        total.textContent = String(subjects.length);
      }

      if (totalInline) {
        totalInline.textContent = String(subjects.length);
      }

      fillSelect(axisSelect, uniqueValues(subjects, "axe"));
      fillSelect(typeSelect, uniqueValues(subjects, "statut"));
      const parametres = new URLSearchParams(window.location.search);
      if (searchInput && parametres.get("q")) searchInput.value = parametres.get("q");
      if (axisSelect && parametres.get("axe")) axisSelect.value = parametres.get("axe");
      render(subjects);

      controls?.addEventListener("input", () => {
        hasInteracted = true;
        visibleLimit = cardsIncrement;
        render(subjects);
      });
      controls?.addEventListener("reset", () => {
        hasInteracted = false;
        visibleLimit = cardsIncrement;
        window.setTimeout(() => render(subjects), 0);
      });
      showMoreButton?.addEventListener("click", () => {
        hasInteracted = true;
        visibleLimit += cardsIncrement;
        render(subjects);
      });
    })
    .catch(() => {
      if (results) {
        results.innerHTML = "";
      }

      if (count) {
        count.textContent = "0";
      }

      if (empty) {
        empty.hidden = false;
        empty.textContent = "The mapping data cannot be accessed in this local context.";
      }
    });
})();
