const WISH_KEY = "petaliaWishlist";

function getWishlist() {
  try {
    return JSON.parse(localStorage.getItem(WISH_KEY)) || [];
  } catch {
    return [];
  }
}

function saveWishlist(list) {
  try {
    localStorage.setItem(WISH_KEY, JSON.stringify(list));
  } catch {}
  updateWishCount();
}

function isSaved(id) {
  return getWishlist().some((item) => item.id === id);
}

function toggleWish(id) {
  let list = getWishlist();
  if (isSaved(id)) {
    list = list.filter((item) => item.id !== id);
  } else {
    list.push({ id: id, date: new Date().toISOString() });
  }
  saveWishlist(list);
  return isSaved(id);
}

function updateWishCount() {
  const count = getWishlist().length;
  document.querySelectorAll('a[href="wishlist.html"]').forEach((link) => {
    if (!link.dataset.label) link.dataset.label = link.textContent.trim();
    link.textContent = count > 0 ? `${link.dataset.label} (${count})` : link.dataset.label;
  });
}


document.addEventListener("DOMContentLoaded", () => {
  const mainNav = document.getElementById("mainNav");
  const menuToggle = document.getElementById("menuToggle");

  menuToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.classList.toggle("open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
  });

  const wishItem = document.createElement("li");
  wishItem.innerHTML = '<a href="wishlist.html">My wishlist</a>';
  mainNav.querySelector("ul").appendChild(wishItem);
  const phone = window.matchMedia("(max-width: 600px)");
  const syncWishItem = () => (wishItem.style.display = phone.matches ? "" : "none");
  phone.addEventListener("change", syncWishItem);
  syncWishItem();
  updateWishCount();

  document.getElementById("year").textContent = new Date().getFullYear();
});

