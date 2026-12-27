const searchInput = document.querySelector("#search");
const wordGrid = document.querySelector("#word-grid");
const wordCount = document.querySelector("#word-count");
const emptyState = document.querySelector("#empty-state");

let words = [];

function parseWords(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("Term:"))
    .map((line) => {
      const separator = line.indexOf("=");
      if (separator === -1) {
        return { word: line, synonyms: [] };
      }

      return {
        word: line.slice(0, separator).trim(),
        synonyms: line
          .slice(separator + 1)
          .split("=")
          .map((item) => item.trim())
          .filter(Boolean),
      };
    });
}

function renderWords(items) {
  wordGrid.replaceChildren();
  emptyState.hidden = items.length > 0;
  wordCount.textContent = `${items.length} ${items.length === 1 ? "word" : "words"}`;

  items.forEach(({ word, synonyms }) => {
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
  const query = searchInput.value.trim().toLowerCase();
  const matches = words.filter(({ word, synonyms }) =>
    [word, ...synonyms].some((item) => item.toLowerCase().includes(query))
  );
  renderWords(matches);
});

loadWords();
