const features = {
  shape: ["oval", "diamond", "squiggle"],
  color: ["red", "purple", "green"],
  number: [1, 2, 3],
  shading: ["solid", "striped", "open"]
};

const featureNames = Object.keys(features);
const colorValues = {
  red: "#ce3543",
  purple: "#7b42b8",
  green: "#168852"
};

const modeCopy = {
  third: {
    title: "Choose the missing third card",
    description: "Build the core skill: two cards uniquely determine the third."
  },
  find: {
    title: "Find the third card on the board",
    description: "Calculate the missing card, then scan a real board for it."
  },
  scan: {
    title: "Click all 3 cards in one SET",
    description: "Practice whole-board vision when the set is not handed to you."
  },
  filter: {
    title: "Which property must the third card have?",
    description: "Train the property-filtering shortcut for stuck boards."
  },
  new: {
    title: "Find a SET involving a new card",
    description: "Bias your scan toward the three freshly dealt cards."
  },
  pattern: {
    title: "Classify the SET pattern",
    description: "Learn which set structures your vision finds or misses."
  },
  abnormal: {
    title: "Spot the rarest property value",
    description: "Train abnormal-trait awareness for a stuck-board protocol."
  }
};

const state = {
  mode: "third",
  score: 0,
  streak: 0,
  round: 1,
  locked: false,
  answerShown: false,
  current: null,
  selected: []
};

const deck = features.shape.flatMap((shape) =>
  features.color.flatMap((color) =>
    features.number.flatMap((number) =>
      features.shading.map((shading) => ({ shape, color, number, shading }))
    )
  )
);

const els = {
  description: document.querySelector("#mode-description"),
  workspace: document.querySelector("#workspace"),
  choices: document.querySelector("#choices"),
  feedback: document.querySelector("#feedback"),
  score: document.querySelector("#score"),
  streak: document.querySelector("#streak"),
  round: document.querySelector("#round"),
  skip: document.querySelector("#skip"),
  showAnswer: document.querySelector("#show-answer"),
  taskTitle: document.querySelector("#task-title"),
  tabs: document.querySelectorAll(".mode-tab")
};

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cardKey(card) {
  return `${card.shape}-${card.color}-${card.number}-${card.shading}`;
}

function sameCard(a, b) {
  return featureNames.every((feature) => a[feature] === b[feature]);
}

function missingValue(values, a, b) {
  return a === b ? a : values.find((value) => value !== a && value !== b);
}

function thirdCard(a, b) {
  return {
    shape: missingValue(features.shape, a.shape, b.shape),
    color: missingValue(features.color, a.color, b.color),
    number: missingValue(features.number, a.number, b.number),
    shading: missingValue(features.shading, a.shading, b.shading)
  };
}

function isSet(cards) {
  if (cards.length !== 3) {
    return false;
  }

  return featureNames.every((feature) => {
    const values = new Set(cards.map((card) => card[feature]));
    return values.size === 1 || values.size === 3;
  });
}

function setPattern(cards) {
  const sameCount = featureNames.filter((feature) => new Set(cards.map((card) => card[feature])).size === 1).length;
  const differentCount = 4 - sameCount;
  if (differentCount === 4) return "4 different";
  if (differentCount === 3) return "3 different / 1 same";
  if (differentCount === 2) return "2 different / 2 same";
  return "1 different / 3 same";
}

function cardLabel(card) {
  return `${card.number} ${card.color} ${card.shading} ${card.shape}`;
}

function cardEncoding(card) {
  return `${card.number}-${card.color}-${card.shading}-${card.shape}`;
}

function dealCards(count, blocked = new Set()) {
  const cards = [];
  for (const card of shuffle(deck)) {
    if (!blocked.has(cardKey(card))) {
      cards.push(card);
    }
    if (cards.length === count) {
      break;
    }
  }
  return cards;
}

function boardSets(board) {
  const found = [];
  for (let i = 0; i < board.length - 2; i += 1) {
    for (let j = i + 1; j < board.length - 1; j += 1) {
      for (let k = j + 1; k < board.length; k += 1) {
        const cards = [board[i], board[j], board[k]];
        if (isSet(cards)) {
          found.push(cards);
        }
      }
    }
  }
  return found;
}