document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("wlGrid");
  if (!grid) return;

  const formatDate = (iso) =>
    new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  function render() {
    const list = getWishlist().filter((item) => FLOWERS[item.id]).reverse();

    grid.innerHTML = list.map((item) => {
      const f = FLOWERS[item.id];
      return `
      <article class="wl-card" data-id="${item.id}">
        <div class="wl-card-img">
          <img src="${f.img}" alt="${f.name}" />
          <span class="wl-date">Saved on ${formatDate(item.date)}</span>
        </div>
        <div class="wl-card-body">
          <h3>${f.name}</h3>
          <span class="wl-tag">${f.tag}</span>
          <p>${f.description.split(".")[0]}.</p>
          <a href="flower.html?id=${item.id}" class="wl-more">Learn More &rarr;</a>
        </div>
        <button type="button" class="wl-remove" aria-label="Remove ${f.name} from wishlist">&times;</button>
      </article>`;
    }).join("");

    document.getElementById("wlCount").textContent = `(${list.length})`;
    document.getElementById("wlEmpty").hidden = list.length > 0;
    document.getElementById("wlClear").disabled = list.length === 0;
    grid.hidden = list.length === 0;

    const ideas = Object.keys(FLOWERS).filter((id) => !isSaved(id)).slice(0, 5);
    document.getElementById("wlIdeas").innerHTML = ideas.map((id) => `
      <a href="flower.html?id=${id}" class="fd-related-card">
        <img src="${FLOWERS[id].img}" alt="${FLOWERS[id].name}" />
        <span><strong>${FLOWERS[id].name}</strong>${FLOWERS[id].meaning}</span>
      </a>`).join("");
  }

  grid.addEventListener("click", (e) => {
    const btn = e.target.closest(".wl-remove");
    if (!btn) return;
    const id = btn.closest(".wl-card").dataset.id;
    saveWishlist(getWishlist().filter((item) => item.id !== id));
    render();
  });

  document.getElementById("wlClear").addEventListener("click", () => {
    if (!confirm("Remove all flowers from your wishlist?")) return;
    saveWishlist([]);
    render();
  });

  render();
});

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

  const FILTERS = {
    colour:   { label: "Colour",   values: (c) => split(c.dataset.colours) },
    season:   { label: "Season",   values: (c) => [c.dataset.season] },
    occasion: { label: "Occasion", values: (c) => split(c.dataset.occasions) },
    meaning:  { label: "Meaning",  values: (c) => [c.dataset.category] }
  };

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

    chip.addEventListener("click", (e) => {
      e.stopPropagation();
      const wasOpen = box.classList.contains("open");
      closeMenus();
      box.classList.toggle("open", !wasOpen);
    });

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

  grid.addEventListener("click", (e) => {
    const heart = e.target.closest(".dc-heart");
    if (!heart) return;
    const saved = toggleWish(heart.closest(".dc-card").dataset.id);
    heart.setAttribute("aria-pressed", String(saved));
  });

  cards.forEach((card) =>
    card.querySelector(".dc-heart").setAttribute("aria-pressed", String(isSaved(card.dataset.id)))
  );

  update();
});

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("pcSearch");
  if (!form) return;

  const input = document.getElementById("pcSearchInput");
  const items = document.querySelectorAll(".pc-guide, .pc-tip, .care-block");

  const search = () => {
    const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    items.forEach((item) => {
      const text = ((item.dataset.search || "") + " " + item.textContent).toLowerCase();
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

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("quizForm");
  if (!form) return;
  const result = document.getElementById("quizResult");
  const img = document.getElementById("resultImg");
  const label = document.getElementById("resultLabel");
  const name = document.getElementById("resultName");
  const meaning = document.getElementById("resultMeaning");
  const text = document.getElementById("resultText");
  const link = document.getElementById("resultLink");

  const RESULTS = {
    "Love":       ["rose", "tulip", "peony", "carnation", "dahlia"],
    "Joy":        ["sunflower", "daisy", "zinnia", "tulip", "cosmos"],
    "Gratitude":  ["hydrangea", "carnation", "chrysanthemum", "iris"],
    "Comfort":    ["lily", "chrysanthemum", "lotus", "hyacinth"],
    "Admiration": ["orchid", "peony", "magnolia", "iris", "dahlia"],
    "Peace":      ["lavender", "lotus", "cherry-blossom", "hyacinth"]
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const list = RESULTS[form.feeling.value];
    const colour = form.colour.value;
    const id = !colour ? list[0]
      : list.find((f) => FLOWERS[f].colours.includes(colour))
        || Object.keys(FLOWERS).find((f) => FLOWERS[f].colours.includes(colour));
    const f = FLOWERS[id];
    const answers = [form.who.value, form.occasion.value, form.feeling.value, colour].filter(Boolean);
    result.classList.remove("is-empty");
    label.textContent = "We recommend";
    img.src = f.img;
    img.alt = f.name;
    name.textContent = colour ? `${colour} ${f.name}` : f.name;
    meaning.textContent = f.meaning;
    text.textContent = `Based on your answers: ${answers.join(" · ")}`;
    link.href = `flower.html?id=${id}`;
    link.hidden = false;
    result.scrollIntoView({ block: "nearest" });
  });

  form.addEventListener("reset", () => {
    result.classList.add("is-empty");
    label.textContent = "Your flower match";
    img.src = "images/flower-rose.jpeg";
    img.alt = "";
    name.textContent = "";
    meaning.textContent = "";
    text.textContent = "Choose your answers to find matching flowers.";
    link.hidden = true;
  });
});

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll('.oc-card[href="#"]').forEach((card) =>
    card.addEventListener("click", (e) => {
      e.preventDefault();
      alert("Only Valentine's Day has a page for now. Please click Valentine's Day to see its flowers.");
    })
  );
});


