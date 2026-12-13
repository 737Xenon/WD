/* =========================================================
   Petalia - shared script for all pages
   ========================================================= */

/* ---------- Page links: fill in as pages are made ---------- */
const PAGE_ROUTES = {
  home: "index.html",
  discover: "discover.html",
  wishlist: "wishlist.html",
  care: "planning.html"
  // occasions, seasonal, care, quiz, about, faq, contact... add here
};

/* ---------- Wishlist storage (used by wishlist + discover) ---------- */
const PetaliaWishlist = {
  get() {
    try { return JSON.parse(localStorage.getItem("petalia-wishlist")); }
    catch { return null; }
  },
  save(list) {
    try { localStorage.setItem("petalia-wishlist", JSON.stringify(list)); } catch {}
  },
  add(flower) {
    const list = this.get() || [];
    if (!list.some((f) => f.id === flower.id)) {
      list.unshift({ ...flower, savedOn: new Date().toISOString().slice(0, 10) });
      this.save(list);
    }
  },
  remove(id) {
    this.save((this.get() || []).filter((f) => f.id !== id));
  }
};

/* =========================================================
   Header, menu, links, footer (every page)
   ========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  const mainNav = document.getElementById("mainNav");
  const menuToggle = document.getElementById("menuToggle");

  const setMenu = (open) => {
    mainNav.classList.toggle("open", open);
    menuToggle.classList.toggle("open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
  };
  menuToggle.addEventListener("click", () => setMenu(!mainNav.classList.contains("open")));

  // "My wishlist" inside the phone menu (the header button is hidden on phones)
  const wishItem = document.createElement("li");
  wishItem.innerHTML = '<a href="#" data-page="wishlist">My wishlist</a>';
  mainNav.querySelector("ul").appendChild(wishItem);
  const phone = window.matchMedia("(max-width: 600px)");
  const syncWishItem = () => (wishItem.style.display = phone.matches ? "" : "none");
  phone.addEventListener("change", syncWishItem);
  syncWishItem();

  // Links: go to the page if it exists in PAGE_ROUTES, otherwise do nothing
  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-page]");
    if (!link) return;
    e.preventDefault();
    const route = PAGE_ROUTES[link.dataset.page];
    if (route) window.location.href = route;
    setMenu(false);
  });

  document.getElementById("year").textContent = new Date().getFullYear();
});

/* =========================================================
   Wishlist page
   ========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("wlGrid");
  if (!grid) return;

  // Sample flowers for the first visit
  let flowers = PetaliaWishlist.get() || [
    { id: "red-roses", name: "Red Roses", tag: "Romance", description: "A timeless symbol of love and passion.", image: "images/wishlist-red-roses.jpeg", savedOn: "2026-12-12" },
    { id: "pink-tulips", name: "Pink Tulips", tag: "Affection", description: "A symbol of caring and happiness.", image: "images/wishlist-pink-tulips.jpeg", savedOn: "2026-12-10" },
    { id: "white-lilies", name: "White Lilies", tag: "Purity", description: "Representing purity and new beginnings.", image: "images/wishlist-white-lilies.jpeg", savedOn: "2026-12-08" }
  ];
  PetaliaWishlist.save(flowers);

  const formatDate = (iso) =>
    new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  function render() {
    grid.innerHTML = flowers.map((f) => `
      <article class="wl-card" data-id="${f.id}">
        <div class="wl-card-img">
          <img src="${f.image}" alt="${f.name}" />
          <span class="wl-date">Saved on ${formatDate(f.savedOn)}</span>
        </div>
        <div class="wl-card-body">
          <h3>${f.name}</h3>
          <span class="wl-tag">${f.tag}</span>
          <p>${f.description}</p>
          <a href="#" class="wl-more" data-page="flower-detail">Learn More &rarr;</a>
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
    PetaliaWishlist.save(flowers);
    render();
  });

  // Clear all
  document.getElementById("wlClear").addEventListener("click", () => {
    if (!confirm("Remove all flowers from your wishlist?")) return;
    flowers = [];
    PetaliaWishlist.save(flowers);
    render();
  });

  render();
});

/* =========================================================
   Discover page - cards are in discover.html
   ========================================================= */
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

  // Hearts start filled for flowers already in the wishlist
  const savedIds = (PetaliaWishlist.get() || []).map((f) => f.id);
  cards.forEach((card) =>
    card.querySelector(".dc-heart").setAttribute("aria-pressed", String(savedIds.includes(card.dataset.id)))
  );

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

  // Heart = add to / remove from wishlist
  grid.addEventListener("click", (e) => {
    const heart = e.target.closest(".dc-heart");
    if (!heart) return;
    const card = heart.closest(".dc-card");
    const save = heart.getAttribute("aria-pressed") !== "true";

    if (save) {
      PetaliaWishlist.add({
        id: card.dataset.id,
        name: nameOf(card),
        tag: card.dataset.category,
        description: card.querySelector(".dc-meaning").textContent.trim() + ".",
        image: card.querySelector("img").getAttribute("src")
      });
    } else {
      PetaliaWishlist.remove(card.dataset.id);
    }
    heart.setAttribute("aria-pressed", String(save));
  });

  update();
});

/* =========================================================
   Planning & Care page - search hides topics that don't match
   ========================================================= */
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
