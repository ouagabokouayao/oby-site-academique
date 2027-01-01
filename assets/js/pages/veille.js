// Veille et agenda. Chargé après main.js, par cette seule page.
// Repli hors ligne : strictement la même projection publique que
// assets/data/veille-agenda-oby.json — aucune donnée de back-office.
const WATCH_AGENDA_FALLBACK_ITEMS = [
  {
    id: "plan-bleu-rendez-vous-aires-marines-protegees",
    titre: "Plan Bleu — Rendez-vous consacré aux aires marines protégées",
    type: "Ressource institutionnelle",
    date_evenement: "2024-07-02",
    organisateur: "Plan Bleu",
    zone: "Méditerranée",
    axes: ["aires marines protégées", "Méditerranée", "biodiversité", "coûts et bénéfices", "gouvernance environnementale"],
    statut: "Archive",
    resume: "Rendez-vous du Plan Bleu consacré aux coûts et bénéfices des aires marines protégées, mobilisé comme ressource de veille sur la gouvernance méditerranéenne, la biodiversité marine et les politiques de protection.",
    interet_oby: "Cette ressource éclaire l'évaluation économique des aires marines protégées et les arbitrages de gouvernance en Méditerranée.",
    lien_source: "",
    affichage_accueil: false,
    ordre: 4,
    image: "",
    video: "",
  },
  {
    id: "imo-securite-maritime-golfe-guinee",
    titre: "IMO — sécurité maritime, piraterie et Golfe de Guinée",
    type: "Ressource institutionnelle",
    date_evenement: "",
    organisateur: "International Maritime Organization",
    zone: "Golfe de Guinée · Afrique de l'Ouest et centrale",
    axes: ["sécurité maritime", "gouvernance maritime", "Golfe de Guinée"],
    statut: "Repère",
    resume: "Page institutionnelle de l'IMO consacrée à la sécurité maritime, à la piraterie, au Code ISPS, aux risques cyber et aux initiatives liées au Golfe de Guinée.",
    interet_oby: "Ce repère soutient une lecture juridique et institutionnelle de la sécurisation maritime dans les espaces africains.",
    lien_source: "https://www.imo.org/en/ourwork/security/pages/default.aspx",
    affichage_accueil: true,
    ordre: 6,
  },
  {
    id: "ocean-decade-call-actions-2026",
    titre: "Ocean Decade — Call for Decade Actions No. 11/2026",
    type: "Appel à contributions",
    date_evenement: "",
    organisateur: "UNESCO-IOC · Ocean Decade",
    zone: "International",
    axes: ["innovation", "science océanique", "prospective"],
    statut: "Partiellement clos",
    resume: "Appel de l'Ocean Decade en trois volets. Les manifestations d'intérêt pour des programmes (31 mai 2026), puis les propositions de programmes et de projets (31 août 2026), sont closes ; selon le texte de l'appel, les contributions à la Décennie sont reçues au fil de l'eau.",
    interet_oby: "Ce repère ouvre une passerelle entre recherche, innovation, gouvernance de l'océan et contribution scientifique structurée.",
    lien_source: "https://oceandecade.org/call-for-decade-actions-11-2026/",
    affichage_accueil: true,
    ordre: 7,
  },
  {
    id: "fao-peche-inn-cadre-international",
    titre: "FAO — pêche INN et instruments internationaux",
    type: "Ressource institutionnelle",
    date_evenement: "",
    organisateur: "Food and Agriculture Organization of the United Nations",
    zone: "International · États côtiers · pêcheries",
    axes: ["pêche INN", "ressources halieutiques", "économie bleue"],
    statut: "Repère",
    resume: "Ressource FAO sur la pêche illicite, non déclarée et non réglementée, ses effets sur les écosystèmes marins, la sécurité alimentaire et les capacités de contrôle.",
    interet_oby: "Ce repère relie économie bleue, souveraineté côtière, criminalité maritime et gouvernance durable des ressources marines.",
    lien_source: "https://www.fao.org/iuu-fishing/en/",
    affichage_accueil: true,
    ordre: 8,
  },
  {
    id: "ocean-decade-conference-2027-rio",
    titre: "Ocean Decade Conference 2027 — Rio de Janeiro",
    type: "Événement",
    date_evenement: "2027-04-07 au 2027-04-09",
    organisateur: "UNESCO-IOC · Ocean Decade",
    zone: "Rio de Janeiro · International",
    axes: ["science océanique", "coopération internationale", "prospective"],
    statut: "À suivre",
    resume: "Conférence Ocean Decade annoncée à Rio de Janeiro pour réunir la communauté océanique internationale autour de l'action pour l'océan.",
    interet_oby: "Ce repère permet de suivre un espace structurant pour les liens entre science, politique publique, prospective et gouvernance maritime.",
    lien_source: "https://oceandecade.org/events/2027-ocean-decade-conference/",
    affichage_accueil: false,
    ordre: 9,
  },
];

const loadWatchAgendaItems = () =>
  fetch("assets/data/veille-agenda-oby.json")
    .then((response) => {
      if (!response.ok) {
        throw new Error("Veille agenda data unavailable");
      }
      return response.json();
    })
    .then((items) => {
      if (!Array.isArray(items) || items.length === 0) {
        throw new Error("Veille agenda data empty");
      }
      return { items, source: "json" };
    })
    .catch(() => ({ items: WATCH_AGENDA_FALLBACK_ITEMS, source: "fallback" }));

