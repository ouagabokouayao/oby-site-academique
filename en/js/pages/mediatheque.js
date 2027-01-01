// Produit par scripts/anglais.py depuis assets/js/pages/mediatheque.js : ne pas modifier ici.
// Médiathèque : albums, filtres et visionneuse. Chargé après main.js, par cette seule page.
(() => {
  const mediaRoot = document.querySelector("[data-media-library]");

  if (!mediaRoot) {
    return;
  }

  const controls = mediaRoot.querySelector("[data-public-media-controls]");
  const results = mediaRoot.querySelector("[data-public-media-results]");
  const count = mediaRoot.querySelector("[data-public-media-count]");
  const empty = mediaRoot.querySelector("[data-public-media-empty]");
  const searchInput = controls?.elements.q;
  const typeSelect = controls?.elements.type;
  const environmentSelect = controls?.elements.environnement;
  const yearSelect = controls?.elements.annee;
  const lightbox = document.querySelector("[data-media-lightbox]");
  const lightboxImage = lightbox?.querySelector("[data-media-lightbox-image]");
  const lightboxCaption = lightbox?.querySelector("[data-media-lightbox-caption]");
  const lightboxCount = lightbox?.querySelector("[data-media-lightbox-count]");
  const lightboxPrevious = lightbox?.querySelector("[data-media-lightbox-previous]");
  const lightboxNext = lightbox?.querySelector("[data-media-lightbox-next]");
  const lightboxClose = lightbox?.querySelector("[data-media-lightbox-close]");
  const moreButton = mediaRoot.querySelector("[data-public-media-more]");
  const progress = mediaRoot.querySelector("[data-public-media-progress]");
  // Les albums s'affichent par lots : la page reste courte sans rien retirer.
  // Sur téléphone, un premier lot plus court : le reste vient à la demande.
  const ALBUMS_PAR_LOT = window.matchMedia("(max-width: 760px)").matches ? 6 : 12;
  let albumLimit = ALBUMS_PAR_LOT;
  const photoGroups = new Map();
  let activePhotos = [];
  let activePhotoIndex = 0;
  let lightboxTrigger = null;

  // Libellés lisibles pour les valeurs techniques du fichier éditorial : le
  // visiteur voit une nature de document, pas un identifiant de champ.
  const MEDIA_TYPE_LABELS = {
    "photographie-evenement": "Photographs",
    "visuel-documentaire": "Documentary image",
    "portrait-identite": "Portrait",
    support: "Support",
    "document-public": "Public document",
    "evenement-academique": "Event",
    "terrain-institution": "Fieldwork and institution",
    "trace-officielle": "Official record",
    "réseau-international": "International network",
    "réseau-plateforme": "Network and platform",
  };

  // Grands environnements de circulation. L'appartenance est déduite des champs
  // déjà présents (lieu, événement, titre, axe) : une entrée ajoutée plus tard
  // se range donc d'elle-même, sans champ supplémentaire à saisir.
  // Chaque motif court est borné par \b : sans cela, « diplômes » — une fois les
  // accents retirés — contient « lome », et une remise de diplômes se rangeait
  // dans l'Afrique maritime. Les collisions de ce type sont silencieuses.
  const MEDIA_ENVIRONMENTS = [
    {
      label: "Fieldwork and observation",
      motifs: /\bterrains?\b|\bcoast\b|\bgizc\b|calanque|\bgoudes\b|\bestaque\b|aygulf|frejus|malpasset|sedimentaire|trait de cote|pressions urbaines|forcages?\b/,
    },
    {
      label: "Maritime Africa",
      motifs: /\blome\b|abidjan|afrique|golfe de guinee|\bwaca\b|\bivoir|\btogo\b|\bdakar\b|\bohada\b|\bersuma\b/,
    },
    {
      label: "Innovation and transitions",
      motifs: /emerging valley|euromaritime|pepite|entrepreneur|innovactions|crowdfunding|\bd2e/,
    },
    {
      label: "Institutions and research",
      motifs: /indemer|\bensm\b|academies de marine|ecole d ?ete|\bcop ?\d|\bcoy ?\d|\bpnud\b|\bunesco\b|proteus|oceanexpert|ocean decade|mesopolhis|\bcesm\b|\brfdi\b|cour administrative|loi littoral|delimitation|arbitrage/,
    },
    {
      label: "Mediterranean and marine environment",
      motifs: /mediterran|marseille|monaco|port-cros|porquerolles|\blonde\b|hyeres|luminy|aire marine|medpan|mouillage|tethys|\bnice\b/,
    },
  ];

  // Le classement s'appuie sur le titre, le lieu et l'événement rattaché, jamais
  // sur la description : celle-ci est un texte long, où un mot incident suffirait
  // à ranger une entrée dans le mauvais environnement.
  const environmentOf = (item) => {
    const champ = normalize(
      [item.titre, item.lieu, item.evenementLie, item.axe_associe].join(" ")
    ).replace(/['’]/g, " ");
    const trouve = MEDIA_ENVIRONMENTS.find((env) => env.motifs.test(champ));
    return item.environnement || (trouve ? trouve.label : "Other reference points");
  };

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

  const MEDIA_MONTHS = {
    january: 0,
    february: 1,
    march: 2,
    april: 3,
    may: 4,
    june: 5,
    july: 6,
    august: 7,
    september: 8,
    october: 9,
    november: 10,
    december: 11,
  };

  // Une date canonique reliée prime. Pour une période, la date de début est
  // retenue ; à défaut de date exploitable, seule l'année publique départage.
  const mediaDateRank = (dateCanonique, publicYear) => {
    const value = normalize(dateCanonique).replace(/[–—]/g, "-");
    const years = [...value.matchAll(/\b(\d{4})\b/g)].map((match) => Number(match[1]));
    const fallbackYear = years.at(-1) || Number(publicYear) || 0;
    const datedParts = [];
    const monthNames = Object.keys(MEDIA_MONTHS).join("|");
    const sharedMonthPeriod = value.match(
      new RegExp(
        `\\b(\\d{1,2})(?:er)?\\s*(?:-|to|and)\\s*\\d{1,2}(?:er)?\\s+(${monthNames})(?:\\s+(\\d{4}))?`
      )
    );
    if (sharedMonthPeriod) {
      const year = Number(sharedMonthPeriod[3] || fallbackYear);
      if (year) {
        datedParts.push(
          Date.UTC(year, MEDIA_MONTHS[sharedMonthPeriod[2]], Number(sharedMonthPeriod[1]))
        );
      }
    }
    const fullDatePattern = new RegExp(
      `\\b(\\d{1,2})(?:er)?\\s+(${monthNames})(?:\\s+(\\d{4}))?`,
      "g"
    );

    for (const match of value.matchAll(fullDatePattern)) {
      const yearBefore = [...value.slice(0, match.index).matchAll(/\b(\d{4})\b/g)].at(-1);
      const year = Number(match[3] || yearBefore?.[1] || fallbackYear);
      if (year) {
        datedParts.push(Date.UTC(year, MEDIA_MONTHS[match[2]], Number(match[1])));
      }
    }

    if (!datedParts.length && fallbackYear) {
      const month = Object.keys(MEDIA_MONTHS).find((name) => value.includes(name));
      datedParts.push(Date.UTC(fallbackYear, month ? MEDIA_MONTHS[month] : 0, 1));
    }

    return datedParts.length ? Math.min(...datedParts) : 0;
  };

  const isRasterImage = (path) => /\.(?:jpe?g|png|webp|avif)$/i.test(path || "");

  const dimensionAttributes = (photo) =>
    Number.isInteger(photo.largeur) && Number.isInteger(photo.hauteur)
      ? ` width="${photo.largeur}" height="${photo.hauteur}"`
      : "";

  const mediaPhotos = (item) => {
    const photos = [];
    if (isRasterImage(item.fichier)) {
      photos.push({
        fichier: item.fichier,
        alt: item.alt || item.titre || "OBY photograph",
        legende: item.legende || "",
        largeur: item.largeur,
        hauteur: item.hauteur,
      });
    }
    if (Array.isArray(item.galerie)) {
      photos.push(...item.galerie.filter((entry) => entry && isRasterImage(entry.fichier)));
    }
    return photos;
  };

  // La carte affiche une vignette réduite (scripts/vignettes.py) ; la
  // visionneuse ouvre toujours la photographie d'origine. La QA garantit
  // qu'une vignette à jour existe pour chaque album public.
  const vignette = (item, photo) =>
    item.id ? `../assets/img/media/vignettes/${encodeURIComponent(item.id)}.webp` : photo.fichier;

  // Images de la galerie : décrites dans le registre complet, demandé une seule
  // fois, à la première ouverture d'un album.
  const photoTotal = (item) => (item.galerie ? mediaPhotos(item).length : item.photos);
  const renderGalleryEntries = (item) => {
    const photos = mediaPhotos(item);
    return photos
      .slice(1)
      .map(
        (entry, index) => `
            <figure>
              <button class="media-lightbox-trigger media-gallery-trigger" type="button" data-media-lightbox-id="${escapeHtml(item.id || "")}" data-media-lightbox-index="${index + 1}" aria-label="Enlarge photograph ${index + 2} of ${photos.length}">
                <img src="${escapeHtml(entry.fichier)}" alt="${escapeHtml(entry.alt || "")}" loading="lazy"${dimensionAttributes(entry)}>
              </button>
              ${entry.legende ? `<figcaption>${escapeHtml(entry.legende)}</figcaption>` : ""}
            </figure>`
      )
      .join("");
  };

  const renderMedia = (item) => {
    const brut = item.typeMedia || item.categorie || "";
    const type = MEDIA_TYPE_LABELS[brut] || brut || "Documentary record";
    const metadata = [item.annee, item.lieu].filter(Boolean).join(" · ");
    const imageClass = isRasterImage(item.fichier) ? " media-card-photo" : "";
    const photos = mediaPhotos(item);
    const photoCount = photoTotal(item);
    photoGroups.set(item.id, photos);
    const contextLink = item.pageLiee
      ? `<a class="media-link" href="${escapeHtml(item.pageLiee)}">${escapeHtml(item.libellePageLiee || (item.pageLiee.startsWith("event.html?id=") ? "See the event" : "See the related context"))}</a>`
      : "";
    const counter = photoCount
      ? `<span class="media-photo-count">${photoCount} photo${photoCount > 1 ? "s" : ""}</span>`
      : "";
    const primary = photos.length
      ? `<button class="media-card-primary media-lightbox-trigger" type="button" data-media-lightbox-id="${escapeHtml(item.id || "")}" data-media-lightbox-index="0" aria-label="Enlarge the main photograph of ${escapeHtml(item.titre || "this event")}">
          <img src="${escapeHtml(vignette(item, photos[0]))}" alt="${escapeHtml(photos[0].alt || "")}" loading="lazy"${dimensionAttributes(photos[0])}>
          <span class="media-zoom-label" aria-hidden="true">Enlarge</span>
        </button>`
      : `<figure class="media-card-primary"><img src="../assets/img/media/placeholder-document-oby.svg" alt="${escapeHtml(item.alt || item.titre || "OBY documentary record")}" loading="lazy"></figure>`;
    const galleryDisclosure = photoCount > 1
      ? `<details class="media-card-disclosure">
          <summary class="media-card-summary-footer">${counter}<span class="media-open-label">See the photographs</span></summary>
          <div class="media-card-expanded"><div class="media-card-gallery media-card-gallery-collapsed" role="group" aria-label="More photographs" data-media-gallery="${escapeHtml(item.id || "")}">${item.galerie ? renderGalleryEntries(item) : ""}</div></div>
        </details>`
      : `<div class="media-card-summary-footer media-card-summary-static">${counter}</div>`;

    return `
      <article class="media-card media-card-compact${imageClass}" id="${escapeHtml(item.id || "")}">
        ${primary}
        <div class="media-card-body">
          <div class="media-card-top">
            <span class="media-type">${escapeHtml(type)}</span>
            <span class="media-environment">${escapeHtml(environmentOf(item))}</span>
          </div>
          <h3>${escapeHtml(item.titre || "Documentary record")}</h3>
          ${metadata ? `<p class="media-meta">${escapeHtml(metadata)}</p>` : ""}
          ${item.legende ? `<p class="media-card-fact">${escapeHtml(item.legende)}</p>` : ""}
          ${galleryDisclosure}
          ${contextLink}
        </div>
      </article>
    `;
  };

  const showActivePhoto = () => {
    const photo = activePhotos[activePhotoIndex];
    if (!photo || !lightboxImage || !lightboxCaption || !lightboxCount) {
      return;
    }

    lightboxImage.src = photo.fichier;
    lightboxImage.alt = photo.alt || "";
    lightboxCount.textContent = `${activePhotoIndex + 1} / ${activePhotos.length}`;
    lightboxCaption.textContent = photo.legende || "";
    lightboxCaption.hidden = !photo.legende;
    if (photo.legende) {
      lightboxImage.setAttribute("aria-describedby", "media-lightbox-caption");
    } else {
      lightboxImage.removeAttribute("aria-describedby");
    }
    if (lightboxPrevious) {
      lightboxPrevious.disabled = activePhotoIndex === 0;
    }
    if (lightboxNext) {
      lightboxNext.disabled = activePhotoIndex === activePhotos.length - 1;
    }
  };

  const moveActivePhoto = (step) => {
    const nextIndex = activePhotoIndex + step;
    if (nextIndex < 0 || nextIndex >= activePhotos.length) {
      return;
    }
    activePhotoIndex = nextIndex;
    showActivePhoto();
  };

  results?.addEventListener("click", async (event) => {
    const trigger = event.target.closest("[data-media-lightbox-id]");
    if (!trigger || !lightbox?.showModal) {
      return;
    }
    await loadGalleries().catch(() => {});
    if (lightbox.open) {
      return;
    }
    const photos = photoGroups.get(trigger.dataset.mediaLightboxId) || [];
    const index = Number(trigger.dataset.mediaLightboxIndex);
    if (!photos[index]) {
      return;
    }
    activePhotos = photos;
    activePhotoIndex = index;
    lightboxTrigger = trigger;
    showActivePhoto();
    lightbox.showModal();
    lightboxClose?.focus();
  });

  lightboxPrevious?.addEventListener("click", () => moveActivePhoto(-1));
  lightboxNext?.addEventListener("click", () => moveActivePhoto(1));
  lightboxClose?.addEventListener("click", () => lightbox.close());

  lightbox?.addEventListener("click", (event) => {
    if (event.target === lightbox) {
      lightbox.close();
    }
  });

  lightbox?.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      lightbox.close();
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveActivePhoto(-1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      moveActivePhoto(1);
    }
  });

  lightbox?.addEventListener("close", () => {
    lightboxImage?.removeAttribute("src");
    if (lightboxTrigger?.isConnected) {
      lightboxTrigger.focus();
    }
    activePhotos = [];
    lightboxTrigger = null;
  });

  const fetchJson = (url, errorMessage) =>
    fetch(url).then((response) => {
      if (!response.ok) {
        throw new Error(errorMessage);
      }
      return response.json();
    });

  let publicAlbums = [];
  let galleries = null;
  const loadGalleries = () => {
    galleries ??= fetchJson("data/mediatheque-oby.json?v=oby-v4-1", "Gallery data unavailable")
      .then((registre) => {
        const parId = new Map(registre.map((album) => [album.id, album.galerie || []]));
        publicAlbums.forEach((item) => {
          item.galerie = parId.get(item.id) || [];
          photoGroups.set(item.id, mediaPhotos(item));
        });
        results?.querySelectorAll("[data-media-gallery]").forEach((zone) => {
          const item = publicAlbums.find((album) => album.id === zone.dataset.mediaGallery);
          if (item && !zone.childElementCount) {
            zone.innerHTML = renderGalleryEntries(item);
          }
        });
      })
      .catch((erreur) => {
        galleries = null; // une nouvelle ouverture réessaiera
        throw erreur;
      });
    return galleries;
  };

  // « toggle » ne remonte pas : il est écouté pendant la descente.
  results?.addEventListener(
    "toggle",
    (event) => {
      if (event.target.matches?.(".media-card-disclosure[open]")) {
        loadGalleries().catch(() => {
          const zone = event.target.querySelector("[data-media-gallery]");
          if (zone && !zone.childElementCount) {
            zone.textContent = "The photographs could not be loaded. Close and reopen the album to try again.";
          }
        });
      }
    },
    true
  );

  fetchJson("data/albums-oby.json?v=oby-v4-1", "Media data unavailable")
    .then((items) => {
      const publicItems = items
        .map((item, sourceIndex) => ({
          ...item,
          sourceIndex,
          dateCanonique: item.date_canonique || "",
        }))
        .filter((item) => item.statut === "public-valide")
        .sort((a, b) => {
          const dateDifference =
            mediaDateRank(b.dateCanonique, b.annee) - mediaDateRank(a.dateCanonique, a.annee);
          if (dateDifference) {
            return dateDifference;
          }
          const yearDifference = (Number(b.annee) || 0) - (Number(a.annee) || 0);
          if (yearDifference) {
            return yearDifference;
          }
          return !a.dateCanonique && !b.dateCanonique ? a.sourceIndex - b.sourceIndex : 0;
        });

      publicAlbums = publicItems;

      [...new Set(publicItems.map((item) => item.typeMedia || item.categorie).filter(Boolean))]
        .map((brut) => [brut, MEDIA_TYPE_LABELS[brut] || brut])
        .sort((a, b) => a[1].localeCompare(b[1], "en"))
        .forEach(([brut, libelle]) => {
          const option = document.createElement("option");
          option.value = brut;
          option.textContent = libelle;
          typeSelect?.appendChild(option);
        });

      // L'ordre des environnements suit celui de la déclaration, pas l'alphabet :
      // il va du terrain vécu vers les cadres institutionnels.
      const presents = new Set(publicItems.map(environmentOf));
      MEDIA_ENVIRONMENTS.map((env) => env.label)
        .concat("Other reference points")
        .filter((label) => presents.has(label))
        .forEach((label) => {
          const option = document.createElement("option");
          option.value = label;
          option.textContent = label;
          environmentSelect?.appendChild(option);
        });

      [...new Set(publicItems.map((item) => item.annee).filter(Boolean))]
        .sort((a, b) => Number(b) - Number(a) || String(b).localeCompare(String(a), "en"))
        .forEach((year) => {
          const option = document.createElement("option");
          option.value = year;
          option.textContent = year;
          yearSelect?.appendChild(option);
        });

      const filterItems = () => {
        const query = normalize(searchInput?.value || "");
        const type = typeSelect?.value || "";
        const environment = environmentSelect?.value || "";
        const year = yearSelect?.value || "";
        return publicItems.filter((item) => {
          const itemType = item.typeMedia || item.categorie || "";
          if (environment && environmentOf(item) !== environment) {
            return false;
          }
          if (year && item.annee !== year) {
            return false;
          }
          const searchable = normalize(
            [
              item.titre,
              item.annee,
              item.lieu,
              item.categorie,
              item.typeMedia,
              item.evenementLie,
              item.description,
              item.axe_associe,
            ].join(" ")
          );
          return (!query || searchable.includes(query)) && (!type || itemType === type);
        });
      };

      const render = () => {
        const filtered = filterItems();
        const shown = filtered.slice(0, albumLimit);

        if (count) {
          const photos = filtered.reduce(
            (total, item) => total + photoTotal(item),
            0
          );
          count.textContent =
            filtered.length === publicItems.length
              ? `${publicItems.length} albums · ${photos} photographs`
              : `${filtered.length} album${filtered.length > 1 ? "s" : ""} out of ${publicItems.length} · ${photos} photograph${photos > 1 ? "s" : ""}`;
        }
        if (results) {
          results.innerHTML = shown.map(renderMedia).join("");
        }
        const remaining = filtered.length - shown.length;
        if (progress) {
          progress.hidden = filtered.length === 0;
          progress.textContent = `${shown.length} album${shown.length > 1 ? "s" : ""} shown out of ${filtered.length}`;
        }
        if (moreButton) {
          moreButton.hidden = remaining <= 0;
          const suite = Math.min(remaining, ALBUMS_PAR_LOT);
          moreButton.textContent = `Show ${suite} more album${suite > 1 ? "s" : ""}`;
        }
        if (empty) {
          empty.hidden = filtered.length > 0;
        }
      };

      // Un album reste joignable par son adresse, même au-delà du premier lot :
      // le lot est agrandi jusqu'à lui, puis ses photographies sont ouvertes.
      const showAlbum = () => {
        const identifier = decodeURIComponent(window.location.hash.slice(1));
        if (!identifier || !publicItems.some((item) => item.id === identifier)) {
          return;
        }
        let position = filterItems().findIndex((item) => item.id === identifier);
        if (position < 0) {
          controls?.reset();
          position = filterItems().findIndex((item) => item.id === identifier);
        }
        if (position >= albumLimit) {
          albumLimit = Math.ceil((position + 1) / ALBUMS_PAR_LOT) * ALBUMS_PAR_LOT;
        }
        render();
        const album = document.getElementById(identifier);
        const disclosure = album?.querySelector("details");
        if (disclosure) {
          disclosure.open = true;
        }
        album?.scrollIntoView({ block: "start" });
      };

      const restart = () => {
        albumLimit = ALBUMS_PAR_LOT;
        render();
      };

      const parameters = new URLSearchParams(window.location.search);
      if (searchInput && parameters.get("q")) {
        searchInput.value = parameters.get("q");
      }
      if (environmentSelect && parameters.get("environnement")) {
        environmentSelect.value = parameters.get("environnement");
      }

      render();
      showAlbum();
      window.addEventListener("hashchange", showAlbum);
      controls?.addEventListener("input", restart);
      controls?.addEventListener("change", restart);
      controls?.addEventListener("reset", () => window.setTimeout(restart, 0));
      moreButton?.addEventListener("click", () => {
        const premier = albumLimit;
        albumLimit += ALBUMS_PAR_LOT;
        render();
        // Le clavier reprend au premier album ajouté.
        results?.children[premier]?.querySelector("button")?.focus({ preventScroll: true });
      });
    })
    .catch(() => {
      if (count) {
        count.textContent = "The images cannot be displayed in this context.";
      }
    });
})();
