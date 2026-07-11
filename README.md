# GrowEasy — AI-Powered CSV Importer (Express + React, JavaScript)

Upload a CSV in **any layout** — Facebook Lead Ads export, Google Ads export, a manually
built spreadsheet, another CRM's export — and have it intelligently mapped into GrowEasy
CRM fields using Google Gemini. No column names are ever hardcoded; the AI infers meaning
from headers + sample values on every request.

This is the plain-JavaScript stack: **Express** (backend) + **React/Vite** (frontend) —
no TypeScript, no Next.js.

```
Upload CSV → Preview → Confirm Import → Backend parses CSV → Batch AI extraction
           → Zod-validated structured JSON → Results screen (imported / skipped)
```

## Architecture

Two independently runnable apps:

- **`backend/`** — Node.js + Express (CommonJS JavaScript). Accepts the CSV, parses it
  with `csv-parser`, splits it into configurable batches, sends each batch to Gemini with
  a dedicated extraction prompt, validates every response with Zod, retries failed
  batches with exponential backoff, and returns one structured JSON response.
- **`frontend/`** — React 18 + Vite (JavaScript/JSX) + Tailwind + shadcn-style UI
  primitives + TanStack Table/Virtual + Zustand + PapaParse + sonner toasts. Handles
  upload, client-side preview, and rendering results. It only ever calls the backend's
  `POST /api/import` endpoint, and only after the user clicks **Confirm Import**.

```
backend/                          frontend/
  src/                              src/
    controllers/  → HTTP handlers     components/     → CsvDropzone, CsvPreviewTable,
    routes/       → Express routers                     ImportProgress, ImportedRecordsTable,
    services/     → CSV parsing,                         SkippedRecordsList, ImportWorkflow,
                    batching, orchestration               AppHeader, ThemeToggle, ui/*
    ai/           → Gemini client wrapper               hooks/useCsvPreview.js
    utils/        → retry/backoff, JSON repair          services/importApi.js
    middleware/   → multer upload, error handler        store/importStore.js (Zustand)
    types/        → CrmRecord constants + Zod schemas   types.js (shape reference)
    config/       → env loading                         lib/utils.js
    prompts/      → dedicated Gemini prompt file
```

## Features

- Drag & drop **and** file-picker CSV upload, validated client- and server-side
  (extension/MIME type, size, empty-file, malformed-CSV handling).
- Client-side preview via PapaParse — sticky header, horizontal + vertical scroll,
  responsive, loading state. **Nothing is sent to the backend until you click Confirm.**
- Backend streams the CSV with `csv-parser`, converts it to JSON, and splits it into
  batches (default 20 rows, configurable via `AI_BATCH_SIZE`).
- Each batch is sent to Gemini with a prompt that never assumes column names — it infers
  field meaning from headers + values. Batches are retried up to 3 times with exponential
  backoff on transient failures; **one bad batch never blocks the rest**.
- Every AI response is validated with Zod. If malformed/invalid, the model gets exactly
  one corrective "repair" retry with the validation error attached before the batch is
  marked failed.
- Enum fields (`crm_status`, `data_source`) constrained to the exact allowed value sets;
  multi-email/multi-mobile rows keep the first value and append the rest into `crm_note`;
  rows without an email *and* a mobile are skipped with a reason.
- Results screen: summary cards, a virtualized imported-records table (smooth with 1000+
  rows), and an expandable skipped list showing the raw row + why it was skipped.
- Toast notifications, animated progress bar during AI extraction, dark mode, abort
  controller to cancel an in-flight import.
- Structured error responses for 400 / 413 / 422 / 429 / 500.

## Installation

Requires **Node.js 18+**.

```bash
git clone <this-repo-url>
cd groweasy-csv-importer-js

# Backend
cd backend
npm install
cp .env.example .env   # then add your GEMINI_API_KEY

# Frontend
cd ../frontend
npm install
cp .env.local.example .env.local
```

## Environment variables

**`backend/.env`**

