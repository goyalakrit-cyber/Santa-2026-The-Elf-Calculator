import unittest

from elf_calculator import (
    REGISTER_COUNT,
    calculate,
    create_puzzles,
    execute_program,
    solve_puzzle,
)


class ElfCalculatorTests(unittest.TestCase):
    def test_all_thousand_stations_have_executable_solutions(self):
        puzzles = create_puzzles(1000)
        self.assertEqual(len(puzzles), 1000)
        for puzzle in puzzles:
            program = solve_puzzle(puzzle)
            registers = execute_program(puzzle, program)
            self.assertLessEqual(len(program) + len(puzzle["initial"]), REGISTER_COUNT)
            self.assertTrue(all(target in registers for target in puzzle["targets"]))

    def test_generated_programs_are_shortest(self):
        for puzzle in create_puzzles(100):
            targets_to_create = set(puzzle["targets"]) - set(puzzle["initial"])
            self.assertEqual(len(solve_puzzle(puzzle)), len(targets_to_create))

    def test_division_requires_an_exact_integer_result(self):
        self.assertEqual(calculate(24, 6, "/"), 4)
        with self.assertRaisesRegex(ValueError, "must be exact"):
            calculate(5, 2, "/")
        with self.assertRaisesRegex(ValueError, "cannot divide by zero"):
            calculate(5, 0, "/")


if __name__ == "__main__":
    unittest.main()
