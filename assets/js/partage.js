// Page de partage : un réseau social lit ses métadonnées, un visiteur passe
// aussitôt à la fiche. Sans JavaScript, le bouton y conduit.
(() => {
  const cible = document.querySelector("[data-partage-cible]");
  if (cible) {
    window.location.replace(cible.href);
  }
})();
