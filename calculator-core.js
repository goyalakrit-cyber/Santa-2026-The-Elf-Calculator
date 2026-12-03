(function (root) {
  "use strict";

  const REGISTER_COUNT = 48;
  const OPERATORS = ["+", "-", "*", "/"];
  const OPERATOR_LABELS = { "+": "+", "-": "−", "*": "×", "/": "÷" };
  const STATION_NAMES = [
    "Candy Cane Counter", "Ribbon Wrapping", "Toy Train Gauge", "Present Packing",
    "Snowflake Sorting", "Bell Calibration", "Cookie Crate", "Nutcracker Assembly",
    "North Pole Weighing", "Reindeer Harness", "Gift Tag Tally", "Workshop Odometer"
  ];

  function randomGenerator(seed) {
    return function () {
      let value = seed += 0x6D2B79F5;
      value = Math.imul(value ^ value >>> 15, value | 1);
      value ^= value + Math.imul(value ^ value >>> 7, value | 61);
      return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
  }

  function calculate(a, b, operation) {
    let result;
    switch (operation) {
      case "+": result = a + b; break;
      case "-": result = a - b; break;
      case "*": result = a * b; break;
      case "/":
        if (b === 0 || a % b !== 0) throw new RangeError("Division must be exact and cannot divide by zero.");
        result = a / b;
        break;
      default: throw new RangeError("Choose add, subtract, multiply, or divide.");
    }
    if (!Number.isSafeInteger(result)) throw new RangeError("Result is outside the exact integer range.");
    return result;
  }

  function makeCandidateTargets(initial) {
    const candidates = new Map();
    for (let a = 0; a < initial.length; a++) {
      for (let b = 0; b < initial.length; b++) {
        for (const operation of OPERATORS) {
          try {
            const value = calculate(initial[a], initial[b], operation);
            if (!initial.includes(value) && value !== 0) {
              const candidate = candidates.get(value) || { value, a, b, operation };
              candidates.set(value, candidate);
            }
          } catch (error) {
            if (!(error instanceof RangeError)) throw error;
          }
        }
      }
    }
    return [...candidates.values()];
  }

  function createPuzzles(count = 1000) {
    return Array.from({ length: count }, (_, index) => {
      const random = randomGenerator(2026 + index * 7919);
      const inputCount = 4 + Math.floor(random() * 3);
      const initial = [];
      while (initial.length < inputCount) {
        const value = 1 + Math.floor(random() * 12);
        if (!initial.includes(value)) initial.push(value);
      }
      const candidates = makeCandidateTargets(initial);
      for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      }
      const targetCount = 3 + Math.floor(random() * 3);
      const targets = candidates.slice(0, targetCount);
      if (targets.length !== targetCount) throw new Error(`Could not create enough targets for station ${index + 1}.`);

      return {
        id: index + 1,
        title: `${STATION_NAMES[index % STATION_NAMES.length]} ${String(index + 1).padStart(3, "0")}`,
        difficulty: targetCount <= 3 ? "Easy" : targetCount === 4 ? "Medium" : "Hard",
        initial,
        targets: targets.map((candidate) => candidate.value)
      };
    });
  }

  function findInstruction(values, target, destination) {
    for (let a = 0; a < values.length; a++) {
      if (values[a] === null) continue;
      for (let b = 0; b < values.length; b++) {
        if (values[b] === null) continue;
        for (const operation of OPERATORS) {
          try {
            if (calculate(values[a], values[b], operation) === target) {
              return { a, b, operation, destination };
            }
          } catch (error) {
            if (!(error instanceof RangeError)) throw error;
          }
        }
      }
    }
    return null;
  }

  function solvePuzzle(puzzle) {
    const values = Array(REGISTER_COUNT).fill(null);
    puzzle.initial.forEach((value, index) => values[index] = value);
    const program = [];
    for (const target of puzzle.targets) {
      if (values.includes(target)) continue;
      const destination = puzzle.initial.length + program.length;
      if (destination >= REGISTER_COUNT) throw new RangeError("The program exceeds the 48-register storage limit.");
      const instruction = findInstruction(values, target, destination);
      if (!instruction) throw new Error(`No exact program found for target ${target}.`);
      values[destination] = calculate(values[instruction.a], values[instruction.b], instruction.operation);
      program.push(instruction);
    }
    return program;
  }

  function executeProgram(puzzle, program) {
    const values = Array(REGISTER_COUNT).fill(null);
    puzzle.initial.forEach((value, index) => values[index] = value);
    for (const instruction of program) {
      if (!Number.isInteger(instruction.a) || !Number.isInteger(instruction.b) ||
          !Number.isInteger(instruction.destination) || instruction.a < 0 || instruction.b < 0 ||
          instruction.destination < 0 || instruction.a >= REGISTER_COUNT ||
          instruction.b >= REGISTER_COUNT || instruction.destination >= REGISTER_COUNT ||
          values[instruction.a] === null || values[instruction.b] === null) {
        throw new RangeError("Instruction references an empty or invalid register.");
      }
      values[instruction.destination] = calculate(
        values[instruction.a],
        values[instruction.b],
        instruction.operation
      );
    }
    return values;
  }

  const api = { REGISTER_COUNT, OPERATORS, OPERATOR_LABELS, calculate, createPuzzles, solvePuzzle, executeProgram };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.ElfCalculator = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