(() => {
  const watchRoot = document.querySelector("[data-watch-agenda]");

  if (!watchRoot) {
    return;
  }

  const controls = watchRoot.querySelector("[data-watch-controls]");
  const results = watchRoot.querySelector("[data-watch-results]");
  const empty = watchRoot.querySelector("[data-watch-empty]");
  const count = watchRoot.querySelector("[data-watch-count]");
  const typeSelect = controls?.elements.type;
  const statusSelect = controls?.elements.statut;

  const escapeHtml = (value) =>
    String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const uniqueValues = (items, key) =>
    [...new Set(items.map((item) => item[key]).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "fr")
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

  const renderAxes = (axes) =>
    Array.isArray(axes)
      ? axes.map((axis) => `<span class="map-pill">${escapeHtml(axis)}</span>`).join("")
      : "";

  const renderWatchCard = (item) => {
    const title = escapeHtml(item.titre || "Repère de veille");
    const type = escapeHtml(item.type || "Repère");
    const status = escapeHtml(item.statut || "À suivre");
    const zone = escapeHtml(item.zone || "");
    const summary = escapeHtml(item.resume || "Repère documentaire.");
    const interest = escapeHtml(item.interet_oby || "");
    const source = item.lien_source
      ? `<a class="watch-link" href="${escapeHtml(item.lien_source)}" rel="noopener">Source officielle</a>`
      : "";

    return `
      <article class="watch-card" id="${escapeHtml(item.id || "")}">
        <div class="watch-card-top">
          <span class="watch-type">${type}</span>
          <span class="watch-status">${status}</span>
        </div>
        <h4>${title}</h4>
        ${dateLisible(item) ? `<p class="watch-date">${dateLisible(item)}</p>` : ""}
        <p>${summary}</p>
        ${zone ? `<p class="watch-meta">${zone}</p>` : ""}
        ${interest ? `<p class="watch-interest">${interest}</p>` : ""}
        <div class="map-tags">${renderAxes(item.axes)}</div>
        ${source}
      </article>
    `;
  };

  // Le classement se déduit de l'entrée : une date passée va aux archives, une
  // date à venir à l'agenda, le reste est une veille. Rien n'y vaut participation.
  const RUBRIQUES_VEILLE = [
    { id: "a-venir", titre: "Événements à venir", note: "Suivis pour leur intérêt : aucune participation n’est confirmée à ce stade." },
    { id: "suivis", titre: "Opportunités et ressources suivies", note: "Appels, programmes et pages de référence." },
    { id: "archives", titre: "Archives", note: "Événements passés ou appels clos, gardés comme repères." },
  ];
  const datesDe = (item) => String(item.date_evenement || "").match(/\d{4}-\d{2}-\d{2}/g) || [];
  const rubriqueDe = (item) => {
    const derniere = datesDe(item).at(-1);
    if (item.statut === "Archive" || (derniere && new Date(`${derniere}T23:59:59`) < new Date())) return "archives";
    return derniere ? "a-venir" : "suivis";
  };
  const dateLisible = (item) => {
    const dates = datesDe(item).map((date) => new Date(`${date}T12:00:00`));
    if (!dates.length) return "";
    const format = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });
    return dates.length > 1 ? format.formatRange(dates[0], dates.at(-1)) : format.format(dates[0]);
  };

  const render = (items) => {
    const type = typeSelect?.value || "";
    const status = statusSelect?.value || "";
    const filtered = items.filter((item) => {
      const matchesType = !type || item.type === type;
      const matchesStatus = !status || item.statut === status;
      return matchesType && matchesStatus;
    });

    if (count) {
      count.textContent = String(filtered.length);
    }

    if (results) {
      results.innerHTML = RUBRIQUES_VEILLE.map((rubrique) => {
        const entrees = filtered.filter((item) => rubriqueDe(item) === rubrique.id);
        return entrees.length
          ? `<section class="veille-rubrique" id="${rubrique.id}" aria-labelledby="titre-${rubrique.id}">
              <h3 id="titre-${rubrique.id}">${rubrique.titre}</h3>
              <p>${rubrique.note}</p>
              <div class="watch-grid">${entrees.map(renderWatchCard).join("")}</div>
            </section>`
          : "";
      }).join("");
    }

    if (empty) {
      empty.hidden = filtered.length > 0;
    }
  };

  loadWatchAgendaItems()
    .then(({ items }) => {
      const sortedItems = [...items].sort((a, b) => (a.ordre || 999) - (b.ordre || 999));
      fillSelect(typeSelect, uniqueValues(sortedItems, "type"));
      fillSelect(statusSelect, uniqueValues(sortedItems, "statut"));
      render(sortedItems);

      controls?.addEventListener("input", () => render(sortedItems));
      controls?.addEventListener("change", () => render(sortedItems));
      controls?.addEventListener("reset", () => window.setTimeout(() => render(sortedItems), 0));
    })
    .catch(() => {
      if (results) {
        results.innerHTML = "";
      }

      if (count) {
        count.textContent = "—";
      }

      if (empty) {
        empty.hidden = false;
        empty.textContent = "La sélection de veille est en cours de chargement ou sera enrichie progressivement.";
      }
    });
})();
