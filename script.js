/* =========================================================
   Petalia - shared script for all pages
   ========================================================= */

/* ---------- Header menu + footer year (every page) ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const mainNav = document.getElementById("mainNav");
  const menuToggle = document.getElementById("menuToggle");

  menuToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.classList.toggle("open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
  });

  // "My wishlist" inside the phone menu (the header button is hidden on phones)
  const wishItem = document.createElement("li");
  wishItem.innerHTML = '<a href="wishlist.html">My wishlist</a>';
  mainNav.querySelector("ul").appendChild(wishItem);
  const phone = window.matchMedia("(max-width: 600px)");
  const syncWishItem = () => (wishItem.style.display = phone.matches ? "" : "none");
  phone.addEventListener("change", syncWishItem);
  syncWishItem();

  document.getElementById("year").textContent = new Date().getFullYear();
});

/* ---------- Wishlist page: sample flowers that can be removed ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("wlGrid");
  if (!grid) return;

  let flowers = [
    { id: "red-roses", name: "Red Roses", tag: "Romance", description: "A timeless symbol of love and passion.", image: "images/wishlist-red-roses.jpeg", savedOn: "12 Dec 2026" },
    { id: "pink-tulips", name: "Pink Tulips", tag: "Affection", description: "A symbol of caring and happiness.", image: "images/wishlist-pink-tulips.jpeg", savedOn: "10 Dec 2026" },
    { id: "white-lilies", name: "White Lilies", tag: "Purity", description: "Representing purity and new beginnings.", image: "images/wishlist-white-lilies.jpeg", savedOn: "8 Dec 2026" }
  ];

  function render() {
    grid.innerHTML = flowers.map((f) => `
      <article class="wl-card" data-id="${f.id}">
        <div class="wl-card-img">
          <img src="${f.image}" alt="${f.name}" />
          <span class="wl-date">Saved on ${f.savedOn}</span>
        </div>
        <div class="wl-card-body">
          <h3>${f.name}</h3>
          <span class="wl-tag">${f.tag}</span>
          <p>${f.description}</p>
          <a href="#" class="wl-more">Learn More &rarr;</a>
        </div>
        <button type="button" class="wl-remove" aria-label="Remove ${f.name}">&times;</button>
      </article>`).join("");

    document.getElementById("wlCount").textContent = `(${flowers.length})`;
    document.getElementById("wlEmpty").hidden = flowers.length > 0;
    document.getElementById("wlClear").disabled = flowers.length === 0;
    grid.hidden = flowers.length === 0;
  }

  // Remove one flower
  grid.addEventListener("click", (e) => {
    const btn = e.target.closest(".wl-remove");
    if (!btn) return;
    const id = btn.closest(".wl-card").dataset.id;
    flowers = flowers.filter((f) => f.id !== id);
    render();
  });

  // Clear all
  document.getElementById("wlClear").addEventListener("click", () => {
    if (!confirm("Remove all flowers from your wishlist?")) return;
    flowers = [];
    render();
  });

  render();
});

/* ---------- Discover page: search, filter, sort (cards are in discover.html) ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("dcGrid");
  if (!grid) return;

  const cards = [...grid.querySelectorAll(".dc-card")];
  const filterBoxes = document.querySelectorAll(".dc-filter");
  const searchInput = document.getElementById("dcSearch");
  const resetBtn = document.getElementById("dcReset");
  const state = { search: "", colour: "", season: "", occasion: "", meaning: "", sort: "popular" };

  const nameOf = (card) => card.querySelector("h3").textContent.trim();
  const split = (str) => (str ? str.split("|") : []);

  // How each filter reads its values from a card's data- attributes
  const FILTERS = {
    colour:   { label: "Colour",   values: (c) => split(c.dataset.colours) },
    season:   { label: "Season",   values: (c) => [c.dataset.season] },
    occasion: { label: "Occasion", values: (c) => split(c.dataset.occasions) },
    meaning:  { label: "Meaning",  values: (c) => [c.dataset.category] }
  };

  // Fill each dropdown with the values found on the cards
  const SEASON_ORDER = ["Jan – Mar", "Apr – Jun", "Jul – Sep", "Oct – Dec", "All year"];
  filterBoxes.forEach((box) => {
    const key = box.dataset.filter;
    let options = [...new Set(cards.flatMap(FILTERS[key].values))];
    options = key === "season"
      ? options.sort((a, b) => SEASON_ORDER.indexOf(a) - SEASON_ORDER.indexOf(b))
      : options.sort();
    box.querySelector(".dc-menu").innerHTML = ["", ...options]
      .map((o) => `<li><button type="button" data-value="${o}">${o || "All"}</button></li>`)
      .join("");
  });

  const closeMenus = () => filterBoxes.forEach((box) => box.classList.remove("open"));
  document.addEventListener("click", closeMenus);

  filterBoxes.forEach((box) => {
    const key = box.dataset.filter;
    const chip = box.querySelector(".dc-chip");

    // Open / close this dropdown
    chip.addEventListener("click", (e) => {
      e.stopPropagation();
      const wasOpen = box.classList.contains("open");
      closeMenus();
      box.classList.toggle("open", !wasOpen);
    });

    // Pick an option
    box.querySelector(".dc-menu").addEventListener("click", (e) => {
      const opt = e.target.closest("button[data-value]");
      if (!opt) return;
      state[key] = opt.dataset.value;
      chip.textContent = state[key] || FILTERS[key].label;
      chip.classList.toggle("is-set", Boolean(state[key]));
      update();
    });
  });

  searchInput.addEventListener("input", () => {
    state.search = searchInput.value.trim().toLowerCase();
    update();
  });

  document.getElementById("dcSort").addEventListener("change", (e) => {
    state.sort = e.target.value;
    update();
  });

  resetBtn.addEventListener("click", () => {
    Object.assign(state, { search: "", colour: "", season: "", occasion: "", meaning: "" });
    searchInput.value = "";
    filterBoxes.forEach((box) => {
      const chip = box.querySelector(".dc-chip");
      chip.textContent = FILTERS[box.dataset.filter].label;
      chip.classList.remove("is-set");
    });
    update();
  });

  // Sort the cards, then hide the ones that don't match
  function update() {
    [...cards]
      .sort((a, b) => {
        if (state.sort === "az") return nameOf(a).localeCompare(nameOf(b));
        if (state.sort === "za") return nameOf(b).localeCompare(nameOf(a));
        return b.dataset.popularity - a.dataset.popularity;
      })
      .forEach((card) => grid.appendChild(card));

    let shown = 0;
    cards.forEach((card) => {
      const match =
        nameOf(card).toLowerCase().includes(state.search) &&
        Object.keys(FILTERS).every((key) => !state[key] || FILTERS[key].values(card).includes(state[key]));
      card.hidden = !match;
      if (match) shown++;
    });

    document.getElementById("dcCount").textContent = `Showing ${shown} flower${shown === 1 ? "" : "s"}`;
    document.getElementById("dcEmpty").hidden = shown > 0;
    grid.hidden = shown === 0;
    resetBtn.hidden = !(state.search || Object.keys(FILTERS).some((k) => state[k]));
  }

  // Heart: fills / empties on click (nothing is saved)
  grid.addEventListener("click", (e) => {
    const heart = e.target.closest(".dc-heart");
    if (!heart) return;
    heart.setAttribute("aria-pressed", String(heart.getAttribute("aria-pressed") !== "true"));
  });

  update();
});

/* ---------- Planning & Care page: search hides topics that don't match ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("pcSearch");
  if (!form) return;

  const input = document.getElementById("pcSearchInput");
  const items = document.querySelectorAll("[data-search]");

  const search = () => {
    const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    items.forEach((item) => {
      const text = (item.dataset.search + " " + item.textContent).toLowerCase();
      const match = words.every((w) => text.includes(w));
      item.hidden = !match;
      if (match) shown++;
    });
    document.getElementById("pcEmpty").hidden = shown > 0;
  };

  input.addEventListener("input", search);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    search();
    document.querySelector(".pc-section").scrollIntoView();
  });
});

/* ---------- Seasonal page: month buttons show that season's flowers ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const tabs = document.querySelectorAll(".sf-tab");
  const cards = document.querySelectorAll(".sf-card");

  tabs.forEach((tab) =>
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.toggle("active", t === tab));
      cards.forEach((card) => (card.hidden = card.dataset.season !== tab.dataset.season));
    })
  );
});
