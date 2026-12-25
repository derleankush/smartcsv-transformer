# SmartCSV Transformer

**Live demo:** [smartcsv.ankushderle.com](https://smartcsv.ankushderle.com) (sign in with any email and password; the assistant uses simple rules, not AI)

Clean, reshape and explore CSV files in the browser, or describe the change in plain English and let an AI agent do it.

## Features

- **CSV workspace**: upload, edit cells, and apply column, row and cleaning operations
- **History** with undo, redo and revert to an earlier step
- **AI assistant**: a LangChain pandas agent (GPT-4o) turns a written request into a transformed table
- **Data summary and charts**
- **Accounts** stored in MySQL with bcrypt-hashed passwords

## Tech stack

**Frontend:** React 19, TypeScript, Vite, PapaParse, Chart.js
**Backend:** FastAPI, pandas, LangChain, OpenAI, MySQL

## Run locally

```bash
# backend
cd backend
pip install -r requirements.txt
cp .env.example app/.env      # fill in your values
uvicorn app.main:app --reload --port 8000

# frontend (second terminal)
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

## Demo build

Runs in the browser with sample data or simple rules, with no backend and no AI model:

```bash
cd frontend && npx vite build --mode demo
```

## Known limitations

This is a prototype. Do not expose the backend to the internet as it is:

- The pandas agent executes model-generated Python and needs a sandbox.
- Login returns a placeholder token, and the AI endpoint does not check it.
- CORS allows every origin.

Built in June 2025 and published to GitHub in December 2026. The interface was scaffolded with Google AI Studio.
