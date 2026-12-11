# Setup and API Reference

## Prerequisites

- Node.js 20 or newer
- PostgreSQL 13 or newer
- A Gemini API key (free, from [Google AI Studio](https://aistudio.google.com/apikey))

## 1. Clone

```bash
git clone https://github.com/Rishabh-Shukla25/Multi-Document-Intelligence-Workbench.git
cd Multi-Document-Intelligence-Workbench
```

## 2. Database

Create an empty PostgreSQL database with any name (for example in pgAdmin, or `createdb workbench`).

## 3. Backend

```bash
cd Backend
npm install
cp .env.example .env
```

Edit `Backend/.env` and set at least these two values:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/workbench
GOOGLE_API_KEY=your-gemini-api-key
```

Create the tables and start the server:

```bash
npm run db:migrate     # applies db/schema.sql (safe to repeat)
npm run dev            # http://localhost:3000
```

Expected output: `Connected to PostgreSQL database` and `Server running ... on port 3000`. Check with `curl http://localhost:3000/health`.

Other commands: `npm run typecheck`, `npm run build`, `npm start` (runs the build).

### Backend environment variables

| Variable            | Default                                  | Description                                                                                                                                     |
| ------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`              | `3000`                                   | HTTP port                                                                                                                                       |
| `DATABASE_URL`      | required                                 | PostgreSQL connection string                                                                                                                    |
| `CORS_ORIGIN`       | `http://localhost:5173`                  | The one frontend origin allowed to call the API                                                                                                 |
| `GOOGLE_API_KEY`    | required                                 | Gemini API key                                                                                                                                  |
| `GEMINI_MODEL`      | `gemini-3.5-flash-lite,gemini-3.5-flash` | Comma-separated models, tried in order if one fails. Model names change, so check [Gemini models](https://ai.google.dev/gemini-api/docs/models) |
| `MAX_FILE_MB`       | `10`                                     | Maximum size of one uploaded file                                                                                                               |
| `MAX_CHARS_PER_DOC` | `40000`                                  | Characters of each document analysed (the rest is cut and flagged)                                                                              |
| `AI_MOCK`           | `false`                                  | `true` returns placeholder analysis without calling Gemini, to test the flow without a key                                                      |

Restart the server after editing `.env`.

## 4. Frontend

In a second terminal:

```bash
cd Frontend
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:3000
npm run dev              # http://localhost:5173
```

Other commands: `npm run build`, `npm run lint`.

## Try it with the sample documents

`Backend/samples/` holds synthetic files:

| File                                   | Content                                                                            |
| -------------------------------------- | ---------------------------------------------------------------------------------- |
| `application_form.txt`                 | Acme **Traders** Pvt Ltd, 12 MG Road, licence `LIC-48291`, revenue INR 4,50,00,000 |
| `licence_certificate.txt`              | Acme **Trading** Pvt Ltd, 21 MG Road, licence `LIC-48921`                          |
| `financials.csv`                       | Revenue 39,000,000, net profit, auditor                                            |
| `fake.exe`, `corrupt.pdf`, `empty.txt` | Invalid files for testing error handling                                           |

1. Open <http://localhost:5173>, click **Browse files** and choose the three valid files.
2. Click **Upload documents**. Each file shows **Uploaded**.
3. Choose the template "Highlight discrepancies in names, addresses, licence details, or revenue figures" and click **Run analysis**.

Expected: discrepancies in company name, address, licence number and revenue, each with the quote from each document. Add `fake.exe`, `corrupt.pdf` or `empty.txt` to see them marked **Failed** with a reason while the other files still work.

---

# API reference

Base URL `http://localhost:3000`. Call the endpoints in order: upload first, then analyse. All responses are JSON.

| Method | Path             | Purpose                                      |
| ------ | ---------------- | -------------------------------------------- |
| `GET`  | `/health`        | Liveness check, returns `{ "status": "ok" }` |
| `POST` | `/api/documents` | Upload documents and extract their text      |
| `POST` | `/api/analyses`  | Analyse uploaded documents                   |

## POST /api/documents

`multipart/form-data`. Field `files` (repeat the key for each file). Up to 10 files; allowed types `.pdf`, `.txt`, `.csv`; maximum size per file is `MAX_FILE_MB`.

```bash
curl -X POST http://localhost:3000/api/documents \
  -F "files=@Backend/samples/application_form.txt" \
  -F "files=@Backend/samples/licence_certificate.txt" \
  -F "files=@Backend/samples/financials.csv"
```

In Postman: Body, form-data, one row per file with key `files` and type File.

**Response `201`** has one entry per file, in the order sent. A file that cannot be processed is returned with `status: "failed"` and a reason, and does not affect the others.

```json
{
  "documents": [
    {
      "id": "070e5fa8-80bf-403f-9f68-3ed32f21a222",
      "original_name": "application_form.txt",
      "status": "ready",
      "truncated": false,
      "error": null
    },
    {
      "id": "3a1c9d52-7b0e-4f6a-9e21-5c8d0b7a41f3",
      "original_name": "corrupt.pdf",
      "status": "failed",
      "truncated": false,
      "error": "File is not a valid PDF"
    }
  ]
}
```

- `id`: use this in `/api/analyses`.
- `status`: `ready` or `failed`.
- `truncated`: `true` if the text was longer than `MAX_CHARS_PER_DOC`.
- `error` for failed files is one of: `Unsupported file type (use pdf, txt, csv)`, `File is not a valid PDF`, `PDF could not be parsed (corrupt or encrypted)`, `File appears to be binary`, `No readable text found (scanned PDF? needs OCR)`.

**Request errors:** `400 { "error": "No files uploaded" }`, or `400` with the upload limit message when a file is too large, more than 10 files are sent, or the field name is wrong.

## POST /api/analyses

`application/json`:

```json
{
  "prompt": "Highlight discrepancies in names, addresses, licence numbers and revenue figures.",
  "documentIds": ["<id-1>", "<id-2>", "<id-3>"]
}
```

- `prompt`: 5 to 2000 characters.
- `documentIds`: 1 to 10 UUIDs from the upload response (duplicates are ignored). Only documents with `status: "ready"` are used.

```bash
curl -X POST http://localhost:3000/api/analyses \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Highlight discrepancies in names and licence numbers","documentIds":["<id-1>","<id-2>"]}'
```

**Response `200`** (abridged):

```json
{
  "analysisId": "2fefd29c-51a5-47fd-a158-cd7f1010db5f",
  "createdAt": "2026-12-11T08:00:55.262Z",
  "skippedDocumentIds": [],
  "perDocument": [
    {
      "documentId": "070e5fa8-...",
      "name": "application_form.txt",
      "truncated": false,
      "data": {
        "documentType": "application form",
        "summary": "Application form for Acme Traders Pvt Ltd ...",
        "facts": [
          {
            "key": "licence_number",
            "value": "LIC-48291",
            "evidence": "Licence No: LIC-48291",
            "evidenceVerified": true
          }
        ]
      }
    }
  ],
  "result": {
    "summary": "Multiple discrepancies were found ...",
    "comparisonTable": {
      "columns": [
        { "documentId": "070e5fa8-...", "name": "application_form.txt" }
      ],
      "rows": [
        {
          "field": "licence_number",
          "values": [
            { "documentId": "070e5fa8-...", "value": "LIC-48291" },
            { "documentId": "7c7949b4-...", "value": "LIC-48921" }
          ]
        }
      ]
    },
    "discrepancies": [
      {
        "field": "licence_number",
        "description": "The licence number on the application form does not match the licence certificate.",
        "severity": "high",
        "sources": [
          {
            "documentId": "070e5fa8-...",
            "value": "LIC-48291",
            "evidence": "Licence No: LIC-48291",
            "evidenceVerified": true
          },
          {
            "documentId": "7c7949b4-...",
            "value": "LIC-48921",
            "evidence": "Licence Number: LIC-48921",
            "evidenceVerified": true
          }
        ]
      }
    ],
    "missingInformation": [
      {
        "item": "Registered Address",
        "expectedIn": ["f1b169d2-..."],
        "reason": "The financial statement does not contain address information."
      }
    ],
    "interpretation": "Core identifiers differ across documents; verification is recommended."
  }
}
```

| Field                                     | Meaning                                                                                |
| ----------------------------------------- | -------------------------------------------------------------------------------------- |
| `skippedDocumentIds`                      | Requested ids that were not found or not `ready`                                       |
| `perDocument[].data.facts`                | Extracted fact with a verbatim quote, from one document                                |
| `result.comparisonTable`                  | One row per field and one value per document (empty string means absent)               |
| `result.discrepancies`                    | Conflicts with severity (`low`, `medium`, `high`) and one source per document involved |
| `result.missingInformation`               | Information some documents lack                                                        |
| `result.summary`, `result.interpretation` | AI-generated text, kept apart from the extracted facts                                 |
| `evidenceVerified`                        | `true` if the quote was found in that document's text                                  |

**Errors**

| Status | Cause                                                                                                             |
| ------ | ----------------------------------------------------------------------------------------------------------------- |
| `400`  | Invalid body (`{ "error": { "formErrors": [], "fieldErrors": { "prompt": ["..."] } } }`) or malformed JSON        |
| `404`  | `{ "error": "No readable documents found" }`                                                                      |
| `503`  | AI provider problem: rate limit or quota reached, API key rejected, or the model in `GEMINI_MODEL` is unavailable |
| `500`  | `{ "error": "Internal server error" }` (details are only in the server log)                                       |

---

# Troubleshooting

| Problem                               | Fix                                                                               |
| ------------------------------------- | --------------------------------------------------------------------------------- |
| `relation "documents" does not exist` | Run `npm run db:migrate` in `Backend/` against the database in `DATABASE_URL`     |
| Cannot connect to the database        | Check `DATABASE_URL`, that PostgreSQL is running, and the database name           |
| Results say "Mock analysis"           | `AI_MOCK=true` is set, or the server was not restarted after editing `.env`       |
| `503` model unavailable               | Put current model names in `GEMINI_MODEL`                                         |
| `503` rate limit                      | Wait a minute, or put another model first in `GEMINI_MODEL`                       |
| CORS error in the browser             | `CORS_ORIGIN` must equal the frontend origin, for example `http://localhost:5173` |
| "Cannot reach the backend" in the UI  | Start the backend, and check `VITE_API_URL` (restart Vite after changing it)      |
