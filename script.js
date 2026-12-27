const searchInput = document.querySelector("#search");
const wordGrid = document.querySelector("#word-grid");
const wordCount = document.querySelector("#word-count");
const emptyState = document.querySelector("#empty-state");

let words = [];
let activeUnit = "all";

function parseWords(text) {
  let unit = "Unit 9";

  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("Term:"))
    .map((line) => {
      if (line === "[Unit 10]") {
        unit = "Unit 10";
        return null;
      }

      const separator = line.indexOf("=");
      if (separator === -1) {
        return { word: line, synonyms: [], unit };
      }

      return {
        word: line.slice(0, separator).trim(),
        synonyms: line
          .slice(separator + 1)
          .split("=")
          .map((item) => item.trim())
          .filter(Boolean),
        unit,
      };
    })
    .filter(Boolean);
}

function renderWords(items) {
  wordGrid.replaceChildren();
  emptyState.hidden = items.length > 0;
  wordCount.textContent = `${items.length} ${items.length === 1 ? "word" : "words"}`;

  items.forEach(({ word, synonyms, unit }) => {
    const card = document.createElement("article");
    card.className = "word-card";

    const title = document.createElement("strong");
    title.textContent = word;
    card.appendChild(title);

    const synonymText = document.createElement("div");
    synonymText.className = "synonyms";

    if (synonyms.length) {
      synonyms.forEach((synonym) => {
        const chip = document.createElement("span");
        chip.textContent = synonym;
        synonymText.appendChild(chip);
      });
    } else {
      synonymText.textContent = "No synonyms listed";
    }

    card.appendChild(synonymText);

    const unitLabel = document.createElement("span");
    unitLabel.className = "unit-label";
    unitLabel.textContent = unit;
    card.appendChild(unitLabel);
    wordGrid.appendChild(card);
  });
}

async function loadWords() {
  try {
    const response = await fetch("./synonyms");
    if (!response.ok) throw new Error("Could not load synonyms");
    words = parseWords(await response.text());
    renderWords(words);
  } catch (error) {
    wordCount.textContent = "Unable to load words";
    emptyState.hidden = false;
    emptyState.textContent = "The synonym list could not be loaded.";
  }
}

searchInput.addEventListener("input", () => {
  renderCurrentWords();
});

document.querySelectorAll(".unit-button").forEach((button) => {
  button.addEventListener("click", () => {
    activeUnit = button.dataset.unit;

    document.querySelectorAll(".unit-button").forEach((item) => {
      const isActive = item === button;
      item.classList.toggle("active", isActive);
      item.setAttribute("aria-pressed", String(isActive));
    });

    renderCurrentWords();
  });
});

function renderCurrentWords() {
  const query = searchInput.value.trim().toLowerCase();
  const matches = words.filter(({ word, synonyms, unit }) => {
    const matchesUnit = activeUnit === "all" || unit === activeUnit;
    const matchesSearch = [word, ...synonyms].some((item) =>
      item.toLowerCase().includes(query)
    );
    return matchesUnit && matchesSearch;
  });
  renderWords(matches);
}

loadWords();
