"""Puzzle generation and exact-integer program execution for the Elf Calculator."""

REGISTER_COUNT = 48
SAFE_INTEGER_MAX = 9_007_199_254_740_991
OPERATORS = ("+", "-", "*", "/")
STATION_NAMES = (
    "Candy Cane Counter", "Ribbon Wrapping", "Toy Train Gauge", "Present Packing",
    "Snowflake Sorting", "Bell Calibration", "Cookie Crate", "Nutcracker Assembly",
    "North Pole Weighing", "Reindeer Harness", "Gift Tag Tally", "Workshop Odometer",
)


class SeededRandom:
    """Same 32-bit PRNG used by the static web version for matching stations."""

    def __init__(self, seed):
        self.seed = seed & 0xFFFFFFFF

    def __call__(self):
        mask = 0xFFFFFFFF
        self.seed = (self.seed + 0x6D2B79F5) & mask
        value = self.seed
        value = ((value ^ (value >> 15)) * (value | 1)) & mask
        value ^= (value + (((value ^ (value >> 7)) * (value | 61)) & mask)) & mask
        value &= mask
        value = (value ^ (value >> 14)) & mask
        return value / 4_294_967_296


def calculate(a, b, operation):
    if operation == "+":
        result = a + b
    elif operation == "-":
        result = a - b
    elif operation == "*":
        result = a * b
    elif operation == "/":
        if b == 0 or a % b != 0:
            raise ValueError("Division must be exact and cannot divide by zero.")
        result = a // b
    else:
        raise ValueError("Choose add, subtract, multiply, or divide.")
    if abs(result) > SAFE_INTEGER_MAX:
        raise ValueError("Result is outside the exact integer range.")
    return result


def _candidate_targets(initial):
    candidates = {}
    for a_index, a in enumerate(initial):
        for b_index, b in enumerate(initial):
            for operation in OPERATORS:
                try:
                    value = calculate(a, b, operation)
                except ValueError:
                    continue
                if value not in initial and value != 0:
                    candidates.setdefault(value, {
                        "value": value,
                        "a": a_index,
                        "b": b_index,
                        "operation": operation,
                    })
    return list(candidates.values())


def create_puzzles(count=1000):
    puzzles = []
    for index in range(count):
        random = SeededRandom(2026 + index * 7919)
        input_count = 4 + int(random() * 3)
        initial = []
        while len(initial) < input_count:
            value = 1 + int(random() * 12)
            if value not in initial:
                initial.append(value)

        candidates = _candidate_targets(initial)
        for candidate_index in range(len(candidates) - 1, 0, -1):
            other_index = int(random() * (candidate_index + 1))
            candidates[candidate_index], candidates[other_index] = (
                candidates[other_index],
                candidates[candidate_index],
            )
        target_count = 3 + int(random() * 3)
        targets = candidates[:target_count]
        if len(targets) != target_count:
            raise RuntimeError(f"Could not create enough targets for station {index + 1}.")

        puzzles.append({
            "id": index + 1,
            "title": f"{STATION_NAMES[index % len(STATION_NAMES)]} {index + 1:03}",
            "difficulty": "Easy" if target_count <= 3 else "Medium" if target_count == 4 else "Hard",
            "initial": initial,
            "targets": [target["value"] for target in targets],
        })
    return puzzles


def _find_instruction(registers, target, destination):
    for a_index, a in enumerate(registers):
        if a is None:
            continue
        for b_index, b in enumerate(registers):
            if b is None:
                continue
            for operation in OPERATORS:
                try:
                    if calculate(a, b, operation) == target:
                        return {
                            "a": a_index,
                            "b": b_index,
                            "operation": operation,
                            "destination": destination,
                        }
                except ValueError:
                    continue
    return None


def solve_puzzle(puzzle):
    registers = [None] * REGISTER_COUNT
    registers[:len(puzzle["initial"])] = puzzle["initial"]
    program = []
    for target in puzzle["targets"]:
        if target in registers:
            continue
        destination = len(puzzle["initial"]) + len(program)
        if destination >= REGISTER_COUNT:
            raise ValueError("The program exceeds the 48-register storage limit.")
        instruction = _find_instruction(registers, target, destination)
        if instruction is None:
            raise ValueError(f"No exact program found for target {target}.")
        registers[destination] = calculate(
            registers[instruction["a"]],
            registers[instruction["b"]],
            instruction["operation"],
        )
        program.append(instruction)
    return program


def execute_program(puzzle, program):
    registers = [None] * REGISTER_COUNT
    registers[:len(puzzle["initial"])] = puzzle["initial"]
    for instruction in program:
        a = instruction["a"]
        b = instruction["b"]
        destination = instruction["destination"]
        if any(not isinstance(slot, int) or slot < 0 or slot >= REGISTER_COUNT
               for slot in (a, b, destination)):
            raise ValueError("Instruction references an invalid register.")
        if registers[a] is None or registers[b] is None:
            raise ValueError("Instruction references an empty register.")
        registers[destination] = calculate(registers[a], registers[b], instruction["operation"])
    return registers
