# FinSight — Financial Research Tool

A full-stack financial research platform that extracts income statements from
financial statement PDFs, computes deterministic margins / growth / CAGR, and
returns an analyst dashboard plus a formatted three-sheet Excel report.
No LLM is used in extraction or calculations — every displayed number traces
back to a value parsed from the uploaded PDF.

## Views

- **Landing** — product hero, feature grid, and how-it-works for the
  extraction pipeline, with one-click entry into the workspace.
- **Workspace dashboard** — sidebar shell (Overview / Income statement /
  Metrics / History), drag-drop PDF upload, KPI cards, revenue-vs-PAT bars,
  margin-trend chart, statement and metrics tables, validation warnings,
  and Excel download. The built-in demo uses a clearly labelled synthetic
  sample statement, processed through the same upload → extract → metrics →
  Excel pipeline as a real filing.

## What it does

- **Upload** a text-based annual/quarterly statement PDF (drag-and-drop, up to 20 MB)
- **Deterministic extraction** (Flask + pdfplumber): periods from the
  `Particulars FY…` header, mapped line items — Revenue, Other Income, Total
  Income, EBITDA, Finance Costs, Depreciation, Profit Before Tax, Tax Expense,
  Profit After Tax — plus detected currency, unit and statement type
- **Metrics**: EBITDA margin, PAT margin, revenue/PAT YoY growth, revenue/PAT
  CAGR, and validation warnings (e.g. PAT > Revenue)
- **Dashboard**: KPI cards, revenue-vs-PAT bars, margin trend, extracted
  statement and full metrics tables, browser-local history
- **Excel export**: Income Statement, Financial Metrics (conditional
  formatting) and Executive Summary sheets via openpyxl
- **Synthetic sample**: one click runs a generated sample statement
  (generated in memory by `GET /api/sample-statement.pdf`)
  through the real pipeline

## Architecture

```
React + TypeScript (Vite)  ──HTTP/JSON──▶  Flask API
  landing + workspace                       ├─ POST /api/upload
  KPI cards, SVG charts, tables             ├─ POST /api/extract/<file_id>
  browser-local history                     ├─ GET  /api/download/<file_id>
                                            ├─ GET  /api/sample-statement.pdf
                                            └─ GET  /api/health
                                                  │
                              pdfplumber extraction → metrics → openpyxl Excel
```

## Run locally

Backend (Python 3.10+):

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python run.py                    # http://localhost:5000
```

Frontend (Node 18+), in a second terminal:

```bash
cd frontend
npm install
npm run dev                      # http://localhost:5173
```

Windows PowerShell uses the same `npm` commands. The frontend defaults to
`http://localhost:5000/api` on localhost; override with `VITE_API_BASE_URL`
(see `frontend/.env.example`).

## Tests

```bash
cd backend && pip install -r requirements-dev.txt && python -m pytest tests -q
cd frontend && npm test && npm run build
```

Backend tests cover extraction of the synthetic statement, margins/growth/CAGR
guards, Excel percent formatting, and the full upload → extract → download API
flow including invalid-PDF and bad-id rejection. Frontend tests cover the
formatting/chart data helpers.

## Deployment

- **Backend (Render)**: root directory `backend`, build
  `pip install -r requirements.txt`, start `gunicorn run:app`
  (`backend/render.yaml` included).
- **Frontend (Vercel)**: root directory `frontend`, build `npm run build`,
  output `dist`, and set `VITE_API_BASE_URL` to the deployed backend `/api`
  URL. Free-tier backends may cold-start (~30 s) on first request.

## Limitations

- Text-layer PDFs only — scanned/image statements are not OCR'd.
- Extraction expects an Indian-style `Particulars FY…` header and the mapped
  line items above; other layouts return a clear 422 error instead of
  fabricated numbers.
- Uploaded files are stored temporarily on the API server; history lives only
  in the browser's local storage.
- Research tool only — **not investment advice**. Verify extracted figures
  against the original filing before making decisions.

## Repository structure

```
backend/    Flask API (routes, services, tests)
frontend/   Vite + React + TypeScript SaaS frontend
scripts/    Synthetic sample PDF generator CLI (app serves it in memory)
```

## Author

Shafiq Ahmed — [GitHub](https://github.com/shafiqahmed-786)