function buildBoardWithSet(size = 12) {
  for (let tries = 0; tries < 400; tries += 1) {
    const board = dealCards(size);
    const sets = boardSets(board);
    if (sets.length > 0) {
      return { board, sets };
    }
  }

  const pair = dealDistinctPair();
  const answer = thirdCard(pair[0], pair[1]);
  const blocked = new Set([cardKey(pair[0]), cardKey(pair[1]), cardKey(answer)]);
  const board = shuffle([pair[0], pair[1], answer, ...dealCards(size - 3, blocked)]);
  return { board, sets: boardSets(board) };
}

function dealDistinctPair() {
  let first = randomItem(deck);
  let second = randomItem(deck);
  while (sameCard(first, second)) {
    second = randomItem(deck);
  }
  return [first, second];
}

function buildThirdRound() {
  const [first, second] = dealDistinctPair();
  const answer = thirdCard(first, second);
  const blocked = new Set([cardKey(first), cardKey(second), cardKey(answer)]);
  const includeAnswer = Math.random() < 0.68;
  const cardChoices = includeAnswer
    ? shuffle([answer, ...dealCards(2, blocked)])
    : dealCards(3, blocked);
  return {
    first,
    second,
    answer,
    noMatchIsCorrect: !includeAnswer,
    choices: shuffle([...cardChoices, { noMatch: true }])
  };
}

function buildFindRound() {
  const [first, second] = dealDistinctPair();
  const answer = thirdCard(first, second);
  const blocked = new Set([cardKey(first), cardKey(second), cardKey(answer)]);
  const includeAnswer = Math.random() < 0.68;
  const board = includeAnswer
    ? shuffle([answer, ...dealCards(11, blocked)])
    : dealCards(12, blocked);
  return { first, second, answer, board, noMatchIsCorrect: !includeAnswer };
}

function buildNewCardsRound() {
  for (let tries = 0; tries < 500; tries += 1) {
    const oldCards = dealCards(9);
    const blocked = new Set(oldCards.map(cardKey));
    const newCards = dealCards(3, blocked);
    const board = [...oldCards, ...newCards];
    const newKeys = new Set(newCards.map(cardKey));
    const sets = boardSets(board).filter((cards) => cards.some((card) => newKeys.has(cardKey(card))));
    if (sets.length > 0) {
      return { board, newKeys, answerSet: randomItem(sets) };
    }
  }
  return buildScanRound();
}

function buildScanRound() {
  const { board, sets } = buildBoardWithSet(12);
  return { board, answerSet: randomItem(sets), allSets: sets };
}

function buildPatternRound() {
  const scan = buildScanRound();
  return { ...scan, pattern: setPattern(scan.answerSet) };
}

function buildFilterRound() {
  const [first, second] = dealDistinctPair();
  const answer = thirdCard(first, second);
  const feature = randomItem(featureNames);
  const correct = answer[feature];
  return {
    first,
    second,
    feature,
    correct,
    choices: shuffle(features[feature])
  };
}

function buildAbnormalRound() {
  for (let tries = 0; tries < 500; tries += 1) {
    const board = dealCards(12);
    const counts = [];
    featureNames.forEach((feature) => {
      features[feature].forEach((value) => {
        counts.push({
          feature,
          value,
          count: board.filter((card) => card[feature] === value).length
        });
      });
    });
    const min = Math.min(...counts.map((item) => item.count));
    const rarest = counts.filter((item) => item.count === min && item.count > 0);
    if (rarest.length > 0 && min <= 2) {
      return {
        board,
        correct: randomItem(rarest),
        validAnswers: rarest.map((item) => `${item.feature}:${item.value}`)
      };
    }
  }
  const board = dealCards(12);
  return { board, correct: { feature: "color", value: "red", count: 0 }, validAnswers: [] };
}

