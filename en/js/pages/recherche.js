// Produit par scripts/anglais.py depuis assets/js/pages/recherche.js : ne pas modifier ici.
// Recherche dans le site. Chargé après main.js, par cette seule page.
(() => {
  const searchRoot = document.querySelector("[data-global-search]");

  if (!searchRoot) {
    return;
  }

  const controls = searchRoot.querySelector("[data-search-controls]");
  const results = searchRoot.querySelector("[data-search-results]");
  const empty = searchRoot.querySelector("[data-search-empty]");
  const status = searchRoot.querySelector("[data-search-status]");
  const moreButton = searchRoot.querySelector("[data-search-more]");
  const suggestions = searchRoot.querySelector("[data-search-suggestions]");
  const searchInput = controls?.elements.q;
  const typeSelect = controls?.elements.type;
  const RESULTATS_PAR_LOT = 12;
  let limite = RESULTATS_PAR_LOT;

  const escapeHtml = (value) =>
    String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  // Même règle que normaliser() dans scripts/index_recherche.py : accents,
  // apostrophes, traits d'union et ponctuation ne comptent pas.
  const normaliserRecherche = (valeur) =>
    String(valeur ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replaceAll("œ", "oe")
      .replaceAll("æ", "ae")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();

  // Mots de liaison : « stage à Hambourg » cherche « stage » et « hambourg ».
  const LIAISONS = new Set("a an and at by for from in into of on or the to with".split(" "));

  // Ce que j'ai fait passe avant ce qui le range ; une piste non traitée, une
  // lecture ou un repère extérieur viennent après. Un titre vaut 100, un détail 50.
  const PRIORITES = { Skill: 16, Experience: 14, Work: 12, Event: 10, Analysis: 10, Page: 8, Section: 4, Album: -8, Watch: -55, Subject: -55, Reference: -65 };

  // Un mot court doit être exact (« mer » ne trouve pas « mercredi ») ; un mot
  // plus long peut n'être que commencé.
  const correspond = (mot, cherche) =>
    mot === cherche || mot === `${cherche}s` || (cherche.length > 3 && mot.startsWith(cherche));

  const noter = (element, mots, phrase) => {
    const scores = mots.map((cherche) => {
      if (element.titre.some((mot) => correspond(mot, cherche))) return 10;
      if (element.detail.some((mot) => correspond(mot, cherche))) return 5;
      if (element.mots.some((mot) => correspond(mot, cherche))) return 1;
      return 0;
    });
    // « GrandLahou » ou « PNG EC » : les mots collés ou séparés se rejoignent.
    const colle = phrase.replaceAll(" ", "");
    const rapproche = colle.length > 4 && element.colle.includes(colle);
    if (scores.includes(0) && !rapproche) {
      return null;
    }
    let note = scores.reduce((somme, score) => somme + score, 0) / mots.length;
    if (rapproche) note = Math.max(note, 10);
    // Seul le titre exact distingue une piste ou une lecture ; les autres
    // contenus gagnent aussi à porter l'expression entière.
    const secondaire = ["Subject", "Reference", "Watch"].includes(element.y);
    if (element.titreNormalise === phrase) note += 12;
    else if (!secondaire && element.titreNormalise.startsWith(`${phrase} `)) note += 6;
    else if (!secondaire && mots.length > 1 && element.titreNormalise.includes(phrase)) note += 4;
    else if (!secondaire && mots.length > 1 && element.texte.includes(phrase)) note += 2;
    return note * 10 + (PRIORITES[element.y] ?? 0);
  };

  const renderItem = (item) => `
    <a class="search-result-card" href="${escapeHtml(item.u)}">
      <span>${escapeHtml(item.y)}</span>
      <h3>${escapeHtml(item.t)}</h3>
      ${item.d || item.p ? `<p class="search-result-detail">${escapeHtml([item.d, item.p].filter(Boolean).join(" · "))}</p>` : ""}
      ${item.x ? `<p>${escapeHtml(item.x.length > 190 ? `${item.x.slice(0, 190).replace(/\s+\S*$/, "")}…` : item.x)}</p>` : ""}
    </a>
  `;

  const render = (items) => {
    const phrase = normaliserRecherche(searchInput?.value || "");
    const tous = phrase.split(" ").filter(Boolean);
    const utiles = tous.filter((mot) => !LIAISONS.has(mot));
    const mots = utiles.length ? utiles : tous;
    const type = typeSelect?.value || "";
    const active = Boolean(mots.length || type);
    const trouves = active
      ? items
          .filter((item) => !type || item.y === type)
          .map((item) => ({ item, note: mots.length ? noter(item, mots, phrase) : 1 }))
          .filter(({ note }) => note !== null)
          .map(({ item, note }, _rang, liste) => ({
            item,
            // L'album d'une fiche déjà trouvée n'apprend rien de plus que la fiche.
            note: item.y === "Album" && liste.some(({ item: autre }) => autre.u === `event.html?id=${item.u.split("#")[1]}`) ? note - 45 : note,
          }))
          .sort((a, b) => b.note - a.note)
          .map(({ item }) => item)
      : [];
    const visibles = trouves.slice(0, limite);

    if (status) {
      status.textContent = active
        ? `${trouves.length} result${trouves.length === 1 ? "" : "s"}`
        : "Type a word: a place, a programme, an institution, a topic.";
    }
    if (results) {
      results.innerHTML = visibles.map(renderItem).join("");
    }
    if (moreButton) {
      moreButton.hidden = visibles.length >= trouves.length;
    }
    if (suggestions) {
      suggestions.hidden = active;
    }
    if (empty) {
      empty.hidden = !active || trouves.length > 0;
    }
  };

  // Arrivée avec une requête : les suggestions s'effacent tout de suite, et la
  // suite de la page attend l'index, pour que rien ne se déplace.
  const demandee = new URLSearchParams(window.location.search);
  if (suggestions && (demandee.get("q") || demandee.get("type"))) {
    suggestions.hidden = true;
  }
  const montrerSuite = () => document.querySelector("[data-global-search]")?.classList.remove("en-attente-index");

  fetch("data/recherche-oby.json?v=oby-v4-1")
    .then((response) => {
      if (!response.ok) {
        throw new Error("Search index unavailable");
      }
      return response.json();
    })
    .then((index) => {
      const items = index.map((element) => {
        const titreNormalise = normaliserRecherche(element.t);
        return {
          ...element,
          titreNormalise,
          titre: titreNormalise.split(" "),
          detail: normaliserRecherche(element.d).split(" "),
          texte: normaliserRecherche(`${element.d} ${element.x}`),
          mots: element.m.split(" "),
          colle: `${titreNormalise} ${normaliserRecherche(element.d)}`.replaceAll(" ", ""),
        };
      });

      const params = new URLSearchParams(window.location.search);
      if (searchInput && params.get("q")) {
        searchInput.value = params.get("q");
      }
      if (typeSelect && params.get("type")) {
        typeSelect.value = params.get("type");
      }

      // L'adresse suit la recherche : revenir depuis un résultat la retrouve.
      const relancer = () => {
        limite = RESULTATS_PAR_LOT;
        const adresse = new URL(window.location.href);
        ["q", "type"].forEach((nom) => {
          const valeur = controls?.elements[nom]?.value.trim();
          if (valeur) adresse.searchParams.set(nom, valeur);
          else adresse.searchParams.delete(nom);
        });
        window.history.replaceState(null, "", adresse);
        render(items);
      };

      render(items);
      montrerSuite();
      controls?.addEventListener("input", relancer);
      controls?.addEventListener("change", relancer);
      controls?.addEventListener("reset", () => window.setTimeout(relancer, 0));
      suggestions?.addEventListener("click", (event) => {
        const bouton = event.target.closest("button[data-suggestion]");
        if (bouton && searchInput) {
          searchInput.value = bouton.dataset.suggestion;
          searchInput.focus();
          relancer();
        }
      });
      moreButton?.addEventListener("click", () => {
        const premier = limite;
        limite += RESULTATS_PAR_LOT;
        render(items);
        results?.children[premier]?.focus({ preventScroll: true });
      });
    })
    .catch(() => {
      montrerSuite();
      if (status) {
        status.textContent = "The search is not available at the moment. The menu sections remain accessible.";
      }
    });
})();
