# Santa 2026 - The Elf Calculator

A responsive, festive calculator workspace for solving 1,000 deterministic toy-making station puzzles.

## Features

- 1,000 generated stations with exact-value targets
- 48-storage-slot calculator interface
- Add, subtract, multiply, and exact-integer division operations
- Target fulfillment tracking
- Searchable station list
- Exact integer arithmetic, with explicit feedback for invalid operations
- Verified shortest programs and a program runner
- Responsive light and dark workshop themes

## Run locally

Open `index.html` directly, or serve the folder:

```powershell
python -m http.server 4173
```

Then visit `http://localhost:4173`.

## Run tests

```powershell
node --test tests/calculator.test.js
```