function shapeSvg(card) {
  const stroke = colorValues[card.color];
  const fill = card.shading === "solid" ? stroke : "transparent";
  const patternId = `stripe-${cardKey(card)}-${Math.random().toString(16).slice(2)}`;
  const filledByPattern = card.shading === "striped";
  const actualFill = filledByPattern ? `url(#${patternId})` : fill;
  const pattern = filledByPattern
    ? `<defs>
        <pattern id="${patternId}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="${stroke}" stroke-width="3"></line>
        </pattern>
      </defs>`
    : "";

  if (card.shape === "diamond") {
    return `
      <svg viewBox="0 0 160 70" aria-hidden="true">
        ${pattern}
        <polygon points="80,5 150,35 80,65 10,35" fill="${actualFill}" stroke="${stroke}" stroke-width="6" />
      </svg>
    `;
  }

  if (card.shape === "squiggle") {
    return `
      <svg viewBox="0 0 160 70" aria-hidden="true">
        ${pattern}
        <path d="M22 44 C34 9, 67 15, 79 25 C94 38, 111 2, 137 18 C154 28, 142 65, 110 58 C91 54, 78 48, 62 55 C42 64, 12 60, 22 44 Z"
          fill="${actualFill}" stroke="${stroke}" stroke-width="6" stroke-linejoin="round" />
      </svg>
    `;
  }

  return `
    <svg viewBox="0 0 160 70" aria-hidden="true">
      ${pattern}
      <rect x="13" y="8" width="134" height="54" rx="27" fill="${actualFill}" stroke="${stroke}" stroke-width="6" />
    </svg>
  `;
}

function renderCard(card, size = "large") {
  const symbols = Array.from({ length: card.number }, () => `<div class="symbol">${shapeSvg(card)}</div>`).join("");
  return `<article class="set-card ${size === "small" ? "small" : ""}" aria-label="${cardLabel(card)}">${symbols}</article>`;
}

function renderPrompt(first, second) {
  els.workspace.innerHTML = `
    <div class="prompt">
      <div class="card-slot">${renderCard(first)}</div>
      <div class="plus" aria-hidden="true">+</div>
      <div class="card-slot">${renderCard(second)}</div>
    </div>
  `;
}

function boardMarkup(options = {}) {
  return `
    <div class="board-wrap">
      ${options.note ? `<p class="board-note">${options.note}</p>` : ""}
      <div class="board" id="board"></div>
    </div>
  `;
}

function fillBoard(board, options = {}) {
  const { newKeys = new Set(), selectable = true } = options;
  const boardEl = document.querySelector("#board");
  board.forEach((card) => {
    const button = document.createElement("button");
    button.className = `card-button${newKeys.has(cardKey(card)) ? " new-card" : ""}`;
    button.type = "button";
    button.dataset.card = cardKey(card);
    button.disabled = !selectable;
    button.setAttribute("aria-label", cardLabel(card));
    button.innerHTML = renderCard(card, "small");
    if (selectable) {
      button.addEventListener("click", () => chooseBoardCard(card, button));
    }
    boardEl.append(button);
  });
}

function renderBoard(board, options = {}) {
  els.workspace.innerHTML = boardMarkup(options);
  fillBoard(board, options);
}

function renderPromptAndBoard(first, second, board, options = {}) {
  els.workspace.innerHTML = `
    <div class="prompt">
      <div class="card-slot">${renderCard(first)}</div>
      <div class="plus" aria-hidden="true">+</div>
      <div class="card-slot">${renderCard(second)}</div>
    </div>
    ${boardMarkup(options)}
  `;
  fillBoard(board, options);
}

function renderCardChoices(cards) {
  els.choices.className = "choices";
  els.choices.innerHTML = "";
  cards.forEach((card) => {
    const button = document.createElement("button");
    button.className = "choice";
    button.type = "button";
    if (card.noMatch) {
      button.classList.add("text-card-choice");
      button.dataset.noMatch = "true";
      button.setAttribute("aria-label", "Choose no match");
      button.innerHTML = "<span>No match</span>";
      button.addEventListener("click", () => chooseNoMatchAnswer(button));
      els.choices.append(button);
      return;
    }

    button.dataset.card = cardKey(card);
    button.setAttribute("aria-label", `Choose ${cardLabel(card)}`);
    button.innerHTML = renderCard(card, "small");
    button.addEventListener("click", () => chooseCardAnswer(card, button));
    els.choices.append(button);
  });
}

