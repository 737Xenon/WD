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
    wishlist: "",       // e.g. "wishlist.html"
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
