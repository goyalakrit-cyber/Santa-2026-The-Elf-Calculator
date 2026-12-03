const puzzles = ElfCalculator.createPuzzles(1000);
let activePuzzle = puzzles[0];
let registers = [];
let instructionCount = 0;
let currentOperator = "+";
let solution = null;

const stationList = document.querySelector("#stationList");
const registerGrid = document.querySelector("#registerGrid");
const statusText = document.querySelector("#statusText");
const statusPill = statusText.closest(".status-pill");

function initialize() {
  bindEvents();
  renderStationList();
  loadPuzzle(activePuzzle);
}

function setStatus(message, isError = false) {
  statusText.textContent = message;
  statusPill.classList.toggle("error", isError);
}

function renderStationList(filter = "") {
  stationList.innerHTML = "";
  const query = filter.trim().toLowerCase();
  puzzles
    .filter((puzzle) => puzzle.title.toLowerCase().includes(query) || String(puzzle.id).includes(query))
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
  registers = Array(ElfCalculator.REGISTER_COUNT).fill(null);
  puzzle.initial.forEach((value, index) => registers[index] = value);
  instructionCount = 0;
  solution = null;
  document.querySelector("#stationCode").textContent = `STATION ${String(puzzle.id).padStart(3, "0")}`;
  document.querySelector("#puzzleTitle").textContent = puzzle.title;
  document.querySelector("#puzzleCount").textContent = String(puzzle.id).padStart(3, "0");
  document.querySelector("#solutionPanel").hidden = true;
  document.querySelector("#runSolutionBtn").disabled = false;
  setStatus("Workshop online");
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
  document.querySelector("#applyBtn").addEventListener("click", () => applyOperation());
  document.querySelector("#solveBtn").addEventListener("click", findSolution);
  document.querySelector("#runSolutionBtn").addEventListener("click", runSolution);
}

function render(highlightIndex = -1) {
  registerGrid.innerHTML = "";
  registers.forEach((value, index) => {
    const cell = document.createElement("div");
    const isInitial = index < activePuzzle.initial.length;
    cell.className = `register${isInitial ? " initial" : ""}${index === highlightIndex ? " result" : ""}`;
    const slot = document.createElement("span");
    slot.className = "reg-index";
    slot.textContent = String(index + 1).padStart(2, "0");
    const content = document.createElement("span");
    content.className = "register-value";
    content.textContent = value === null ? "—" : String(value);
    cell.append(slot, content);
    registerGrid.appendChild(cell);
  });

  const occupiedSlots = registers.map((value, index) => value !== null ? index : -1).filter((index) => index >= 0);
  const slotA = document.querySelector("#slotA");
  const slotB = document.querySelector("#slotB");
  const slotResult = document.querySelector("#slotResult");
  [slotA, slotB, slotResult].forEach((select) => {
    const previous = select.value;
    const slots = select === slotResult
      ? Array.from({ length: ElfCalculator.REGISTER_COUNT }, (_, index) => index)
      : occupiedSlots;
    select.replaceChildren(...slots.map((index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = `Slot ${String(index + 1).padStart(2, "0")}${registers[index] !== null ? ` · ${registers[index]}` : ""}`;
      return option;
    }));
    if ([...select.options].some((option) => option.value === previous)) select.value = previous;
  });

  const targetList = document.querySelector("#targetList");
  targetList.replaceChildren(...activePuzzle.targets.map((target) => {
    const chip = document.createElement("span");
    const done = registers.includes(target);
    chip.className = `target-chip${done ? " done" : ""}`;
    chip.textContent = String(target);
    return chip;
  }));
  const fulfilled = activePuzzle.targets.filter((target) => registers.includes(target)).length;
  document.querySelector("#progressText").textContent = `${fulfilled} / ${activePuzzle.targets.length}`;
  document.querySelector("#progressBar").style.width = `${fulfilled / activePuzzle.targets.length * 100}%`;
  document.querySelector("#instructionCount").textContent = `${instructionCount} instruction${instructionCount === 1 ? "" : "s"}`;
}

function applyOperation(instruction) {
  const a = Number(instruction?.a ?? document.querySelector("#slotA").value);
  const b = Number(instruction?.b ?? document.querySelector("#slotB").value);
  const destination = Number(instruction?.destination ?? document.querySelector("#slotResult").value);
  const operation = instruction?.operation ?? currentOperator;
  if (!Number.isInteger(a) || !Number.isInteger(b) || !Number.isInteger(destination) ||
      a < 0 || a >= registers.length || b < 0 || b >= registers.length ||
      destination < 0 || destination >= registers.length || registers[a] === null || registers[b] === null) {
    setStatus("Choose two filled slots and a destination.", true);
    return false;
  }

  let result;
  try {
    result = ElfCalculator.calculate(registers[a], registers[b], operation);
  } catch (error) {
    setStatus(error.message, true);
    return false;
  }
  registers[destination] = result;
  instructionCount++;
  setStatus("Instruction applied");
  render(destination);
  return true;
}

function findSolution() {
  solution = ElfCalculator.solvePuzzle(activePuzzle);
  const panel = document.querySelector("#solutionPanel");
  const stepList = document.querySelector("#solutionSteps");
  stepList.replaceChildren(...solution.map((instruction) => {
    const step = document.createElement("li");
    step.textContent = `Slot ${String(instruction.destination + 1).padStart(2, "0")} = Slot ${String(instruction.a + 1).padStart(2, "0")} ${ElfCalculator.OPERATOR_LABELS[instruction.operation]} Slot ${String(instruction.b + 1).padStart(2, "0")}`;
    return step;
  }));
  document.querySelector("#solutionTitle").textContent =
    `${solution.length} instruction${solution.length === 1 ? "" : "s"} — shortest possible`;
  document.querySelector("#runSolutionBtn").disabled = solution.length === 0;
  panel.hidden = false;
  setStatus("Shortest program ready");
}

function runSolution() {
  if (!solution) return;
  try {
    registers = ElfCalculator.executeProgram(activePuzzle, solution);
    instructionCount = solution.length;
    render();
    setStatus("Program complete");
  } catch (error) {
    setStatus(`Program error: ${error.message}`, true);
  }
}

initialize();
