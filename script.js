const searchInput = document.querySelector("#search");
const wordGrid = document.querySelector("#word-grid");
const wordCount = document.querySelector("#word-count");
const emptyState = document.querySelector("#empty-state");
const themeToggle = document.querySelector("#theme-toggle");
const pronunciationStatus = document.querySelector("#pronunciation-status");

let words = [];
let activeUnit = "all";
let speechRequest = 0;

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
      const word = (separator === -1 ? line : line.slice(0, separator)).trim();
      const metadata = window.WORD_METADATA[word];
      if (!metadata) throw new Error(`Missing definition metadata for "${word}"`);

      return {
        index: 0,
        word,
        synonyms: separator === -1
          ? []
          : line.slice(separator + 1).split("=").map((item) => item.trim()).filter(Boolean),
        unit,
        partOfSpeech: metadata[0],
        definition: metadata[1],
      };
    })
    .filter(Boolean)
    .map((entry, index) => ({ ...entry, index: index + 1 }));
}

function createSynonyms(synonyms) {
  const container = document.createElement("div");
  container.className = "synonyms";

  if (!synonyms.length) {
    container.textContent = "No synonyms listed";
    return container;
  }

  synonyms.forEach((synonym) => {
    const chip = document.createElement("span");
    chip.textContent = synonym;
    container.appendChild(chip);
  });

  return container;
}

