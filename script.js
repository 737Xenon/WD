/* =========================================================
   Petalia - Home Page Script
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const header = document.getElementById("siteHeader");
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");
  const favBtn = document.getElementById("favBtn");

 
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 10);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  
  const closeMenu = () => {
    mainNav.classList.remove("open");
    menuToggle.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
  };

  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    menuToggle.classList.toggle("open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  });

  const navList = mainNav.querySelector("ul");
  const wishItem = document.createElement("li");
  wishItem.className = "mobile-only";
  wishItem.innerHTML = '<a href="#" data-page="wishlist">My wishlist</a>';
  navList.appendChild(wishItem);

  const mq = window.matchMedia("(max-width: 600px)");
  const syncWishItem = () => (wishItem.style.display = mq.matches ? "" : "none");
  mq.addEventListener("change", syncWishItem);
  syncWishItem();

  document.addEventListener("keydown", (e) => e.key === "Escape" && closeMenu());
  document.addEventListener("click", (e) => {
    if (!header.contains(e.target)) closeMenu();
  });
  window.matchMedia("(min-width: 901px)").addEventListener("change", (e) => e.matches && closeMenu());

  /* ---------- Placeholder links ----------
     Every link/button that will go to a future page has a data-page attribute.
     Once the other pages exist, fill in PAGE_ROUTES and the links will work.
  */
  const PAGE_ROUTES = {
    home: "index.html",
    discover: "",       // e.g. "discover.html"
    occasions: "",      // e.g. "occasions.html"
    seasonal: "",       // e.g. "seasonal.html"
    care: "",           // e.g. "care.html"
    wishlist: "wishlist.html",
    suggestion: "",     // e.g. "suggestion.html"
    "flower-detail": "" // e.g. "flower.html?name=sunflower"
  };

  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-page]");
    if (!link) return;

    const route = PAGE_ROUTES[link.dataset.page];
    e.preventDefault();

    if (route) {
      window.location.href = route;
    } else {
      showToast("This page is coming soon 🌷");
    }
    closeMenu();
  });

  /* ---------- Favourite (heart) button ---------- */
  favBtn.addEventListener("click", () => {
    const pressed = favBtn.getAttribute("aria-pressed") === "true";
    favBtn.setAttribute("aria-pressed", String(!pressed));
    favBtn.classList.remove("pop");
    void favBtn.offsetWidth; // restart animation
    favBtn.classList.add("pop");
  });

  /* ---------- Hero image fallback ---------- */
  const heroImg = document.querySelector(".hero-img");
  if (heroImg) {
    const fallback = () => {
      heroImg.style.display = "none";
      heroImg.parentElement.classList.add("no-img");
    };
    heroImg.addEventListener("error", fallback);
    if (heroImg.complete && heroImg.naturalWidth === 0) fallback();
  }
  /* ---------- Scroll reveal ---------- */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, i) => {
          if (entry.isIntersecting) {
            entry.target.style.transitionDelay = `${i * 70}ms`;
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("visible"));
  }
  

  /* ---------- Footer year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();

  let toastTimer;
  function showToast(message) {
    let toast = document.querySelector(".toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "toast";
      toast.setAttribute("role", "status");
      Object.assign(toast.style, {
        position: "fixed",
        left: "50%",
        bottom: "28px",
        transform: "translateX(-50%) translateY(20px)",
        background: "#2f5a45",
        color: "#fff",
        padding: "10px 22px",
        borderRadius: "999px",
        fontSize: "0.85rem",
        boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
        opacity: "0",
        transition: "opacity 0.3s, transform 0.3s",
        zIndex: "200"
      });
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    requestAnimationFrame(() => {
      toast.style.opacity = "1";
      toast.style.transform = "translateX(-50%) translateY(0)";
    });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(-50%) translateY(20px)";
    }, 2200);
  }
});


/* =========================================================
   Petalia - Wishlist page
   Saved flowers are kept in the browser (localStorage), so
   they stay after refreshing. Other pages can add to the same
   list later with PetaliaWishlist.add({...}).
   ========================================================= */

const WISHLIST_KEY = "petalia-wishlist";

// Sample data shown the first time the page is opened
const SAMPLE_FLOWERS = [
  {
    id: "red-roses",
    name: "Red Roses",
    tag: "Romance",
    description: "A timeless symbol of love and passion.",
    image: "images/wishlist-red-roses.jpeg",
    savedOn: "2026-12-12"
  },
  {
    id: "pink-tulips",
    name: "Pink Tulips",
    tag: "Affection",
    description: "A symbol of caring and happiness.",
    image: "images/wishlist-pink-tulips.jpeg",
    savedOn: "2026-12-10"
  },
  {
    id: "white-lilies",
    name: "White Lilies",
    tag: "Purity",
    description: "Representing purity and new beginnings.",
    image: "images/wishlist-white-lilies.jpeg",
    savedOn: "2026-12-08"
  }
];

