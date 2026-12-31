const STORAGE_KEY = "edupulse_saved_ids";

const CATEGORY_LABELS = {
  scholarship: "Scholarship",
  summer_camp: "Summer Camp",
  educational_website: "Educational Site",
};

const state = {
  items: [],
  activeCategory: "all",
  activeCountry: "all",
  search: "",
  sortBy: "deadline",
  hideExpired: true,
  savedIds: new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]")),
};

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T23:59:59`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
}

function getDeadlineInfo(deadline) {
  const days = daysUntil(deadline);
  if (days === null) {
    return { label: "Always Open / Rolling", className: "deadline-open", expired: false, days: Infinity };
  }
  if (days < 0) {
    return { label: `Expired (${deadline})`, className: "deadline-expired", expired: true, days };
  }
  if (days <= 30) {
    return { label: `${days}d left (${deadline})`, className: "deadline-soon", expired: false, days };
  }
  return { label: `Due ${deadline}`, className: "deadline-open", expired: false, days };
}

function saveBookmarks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...state.savedIds]));
  document.getElementById("saved-count").textContent = state.savedIds.size;
}

function updateStats() {
  const activeItems = state.items.filter((item) => !getDeadlineInfo(item.deadline).expired);
  document.getElementById("stat-total").textContent = activeItems.length;
  document.getElementById("stat-scholarships").textContent = activeItems.filter((i) => i.category === "scholarship").length;
  document.getElementById("stat-camps").textContent = activeItems.filter((i) => i.category === "summer_camp").length;
  document.getElementById("stat-websites").textContent = activeItems.filter((i) => i.category === "educational_website").length;
  document.getElementById("stat-closing-soon").textContent = activeItems.filter((i) => {
    const d = daysUntil(i.deadline);
    return d !== null && d >= 0 && d <= 30;
  }).length;
  document.getElementById("saved-count").textContent = state.savedIds.size;
}

function getFilteredItems() {
  const query = state.search.trim().toLowerCase();

  const filtered = state.items.filter((item) => {
    const deadlineInfo = getDeadlineInfo(item.deadline);
    if (state.hideExpired && deadlineInfo.expired) return false;

    if (state.activeCategory === "saved") {
      if (!state.savedIds.has(item.id)) return false;
    } else if (state.activeCategory !== "all" && item.category !== state.activeCategory) {
      return false;
    }

    if (state.activeCountry !== "all") {
      const countryText = `${item.country || ""} ${item.location || ""}`.toLowerCase();
      if (!countryText.includes(state.activeCountry.toLowerCase())) return false;
    }

    if (!query) return true;
    const haystack = [
      item.title,
      item.organization,
      item.summary,
      item.country,
      item.location,
      ...(item.tags || []),
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(query);
  });

  filtered.sort((a, b) => {
    if (state.sortBy === "title") return a.title.localeCompare(b.title);
    if (state.sortBy === "category") return a.category.localeCompare(b.category);
    return getDeadlineInfo(a.deadline).days - getDeadlineInfo(b.deadline).days;
  });

  return filtered;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderCards() {
  const grid = document.getElementById("cards-grid");
  const emptyState = document.getElementById("empty-state");
  const items = getFilteredItems();

  if (items.length === 0) {
    grid.innerHTML = "";
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");
  grid.innerHTML = items
    .map((item) => {
      const deadlineInfo = getDeadlineInfo(item.deadline);
      const isSaved = state.savedIds.has(item.id);
      const tagsHtml = (item.tags || [])
        .map((tag) => `<span class="tag">#${escapeHtml(tag)}</span>`)
        .join("");

      return `
        <article class="card">
          <div class="card-header">
            <span class="badge badge-${escapeHtml(item.category)}">
              ${escapeHtml(CATEGORY_LABELS[item.category] || item.category)}
            </span>
            <button class="save-btn ${isSaved ? "saved" : ""}" data-save-id="${escapeHtml(item.id)}">
              ${isSaved ? "★ Saved" : "☆ Save"}
            </button>
          </div>

          <div>
            <h2 class="card-title">${escapeHtml(item.title)}</h2>
            <p class="card-org">${escapeHtml(item.organization)}</p>
          </div>

          <p class="card-summary">${escapeHtml(item.summary)}</p>

          <div class="meta-list">
            <div>Level: <strong>${escapeHtml(item.grade_level || "All")}</strong></div>
            <div>Award/Cost: <strong>${escapeHtml(item.award_or_cost || "Varies")}</strong></div>
            <div>Location: <strong>${escapeHtml(item.location || "Online")}</strong></div>
            <div>Source: <strong>${escapeHtml(item.source || "Curated")}</strong></div>
          </div>

          <div class="tags">${tagsHtml}</div>

          <div class="card-footer">
            <span class="deadline-pill ${deadlineInfo.className}">${escapeHtml(deadlineInfo.label)}</span>
            <a class="visit-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
              Visit →
            </a>
          </div>
        </article>
      `;
    })
    .join("");
}

function bindEvents() {
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.activeCategory = btn.dataset.category;
      renderCards();
    });
  });

  document.getElementById("search-input").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderCards();
  });

  document.getElementById("country-select").addEventListener("change", (e) => {
    state.activeCountry = e.target.value;
    renderCards();
  });

  document.getElementById("sort-select").addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    renderCards();
  });

  document.getElementById("hide-expired").addEventListener("change", (e) => {
    state.hideExpired = e.target.checked;
    renderCards();
  });

  document.getElementById("cards-grid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-save-id]");
    if (!btn) return;
    const id = btn.dataset.saveId;
    if (state.savedIds.has(id)) {
      state.savedIds.delete(id);
    } else {
      state.savedIds.add(id);
    }
    saveBookmarks();
    renderCards();
  });
}

async function init() {
  bindEvents();
  try {
    const res = await fetch("data/opportunities.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.items = data.items || [];
    const updated = data.last_updated ? new Date(data.last_updated).toLocaleDateString() : "Unknown";
    document.getElementById("last-updated-text").textContent = updated;
    updateStats();
    renderCards();
  } catch (err) {
    document.getElementById("empty-state").textContent =
      "Could not load data/opportunities.json. If opening locally, run a local server (e.g. python3 -m http.server).";
    document.getElementById("empty-state").classList.remove("hidden");
    console.error(err);
  }
}

init();
