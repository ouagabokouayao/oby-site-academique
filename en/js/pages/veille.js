// Produit par scripts/anglais.py depuis assets/js/pages/veille.js : ne pas modifier ici.
// Veille et agenda. Chargé après main.js, par cette seule page.
// Repli hors ligne : strictement la même projection publique que
// assets/data/veille-agenda-oby.json — aucune donnée de back-office.
const WATCH_AGENDA_FALLBACK_ITEMS = [
  {
    "id": "plan-bleu-rendez-vous-aires-marines-protegees",
    "titre": "Plan Bleu — Event on marine protected areas",
    "type": "Institutional resource",
    "date_evenement": "2024-07-02",
    "organisateur": "Plan Bleu",
    "zone": "Mediterranean",
    "axes": [
      "marine protected areas",
      "Mediterranean",
      "biodiversity",
      "costs and benefits",
      "environmental governance"
    ],
    "statut": "Archive",
    "resume": "Plan Bleu event on the costs and benefits of marine protected areas, used as a monitoring resource on Mediterranean governance, marine biodiversity and protection policies.",
    "interet_oby": "This resource sheds light on the economic assessment of marine protected areas and governance trade-offs in the Mediterranean.",
    "lien_source": "",
    "affichage_accueil": false,
    "ordre": 4,
    "image": "",
    "video": ""
  },
  {
    "id": "imo-securite-maritime-golfe-guinee",
    "titre": "IMO — maritime security, piracy and the Gulf of Guinea",
    "type": "Institutional resource",
    "date_evenement": "",
    "organisateur": "International Maritime Organization",
    "zone": "Gulf of Guinea · West and Central Africa",
    "axes": [
      "maritime security",
      "maritime governance",
      "Gulf of Guinea"
    ],
    "statut": "Reference point",
    "resume": "IMO institutional page on maritime security, piracy, the ISPS Code, cyber risks and initiatives linked to the Gulf of Guinea.",
    "interet_oby": "This reference point supports a legal and institutional reading of maritime security in African waters.",
    "lien_source": "https://www.imo.org/en/ourwork/security/pages/default.aspx",
    "affichage_accueil": true,
    "ordre": 6
  },
  {
    "id": "ocean-decade-call-actions-2026",
    "titre": "Ocean Decade — Call for Decade Actions No. 11/2026",
    "type": "Call for contributions",
    "date_evenement": "",
    "organisateur": "UNESCO-IOC · Ocean Decade",
    "zone": "International",
    "axes": [
      "innovation",
      "ocean science",
      "foresight"
    ],
    "statut": "Partly closed",
    "resume": "A three-part Ocean Decade call. Expressions of interest for programmes (31 May 2026), then proposals for programmes and projects (31 August 2026), are closed; according to the text of the call, contributions to the Decade are accepted on a rolling basis.",
    "interet_oby": "This reference point connects research, innovation, ocean governance and structured scientific contribution.",
    "lien_source": "https://oceandecade.org/call-for-decade-actions-11-2026/",
    "affichage_accueil": true,
    "ordre": 7
  },
  {
    "id": "fao-peche-inn-cadre-international",
    "titre": "FAO — IUU fishing and international instruments",
    "type": "Institutional resource",
    "date_evenement": "",
    "organisateur": "Food and Agriculture Organization of the United Nations",
    "zone": "International · coastal States · fisheries",
    "axes": [
      "IUU fishing",
      "fishery resources",
      "blue economy"
    ],
    "statut": "Reference point",
    "resume": "FAO resource on illegal, unreported and unregulated fishing and its effects on marine ecosystems, food security and control capacity.",
    "interet_oby": "This reference point connects the blue economy, coastal sovereignty, maritime crime and the sustainable governance of marine resources.",
    "lien_source": "https://www.fao.org/iuu-fishing/en/",
    "affichage_accueil": true,
    "ordre": 8
  },
  {
    "id": "ocean-decade-conference-2027-rio",
    "titre": "Ocean Decade Conference 2027 — Rio de Janeiro",
    "type": "Event",
    "date_evenement": "2027-04-07 au 2027-04-09",
    "organisateur": "UNESCO-IOC · Ocean Decade",
    "zone": "Rio de Janeiro · International",
    "axes": [
      "ocean science",
      "international cooperation",
      "foresight"
    ],
    "statut": "To follow",
    "resume": "Ocean Decade conference announced in Rio de Janeiro to bring the international ocean community together around action for the ocean.",
    "interet_oby": "This reference point follows an important space for the links between science, public policy, foresight and maritime governance.",
    "lien_source": "https://oceandecade.org/events/2027-ocean-decade-conference/",
    "affichage_accueil": false,
    "ordre": 9
  }
];

const loadWatchAgendaItems = () =>
  fetch("data/veille-agenda-oby.json")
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

  const renderAxes = (axes) =>
    Array.isArray(axes)
      ? axes.map((axis) => `<span class="map-pill">${escapeHtml(axis)}</span>`).join("")
      : "";

  const renderWatchCard = (item) => {
    const title = escapeHtml(item.titre || "Monitoring item");
    const type = escapeHtml(item.type || "Reference point");
    const status = escapeHtml(item.statut || "To follow");
    const zone = escapeHtml(item.zone || "");
    const summary = escapeHtml(item.resume || "Documentary reference point.");
    const interest = escapeHtml(item.interet_oby || "");
    const source = item.lien_source
      ? `<a class="watch-link" href="${escapeHtml(item.lien_source)}" rel="noopener">Official source</a>`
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
    { id: "a-venir", titre: "Upcoming events", note: "Followed for their interest: no participation is confirmed at this stage." },
    { id: "suivis", titre: "Opportunities and resources followed", note: "Calls, programmes and reference pages." },
    { id: "archives", titre: "Archive", note: "Past events or closed calls, kept as reference points." },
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
    const format = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });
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
        empty.textContent = "The monitoring selection is loading or will be added to gradually.";
      }
    });
})();