function renderTextChoices(choices, onChoose) {
  els.choices.className = "text-choices";
  els.choices.innerHTML = "";
  choices.forEach((choice) => {
    const button = document.createElement("button");
    button.className = "text-choice";
    button.type = "button";
    button.dataset.value = String(choice.value ?? choice);
    button.textContent = choice.label ?? choice;
    button.addEventListener("click", () => onChoose(choice, button));
    els.choices.append(button);
  });
}

function boardExportText(board) {
  const lines = [
    "SET_BOARD_V1",
    "Task: Analyze this SET board and find all valid SETs.",
    "Card format: number color shading shape",
    "Layout: 3 rows x 4 columns, listed left-to-right row-by-row",
    ""
  ];

  board.forEach((card, index) => {
    const row = Math.floor(index / 4) + 1;
    const col = index % 4 + 1;
    lines.push(`${index + 1}. row ${row}, col ${col}: ${cardLabel(card)} [${cardEncoding(card)}]`);
  });

  return lines.join("\n");
}

function renderBoardExport(board) {
  const text = boardExportText(board);
  els.choices.className = "export-panel";
  els.choices.innerHTML = `
    <div class="export-header">
      <strong>Board export</strong>
      <button class="ghost-button" id="copy-board" type="button">Copy Board</button>
    </div>
    <textarea id="board-export" readonly rows="8" aria-label="Board text encoding"></textarea>
  `;

  const textarea = document.querySelector("#board-export");
  const copyButton = document.querySelector("#copy-board");
  textarea.value = text;
  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback("Board encoding copied.");
    } catch (_error) {
      textarea.focus();
      textarea.select();
      setFeedback("Copy blocked. The export text is selected.");
    }
  });
}

function updateStats() {
  els.score.textContent = state.score;
  els.streak.textContent = state.streak;
  els.round.textContent = state.round;
}

function setFeedback(message, tone = "") {
  els.feedback.className = `feedback ${tone}`.trim();
  els.feedback.textContent = message;
}

function completeRound(correct, message) {
  state.locked = true;
  els.showAnswer.disabled = true;
  els.skip.disabled = true;
  if (correct) {
    state.score += 1;
    state.streak += 1;
    setFeedback(message || "Correct.", "good");
  } else {
    state.streak = 0;
    setFeedback(message || "Not quite. The answer is highlighted.", "bad");
  }
  updateStats();
  window.setTimeout(() => {
    state.round += 1;
    startRound();
  }, 1250);
}

function advanceRound() {
  state.round += 1;
  startRound();
}

function revealCardAnswer(correctKey) {
  [...els.choices.children].forEach((button) => {
    button.disabled = true;
    if (correctKey === "no-match" && button.dataset.noMatch === "true") {
      button.classList.add("correct");
    } else if (button.dataset.card === correctKey) {
      button.classList.add("correct");
    }
  });
}

function revealBoardSet(cards) {
  const keys = new Set(cards.map(cardKey));
  document.querySelectorAll(".card-button").forEach((button) => {
    button.disabled = true;
    if (keys.has(button.dataset.card)) {
      button.classList.add("correct");
    }
  });
}

function revealTextAnswer() {
  let correctValue = "";
  if (state.mode === "filter") {
    correctValue = String(state.current.correct);
  } else if (state.mode === "pattern") {
    correctValue = state.current.pattern;
  }

  [...els.choices.children].forEach((choiceButton) => {
    choiceButton.disabled = true;
    if (
      choiceButton.dataset.value === correctValue ||
      state.current.validAnswers?.includes(choiceButton.dataset.value)
    ) {
      choiceButton.classList.add("correct");
    }
  });
}

