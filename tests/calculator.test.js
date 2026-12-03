const test = require("node:test");
const assert = require("node:assert/strict");
const calculator = require("../calculator-core.js");

test("generates 1,000 solvable puzzle stations within the register limit", () => {
  const puzzles = calculator.createPuzzles(1000);
  assert.equal(puzzles.length, 1000);

  for (const puzzle of puzzles) {
    assert.ok(puzzle.initial.length + puzzle.targets.length <= calculator.REGISTER_COUNT);
    const program = calculator.solvePuzzle(puzzle);
    const result = calculator.executeProgram(puzzle, program);
    assert.ok(puzzle.targets.every((target) => result.includes(target)), `Station ${puzzle.id}`);
  }
});

test("uses the shortest possible number of instructions for generated targets", () => {
  for (const puzzle of calculator.createPuzzles(100)) {
    const missingTargets = [...new Set(puzzle.targets)].filter((target) => !puzzle.initial.includes(target));
    assert.equal(calculator.solvePuzzle(puzzle).length, missingTargets.length);
  }
});

test("requires exact integer division and rejects division by zero", () => {
  assert.equal(calculator.calculate(24, 6, "/"), 4);
  assert.throws(() => calculator.calculate(5, 2, "/"), /Division must be exact/);
  assert.throws(() => calculator.calculate(5, 0, "/"), /cannot divide by zero/);
});

test("rejects programs that read an empty register", () => {
  assert.throws(
    () => calculator.executeProgram({ initial: [2] }, [{ a: 0, b: 1, destination: 2, operation: "+" }]),
    /empty or invalid register/
  );
});
