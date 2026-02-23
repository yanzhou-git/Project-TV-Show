let allShows = [];
let allEpisodes = [];
const cache = {};

// ─── Cache-aware fetch ─────
async function fetchWithCache(url) {
  if (cache[url]) return cache[url];
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
  const data = await response.json();
  cache[url] = data;
  return data;
}

// ─── Setup ─────
async function setup() {
  try {
    showLoading("shows");
    allShows = await fetchWithCache("https://api.tvmaze.com/shows");
    renderShows(allShows);
    setupShowSearch();
    setupShowJumpSelector();
    populateShowJumpSelector(allShows);
    setupSearch();
    setupEpisodeSelector();
    document
      .getElementById("back-button")
      .addEventListener("click", switchToShowView);
  } catch (error) {
    showError(error.message);
  }
}

// ----- render show cards ----
function renderShows(showsToDisplay) {
  const container = document.getElementById("shows-root");
  container.innerHTML = "";

  document.getElementById("show-count").textContent =
    `found ${showsToDisplay.length} shows`;

  showsToDisplay.forEach((show) => {
    const { id, name, image, summary, genres, status, rating, runtime } = show;

    const card = document.createElement("div");
    card.className = "show-card";
    card.id = `show-${id}`;

    const cleanSummary = summary
      ? summary.replace(/<p>/g, "").replace(/<\/p>/g, "\n\n").trim()
      : "No summary available.";

    card.innerHTML = `
      <h2 class="show-name">${name}</h2>
      <div class="show-body">
        <img src="${image?.medium ?? "https://via.placeholder.com/100x140?text=No+Image"}" alt="${name}" />
        <p class="show-summary">${cleanSummary}</p>
        <div class="show-meta">
         <p><strong>Rated:</strong> ${rating?.average ?? "N/A"}</p>
         <p><strong>Genres:</strong> ${genres && genres.length ? genres.join(" | ") : "N/A"}</p>
         <p><strong>Status:</strong> ${status}</p>
         <p><strong>Runtime:</strong> ${runtime ?? "N/A"}</p>
        </div>
      </div>
    `;

    card.querySelector(".show-name").addEventListener("click", async () => {
      await loadEpisodesForShow(id);
      switchToEpisodesView();
    });

    container.appendChild(card);
  });
}

// ─── setup show search ─────
function setupShowSearch() {
  document
    .getElementById("show-search-input")
    .addEventListener("input", function () {
      const term = this.value.toLowerCase();
      console.log("searching for:", term);
      console.log("allShows length:", allShows.length);

      const filtered = allShows.filter(({ name, summary, genres }) => {
        const cleanSummary = summary
          ? summary.replace(/<[^>]+>/g, "").toLowerCase()
          : "";
        return (
          name.toLowerCase().includes(term) ||
          cleanSummary.includes(term) ||
          (genres && genres.some((g) => g.toLowerCase().includes(term)))
        );
      });
      renderShows(filtered);
      populateShowJumpSelector(filtered);
    });
}

// ─── Jump selector ─────
function setupShowJumpSelector() {
  document
    .getElementById("show-jump-selector")
    .addEventListener("change", function () {
      if (!this.value) return;
      const card = document.getElementById(`show-${this.value}`);
      if (card) {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
        card.classList.add("highlighted");
        setTimeout(() => card.classList.remove("highlighted"), 2000);
      }
      this.value = "";
    });
}

function populateShowJumpSelector(shows) {
  const selector = document.getElementById("show-jump-selector");
  selector.innerHTML = '<option value="">Jump to show...</option>';

  const sorted = [...shows].sort((a, b) =>
    a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
  );

  sorted.forEach(({ id, name }) => {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = name;
    selector.appendChild(option);
  });
}

