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
python -m unittest discover -s tests -p "test_*.py"
```

## Deploy the Streamlit app

The Streamlit version is `streamlit_app.py`. Deploy it on Streamlit Community Cloud by connecting the GitHub repository and selecting `streamlit_app.py` as the app entry point:

[Open Streamlit Community Cloud deployment](https://share.streamlit.io/deploy?repository=goyalakrit-cyber%2FSanta-2026-The-Elf-Calculator&branch=main&mainModule=streamlit_app.py)
