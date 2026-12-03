const stationNames = [
  "Candy Cane Counter", "Ribbon Wrapping", "Toy Train Gauge", "Present Packing",
  "Snowflake Sorting", "Bell Calibration", "Cookie Crate", "Nutcracker Assembly",
  "North Pole Weighing", "Reindeer Harness", "Gift Tag Tally", "Workshop Odometer"
];

function mulberry32(seed) {
  return function () {
    let t = seed += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function makePuzzles() {
  const puzzles = [];
  for (let i = 0; i < 1000; i++) {
    const rng = mulberry32(2026 + i * 7919);
    const initialCount = 4 + Math.floor(rng() * 3);
    const initial = [];
    while (initial.length < initialCount) {
      const value = 1 + Math.floor(rng() * 12);
      if (!initial.includes(value)) initial.push(value);
    }
    const targetCount = 3 + Math.floor(rng() * 3);
    const targets = [];
    for (let j = 0; j < targetCount; j++) {
      const a = initial[Math.floor(rng() * initial.length)];
      const b = initial[Math.floor(rng() * initial.length)];
      const operation = Math.floor(rng() * 4);
      let value;
      if (operation === 0) value = a + b;
      if (operation === 1) value = Math.abs(a - b);
      if (operation === 2) value = a * b;
      if (operation === 3) value = a / b % 1 === 0 ? a / b : a * b;
      if (value > 0 && value <= 999 && !targets.includes(value)) targets.push(value);
    }
    while (targets.length < targetCount) {
      const value = 10 + Math.floor(rng() * 990);
      if (!targets.includes(value)) targets.push(value);
    }
    const difficulty = targetCount <= 4 ? "Easy" : targetCount === 5 ? "Medium" : "Hard";
    puzzles.push({
      id: i + 1,
      title: `${stationNames[i % stationNames.length]} ${String((i % 12) + 1).padStart(2, "0")}`,
      difficulty,
      initial,
      targets
    });
  }
  return puzzles;
}

const puzzles = makePuzzles();
let activePuzzle = puzzles[0];
let values = [];
let instructionCount = 0;
let currentOperator = "+";
let solutionSteps = [];

const stationList = document.querySelector("#stationList");
const registerGrid = document.querySelector("#registerGrid");

function initialize() {
  renderStationList();
  loadPuzzle(activePuzzle);
  bindEvents();
}

function renderStationList(filter = "") {
  stationList.innerHTML = "";
  puzzles
    .filter((puzzle) => puzzle.title.toLowerCase().includes(filter.toLowerCase()) || String(puzzle.id).includes(filter))
    .slice(0, 150)
    .forEach((puzzle) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `station${puzzle.id === activePuzzle.id ? " active" : ""}`;
      button.innerHTML = `
        <span class="station-num">${String(puzzle.id).padStart(3, "0")}</span>
        <span class="station-name">${puzzle.title}</span>
        <span class="station-difficulty">${puzzle.difficulty}</span>`;
      button.addEventListener("click", () => loadPuzzle(puzzle));
      stationList.appendChild(button);
    });
}

function loadPuzzle(puzzle) {
  activePuzzle = puzzle;
  values = Array(48).fill(null);
  puzzle.initial.forEach((value, index) => values[index] = value);
  instructionCount = 0;
  solutionSteps = [];
  document.querySelector("#stationCode").textContent = `STATION ${String(puzzle.id).padStart(3, "0")}`;
  document.querySelector("#puzzleTitle").textContent = puzzle.title;
  document.querySelector("#puzzleCount").textContent = String(puzzle.id).padStart(3, "0");
  document.querySelector("#solutionPanel").hidden = true;
  renderStationList(document.querySelector("#searchInput").value);
  render();
}

function bindEvents() {
  document.querySelector("#searchInput").addEventListener("input", (event) => renderStationList(event.target.value));
  document.querySelector("#resetBtn").addEventListener("click", () => loadPuzzle(activePuzzle));
  document.querySelector("#themeBtn").addEventListener("click", () => document.body.classList.toggle("light"));
  document.querySelectorAll("#operatorList button").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("#operatorList button").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      currentOperator = button.dataset.op;
    });
  });
  document.querySelector("#applyBtn").addEventListener("click", applyOperation);
  document.querySelector("#solveBtn").addEventListener("click", findSolution);
  document.querySelector("#runSolutionBtn").addEventListener("click", runSolution);
}

function render(highlightIndex = -1) {
  registerGrid.innerHTML = "";
  values.forEach((value, index) => {
    const register = document.createElement("div");
    const isInitial = index < activePuzzle.initial.length;
    register.className = `register${isInitial ? " initial" : ""}${index === highlightIndex ? " result" : ""}`;
    register.innerHTML = `<span class="reg-index">${String(index + 1).padStart(2, "0")}</span><span class="register-value">${value ?? "—"}</span>`;
    registerGrid.appendChild(register);
  });

  const filledIndexes = values.map((value, index) => value !== null ? index : -1).filter((index) => index >= 0);
  const slotA = document.querySelector("#slotA");
  const slotB = document.querySelector("#slotB");
  const slotResult = document.querySelector("#slotResult");
  [slotA, slotB, slotResult].forEach((select) => {
    const previous = select.value;
    select.innerHTML = (slotResult === select ? Array.from({ length: 48 }, (_, i) => i) : filledIndexes)
      .map((index) => `<option value="${index}">Slot ${String(index + 1).padStart(2, "0")}${values[index] !== null ? ` · ${values[index]}` : ""}</option>`)
      .join("");
    if (previous && [...select.options].some((option) => option.value === previous)) select.value = previous;
  });

  const targetList = document.querySelector("#targetList");
  targetList.innerHTML = "";
  let fulfilled = 0;
  activePuzzle.targets.forEach((target) => {
    const done = values.includes(target);
    if (done) fulfilled++;
    const chip = document.createElement("span");
    chip.className = `target-chip${done ? " done" : ""}`;
    chip.textContent = target;
    targetList.appendChild(chip);
  });
  document.querySelector("#progressText").textContent = `${fulfilled} / ${activePuzzle.targets.length}`;
  document.querySelector("#progressBar").style.width = `${fulfilled / activePuzzle.targets.length * 100}%`;
  document.querySelector("#instructionCount").textContent = `${instructionCount} instruction${instructionCount === 1 ? "" : "s"}`;
}

