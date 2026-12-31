<p align="center">
  <img src="frontend/public/ingustlogo.png" alt="IngestOS" width="360">
</p>

<h1 align="center">IngestOS</h1>

<p align="center">Turn inconsistent subcontractor spreadsheets into validated, searchable business records.</p>

<p align="center">
  <img src="docs/stack.svg" alt="Next.js, React, TypeScript, Tailwind CSS, Python, FastAPI, Cloudflare, and Docker" width="512">
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#how-an-import-works">Import flow</a> ·
  <a href="#application-routes">App routes</a> ·
  <a href="#api-reference">API routes</a> ·
  <a href="docs/CODE-REFERENCE.md">Code reference</a> ·
  <a href="#deployment">Deploy</a>
</p>

IngestOS takes **CSV, Excel (.xlsx), and JSON** uploads, suggests English and German column mappings, validates every row against a versioned schema, and saves the approved records to Cloudflare D1. Import history preserves the source row, validation errors, processing events, and commit counts so an operator can see what happened after the import.

## Stack

| Layer | Technology | What it does here |
| --- | --- | --- |
| Web | Next.js App Router, React, TypeScript | Dashboard, import wizard, schema management, and records explorer |
| UI | Tailwind CSS, Lucide, Recharts, GSAP, Lenis | Styling, icons, charts, and landing-page motion |
| API | Python 3.12+, FastAPI, Pydantic, Uvicorn | Request validation and import orchestration |
| Ingestion | Python CSV/JSON, openpyxl, RapidFuzz | File parsing, Excel values, and approximate header matching |
| Persistence | Cloudflare D1 | Versioned schema fields, staged rows, committed records, templates, and audit data |
| Deployment | Cloudflare Workers with OpenNext and FastAPI | The frontend forwards API calls to the backend Worker. |