document.addEventListener("DOMContentLoaded", () => {
  const result = document.getElementById("compareResult");
  if (!result) return;

  const boxes = document.querySelectorAll(".dc-compare input");
  const slots = document.getElementById("compareSlots");
  const hint = document.getElementById("compareHint");
  const MAX = 3;

  const chosenCards = () =>
    [...boxes].filter((b) => b.checked).map((b) => b.closest(".dc-card"));

  function updateSlots() {
    const cards = chosenCards();
    slots.innerHTML = cards.map((c) => `<span>${c.querySelector("h3").textContent}</span>`).join("");
    hint.textContent = cards.length === 0 ? "No flowers selected yet." : `${cards.length} of ${MAX} selected`;
  }

  boxes.forEach((box) =>
    box.addEventListener("change", () => {
      if (box.checked && chosenCards().length > MAX) {
        box.checked = false;
        alert(`You can compare up to ${MAX} flowers at a time.`);
      }
      updateSlots();
    })
  );

  document.getElementById("compareBtn").addEventListener("click", () => {
    const cards = chosenCards();
    if (cards.length < 2) {
      hint.textContent = "Tick at least two flowers to compare.";
      return;
    }
    const cell = (fn) => cards.map((c) => `<td>${fn(c)}</td>`).join("");
    const list = (str) => str.split("|").join(", ");
    result.innerHTML = `
      <div class="care-table-wrap">
        <table class="care-table compare-table">
          <thead><tr><th scope="col">Flower</th>${cards.map((c) => `<th scope="col">${c.querySelector("h3").textContent}</th>`).join("")}</tr></thead>
          <tbody>
            <tr><th scope="row">Photo</th>${cell((c) => c.querySelector("img").outerHTML)}</tr>
            <tr><th scope="row">Meaning</th>${cell((c) => c.querySelector(".dc-meaning").textContent)}</tr>
            <tr><th scope="row">Category</th>${cell((c) => c.dataset.category)}</tr>
            <tr><th scope="row">Season</th>${cell((c) => c.dataset.season)}</tr>
            <tr><th scope="row">Colours</th>${cell((c) => list(c.dataset.colours))}</tr>
            <tr><th scope="row">Occasions</th>${cell((c) => list(c.dataset.occasions))}</tr>
          </tbody>
        </table>
      </div>`;
  });

  document.getElementById("compareClear").addEventListener("click", () => {
    boxes.forEach((b) => (b.checked = false));
    result.innerHTML = "";
    updateSlots();
  });
});