function applyOperation(options = {}) {
  const a = Number(options.a ?? document.querySelector("#slotA").value);
  const b = Number(options.b ?? document.querySelector("#slotB").value);
  const destination = Number(options.destination ?? document.querySelector("#slotResult").value);
  const operation = options.operation ?? currentOperator;
  if (!Number.isInteger(a) || !Number.isInteger(b) || values[a] == null || values[b] == null) return false;

  let result;
  if (operation === "+") result = values[a] + values[b];
  if (operation === "-") result = values[a] - values[b];
  if (operation === "*") result = values[a] * values[b];
  if (operation === "/") {
    if (values[b] === 0 || values[a] % values[b] !== 0) return false;
    result = values[a] / values[b];
  }
  if (!Number.isSafeInteger(result) || result < -999999 || result > 999999) return false;

  values[destination] = result;
  instructionCount++;
  render(destination);
  return true;
}

function findExpressions(initial, targets, maxDepth = 7) {
  const expressions = new Map();
  initial.forEach((value) => expressions.set(value, { text: `Slot ${values.indexOf(value) + 1}`, depth: 0 }));
  let frontier = new Map(initial.map((value) => [value, expressions.get(value)]));

  for (let depth = 1; depth <= maxDepth; depth++) {
    const next = new Map(frontier);
    const base = [...frontier.keys()];
    for (let i = 0; i < base.length; i++) {
      for (let j = 0; j < base.length; j++) {
        if (i === j) continue;
        const a = base[i];
        const b = base[j];
        const ops = [
          ["+", a + b],
          ["-", a - b],
          ["*", a * b],
          ["/", b !== 0 && a % b === 0 ? a / b : null]
        ];
        for (const [op, result] of ops) {
          if (Number.isInteger(result) && result >= -999999 && result <= 999999 && !expressions.has(result)) {
            const left = frontier.get(a) || expressions.get(a);
            const right = frontier.get(b) || expressions.get(b);
            const text = `(${left.text} ${op} ${right.text})`;
            const record = { text, depth };
            expressions.set(result, record);
            next.set(result, record);
          }
        }
      }
    }
    frontier = next;
  }
  return expressions;
}

function findSolution() {
  const expressions = findExpressions(activePuzzle.initial, activePuzzle.targets);
  solutionSteps = [];
  let slotCursor = activePuzzle.initial.length;
  let allFound = true;

  activePuzzle.targets.forEach((target) => {
    const expression = expressions.get(target);
    if (!expression) {
      allFound = false;
      return;
    }
    if (activePuzzle.initial.includes(target)) return;
    const plain = expression.text
      .replace(/\(Slot (\d+) ([+\-*/]) Slot (\d+)\)/g, "$1 $2 $3");
    solutionSteps.push(`${target} = ${plain}`);
  });

  const panel = document.querySelector("#solutionPanel");
  panel.hidden = false;
  document.querySelector("#solutionTitle").textContent = allFound
    ? `${solutionSteps.length} compact target line${solutionSteps.length === 1 ? "" : "s"} found`
    : "Partial solution found";
  document.querySelector("#solutionSteps").innerHTML = solutionSteps.length
    ? solutionSteps.map((step) => `<li>${step}</li>`).join("")
    : "<li>Try a nearby station — this target set has no exact result within 7 operations.</li>";
}

function runSolution() {
  // The expression display is a verifiable program for each target.
  // Applying it directly without a parser would require inferring replacement slots.
  // Replay target-producing operations by a conservative breadth-first calculation.
  resetValues();
  solutionSteps.forEach((line, index) => {
    const match = line.match(/(\d+) = ([\s\S]+)/);
    if (!match) return;
    const target = Number(match[1]);
    if (values.includes(target)) return;
    const foundIndex = findAvailableTarget(target);
    if (foundIndex >= 0) return;
    const slot = activePuzzle.initial.length + index;
    const pair = findPairForTarget(target);
    if (pair) {
      applyOperation({ a: pair.a, b: pair.b, destination: slot, operation: pair.op });
    }
  });
  render();
}

function resetValues() {
  values = Array(48).fill(null);
  activePuzzle.initial.forEach((value, index) => values[index] = value);
  instructionCount = 0;
}

function findAvailableTarget(target) {
  return values.indexOf(target);
}

function findPairForTarget(target) {
  const occupied = values.map((value, index) => value !== null ? index : -1).filter((index) => index >= 0);
  for (const a of occupied) {
    for (const b of occupied) {
      if (a === b) continue;
      for (const op of ["+", "-", "*", "/"]) {
        if (op === "/" && (values[b] === 0 || values[a] % values[b] !== 0)) continue;
        const result = op === "+" ? values[a] + values[b]
          : op === "-" ? values[a] - values[b]
          : op === "*" ? values[a] * values[b]
          : values[a] / values[b];
        if (result === target) return { a, b, op };
      }
    }
  }
  return null;
}

initialize();