function renderWords(items) {
  wordGrid.replaceChildren();
  emptyState.hidden = items.length > 0;
  wordCount.textContent = `${items.length} ${items.length === 1 ? "word" : "words"}`;

  items.forEach((entry, visibleIndex) => {
    const item = document.createElement("article");
    item.className = "word-card-item";

    const card = document.createElement("div");
    card.className = "word-card";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-pressed", "false");
    card.setAttribute("aria-label", `${entry.word}. Show definition`);

    const inner = document.createElement("div");
    inner.className = "card-inner";

    const front = document.createElement("div");
    front.className = "card-face card-front";
    front.setAttribute("aria-hidden", "false");

    const frontHeader = document.createElement("div");
    frontHeader.className = "card-labels";
    frontHeader.appendChild(createLabel(entry.partOfSpeech, "pos-label"));
    frontHeader.appendChild(createLabel(entry.unit, "unit-label"));

    const frontTitle = document.createElement("div");
    frontTitle.className = "word-title";
    frontTitle.appendChild(createLabel(`${entry.index}.`, "word-index"));
    const frontWord = document.createElement("strong");
    frontWord.textContent = entry.word;
    frontTitle.appendChild(frontWord);

    front.append(frontHeader, frontTitle, createSynonyms(entry.synonyms));
    if (visibleIndex === 0) {
      const hint = document.createElement("span");
      hint.className = "flip-hint";
      hint.textContent = "↻ Tap to flip";
      front.appendChild(hint);
    }

    const back = document.createElement("div");
    back.className = "card-face card-back";
    back.setAttribute("aria-hidden", "true");

    const backHeader = document.createElement("div");
    backHeader.className = "back-heading";
    backHeader.appendChild(createLabel(`${entry.index}.`, "word-index"));
    const backWord = document.createElement("strong");
    backWord.textContent = entry.word;
    backHeader.appendChild(backWord);

    const backMeta = document.createElement("div");
    backMeta.className = "card-labels back-labels";
    backMeta.appendChild(createLabel(entry.partOfSpeech, "pos-label"));
    backMeta.appendChild(createLabel(entry.unit, "unit-label"));

    const definitionLabel = document.createElement("span");
    definitionLabel.className = "definition-label";
    definitionLabel.textContent = "Definition";
    const definition = document.createElement("p");
    definition.className = "definition";
    definition.textContent = entry.definition;

    const spellingRow = document.createElement("div");
    spellingRow.className = "spelling-row";
    spellingRow.appendChild(createLabel("Spelling", "definition-label"));
    const spelling = document.createElement("span");
    spelling.className = "spelling-value";
    spelling.textContent = entry.word;
    spellingRow.appendChild(spelling);

    const synonymsLabel = document.createElement("span");
    synonymsLabel.className = "definition-label";
    synonymsLabel.textContent = "Synonyms";

    back.append(backHeader, backMeta, spellingRow, definitionLabel, definition, synonymsLabel, createSynonyms(entry.synonyms));
    inner.append(front, back);
    card.appendChild(inner);

    const pronounceButton = document.createElement("button");
    pronounceButton.className = "pronounce-button";
    pronounceButton.type = "button";
    pronounceButton.setAttribute("aria-label", `Robot: say ${entry.word}`);
    pronounceButton.title = `Hear the word ${entry.word}`;
    pronounceButton.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 7.5V5.8A2.8 2.8 0 0 1 10.8 3h2.4A2.8 2.8 0 0 1 16 5.8v1.7"></path>
        <rect x="4" y="7.5" width="16" height="12" rx="4"></rect>
        <circle cx="9" cy="12.5" r="1"></circle>
        <circle cx="15" cy="12.5" r="1"></circle>
        <path d="M9 16h6M12 3V1"></path>
      </svg>
      <span>Say word</span>
    `;
    pronounceButton.disabled = !("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window);
    if (pronounceButton.disabled) pronounceButton.title = "Speech is not available in this browser";
    pronounceButton.addEventListener("click", () => {
      speakWord(entry.word, pronounceButton);
    });

    const toggleCard = () => {
      const isFlipped = card.getAttribute("aria-pressed") !== "true";
      card.setAttribute("aria-pressed", String(isFlipped));
      card.setAttribute("aria-label", `${entry.word}. Show ${isFlipped ? "word" : "definition"}`);
      front.setAttribute("aria-hidden", String(isFlipped));
      back.setAttribute("aria-hidden", String(!isFlipped));
      speakWord(entry.word);
    };

    card.addEventListener("click", toggleCard);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggleCard();
      }
    });

    item.append(card, pronounceButton);
    wordGrid.appendChild(item);
  });
}

async function speakWord(word, button) {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
    pronunciationStatus.lastElementChild.textContent = "Speech is not supported in this browser.";
    return;
  }

  const request = ++speechRequest;
  const synthesis = window.speechSynthesis;
  synthesis.cancel();

  pronunciationStatus.lastElementChild.textContent = `Getting a voice ready for: ${word}`;
  const voices = await getSpeechVoices(synthesis);
  if (request !== speechRequest) return;
  if (!voices.length) {
    pronunciationStatus.lastElementChild.textContent =
      "No English woman’s voice is installed on this device. Add one in text-to-speech settings.";
    button?.classList.remove("is-speaking");
    return;
  }

  const femaleVoice = findFemaleEnglishVoice(voices);
  if (!femaleVoice) {
    pronunciationStatus.lastElementChild.textContent =
      "No English woman’s voice is available. Add one in your device’s text-to-speech settings.";
    button?.classList.remove("is-speaking");
    return;
  }

  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = "en-US";
  utterance.rate = 0.9;
  utterance.pitch = 1.08;
  utterance.voice = femaleVoice;

  utterance.onstart = () => {
    if (request !== speechRequest) return;
    pronunciationStatus.lastElementChild.textContent = `Woman’s voice is saying: ${word}`;
    button?.classList.add("is-speaking");
  };
  utterance.onend = () => {
    if (request !== speechRequest) return;
    pronunciationStatus.lastElementChild.textContent = `Finished saying: ${word}`;
    button?.classList.remove("is-speaking");
  };
  utterance.onerror = (event) => {
    if (request !== speechRequest) return;
    pronunciationStatus.lastElementChild.textContent = `Could not say "${word}": ${event.error}.`;
    button?.classList.remove("is-speaking");
  };

  pronunciationStatus.lastElementChild.textContent = `Speaking: ${word}`;
  synthesis.speak(utterance);
}

function findFemaleEnglishVoice(voices) {
  const englishVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith("en"));
  const femaleNames =
    /\b(female|woman|samantha|victoria|karen|tessa|moira|fiona|serena|zira|jenny|aria|ava|allison|joanna|kendra|kimberly|salli|ivy|luna|nicky)\b|google.*english/i;
  return englishVoices.find((voice) => voice.gender?.toLowerCase() === "female")
    || englishVoices.find((voice) => femaleNames.test(voice.name))
    || null;
}

function getSpeechVoices(synthesis) {
  const voices = synthesis.getVoices();
  if (voices.length) return Promise.resolve(voices);

  return new Promise((resolve) => {
    const finish = (availableVoices) => {
      synthesis.removeEventListener("voiceschanged", handleVoicesChanged);
      clearTimeout(timeout);
      resolve(availableVoices);
    };
    const handleVoicesChanged = () => {
      const availableVoices = synthesis.getVoices();
      if (availableVoices.length) finish(availableVoices);
    };
    const timeout = setTimeout(() => finish(synthesis.getVoices()), 1500);

    synthesis.addEventListener("voiceschanged", handleVoicesChanged);
  });
}

function createLabel(text, className) {
  const label = document.createElement("span");
  label.className = className;
  label.textContent = text;
  return label;
}

function renderCurrentWords() {
  const query = searchInput.value.trim().toLowerCase();
  const matches = words.filter(({ word, synonyms, unit, definition }) => {
    const matchesUnit = activeUnit === "all" || unit === activeUnit;
    const searchableText = [word, ...synonyms, definition];
    const matchesSearch = searchableText.some((item) => item.toLowerCase().includes(query));
    return matchesUnit && matchesSearch;
  });
  renderWords(matches);
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const isDark = theme === "dark";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
  themeToggle.querySelector("span").textContent = isDark ? "Light" : "Dark";
}

searchInput.addEventListener("input", renderCurrentWords);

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

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("interchange-theme", nextTheme);
  setTheme(nextTheme);
});

setTheme(document.documentElement.dataset.theme);

async function loadWords() {
  try {
    const response = await fetch("./synonyms");
    if (!response.ok) throw new Error(`Could not load synonyms (${response.status})`);
    words = parseWords(await response.text());
    renderWords(words);
  } catch (error) {
    console.error("Could not load the vocabulary list:", error);
    wordCount.textContent = "Unable to load words";
    emptyState.hidden = false;
    emptyState.textContent = error.message;
  }
}

loadWords();