const FLOWERS = {
  rose: {
    name: "Rose", img: "images/flower-rose.jpeg", tag: "Romance", meaning: "Love & admiration",
    description: "A timeless symbol of love and passion. Red roses say \"I love you\", pink roses show admiration and white roses stand for new beginnings.",
    colours: ["Red","Pink","White","Yellow"], hex: ["#C9343A","#EE9BB2","#F4EFE6","#F2C94C"],
    seasons: ["Jan – Mar","Apr – Jun","Jul – Sep","Oct – Dec"],
    occasions: ["Valentine's Day","Anniversary","Wedding","Graduation","Birthday"],
    water: "Change vase water every 2 days", sunlight: "Full sun (6+ hours)", vaseLife: "7–10 days", level: "Medium"
  },
  tulip: {
    name: "Tulip", img: "images/flower-tulip.jpeg", tag: "Affection", meaning: "Care & affection",
    description: "A symbol of caring and happiness. Tulips keep growing in the vase and gently bend towards the light.",
    colours: ["Pink","Red","Yellow","Purple","White"], hex: ["#F29AB4","#C9343A","#F2C94C","#8E72C6","#FFFFFF"],
    seasons: ["Jan – Mar"],
    occasions: ["Mother's Day","Thank You","Birthday"],
    water: "Shallow, cold water, top up daily", sunlight: "Full to partial sun", vaseLife: "5–7 days", level: "Easy"
  },
  sunflower: {
    name: "Sunflower", img: "images/flower-sunflower.jpeg", tag: "Happiness", meaning: "Joy & positivity",
    description: "Bright and cheerful, sunflowers turn to follow the sun and are loved for bringing warmth and good energy.",
    colours: ["Yellow"], hex: ["#F5B921"],
    seasons: ["Apr – Jun","Jul – Sep"],
    occasions: ["Get Well Soon","Birthday","Graduation","Thank You"],
    water: "Deep vase, change water every 2 days", sunlight: "Full sun (6–8 hours)", vaseLife: "6–12 days", level: "Easy"
  },
  peony: {
    name: "Peony", img: "images/flower-peony.jpeg", tag: "Prosperity", meaning: "Good fortune",
    description: "Lush and romantic, peonies are a symbol of good fortune, honour and a happy marriage.",
    colours: ["Pink","White","Red"], hex: ["#EE9BB2","#FBF3F3","#C9343A"],
    seasons: ["Apr – Jun"],
    occasions: ["Wedding","Anniversary","Mother's Day"],
    water: "Cool water, trim stems every 2 days", sunlight: "Full sun", vaseLife: "5–7 days", level: "Medium"
  },
  lily: {
    name: "Lily", img: "images/flower-lily.jpeg", tag: "Purity", meaning: "Renewal & hope",
    description: "Representing purity and new beginnings. Lilies are elegant, fragrant and last a long time in a vase.",
    colours: ["White","Pink","Yellow"], hex: ["#FFFFFF","#F2B6C6","#F2C94C"],
    seasons: ["Jul – Sep"],
    occasions: ["Wedding","Get Well Soon","Mother's Day"],
    water: "Change water every 2–3 days", sunlight: "Full to partial sun", vaseLife: "10–14 days", level: "Easy"
  },
  daisy: {
    name: "Daisy", img: "images/flower-daisy.jpeg", tag: "Innocence", meaning: "Innocence & joy",
    description: "Simple and sweet, daisies stand for innocence, loyal love and a fresh start.",
    colours: ["White","Yellow"], hex: ["#FFFFFF","#EDB72F"],
    seasons: ["Jan – Mar"],
    occasions: ["Thank You","Get Well Soon","Birthday"],
    water: "Fresh water every 2 days", sunlight: "Full sun", vaseLife: "7–10 days", level: "Easy"
  },
  hydrangea: {
    name: "Hydrangea", img: "images/flower-hydrangea.jpeg", tag: "Gratitude", meaning: "Gratitude",
    description: "Big, full blooms that say \"thank you for understanding\". The colour can change with the soil.",
    colours: ["Blue","Purple","Pink","White"], hex: ["#7D8FD8","#9C86D6","#EE9BB2","#FFFFFF"],
    seasons: ["Jul – Sep"],
    occasions: ["Thank You","Wedding","Anniversary"],
    water: "Very thirsty: keep vase full", sunlight: "Morning sun, afternoon shade", vaseLife: "5–9 days", level: "Medium"
  },
  orchid: {
    name: "Orchid", img: "images/flower-orchid.jpeg", tag: "Elegance", meaning: "Beauty & strength",
    description: "Exotic and graceful, orchids represent beauty, luxury and strength. Potted orchids can bloom for months.",
    colours: ["Purple","White","Pink"], hex: ["#B565C9","#FFFFFF","#EE9BB2"],
    seasons: ["Oct – Dec"],
    occasions: ["Anniversary","Thank You","Get Well Soon"],
    water: "Water once a week (potted)", sunlight: "Bright, indirect light", vaseLife: "14–21 days", level: "Hard"
  },
  lavender: {
    name: "Lavender", img: "images/flower-lavender.jpeg", tag: "Serenity", meaning: "Calm & devotion",
    description: "Known for its relaxing scent, lavender stands for calmness, grace and devotion.",
    colours: ["Purple"], hex: ["#8E72C6"],
    seasons: ["Apr – Jun"],
    occasions: ["Get Well Soon","Thank You"],
    water: "Little water, let soil dry out", sunlight: "Full sun", vaseLife: "7–14 days (dries well)", level: "Easy"
  },
  carnation: {
    name: "Carnation", img: "images/flower-carnation.jpeg", tag: "Gratitude", meaning: "Affection",
    description: "Ruffled and long-lasting, pink carnations are the classic flower for showing a mother's love.",
    colours: ["Pink","Red","White"], hex: ["#EC7D96","#C9343A","#FFFFFF"],
    seasons: ["Oct – Dec"],
    occasions: ["Mother's Day","Birthday","Graduation"],
    water: "Change water every 2–3 days", sunlight: "Full sun", vaseLife: "14–21 days", level: "Easy"
  },
  chrysanthemum: {
    name: "Chrysanthemum", img: "images/flower-chrysanthemum.jpeg", tag: "Friendship", meaning: "Friendship",
    description: "A cheerful autumn flower that stands for friendship, loyalty and long life.",
    colours: ["Yellow","White","Purple"], hex: ["#F2B230","#FFFFFF","#B565C9"],
    seasons: ["Oct – Dec"],
    occasions: ["Birthday","Thank You","Get Well Soon"],
    water: "Keep soil moist, not soggy", sunlight: "Full sun", vaseLife: "14–21 days", level: "Easy"
  },
  iris: {
    name: "Iris", img: "images/flower-iris.jpeg", tag: "Wisdom", meaning: "Wisdom & hope",
    description: "Named after the Greek goddess of the rainbow, the iris carries messages of wisdom, faith and hope.",
    colours: ["Purple","Blue","White"], hex: ["#6D5BC4","#7D8FD8","#FFFFFF"],
    seasons: ["Apr – Jun"],
    occasions: ["Graduation","Get Well Soon"],
    water: "Fresh water every 2 days", sunlight: "Full sun", vaseLife: "5–7 days", level: "Medium"
  },
  daffodil: {
    name: "Daffodil", img: "images/flower-daffodil.jpeg", tag: "Renewal", meaning: "New beginnings",
    description: "One of the first flowers of spring, the daffodil celebrates rebirth and new beginnings.",
    colours: ["Yellow","White"], hex: ["#F7E27A","#FFFFFF"],
    seasons: ["Jan – Mar"],
    occasions: ["Get Well Soon","Birthday"],
    water: "Keep in their own vase for 12 hours first", sunlight: "Full to partial sun", vaseLife: "5–6 days", level: "Easy"
  },
  magnolia: {
    name: "Magnolia", img: "images/flower-magnolia.jpeg", tag: "Dignity", meaning: "Dignity & grace",
    description: "Ancient and elegant, magnolia blossoms represent dignity, nobility and a love of nature.",
    colours: ["White","Pink"], hex: ["#FBF3F3","#D98CA6"],
    seasons: ["Jan – Mar"],
    occasions: ["Wedding","Mother's Day"],
    water: "Split woody stems, change water daily", sunlight: "Full sun to partial shade", vaseLife: "3–5 days", level: "Hard"
  },
  cosmos: {
    name: "Cosmos", img: "images/flower-cosmos.jpeg", tag: "Harmony", meaning: "Harmony & peace",
    description: "Light and airy, cosmos flowers express order, harmony and peace.",
    colours: ["Pink","White","Purple"], hex: ["#E07FAE","#FFFFFF","#B565C9"],
    seasons: ["Jul – Sep"],
    occasions: ["Birthday","Thank You"],
    water: "Water when topsoil is dry", sunlight: "Full sun", vaseLife: "7–10 days", level: "Easy"
  },
  "cherry-blossom": {
    name: "Cherry Blossom", img: "images/flower-cherry-blossom.jpeg", tag: "Renewal", meaning: "Renewal & hope",
    description: "Celebrated in spring across Japan, cherry blossoms remind us that life is beautiful and short.",
    colours: ["Pink","White"], hex: ["#F4B6C6","#FFFFFF"],
    seasons: ["Jan – Mar"],
    occasions: ["Graduation","Wedding"],
    water: "Cut branches at an angle, change water daily", sunlight: "Full sun", vaseLife: "5–7 days", level: "Medium"
  },
  hyacinth: {
    name: "Hyacinth", img: "images/flower-hyacinth.jpeg", tag: "Sincerity", meaning: "Sincerity & peace",
    description: "Sweet-smelling spikes of tiny star-shaped florets. Purple hyacinths are given to say sorry.",
    colours: ["Purple","Blue","Pink"], hex: ["#7C6BCB","#7D8FD8","#EE9BB2"],
    seasons: ["Jan – Mar"],
    occasions: ["Get Well Soon","Thank You"],
    water: "Shallow water, keep bulb dry", sunlight: "Bright, indirect light", vaseLife: "7–10 days", level: "Easy"
  },
  lotus: {
    name: "Lotus", img: "images/flower-lotus.jpg", tag: "Purity", meaning: "Purity & rebirth",
    description: "Rising clean and bright from muddy water, the lotus is a symbol of purity, rebirth and new beginnings.",
    colours: ["Pink","White"], hex: ["#F2A7BE","#FBF7F2"],
    seasons: ["Jul – Sep"],
    occasions: ["Get Well Soon","Thank You"],
    water: "Keep stems in fresh water and change it daily", sunlight: "Full sun (6+ hours)", vaseLife: "3–5 days", level: "Hard"
  },
  zinnia: {
    name: "Zinnia", img: "images/flower-zinnia.jpg", tag: "Friendship", meaning: "Lasting friendship",
    description: "Bright and long-lasting, zinnias stand for friendship, endurance and thinking of friends who are far away.",
    colours: ["Pink","Orange","Red","Yellow"], hex: ["#EE7FA0","#F28C38","#D7443E","#F2C94C"],
    seasons: ["Jul – Sep"],
    occasions: ["Birthday","Thank You","Get Well Soon"],
    water: "Change vase water every 2 days", sunlight: "Full sun", vaseLife: "7–10 days", level: "Easy"
  },
  dahlia: {
    name: "Dahlia", img: "images/flower-dahlia.jpg", tag: "Elegance", meaning: "Elegance & dignity",
    description: "With layered petals and bold shapes, dahlias stand for elegance, inner strength and dignity.",
    colours: ["Pink","Red","Orange","White"], hex: ["#EE9BB2","#C9343A","#F28C38","#F4EFE6"],
    seasons: ["Oct – Dec"],
    occasions: ["Anniversary","Wedding","Birthday"],
    water: "Change water daily and trim stems often", sunlight: "Full sun (6–8 hours)", vaseLife: "4–6 days", level: "Medium"
  },
  poinsettia: {
    name: "Poinsettia", img: "images/flower-poinsettia.jpg", tag: "Celebration", meaning: "Celebration & cheer",
    description: "The bright red leaves of the poinsettia bring cheer and celebration to the festive season.",
    colours: ["Red","White","Pink"], hex: ["#C4262E","#F4EFE6","#EE9BB2"],
    seasons: ["Oct – Dec"],
    occasions: ["Thank You","Birthday"],
    water: "Water when the top of the soil feels dry", sunlight: "Bright, indirect light", vaseLife: "Several weeks (potted)", level: "Medium"
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const top = document.getElementById("flowerTop");
  if (!top) return;

  const id = new URLSearchParams(window.location.search).get("id");
  const f = FLOWERS[id];

  if (!f) {
    top.outerHTML = `
      <div class="fd-empty">
        <h1>Flower not found</h1>
        <p>We could not find that flower. Please choose one from our collection.</p>
        <a href="discover.html" class="btn btn-primary">Browse flowers</a>
      </div>`;
    document.getElementById("flowerTabs").hidden = true;
    return;
  }

  document.title = `${f.name} | Petalia`;
  document.getElementById("crumbName").textContent = f.name;

  top.innerHTML = `
    <img src="${f.img}" alt="${f.name} flowers" class="fd-img" />
    <div class="fd-info">
      <div class="fd-title-row">
        <h1 class="script-title">${f.name}</h1>
        <button type="button" class="fd-heart" id="flowerHeart" aria-pressed="false" aria-label="Save ${f.name} to wishlist">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.5 7.8 3.7 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.3 0 5.5 3.3 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4z"/></svg>
        </button>
      </div>
      <span class="fd-tag">${f.tag}</span>
      <p class="fd-row"><strong>Blooming season:</strong> ${f.seasons.join(", ")}</p>
      <p class="fd-row"><strong>Meaning:</strong> ${f.meaning}</p>
      <p class="fd-row fd-colour-row"><strong>Available colours:</strong>
        <span class="fd-colours">${f.hex.map((h, i) => `<span style="background:${h}" title="${f.colours[i]}"></span>`).join("")}</span>
      </p>
      <p class="fd-desc">${f.description}</p>
      <div class="fd-buttons">
        <button type="button" class="btn fd-wish" id="flowerWish">Add to wishlist &#9825;</button>
        <a href="quiz.html" class="btn btn-outline">Find similar flowers</a>
      </div>
    </div>`;

  document.getElementById("panelAbout").innerHTML = `
    <h2>About ${f.name}</h2>
    <p>${f.description}</p>
    <p>In the language of flowers, the ${f.name.toLowerCase()} stands for <strong>${f.meaning.toLowerCase()}</strong>.
       It is a lovely choice for ${f.occasions.join(", ")}.</p>`;

  document.getElementById("panelCare").innerHTML = `
    <h2>Care tips</h2>
    <div class="fd-care-grid">
      <div><strong>Watering</strong>${f.water}</div>
      <div><strong>Sunlight</strong>${f.sunlight}</div>
      <div><strong>Vase life</strong>${f.vaseLife}</div>
      <div><strong>Care level</strong><span class="level level-${f.level.toLowerCase()}">${f.level}</span></div>
    </div>
    <p class="fd-more">Need more help? Read our <a href="planning.html">Planning &amp; Care guide</a>.</p>`;

  const related = Object.keys(FLOWERS)
    .filter((key) => key !== id)
    .filter((key) => {
      const o = FLOWERS[key];
      return o.occasions.some((x) => f.occasions.includes(x)) || o.seasons.some((x) => f.seasons.includes(x));
    })
    .slice(0, 5);
  document.getElementById("panelRelated").innerHTML = `
    <h2>Related flowers</h2>
    <div class="fd-related-grid">
      ${related.map((key) => `
        <a href="flower.html?id=${key}" class="fd-related-card">
          <img src="${FLOWERS[key].img}" alt="${FLOWERS[key].name}" />
          <span><strong>${FLOWERS[key].name}</strong>${FLOWERS[key].meaning}</span>
        </a>`).join("")}
    </div>`;

  const heart = document.getElementById("flowerHeart");
  const wishBtn = document.getElementById("flowerWish");
  const showWish = (saved) => {
    heart.setAttribute("aria-pressed", String(saved));
    wishBtn.innerHTML = saved ? "Saved to wishlist &#9829;" : "Add to wishlist &#9825;";
  };
  showWish(isSaved(id));
  heart.addEventListener("click", () => showWish(toggleWish(id)));
  wishBtn.addEventListener("click", () => showWish(toggleWish(id)));

  const tabs = document.querySelectorAll(".fd-tab");
  const panels = document.querySelectorAll(".fd-panel");
  tabs.forEach((tab) =>
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.toggle("active", t === tab));
      panels.forEach((p) => (p.hidden = p.dataset.panel !== tab.dataset.tab));
    })
  );
});