function revealCurrentAnswer() {
  if (state.mode === "find") {
    revealFindAnswer();
  } else if (state.mode === "filter" || state.mode === "pattern" || state.mode === "abnormal") {
    revealTextAnswer();
  } else if (state.current?.answer) {
    revealCardAnswer(state.current.noMatchIsCorrect ? "no-match" : cardKey(state.current.answer));
  }

  if (state.current?.answerSet) {
    revealBoardSet(state.current.answerSet);
  }
}

function chooseCardAnswer(card, button) {
  if (state.locked) return;
  const correct = !state.current.noMatchIsCorrect && sameCard(card, state.current.answer);
  if (!correct) {
    button.classList.add("incorrect");
  }
  revealCardAnswer(state.current.noMatchIsCorrect ? "no-match" : cardKey(state.current.answer));
  completeRound(correct, correct ? "Correct." : "No visible option completes the SET.");
}

function chooseNoMatchAnswer(button) {
  if (state.locked) return;
  const correct = state.current.noMatchIsCorrect;
  if (!correct) {
    button.classList.add("incorrect");
  }
  revealCardAnswer(correct ? "no-match" : cardKey(state.current.answer));
  completeRound(correct, correct ? "Correct: no visible match." : "There is a matching card in the options.");
}

function revealFindAnswer() {
  const noMatchButton = document.querySelector(".text-choice[data-value='no-match']");
  document.querySelectorAll(".card-button").forEach((boardButton) => {
    boardButton.disabled = true;
    if (!state.current.noMatchIsCorrect && boardButton.dataset.card === cardKey(state.current.answer)) {
      boardButton.classList.add("correct");
    }
  });
  if (noMatchButton) {
    noMatchButton.disabled = true;
    if (state.current.noMatchIsCorrect) {
      noMatchButton.classList.add("correct");
    }
  }
}

function chooseFindNoMatch(_choice, button) {
  if (state.locked) return;
  const correct = state.current.noMatchIsCorrect;
  if (!correct) {
    button.classList.add("incorrect");
  }
  revealFindAnswer();
  completeRound(correct, correct ? "Correct: the completion is not on the board." : "There is a matching card on the board.");
}

function chooseBoardCard(card, button) {
  if (state.locked) return;

  if (state.mode === "find") {
    const correct = !state.current.noMatchIsCorrect && sameCard(card, state.current.answer);
    if (!correct) button.classList.add("incorrect");
    revealFindAnswer();
    completeRound(correct, correct ? "Correct." : "No visible board card completes the SET.");
    return;
  }

  const key = cardKey(card);
  const existing = state.selected.findIndex((item) => cardKey(item.card) === key);
  if (existing >= 0) {
    state.selected.splice(existing, 1);
    button.classList.remove("selected");
    return;
  }

  state.selected.push({ card, button });
  button.classList.add("selected");

  if (state.selected.length === 3) {
    const selectedCards = state.selected.map((item) => item.card);
    const correct = isSet(selectedCards) && (
      state.mode !== "new" || selectedCards.some((selectedCard) => state.current.newKeys.has(cardKey(selectedCard)))
    );
    if (!correct) {
      state.selected.forEach((item) => item.button.classList.add("incorrect"));
      revealBoardSet(state.current.answerSet);
    } else {
      state.selected.forEach((item) => item.button.classList.add("correct"));
    }
    completeRound(correct, correct ? `Correct: ${setPattern(selectedCards)}.` : "That is not the target SET. One valid answer is highlighted.");
  }
}

function chooseTextAnswer(choice, button) {
  if (state.locked) return;

  let correct = false;
  let correctValue = "";
  if (state.mode === "filter") {
    correct = choice === state.current.correct;
    correctValue = String(state.current.correct);
  } else if (state.mode === "pattern") {
    correct = choice === state.current.pattern;
    correctValue = state.current.pattern;
    revealBoardSet(state.current.answerSet);
  } else if (state.mode === "abnormal") {
    correct = state.current.validAnswers.includes(choice.value);
    correctValue = `${state.current.correct.value} ${state.current.correct.feature}`;
  }

  [...els.choices.children].forEach((choiceButton) => {
    choiceButton.disabled = true;
    if (choiceButton.dataset.value === correctValue || state.current.validAnswers?.includes(choiceButton.dataset.value)) {
      choiceButton.classList.add("correct");
    }
  });

  if (!correct) {
    button.classList.add("incorrect");
  }

  completeRound(correct, correct ? "Correct." : `Answer: ${correctValue}.`);
}