/* ---------- Storage helpers (also usable from other pages) ---------- */
const PetaliaWishlist = {
  get() {
    try {
      const raw = localStorage.getItem(WISHLIST_KEY);
      return raw === null ? null : JSON.parse(raw);
    } catch {
      return null;
    }
  },
  save(list) {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(list));
    } catch {
      /* storage unavailable - list just won't persist */
    }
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
window.PetaliaWishlist = PetaliaWishlist;

/* ---------- Page logic ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("wlGrid");
  if (!grid) return; // not on the wishlist page
  const emptyBox = document.getElementById("wlEmpty");
  const countEl = document.getElementById("wlCount");
  const clearBtn = document.getElementById("wlClear");
  const clearLabel = clearBtn.querySelector("span");

  // First visit: load the sample flowers
  let flowers = PetaliaWishlist.get();
  if (flowers === null) {
    flowers = SAMPLE_FLOWERS;
    PetaliaWishlist.save(flowers);
  }

  const formatDate = (iso) =>
    new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });

  const escapeHTML = (str) =>
    String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function render() {
    grid.innerHTML = flowers
      .map(
        (f) => `
        <article class="wl-card" data-id="${escapeHTML(f.id)}">
          <div class="wl-card-img">
            <img src="${escapeHTML(f.image)}" alt="${escapeHTML(f.name)}" loading="lazy" />
            <span class="wl-date">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.5 7.8 3.7 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.3 0 5.5 3.3 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4z"/></svg>
              Saved on ${formatDate(f.savedOn)}
            </span>
          </div>
          <div class="wl-card-body">
            <h3>${escapeHTML(f.name)}</h3>
            <span class="wl-tag">${escapeHTML(f.tag)}</span>
            <p>${escapeHTML(f.description)}</p>
            <a href="#" class="wl-more" data-page="flower-detail" data-flower="${escapeHTML(f.id)}">Learn More &rarr;</a>
          </div>
          <button type="button" class="wl-remove" aria-label="Remove ${escapeHTML(f.name)} from wishlist">&times;</button>
        </article>`
      )
      .join("");

    // Soft placeholder if an image file is missing
    grid.querySelectorAll(".wl-card-img img").forEach((img) => {
      const fallback = () => {
        img.style.display = "none";
        img.parentElement.classList.add("no-img");
      };
      img.addEventListener("error", fallback);
      if (img.complete && img.naturalWidth === 0) fallback();
    });

    countEl.textContent = `(${flowers.length})`;
    emptyBox.hidden = flowers.length > 0;
    grid.hidden = flowers.length === 0;
    clearBtn.disabled = flowers.length === 0;

    // Heart in the header is filled while the wishlist has items
    const favBtn = document.getElementById("favBtn");
    if (favBtn) favBtn.setAttribute("aria-pressed", String(flowers.length > 0));
  }

  /* Remove one flower */
  grid.addEventListener("click", (e) => {
    const btn = e.target.closest(".wl-remove");
    if (!btn) return;
    const card = btn.closest(".wl-card");
    const id = card.dataset.id;

    card.classList.add("removing");
    setTimeout(() => {
      flowers = flowers.filter((f) => f.id !== id);
      PetaliaWishlist.save(flowers);
      render();
    }, 280);
  });

  /* Clear all - click twice to confirm */
  let confirmTimer;
  clearBtn.addEventListener("click", () => {
    if (!clearBtn.classList.contains("confirm")) {
      clearBtn.classList.add("confirm");
      clearLabel.textContent = "Click again to clear";
      confirmTimer = setTimeout(resetClear, 3000);
      return;
    }
    clearTimeout(confirmTimer);
    resetClear();
    flowers = [];
    PetaliaWishlist.save(flowers);
    render();
  });

  function resetClear() {
    clearBtn.classList.remove("confirm");
    clearLabel.textContent = "Clear Wishlist";
  }

  render();

  // Show any fade-in (.reveal) elements on this page.
  // script.js doesn't run the scroll-reveal, so without this they'd stay hidden.
  document.querySelectorAll(".wishlist-page .reveal").forEach((el) => el.classList.add("visible"));
});
