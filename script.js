//You can edit ALL of the code here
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
    showLoading();
    const shows = await fetchWithCache("https://api.tvmaze.com/shows");

    populateShowSelector(shows);
    setupShowSelector();
    setupSearch();
    setupEpisodeSelector();

    const showSelector = document.getElementById("show-selector");
    const firstShowId = showSelector.options[1].value;
    showSelector.value = firstShowId;

    await loadEpisodesForShow(firstShowId);
  } catch (error) {
    showError(error.message);
  }
}

// ─── Populate show dropdown ───── //
function populateShowSelector(shows) {
  const selector = document.getElementById("show-selector");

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

// ----- Wire up show selector -----
function setupShowSelector() {
  const selector = document.getElementById("show-selector");
  selector.addEventListener("change", async function () {
    const showId = selector.value;
    if (!showId) return;

    document.getElementById("search-input").value = "";
    document.getElementById("episode-selector").value = "";

    await loadEpisodesForShow(showId);
  });
}

// ----- Fetch and render episodes for a given show -----

async function loadEpisodesForShow(showId) {
  try {
    allEpisodes = await fetchWithCache(
      `https://api.tvmaze.com/shows/${showId}/episodes`,
    );
    render(allEpisodes);
    populateEpisodeSelector();
  } catch (error) {
    showError(error.message);
  }
}

// ----- Loading -----
function showLoading() {
  const rootElem = document.getElementById("root");
  rootElem.innerHTML = `<div class="loading">Loading episodes...</div>`;

  const countElem = document.getElementById("episode-count");
  countElem.textContent = `Loading...`;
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

// ----- render ----
function render(episodesToShow) {
  const rootElem = document.getElementById("root");
  rootElem.innerHTML = "";

  const countElem = document.getElementById("episode-count");
  const totalEpisodes = allEpisodes.length;
  countElem.textContent = `Displaying ${episodesToShow.length}/${totalEpisodes} episodes`;
  episodesToShow.forEach(({ name, season, number, image, summary }) => {
    const seasonEpisode = `S${String(season).padStart(2, "0")}E${String(number).padStart(2, "0")}`;
    const clone = document
      .getElementById("film-template")
      .content.cloneNode(true);

    const card = clone.querySelector(".film-card");
    card.id = `episode-${season}-${number}`;
    clone.querySelector("h3").textContent = `${name} - ${seasonEpisode}`;
    clone.querySelector("img").src =
      image?.medium ?? "https://via.placeholder.com/210x295?text=No+Image";
    clone.querySelector("img").alt = name;
    clone.querySelector("p").innerHTML = summary;

    rootElem.appendChild(clone);
  });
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

  selector.addEventListener("change", function () {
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
  });
}

window.onload = setup;