// ----- view switching ----
function switchToEpisodesView() {
  document.getElementById("shows-view").style.display = "none";
  document.getElementById("episodes-view").style.display = "block";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function switchToShowView() {
  document.getElementById("episodes-view").style.display = "none";
  document.getElementById("shows-view").style.display = "block";

  document.getElementById("search-input").value = "";
  document.getElementById("episode-selector").value = "";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ----- render episode cards ----
function render(episodesToShow) {
  const rootElem = document.getElementById("root");
  rootElem.innerHTML = "";

  const countElem = document.getElementById("episode-count");
  const totalEpisodes = allEpisodes.length;
  countElem.textContent = `Displaying ${episodesToShow.length}/${totalEpisodes} episodes`;
  episodesToShow.forEach(({ name, season, number, image, summary }) => {
    const seasonEpisode = `S${String(season).padStart(2, "0")}E${String(number).padStart(2, "0")}`;
    const card = document.createElement("div");
    card.className = "film-card";
    card.id = `episode-${season}-${number}`;
    card.innerHTML = `
    <h3>${name} - ${seasonEpisode}</h3>
    <img src="${image?.medium ?? "https://via.placeholder.com/210x295?text=No+Image"}" alt="${name}" />
    <p> ${summary ?? "No summary available."} </p>
    `;

    rootElem.appendChild(card);
  });
}

// ----- Fetch and render episodes for a given show -----

async function loadEpisodesForShow(showId) {
  try {
    showLoading("episodes");
    allEpisodes = await fetchWithCache(
      `https://api.tvmaze.com/shows/${showId}/episodes`,
    );
    render(allEpisodes);
    populateEpisodeSelector();

    document.getElementById("search-input").value = "";
  } catch (error) {
    showError(error.message);
  }
}

// ----- Loading -----
function showLoading(view = "shows") {
  if (view === "shows") {
    document.getElementById("shows-root").innerHTML =
      `<div class="loading">Loading shows...</div>`;
  } else {
    document.getElementById("root").innerHTML =
      `<div class="loading">Loading episodes...</div>`;
  }
}

// ----- Error Handler ----
function showError(message) {
  const rootElem = document.getElementById("root");
  rootElem.innerHTML = `<div class="error">
      <h2>⚠️ Error Loading Episodes</h2>
      <p>${message}</p>
      <p>Please refresh the page to try again.</p>
    </div>`;

  const countElem = document.getElementById("episode-count");
  countElem.textContent = "Error loading episodes";
}

// ----- filter ----
function filterEpisodes(searchTerm) {
  if (searchTerm === "") {
    return allEpisodes;
  }

  const lowerSearchTerm = searchTerm.toLowerCase();

  const filtered = allEpisodes.filter(({ name, summary }) => {
    const nameMatch = name.toLowerCase().includes(lowerSearchTerm);
    const summaryMatch = summary
      ? summary.toLowerCase().includes(lowerSearchTerm)
      : false;
    return nameMatch || summaryMatch;
  });
  return filtered;
}

function populateEpisodeSelector() {
  const selector = document.getElementById("episode-selector");
  selector.innerHTML = '<option value="">Select an episode...</option>';

  allEpisodes.forEach(({ name, season, number }) => {
    const seasonEpisode = `S${String(season).padStart(2, "0")}E${String(number).padStart(2, "0")}`;
    const option = document.createElement("option");
    option.value = `${season}-${number}`;
    option.textContent = `${seasonEpisode} - ${name}`;

    selector.appendChild(option);
  });
}

function setupSearch() {
  const searchInput = document.getElementById("search-input");
  searchInput.addEventListener("input", function () {
    const searchTerm = searchInput.value;
    const filteredEpisodes = filterEpisodes(searchTerm);
    render(filteredEpisodes);
  });
}

function setupEpisodeSelector() {
  const selector = document.getElementById("episode-selector");

  selector.onchange = function () {
    const selectedValue = selector.value;
    if (selectedValue === "") {
      return;
    }
    const episodeCard = document.getElementById(`episode-${selectedValue}`);
    if (episodeCard) {
      episodeCard.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      episodeCard.classList.add("highlighted");
      setTimeout(function () {
        episodeCard.classList.remove("highlighted");
      }, 2000);
    }
    selector.value = "";
  };
}

window.onload = setup;