function startRound() {
  const copy = modeCopy[state.mode];
  state.locked = false;
  state.answerShown = false;
  state.selected = [];
  els.showAnswer.disabled = false;
  els.showAnswer.textContent = "Show Answer";
  els.skip.disabled = false;
  els.taskTitle.textContent = copy.title;
  els.description.textContent = copy.description;
  setFeedback("");
  updateStats();

  if (state.mode === "third") {
    state.current = buildThirdRound();
    renderPrompt(state.current.first, state.current.second);
    renderCardChoices(state.current.choices);
    return;
  }

  if (state.mode === "find") {
    state.current = buildFindRound();
    renderPromptAndBoard(state.current.first, state.current.second, state.current.board, { note: "Click the board card that completes the SET." });
    renderTextChoices([{ label: "No match", value: "no-match" }], chooseFindNoMatch);
    return;
  }

  if (state.mode === "scan") {
    state.current = buildScanRound();
    renderBoard(state.current.board, { note: `${state.current.allSets.length} SET${state.current.allSets.length === 1 ? "" : "S"} on this board. Click any one SET.` });
    renderBoardExport(state.current.board);
    return;
  }

  if (state.mode === "new") {
    state.current = buildNewCardsRound();
    renderBoard(state.current.board, { newKeys: state.current.newKeys, note: "Blue outlines mark the three new cards. Click a SET that uses at least one." });
    els.choices.className = "";
    els.choices.innerHTML = "";
    return;
  }

  if (state.mode === "filter") {
    state.current = buildFilterRound();
    renderPrompt(state.current.first, state.current.second);
    renderTextChoices(state.current.choices, chooseTextAnswer);
    els.taskTitle.textContent = `What ${state.current.feature} must the third card have?`;
    return;
  }

  if (state.mode === "pattern") {
    state.current = buildPatternRound();
    renderBoard(state.current.answerSet, { note: "Classify this completed SET.", selectable: false });
    renderTextChoices(["4 different", "3 different / 1 same", "2 different / 2 same", "1 different / 3 same"], chooseTextAnswer);
    return;
  }

  if (state.mode === "abnormal") {
    state.current = buildAbnormalRound();
    renderBoard(state.current.board, { note: "Choose one least-common property value on this board.", selectable: false });
    const choices = [];
    featureNames.forEach((feature) => {
      features[feature].forEach((value) => {
        choices.push({ label: `${value} ${feature}`, value: `${feature}:${value}` });
      });
    });
    renderTextChoices(shuffle(choices), chooseTextAnswer);
  }
}

els.skip.addEventListener("click", () => {
  if (state.locked) return;
  state.locked = true;
  state.streak = 0;
  els.showAnswer.disabled = true;
  els.skip.disabled = true;
  revealCurrentAnswer();
  setFeedback("Skipped. The answer is highlighted when available.");
  updateStats();
  window.setTimeout(() => {
    advanceRound();
  }, 1050);
});

els.showAnswer.addEventListener("click", () => {
  if (state.answerShown) {
    advanceRound();
    return;
  }

  state.locked = true;
  state.answerShown = true;
  state.streak = 0;
  els.skip.disabled = true;
  els.showAnswer.textContent = "Next Round";
  revealCurrentAnswer();
  setFeedback("Answer shown. Tap Next Round when ready.");
  updateStats();
});

els.tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    state.mode = tab.dataset.mode;
    state.score = 0;
    state.streak = 0;
    state.round = 1;
    els.tabs.forEach((modeTab) => modeTab.classList.toggle("active", modeTab === tab));
    startRound();
  });
});

startRound();
