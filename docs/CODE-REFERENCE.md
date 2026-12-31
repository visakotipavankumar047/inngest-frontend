# IngestOS code reference

[Project README](../README.md) · [API routes](../README.md#api-reference) · [Deployment](../README.md#deployment)

The browser renders a page from `frontend/src/app`, which usually delegates to a view in `frontend/src/components`. Views call the typed HTTP helpers in `frontend/src/lib/api.ts`. A FastAPI route checks the request, a service function performs the workflow, and the D1 connector handles remote persistence.

```mermaid
flowchart LR
    Page["Next.js page"] --> View["React view"]
    View --> Client["Typed API client"]
    Client --> Route["FastAPI route"]
    Route --> Service["Domain functions"]
    Service --> Pipeline["Parser, mapper, validator"]
    Service --> Connector["D1 connector"]
    Connector --> D1["Cloudflare D1"]
```

## Repository map

| Directory or file | Responsibility |
| --- | --- |
| [`frontend/src/app`](../frontend/src/app) | App Router pages, layouts, and global styles. The `(dashboard)` group shares navigation and adds no URL segment. |
| [`frontend/src/components`](../frontend/src/components) | Views, forms, charts, and import wizard steps. |
| [`frontend/src/lib/api.ts`](../frontend/src/lib/api.ts) | HTTP helpers and TypeScript request/response types. |
| [`backend/app/main.py`](../backend/app/main.py) | FastAPI app, CORS, router registration, health, and standalone pipeline routes. |
| [`backend/app/pipeline.py`](../backend/app/pipeline.py) | Pure file parsing, profiling, column matching, and row validation. |
| [`backend/app/api`](../backend/app/api) | Domain modules organized into `routes` and `functions`. |
| [`backend/app/connectors`](../backend/app/connectors) | Cloudflare configuration, D1 SQL transport, and R2 configuration metadata. |
| [`backend/cloudflare/migrations`](../backend/cloudflare/migrations) | Ordered D1 schema migrations. |
| [`backend/cloudflare/seeds`](../backend/cloudflare/seeds) | Optional seed definitions for initial schemas. |
| [`backend/tests`](../backend/tests) | Pipeline, connector, and API regression tests. |
| [`frontend/next.config.ts`](../frontend/next.config.ts) | Next.js App Router configuration for Vercel deployment. |
| [`backend/cloudflare/wrangler.jsonc`](../backend/cloudflare/wrangler.jsonc) | D1 migration target and backend connector configuration. |

## Backend entry points

Route functions validate path, query, form, or JSON inputs. Domain errors become HTTP responses such as `404` for a missing resource or `409` for an invalid state transition. The [API route tables](../README.md#api-reference) describe each URL.

| Module | Route handlers |
| --- | --- |
| [App](../backend/app/main.py) | `health` reports app configuration. `db_health` checks D1 connectivity. `parse_upload`, `map_columns`, and `validate_rows` expose the three standalone pipeline steps. |
| [Imports](../backend/app/api/imports/routes/import_routes.py) | `get_imports` lists jobs. `upload_import` parses multipart uploads and stages a job. `get_import` loads details. `update_mappings` saves mappings. `run_validation` validates a job. `run_commit` commits or returns a conflict. `export_errors` returns a downloadable CSV. |
| [Schemas](../backend/app/api/schemas/routes/schema_routes.py) | `get_schemas`, `post_schema`, `get_schema`, `post_duplicate_schema`, and `post_schema_version` expose list, create, detail, copy, and publish operations. |
| [Templates](../backend/app/api/templates/routes/template_routes.py) | `get_templates`, `post_template`, `put_template`, `post_duplicate_template`, and `remove_template` expose list, create, update, copy, and delete operations. |
| [Records](../backend/app/api/records/routes/record_routes.py) | `get_records` searches the records explorer. `post_record` creates an entity. `put_record` replaces entity data. `post_bulk_delete` and `remove_record` delete entities. |
| [Auth](../backend/app/api/auth/routes/auth_routes.py) | `signup` creates an account. `signin` checks a password and issues a token. `me` validates a bearer token and returns its user. |
| [Dashboard](../backend/app/api/dashboard/routes/dashboard_routes.py), [analytics](../backend/app/api/analytics/routes/analytics_routes.py), [activity](../backend/app/api/activity/routes/activity_routes.py), and [settings](../backend/app/api/settings/routes/settings_routes.py) | `dashboard_overview` assembles metrics and recent events. `dashboard_storage` reports storage metadata. `analytics_overview` returns trends and breakdowns. `get_activity` searches the audit timeline. `settings_status` reports connector configuration. |

### Parsing and validation

All functions below live in [`pipeline.py`](../backend/app/pipeline.py).

| Function | Behavior |
| --- | --- |
| `normalize_header` | Trims and lowercases a header, normalizes separators, and preserves German umlauts and ß. |
| `parse_file_bytes` | Checks the file size and format, parses CSV/JSON/XLSX, rejects missing or duplicate headers, and builds the row preview and profiles. |
| `_spreadsheet_value` | Converts spreadsheet date, time, and duration values to serializable strings and empty cells to empty strings. |
| `_infer_type` | Infers a representative column type from sampled nonempty values. |
| `profile_columns` | Produces column names, inferred types, missing counts, and sample values. |
| `suggest_mappings` | Checks exact names, normalized names, built-in and schema aliases, then RapidFuzz token-sort similarity. The fuzzy threshold is 0.72. Returns unmatched columns for manual mapping. |
| `_parse_number` | Parses finite numbers, including decimal commas and forms like `1.234,56`. A value like `1.250` parses as a decimal and fails integer validation. |
| `_parse_date` | Reads ISO values and supported date formats such as `DD.MM.YYYY` into an ISO date string. |
| `_parse_bool` | Recognizes a fixed set of English and German true/false values. |
| `validate_and_transform` | Applies mappings, defaults, type checks, required-field rules, and within-file uniqueness. Returns each row's raw and normalized data, status, errors, and the file totals. |

Validation errors include `REQUIRED_MISSING`, `INVALID_EMAIL`, `INVALID_NUMBER`, `INVALID_DATE`, `INVALID_BOOLEAN`, and `DUPLICATE_VALUE`. Counts refer to different things. A failed row is counted once in the job summary, but it can have multiple field errors. A repeated malformed email may produce both an invalid-format and a duplicate error.

### Import service

All functions below live in [`import_functions.py`](../backend/app/api/imports/functions/import_functions.py).

| Function | Behavior |
| --- | --- |
| `_exec_batch` | Executes a group of D1 statements and translates connector failures to HTTP 502. |
| `list_imports` | Filters recent jobs and formats schema names, statuses, and processing totals for history. |
| `get_schema_fields_for_version` | Loads typed field definitions, defaults, uniqueness flags, and aliases for the pinned version. |
| `resolve_schema_version` | Verifies a supplied version, falls back to the earliest existing version, or bootstraps the Subcontractors schema in a fresh database. |
| `create_import_job_from_parsed` | Creates the job, storage metadata, mapping suggestions, staged rows, and upload audit event. |
| `get_import_detail` | Joins job metadata with target fields, mappings, a 200-row preview, all field errors, and recent audit events. |
| `save_job_mappings` | Checks source and target names, rejects duplicate targets, saves edits, and invalidates previous validation. |
| `validate_job` | Reads every staged row, transforms it against the pinned schema, and replaces stored validation state and errors. A mapping revision check prevents publishing stale validation results. |
| `commit_job` | Checks readiness, chooses eligible rows for the selected mode, writes entities in a guarded batch, and persists the result. Its audit-and-status guard prevents repeated writes on commit retry. |
| `errors_to_csv` | Serializes row numbers, error codes, messages, fields, and source values for the export. |

The import's raw and transformed data live in `import_records`. The records explorer reads `imported_entities`. Successful validation does not by itself write an entity. If a commit returns `partial`, compare validated, inserted, updated, and skipped counts to distinguish rows that failed validation from rows skipped by the mode.

### Other domain functions

| Module | Functions and behavior |
| --- | --- |
| [Schemas](../backend/app/api/schemas/functions/schema_functions.py) | `list_schemas` returns summaries and counts. `get_schema_detail` returns metadata, version history, and latest fields. `_insert_fields` persists version-specific definitions. `create_schema` creates an initial version. `duplicate_schema` copies the latest fields. `publish_schema_version` creates a new version with supplied fields. |
| [Templates](../backend/app/api/templates/functions/template_functions.py) | `_format_template` decodes mapping JSON. `list_templates` searches saved templates and `get_template` loads one. `create_template`, `update_template`, `duplicate_template`, and `delete_template` persist the respective changes. |
| [Records](../backend/app/api/records/functions/record_functions.py) | `_format_record` decodes `data` JSON. `list_records` filters by schema or search text. `get_record` fetches a record by ID. `create_record` selects a schema version and inserts a record. `update_record` replaces the JSON data. `delete_records` deletes records by ID and counts the removals. |
| [Auth](../backend/app/api/auth/functions/auth_functions.py) | `normalize_email` canonicalizes account email. `find_user_by_email` and `find_user_by_id` look up accounts. `create_user_record` hashes a password before saving the user. |
| [Security](../backend/app/api/security.py) | `_get_jwt_secret` loads the signing secret. `hash_password` and `verify_password` manage password hashes. `create_access_token` issues a token and `verify_access_token` decodes and validates it. |
| [Dashboard](../backend/app/api/dashboard/functions/dashboard_functions.py) | `get_overview_metrics` aggregates totals. `get_activity_series` buckets import activity by date. `get_data_quality_summary` groups row validation and error counts. Its local `pct` helper divides a count by total staged rows and handles an empty result. `get_recent_imports` and `get_recent_activity` return dashboard previews. `get_r2_storage_summary` counts storage metadata in D1. |
| [Analytics](../backend/app/api/analytics/functions/analytics_functions.py) | `get_analytics_bundle` combines shared metrics with file type, schema, and mapping-method breakdowns. |
| [Activity](../backend/app/api/activity/functions/activity_functions.py) | `list_activity` queries audit events with action, entity, and search filters. |
| [Settings](../backend/app/api/settings/functions/settings_functions.py) | `get_integrations_status` exposes configuration indicators and connector names without returning credentials. |

### Connectors and hosting

| Module | Functions and behavior |
| --- | --- |
| [API common](../backend/app/api/common/__init__.py) | `get_d1` is the FastAPI dependency for a D1 client. `run_d1_query` translates transport/configuration failures to HTTP errors. Tests override `get_d1` for isolation. |
| [Configuration](../backend/app/connectors/config.py) | `_strip_jsonc_comments` removes comments before parsing. `load_wrangler_config` loads the JSONC file. `get_cloudflare_config` combines bindings and environment values. `CloudflareConfig.uses_http_api`, `d1_mode`, and `d1_configured` describe the selected transport and available database identifiers. |
| [D1](../backend/app/connectors/d1.py) | `_sql_literal` and `_interpolate_sql` bind values for the Wrangler CLI path. `D1Client.__init__` sets configuration and optional transport. `endpoint` builds the REST URL. `query` dispatches to `_query_http` or `_query_wrangler`. `_post_query` handles REST requests and Cloudflare errors. `query_batch` groups statements and uses a SQL file for large Wrangler batches. `health_check` lists user tables. |
| [R2](../backend/app/connectors/r2.py) | `R2Connector.__init__` accepts shared configuration and `status` reports the configured bucket. The connector does not upload original files. |

## Frontend code

### API functions

All helpers below live in [`frontend/src/lib/api.ts`](../frontend/src/lib/api.ts). The client uses the configured public API origin in development, and relative paths in the single-origin build.

| Area | Helpers |
| --- | --- |
| Client core | `handleJson` parses successful responses and surfaces HTTP errors. `getApiBaseUrl` exposes the resolved API base. `checkHealth` probes the parser service. |
| Stateless tools | `parseFile` sends a multipart file. `suggestMappings` sends source/target fields. `validateRows` sends rows and rules. |
| Auth | `signUp` creates an account and `signIn` authenticates an account. |
| Import lifecycle | `listImports` searches history. `getImportDetail` loads the job. `getImportErrorsUrl` builds its CSV export URL. `uploadImportJob` stages a file. `saveImportMappings` updates mappings. `validateImportJob` runs validation. `commitImportJob` applies the selected mode and returns final counts. |
| Schemas | `listSchemas`, `createSchema`, `duplicateSchema`, `getSchemaDetail`, and `publishSchemaVersion` power the manager and editor. |
| Templates | `listTemplates`, `createTemplate`, `updateTemplate`, `duplicateTemplate`, and `deleteTemplate` manage saved mappings. |
| Records | `listRecords` applies search/schema filters. `createRecord` adds an entity. `updateRecord` replaces its data. `bulkDeleteRecords` deletes selected entities. |
| Reporting | `getDashboardOverview` loads overview cards and series. `getAnalytics` loads breakdowns. `listActivity` reads audit events. `getSettingsStatus` reads integration status. |

### Views and helpers

| Module | Functions and behavior |
| --- | --- |
| [App Router](../frontend/src/app) | Default page exports render the view listed in the [application route table](../README.md#application-routes). `RootLayout` sets the application shell and fonts. `DashboardLayout` wraps dashboard pages in shared navigation. |
| [Landing](../frontend/src/components/home-page.tsx) and [motion](../frontend/src/components/smooth-scroll.tsx) | `HomePage` renders the product overview and the interactive sample. `SmoothScroll` enables Lenis scrolling. The sample correction and exclusion controls operate on demo rows. |
| [Auth views](../frontend/src/components/login) | `LoginForm` and `SignupForm` reuse `AuthShell`. Its submit handler calls the matching API, saves token/user details in browser storage, and redirects to the dashboard. |
| [Dashboard shell](../frontend/src/components/dashboard) | `DashboardShell` manages the mobile navigation state. `DashboardSidebar` renders route links. `DashboardHeader` reads the signed-in user and handles logout. `getGreeting` selects a greeting from the current hour. `OverviewDashboard` loads the dashboard range. `ImportActivityChart` plots import activity. |
| [New import](../frontend/src/components/imports/new-import-wizard.tsx) | `NewImportWizard` loads schemas and manages sample/file selection, drag and drop, schema and mode selection, and upload. `handleUploadAndRedirect` starts the job and navigates to Mapping. |
| [Mapping](../frontend/src/components/imports/column-mapping-view.tsx) | `ColumnMappingView` displays suggestions against the job's pinned schema. `handleSaveAndContinue` saves edits, runs validation, and opens the next step. |
| [Validation](../frontend/src/components/imports/data-validation-view.tsx) | `DataValidationView` loads stored results, groups errors by row, filters the preview, and gates the Review link on validation readiness. |
| [Review](../frontend/src/components/imports/import-review-view.tsx) | `ImportReviewView` handles commit confirmation. `handleCommit` submits the chosen invalid-row policy. Reloading a completed job displays stored counts. |
| [Wizard navigation](../frontend/src/components/imports/import-step-bar.tsx) | `setActiveImportJobId` stores the selected job for the current session. `useActiveImportJobId` reads `jobId` first and uses the session fallback. `ImportStepBar` shows progress and permitted links. |
| [Import history](../frontend/src/components/imports/import-history-view.tsx) and [details](../frontend/src/components/imports/import-details-view.tsx) | `ImportHistoryView` loads, sorts, filters, and exports job summaries. `ImportDetailsView` shows status, mappings, preview, errors, and logs, and links back into incomplete jobs. These views and the dashboard format elapsed times with local `formatDuration` helpers. |
| [Records explorer](../frontend/src/components/records/records-explorer-view.tsx) | `RecordsExplorerView` loads schemas and records, manages selected rows, exports CSV, and submits manual CRUD operations. |
| [Schema views](../frontend/src/components/schemas) | `SchemasManagementView` searches, creates, and duplicates schemas. `SchemaEditorView` edits and publishes field sets. `validateFields` checks editor input before submission. |
| [Templates view](../frontend/src/components/templates/templates-view.tsx) | `TemplatesView` manages the template list and form. `parseMappingsText` converts the editor text to a mapping object. `formatMappingsText` converts a mapping back to editable text. |
| [Analytics](../frontend/src/components/analytics/analytics-view.tsx), [activity](../frontend/src/components/activity/activity-view.tsx), and [settings](../frontend/src/components/settings/settings-view.tsx) | `AnalyticsView` loads range-based analytics and uses `BarSection` to render breakdowns. `ActivityView` filters and exports events. `SettingsView` loads integration status. |
| [Standalone workbench](../frontend/src/components/import/import-workbench.tsx) | `ImportWorkbench` combines the stateless parser, mapper, and validator. `downloadErrorCsv` exports its in-memory results. The dashboard wizard uses the persisted import API. |
| [Other UI helpers](../frontend/src/components/imports) | `evaluateRows` evaluates sample validation rows. `formatBytes` formats sample file sizes. The shared [`Button`](../frontend/src/components/ui/button.tsx) applies accessible base control styles and variants. [`cn`](../frontend/src/lib/utils.ts) is the shared class-name utility. |

## Data model

| D1 table | What it stores |
| --- | --- |
| `schemas` | Named destination schemas. |
| `schema_versions` | Numbered versions under each schema. |
| `schema_fields` | Field names, types, required and unique flags, defaults, aliases, and rules metadata. The active validator implements built-in field rules. |
| `import_jobs` | File metadata, exact schema version, import mode, lifecycle status, row counts, and timestamps. |
| `column_mappings` | Per-job source columns, target field IDs, confidence, approval, and matching method. |
| `mapping_templates` | Named reusable source-to-target mapping JSON associated with a schema version. |
| `import_records` | Raw rows, transformed rows, and validation status per job. |
| `validation_errors` | Field-level errors linked to individual staged rows. |
| `imported_entities` | Final records, unique on `(schema_id, external_id)`, carrying a schema version and optional source job. |
| `audit_logs` | Timestamped upload, mapping, validation, commit, and other recorded events. |
| `r2_objects` | Object keys and size metadata used by the storage report. |
| `users` | User IDs, email addresses, names, and password hashes. |

## Where to make changes

| Change | Start here |
| --- | --- |
| Recognize new column aliases or improve locale conversion | [Pipeline](../backend/app/pipeline.py) and [pipeline tests](../backend/tests/test_pipeline.py). Add an example file or test case for the new format. |
| Change mode behavior or what happens on retry | [Import service](../backend/app/api/imports/functions/import_functions.py) and [import API tests](../backend/tests/test_imports_api.py). Check job counters and the records explorer together. |
| Change a schema field or stored shape | [Schema functions](../backend/app/api/schemas/functions/schema_functions.py) and [migrations](../backend/cloudflare/migrations). Add a forward migration and account for jobs pinned to older versions. |
| Change an API payload | Update the backend route or service, the corresponding TypeScript DTO/helper in [`api.ts`](../frontend/src/lib/api.ts), and the consuming view. |
| Add a dashboard screen | Add its page in [the dashboard route group](../frontend/src/app/(dashboard)) and a navigation entry in [the sidebar](../frontend/src/components/dashboard/dashboard-sidebar.tsx). |
| Change production routing | Update `NEXT_PUBLIC_API_URL` on Vercel and `FRONTEND_ORIGIN` CORS on the FastAPI backend. |
