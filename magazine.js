/* =========================================================
   From Street to Sea – magazine page script
   1. VI / EN switch (remembers the same choice as the main site)
   2. Reading-progress line under the top bar
   ========================================================= */

(function () {
  const root = document.documentElement;
  const langSwitch = document.getElementById("langSwitch");

  const titles = {
    vi: "Từ phố ra biển – Tạp chí",
    en: "From Street to Sea – Magazine",
  };

  // Image descriptions and screen-reader labels: Vietnamese is in the normal
  // attribute, English in data-en-alt / data-en-label
  const altElements = [...document.querySelectorAll("[data-en-alt]")];
  const labelElements = [...document.querySelectorAll("[data-en-label]")];
  for (const el of altElements) el.dataset.viAlt = el.getAttribute("alt");
  for (const el of labelElements) el.dataset.viLabel = el.getAttribute("aria-label");

  function setLanguage(lang) {
    root.lang = lang;
    try { localStorage.setItem("street-to-sea-lang", lang); } catch (e) { /* storage might be off */ }
    document.title = titles[lang];
    for (const el of altElements) el.setAttribute("alt", lang === "en" ? el.dataset.enAlt : el.dataset.viAlt);
    for (const el of labelElements) el.setAttribute("aria-label", lang === "en" ? el.dataset.enLabel : el.dataset.viLabel);
    updateProgress();   // the page length changes with the language
  }

  langSwitch.addEventListener("click", () => setLanguage(root.lang === "vi" ? "en" : "vi"));


  // Reading progress along the top bar
  const bar = document.getElementById("readProgress");

  function updateProgress() {
    const scrollable = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (scrollable > 0 ? scrollY / scrollable * 100 : 0) + "%";
  }

  addEventListener("scroll", updateProgress, { passive: true });
  addEventListener("resize", updateProgress);

  setLanguage(root.lang === "en" ? "en" : "vi");
})();
