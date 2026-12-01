(function () {
  document.querySelectorAll(".rw-seek").forEach((btn) => {
    btn.addEventListener("click", () => {
      const v = document.getElementById(btn.dataset.target);
      if (!v) return;
      const t = Number(btn.dataset.t || 0);
      const go = () => { v.currentTime = t; v.play().catch(() => {}); };
      if (v.readyState >= 1) go();
      else { v.addEventListener("loadedmetadata", go, { once: true }); v.load(); }
    });
  });

  function highlightHash() {
    const id = location.hash.slice(1);
    document.querySelectorAll(".rw-card").forEach((c) => c.classList.toggle("focus", !!id && c.id === id));
  }
  window.addEventListener("hashchange", highlightHash);
  highlightHash();
  K.reveal();
})();