| Variable | Required | Default | Description |
|---|---|---|---|
| `GEMINI_API_KEY` | ✅ | — | Get one at https://aistudio.google.com/app/apikey |
| `PORT` | – | `8080` | Backend port |
| `CORS_ORIGIN` | – | `http://localhost:3000` | Comma-separated allowed origins (set to your Vite dev/prod URL) |
| `MAX_UPLOAD_SIZE_BYTES` | – | `10485760` (10MB) | Max CSV upload size |
| `AI_BATCH_SIZE` | – | `20` | Rows sent to Gemini per batch |
| `AI_BATCH_MAX_RETRIES` | – | `3` | Retry attempts per batch (exponential backoff) |
| `GEMINI_MODEL` | – | `gemini-2.0-flash` | Gemini model name |

**`frontend/.env.local`**

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_BASE_URL` | ✅ | `http://localhost:8080` | Backend base URL |

## Running locally

```bash
# terminal 1
cd backend
npm run dev        # http://localhost:8080

# terminal 2
cd frontend
npm run dev         # http://localhost:5173
```

Note: the backend's default `CORS_ORIGIN` is `http://localhost:3000` — since Vite's
default dev port is `5173`, update `backend/.env` to
`CORS_ORIGIN=http://localhost:5173` before running locally.

Open http://localhost:5173, upload a CSV from `backend/sample-csvs/`, preview it, click
**Confirm Import**, and watch the results come back.

## API documentation

### `POST /api/import`

`multipart/form-data`, field name **`file`** (the CSV).

**Success — `200 OK`**

```json
{
  "summary": { "totalRows": 4, "totalImported": 3, "totalSkipped": 1, "totalBatches": 1, "failedBatches": 0 },
  "imported": [
    {
      "source_row_index": 0,
      "created_at": "2026-05-13 14:20:48",
      "name": "John Doe",
      "email": "john.doe@example.com",
      "country_code": "+91",
      "mobile_without_country_code": "9876543210",
      "company": "GrowEasy",
      "city": "Mumbai",
      "state": "Maharashtra",
      "country": "India",
      "lead_owner": "test@gmail.com",
      "crm_status": "GOOD_LEAD_FOLLOW_UP",
      "crm_note": null,
      "data_source": "leads_on_demand",
      "possession_time": "Ready to move",
      "description": "Looking for 2BHK"
    }
  ],
  "skipped": [
    { "source_row_index": 2, "raw_row": { "...": "..." }, "reason": "No email or mobile number present." }
  ],
  "warnings": []
}
```

**Errors**

| Status | Code | When |
|---|---|---|
| 400 | `INVALID_FILE_TYPE` / `NO_FILE_UPLOADED` | Not a `.csv`, or no file attached |
| 413 | `FILE_TOO_LARGE` | Exceeds `MAX_UPLOAD_SIZE_BYTES` |
| 422 | `EMPTY_CSV` / `MALFORMED_CSV` | No header, no rows, or unparseable CSV |
| 429 | `RATE_LIMITED` | Gemini rate-limited the request |
| 500 | `AI_EXTRACTION_FAILED` / `INTERNAL_ERROR` | Missing API key or unexpected failure |

### `GET /api/health`

Returns `{ "status": "ok", "timestamp": "..." }`.

## Deployment

**Backend → Render**

1. New Web Service → root directory `backend/`.
2. Build command: `npm install`. Start command: `npm start`.
3. Add env vars from the table above (`GEMINI_API_KEY` at minimum, and `CORS_ORIGIN` set
   to your deployed frontend URL).

**Frontend → Vercel**

1. New Project → root directory `frontend/`.
2. Framework preset: Vite (auto-detected). Build command `npm run build`, output dir `dist`.
3. Add env var `VITE_API_BASE_URL` = your Render backend URL.
4. Deploy, then update `CORS_ORIGIN` on the backend to the resulting Vercel URL and
   redeploy the backend.

## Sample CSVs

In `backend/sample-csvs/`: `small_clean.csv`, `medium_100_rows.csv`, `large_1200_rows.csv`
(1200 rows, for batching/virtualization testing), `messy_manual_sheet.csv`,
`facebook_leads_export.csv`, `google_ads_export.csv`, `random_excel_export.csv`.

## Future improvements

- Concurrency-limited parallel batch processing instead of sequential.
- Server-Sent Events to stream real per-batch progress instead of the simulated bar.
- Persist import runs (Postgres/SQLite) so results survive a refresh.
- Manual column-mapping override UI for ambiguous AI mappings.
- Unit/integration tests (Vitest + Supertest / React Testing Library) and Docker Compose.