Stack marks from [Iconify Simple Icons](https://icon-sets.iconify.design/simple-icons/).

## Quick start

Use Node.js 22 or newer, npm, Python 3.12 or newer, and uv. For the full dashboard and imports, use a **test D1 database** with the migrations applied. The app reads its D1 database name and ID from [`backend/cloudflare/wrangler.jsonc`](backend/cloudflare/wrangler.jsonc). Set `WRANGLER_CONFIG_PATH` to use a separate test configuration. The backend uses the D1 HTTP API when both Cloudflare credentials are set, or the logged-in Wrangler CLI otherwise.

On a fresh checkout, set up the backend from the repository root:

```sh
test -f backend/.env || cp backend/.env.example backend/.env
uv sync --directory backend
```

Set `JWT_SECRET_KEY` in your local backend environment. For HTTP-based database access, also set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` with D1 Edit access to the test account. Keep these values server-side. For the CLI path, sign in with `npx wrangler login`. Check and apply the migrations against the same test configuration before starting the app:

```sh
npx wrangler d1 migrations list <test-db-name> --remote --config <test-config-path>
npx wrangler d1 migrations apply <test-db-name> --remote --config <test-config-path>
```

Start the API and the frontend in separate terminals:

```sh
cd backend
uv run uvicorn app.main:app --reload --port 8000
```

```sh
cd frontend
npm ci
npm run dev
```

Open [the web app](http://localhost:3000). The API defaults to [port 8000](http://127.0.0.1:8000/health). Set `NEXT_PUBLIC_API_URL` in the frontend environment to use a deployed backend. Next.js forwards requests under `/_backend` during local development and on Cloudflare.

> **Try a full import.** Open **Imports → New Import**, load the sample German subcontractors CSV, select a schema, and choose an import mode. Review the column mappings, run validation, and inspect the deliberately malformed email. Export the errors if needed, then commit the valid rows and find them under **Records**.

## How an import works

```mermaid
flowchart LR
    File["CSV, XLSX, or JSON"] --> Upload["Upload and choose schema version"]
    Upload --> Stage["Stage rows and suggested mappings in D1"]
    Stage --> Map["Review and save mappings"]
    Map --> Validate["Normalize and validate every row"]
    Validate --> Review["Review counts and export errors"]
    Review --> Commit["Commit eligible rows"]
    Commit --> Records["Records, import history, and audit log"]
```

1. **Upload and profile.** The parser discovers the headers, infers column types, and returns a preview. The limit is 10 MiB per file. JSON accepts an array of objects or an object with a `records` array. Excel uses the first worksheet by default and accepts an optional `sheet_name` through the API.
2. **Choose a destination and map.** Each job is pinned to a schema version. Suggestions try exact names, normalized names, English/German aliases, then RapidFuzz. Operators can replace a suggestion or ignore a column. A target field can receive at most one source column.
3. **Normalize and validate.** The backend applies schema defaults, checks required fields and data types, and checks uniqueness within the file. It trims strings, lowercases valid emails, converts numbers and booleans, and normalizes supported dates. Every error includes the row number, field, code, and original value.
4. **Review.** Validation processes every staged row. Import detail displays the first 200 rows, and the error CSV includes errors from the entire file. Saving new mappings invalidates the previous validation. For a bad cell value, correct the source file and upload it again.
5. **Commit.** The backend matches records by `external_id`, falling back to normalized email and then a generated job-and-row identifier. Matching is scoped to the destination schema. A job needs at least one valid row and a current validation result before it can commit. Repeating a completed job's commit returns its saved counts.

| Mode | Existing match | No match |
| --- | --- | --- |
| Insert | Skip | Create |
| Update | Replace the record data with the imported normalized fields | Skip |
| Upsert | Replace the record data with the imported normalized fields | Create |

Jobs move from `pending` to `validated` or `review`, then to `completed` or `partial`. A partial result includes skipped rows, whether they failed validation or were ineligible for the selected mode.

## Application routes

| Route | What users can do |
| --- | --- |
| `/` | Read about IngestOS and navigate to sign-in or the dashboard. |
| `/login` | Sign in and start an application session. |
| `/signup` | Create an application account. |
| `/dashboard` | Review import totals, quality, activity, recent jobs, and storage metadata. |
| `/imports` | Search and filter import history, export its table, or start a new job. |
| `/imports/new` | Upload a file, select a schema, and choose Insert, Update, or Upsert. |
| `/imports/mapping?jobId=…` | Review source-to-target suggestions, ignore columns, save, and validate. |
| `/imports/validation?jobId=…` | Inspect valid and invalid rows, filter the preview, and export error details. |
| `/imports/review?jobId=…` | Confirm the commit, choose whether to exclude invalid rows, and see saved counts. |
| `/imports/[id]` | View or resume a job, and inspect its mappings, preview, errors, and events. |
| `/records` | Search committed records, filter by schema, and create, edit, or delete records. |
| `/schemas` | Search, create, and duplicate destination schemas. |
| `/schemas/[id]` | Edit field definitions and publish a new schema version. |
| `/templates` | Create, edit, duplicate, and delete reusable mapping definitions. |
| `/analytics` | Compare import volume, quality, common errors, and schema usage. |
| `/activity` | Filter and review audit events. |
| `/settings` | Inspect API and integration configuration status. |

## API reference

Use FastAPI's [Swagger UI](http://127.0.0.1:8000/docs), [ReDoc](http://127.0.0.1:8000/redoc), or `GET /openapi.json` on the backend development port for parameter types, request bodies, and response schemas. The default Swagger OAuth redirect route is `/docs/oauth2-redirect`. The single-origin deployment proxies application API paths and health checks.

### Health and parsing

| Method | Path | Input and result |
| --- | --- | --- |
| GET | `/health` | Service identity and connector configuration. |
| GET | `/db/health` | Live D1 connectivity and available tables. |
| POST | `/parse` | Multipart `file` and optional `sheet_name`. Returns headers, profiles, counts, and preview data without creating a job. |
| POST | `/map` | JSON `source_columns` and `target_fields`. Returns mapping suggestions and confidence. |
| POST | `/validate` | JSON `rows`, `mappings`, and `schema_fields`. Returns normalized rows and errors without creating a job. |

### Imports

| Method | Path | Input and result |
| --- | --- | --- |
| GET | `/api/imports` | List jobs. Supports `status`, `search`, and `limit`. |
| POST | `/api/imports/upload` | Stage a multipart `file` using optional `schema_version_id`, `import_mode`, and `sheet_name`. Returns the new job ID and suggestions. |
| GET | `/api/imports/{job_id}` | Return job counts, target fields, mappings, row preview, errors, and recent events. |
| POST | `/api/imports/{job_id}/mappings` | Save a JSON `mappings` object of source columns to target fields. Use an empty string to ignore a column. |
| POST | `/api/imports/{job_id}/validate` | Validate the entire staged file, replace stored errors, and update the job. |
| POST | `/api/imports/{job_id}/commit` | Commit eligible rows with JSON `exclude_invalid` (defaults to true). Returns inserted, updated, and skipped counts. |
| GET | `/api/imports/{job_id}/errors/export` | Download the field-level validation errors as CSV. |

### Schemas, templates, and records

| Method | Path | Input and result |
| --- | --- | --- |
| GET | `/api/schemas` | List schema summaries with optional `search`. |
| POST | `/api/schemas` | Create a schema with `name` and optional `description`. |
| GET | `/api/schemas/{schema_id}` | Return schema metadata, versions, and current field definitions. |
| POST | `/api/schemas/{schema_id}/duplicate` | Copy a schema and its current fields into a new schema. |
| POST | `/api/schemas/{schema_id}/versions` | Publish a new version from a JSON `fields` array. |
| GET | `/api/templates` | List mapping templates with optional `search`. |
| POST | `/api/templates` | Save a template with `name`, `mappings`, and optional `schema_version_id`. |
| PUT | `/api/templates/{template_id}` | Update a saved template. |
| POST | `/api/templates/{template_id}/duplicate` | Create a copy of a saved template. |
| DELETE | `/api/templates/{template_id}` | Delete a saved template. |
| GET | `/api/records` | List committed records using `schema_id`, `search`, and `limit`. |
| POST | `/api/records` | Create a record from `external_id`, optional `schema_id`, and a `data` object. |
| PUT | `/api/records/{record_id}` | Replace the record's `data` object. |
| POST | `/api/records/bulk-delete` | Delete records by a JSON `ids` array and return the number deleted. |
| DELETE | `/api/records/{record_id}` | Delete a single record. |

### Accounts and reporting

| Method | Path | Input and result |
| --- | --- | --- |
| POST | `/api/auth/signup` | Create an account with `name`, `email`, and `password`. Returns user details and a token. |
| POST | `/api/auth/signin` | Authenticate with `email` and `password`. Returns user details and a token. |
| GET | `/api/auth/me` | Return the signed-in user from an `Authorization: Bearer …` header. |
| GET | `/api/dashboard/overview` | Dashboard totals, series, quality, recent imports, events, and storage. Supports `range=7d`, `30d`, or `90d`. |
| GET | `/api/dashboard/storage` | Report configured bucket and object metadata totals from D1. |
| GET | `/api/analytics` | Report trends and breakdowns for `range=7d`, `30d`, or `90d`. |
| GET | `/api/activity` | List audit events filtered by `action`, `entity_type`, `search`, and `limit`. |
| GET | `/api/settings/status` | Report service and connector configuration status. |

## Deployment

Deploy the frontend as the **`ingest-frontend`** Cloudflare Worker. In Cloudflare Builds, point the root directory to the frontend repository root and use these commands:

| Cloudflare Builds setting | Command |
|---|---|
| Build command | Leave blank |
| Deploy command | `npx wrangler deploy` |

Workers Builds compiles OpenNext during dependency installation when Cloudflare sets `WORKERS_CI=1`. This also prepares the bundle for a dashboard command that invokes OpenNext deploy directly. The deploy script builds the bundle itself when run locally. For a local check without uploading a Worker version, run `npm run deploy:cloudflare -- --dry-run`.

The `name` and `WORKER_SELF_REFERENCE` service in `wrangler.jsonc` must both match `ingest-frontend`. The Cloudflare build defaults to the existing `inngestos-backend` Worker. Set `NEXT_PUBLIC_API_URL` as a **build variable** to point to a different HTTPS backend. [OpenNext deployment guide](https://opennext.js.org/cloudflare/get-started)

## Tests and maintenance

```sh
cd backend
uv run pytest -q
```

```sh
cd frontend
npm run lint
npm run build
```

The import API tests run against isolated in-memory SQLite with the D1 migration SQL. They cover upload-to-commit, validation beyond 200 rows, commit retries, mode-specific behavior, and native Excel dates. See the [code reference](docs/CODE-REFERENCE.md) for service responsibilities, persistence, and where to start when changing a feature.

### Current boundaries

- Mapping suggestions use local matching and aliases. Low-confidence headers can be mapped manually. The OpenAI indicator in Settings reports configuration only.
- The storage dashboard reads R2 metadata from D1. Original-file upload to R2 is still unimplemented.
- Mapping templates can be maintained through Templates and its API. The active import wizard currently uses job-specific mappings.
- Import detail previews the first 200 rows. Use the validation summary and CSV export to account for errors beyond the preview.
