const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const proxyApi =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_CLOUDFLARE_BUILD === "1";
const API_BASE = proxyApi && /^https?:\/\//i.test(API_URL) ? "/_backend" : API_URL;

export type SchemaFieldDef = {
  field_name: string;
  data_type: "string" | "email" | "integer" | "number" | "date" | "boolean";
  is_required: boolean;
  is_unique: boolean;
  default_value?: string | null;
  aliases?: string[];
};

export type ColumnProfile = {
  column: string;
  inferred_type: string;
  missing_count: number;
  samples: string[];
};

export type ParseResponse = {
  file_name: string;
  file_type: string;
  sheets: string[];
  active_sheet: string | null;
  headers: string[];
  total_rows: number;
  columns: ColumnProfile[];
  rows: Record<string, unknown>[];
  preview: Record<string, unknown>[];
};

export type MappingSuggestion = {
  source_column: string;
  target_field: string | null;
  confidence: number;
  matching_method: string;
};

export type ValidationErrorItem = {
  row_number: number;
  field_name: string | null;
  error_code: string;
  error_message: string;
  original_value: string;
};

export type ValidatedRecord = {
  row_number: number;
  status: "valid" | "invalid";
  raw_data: Record<string, unknown>;
  transformed_data: Record<string, unknown>;
  errors: ValidationErrorItem[];
};

export type ValidateResponse = {
  total_rows: number;
  valid_rows: number;
  failed_rows: number;
  errors: ValidationErrorItem[];
  records: ValidatedRecord[];
};

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { detail?: string };
      if (typeof body.detail === "string") message = body.detail;
    } catch {
      // keep fallback message
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export async function checkHealth(): Promise<{ status: string; service: string }> {
  const res = await fetch(`${API_BASE}/health`, { cache: "no-store" });
  return handleJson(res);
}

export async function parseFile(
  file: File,
  sheetName?: string
): Promise<ParseResponse> {
  const form = new FormData();
  form.append("file", file);
  if (sheetName) form.append("sheet_name", sheetName);
  const res = await fetch(`${API_BASE}/parse`, { method: "POST", body: form });
  return handleJson(res);
}

export async function suggestMappings(
  sourceColumns: string[],
  targetFields: SchemaFieldDef[]
): Promise<{ suggestions: MappingSuggestion[] }> {
  const res = await fetch(`${API_BASE}/map`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      source_columns: sourceColumns,
      target_fields: targetFields,
    }),
  });
  return handleJson(res);
}

export async function validateRows(
  rows: Record<string, unknown>[],
  mappings: Record<string, string>,
  schemaFields: SchemaFieldDef[]
): Promise<ValidateResponse> {
  const res = await fetch(`${API_BASE}/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rows, mappings, schema_fields: schemaFields }),
  });
  return handleJson(res);
}

export function getApiBaseUrl(): string {
  return API_URL;
}

export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

export type AuthResponse = {
  user: AuthUser;
  access_token: string;
  token_type: string;
};

export async function signUp(
  name: string,
  email: string,
  password: string
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });
  return handleJson(res);
}

export async function signIn(
  email: string,
  password: string
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/auth/signin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return handleJson(res);
}

export type ImportJobSummary = {
  id: string;
  file_name: string;
  file_type: string;
  target_schema: string;
  import_mode: string;
  total_records: number;
  successful_records: number;
  failed_records: number;
  inserted_records: number;
  updated_records: number;
  status: string;
  processing_ms: number;
  storage_key: string | null;
  created_at: string;
  completed_at: string | null;
};

export type ImportDetailResponse = {
  job: ImportJobSummary & {
    schema_id: string | null;
    schema_version_id: string | null;
  };
  target_fields: { field_name: string }[];
  mappings: {
    id: string;
    source_column: string;
    target_field: string | null;
    confidence: number | null;
    matching_method: string | null;
    approved: number;
  }[];
  records: {
    id: string;
    row_number: number;
    status: string;
    raw_data: Record<string, unknown>;
    transformed_data: Record<string, unknown>;
  }[];
  errors: {
    id: string;
    row_number: number;
    field_name: string | null;
    error_code: string;
    error_message: string;
    original_value: string;
  }[];
  logs: {
    id: string;
    action: string;
    entity_type: string | null;
    entity_id: string | null;
    metadata: string;
    created_at: string;
  }[];
};

export async function listImports(params?: {
  status?: string;
  search?: string;
}): Promise<{ imports: ImportJobSummary[] }> {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== "all") qs.set("status", params.status);
  if (params?.search?.trim()) qs.set("search", params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await fetch(`${API_BASE}/api/imports${suffix}`, { cache: "no-store" });
  return handleJson(res);
}

export async function getImportDetail(jobId: string): Promise<ImportDetailResponse> {
  const res = await fetch(`${API_BASE}/api/imports/${encodeURIComponent(jobId)}`, {
    cache: "no-store",
  });
  return handleJson(res);
}

export function getImportErrorsUrl(jobId: string): string {
  return `${API_BASE}/api/imports/${encodeURIComponent(jobId)}/errors/export`;
}

export type UploadImportResponse = {
  id: string;
  schema_version_id: string;
  file_name: string;
  file_type: string;
  total_rows: number;
  headers: string[];
  sheets: string[];
  active_sheet: string | null;
  suggestions: MappingSuggestion[];
  preview: Record<string, unknown>[];
};

export async function uploadImportJob(
  file: File,
  importMode: "insert" | "update" | "upsert",
  schemaVersionId?: string | null,
  sheetName?: string | null
): Promise<UploadImportResponse> {
  const form = new FormData();
  form.append("file", file);
  form.append("import_mode", importMode);
  if (schemaVersionId) form.append("schema_version_id", schemaVersionId);
  if (sheetName) form.append("sheet_name", sheetName);
  const res = await fetch(`${API_BASE}/api/imports/upload`, {
    method: "POST",
    body: form,
  });
  return handleJson(res);
}

export async function saveImportMappings(
  jobId: string,
  mappings: Record<string, string>
): Promise<{ status: string; job_id: string }> {
  const res = await fetch(
    `${API_BASE}/api/imports/${encodeURIComponent(jobId)}/mappings`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mappings }),
    }
  );
  return handleJson(res);
}

export async function validateImportJob(jobId: string): Promise<ValidateResponse> {
  const res = await fetch(
    `${API_BASE}/api/imports/${encodeURIComponent(jobId)}/validate`,
    { method: "POST" }
  );
  return handleJson(res);
}

export type CommitImportResponse = {
  status: string;
  inserted_records: number;
  updated_records: number;
  skipped_records: number;
  processing_ms: number;
};

export async function commitImportJob(
  jobId: string,
  excludeInvalid: boolean
): Promise<CommitImportResponse> {
  const res = await fetch(
    `${API_BASE}/api/imports/${encodeURIComponent(jobId)}/commit`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exclude_invalid: excludeInvalid }),
    }
  );
  return handleJson(res);
}

export type SchemaSummaryDto = {
  id: string;
  name: string;
  description: string;
  version: number;
  latest_version_id: string | null;
  field_count: number;
  record_count: number;
  created_at: string;
};

export type SchemaFieldDto = {
  id?: string;
  field_name: string;
  data_type: string;
  is_required: boolean;
  is_unique: boolean;
  default_value?: string | null;
  validation_rules?: Record<string, unknown>;
  aliases: string[];
};

export type SchemaDetailDto = {
  id: string;
  name: string;
  description: string;
  version: number;
  latest_version_id: string | null;
  versions: { id: string; version: number; created_at: string }[];
  fields: SchemaFieldDto[];
  created_at: string;
};

export async function listSchemas(
  search?: string
): Promise<{ schemas: SchemaSummaryDto[] }> {
  const qs = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
  const res = await fetch(`${API_BASE}/api/schemas${qs}`, { cache: "no-store" });
  return handleJson(res);
}

export async function createSchema(
  name: string,
  description: string
): Promise<SchemaDetailDto> {
  const res = await fetch(`${API_BASE}/api/schemas`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, description }),
  });
  return handleJson(res);
}

export async function duplicateSchema(schemaId: string): Promise<SchemaDetailDto> {
  const res = await fetch(
    `${API_BASE}/api/schemas/${encodeURIComponent(schemaId)}/duplicate`,
    { method: "POST" }
  );
  return handleJson(res);
}

export async function getSchemaDetail(schemaId: string): Promise<SchemaDetailDto> {
  const res = await fetch(`${API_BASE}/api/schemas/${encodeURIComponent(schemaId)}`, {
    cache: "no-store",
  });
  return handleJson(res);
}

export async function publishSchemaVersion(
  schemaId: string,
  fields: SchemaFieldDto[]
): Promise<SchemaDetailDto> {
  const res = await fetch(
    `${API_BASE}/api/schemas/${encodeURIComponent(schemaId)}/versions`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fields }),
    }
  );
  return handleJson(res);
}

export type MappingTemplateDto = {
  id: string;
  name: string;
  schema_version_id: string;
  target_schema: string;
  mappings: Record<string, string>;
  field_count: number;
  created_at: string;
};

export async function listTemplates(
  search?: string
): Promise<{ templates: MappingTemplateDto[] }> {
  const qs = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
  const res = await fetch(`${API_BASE}/api/templates${qs}`, { cache: "no-store" });
  return handleJson(res);
}

export async function createTemplate(
  name: string,
  mappings: Record<string, string>,
  schemaVersionId?: string | null
): Promise<MappingTemplateDto> {
  const res = await fetch(`${API_BASE}/api/templates`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      mappings,
      schema_version_id: schemaVersionId ?? null,
    }),
  });
  return handleJson(res);
}

export async function updateTemplate(
  templateId: string,
  name: string,
  mappings: Record<string, string>
): Promise<MappingTemplateDto> {
  const res = await fetch(
    `${API_BASE}/api/templates/${encodeURIComponent(templateId)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, mappings }),
    }
  );
  return handleJson(res);
}

export async function duplicateTemplate(
  templateId: string
): Promise<MappingTemplateDto> {
  const res = await fetch(
    `${API_BASE}/api/templates/${encodeURIComponent(templateId)}/duplicate`,
    { method: "POST" }
  );
  return handleJson(res);
}

export async function deleteTemplate(templateId: string): Promise<void> {
  const res = await fetch(
    `${API_BASE}/api/templates/${encodeURIComponent(templateId)}`,
    { method: "DELETE" }
  );
  await handleJson(res);
}

export type ImportedRecordDto = {
  id: string;
  schema_id: string;
  schema_version_id: string;
  schema_name: string;
  external_id: string;
  data: Record<string, unknown>;
  import_job_id: string | null;
  created_at: string;
  updated_at: string;
};

export async function listRecords(params?: {
  schemaId?: string;
  search?: string;
}): Promise<{ records: ImportedRecordDto[] }> {
  const qs = new URLSearchParams();
  if (params?.schemaId && params.schemaId !== "all") {
    qs.set("schema_id", params.schemaId);
  }
  if (params?.search?.trim()) qs.set("search", params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await fetch(`${API_BASE}/api/records${suffix}`, { cache: "no-store" });
  return handleJson(res);
}

export async function createRecord(
  externalId: string,
  data: Record<string, unknown>,
  schemaId?: string | null
): Promise<ImportedRecordDto> {
  const res = await fetch(`${API_BASE}/api/records`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      external_id: externalId,
      data,
      schema_id: schemaId && schemaId !== "all" ? schemaId : null,
    }),
  });
  return handleJson(res);
}

export async function updateRecord(
  recordId: string,
  data: Record<string, unknown>
): Promise<ImportedRecordDto> {
  const res = await fetch(
    `${API_BASE}/api/records/${encodeURIComponent(recordId)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
    }
  );
  return handleJson(res);
}

export async function bulkDeleteRecords(ids: string[]): Promise<{ deleted: number }> {
  const res = await fetch(`${API_BASE}/api/records/bulk-delete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  });
  return handleJson(res);
}

export type DashboardOverviewDto = {
  range: "7d" | "30d" | "90d";
  metrics: {
    total_imports: number;
    records_processed: number;
    success_rate: number;
    records_needing_review: number;
    avg_processing_ms: number;
    successful_imports: number;
    failed_imports: number;
  };
  activity: { label: string; successful: number; failed: number }[];
  quality: { label: string; count: number; share: number; tone: "signal" | "neutral" | "danger" }[];
  recent_imports: {
    id: string;
    file_name: string;
    file_type: string;
    target_schema: string;
    total_records: number;
    status: string;
    storage_key: string | null;
    timestamp: string;
  }[];
  events: { id: string; action: string; detail: string; time: string }[];
  storage: { bucket: string; configured: boolean; object_count: number; total_bytes: number };
};

export async function getDashboardOverview(
  range: "7d" | "30d" | "90d"
): Promise<DashboardOverviewDto> {
  const res = await fetch(`${API_BASE}/api/dashboard/overview?range=${range}`, {
    cache: "no-store",
  });
  return handleJson(res);
}

export type AnalyticsDto = {
  range: "7d" | "30d" | "90d";
  metrics: DashboardOverviewDto["metrics"];
  activity: DashboardOverviewDto["activity"];
  quality: DashboardOverviewDto["quality"];
  by_file_type: { label: string; count: number }[];
  by_schema: { label: string; count: number }[];
  mapping_methods: { label: string; count: number }[];
};

export async function getAnalytics(
  range: "7d" | "30d" | "90d"
): Promise<AnalyticsDto> {
  const res = await fetch(`${API_BASE}/api/analytics?range=${range}`, {
    cache: "no-store",
  });
  return handleJson(res);
}

export type ActivityEventDto = {
  id: string;
  import_job_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export async function listActivity(params?: {
  action?: string;
  entityType?: string;
  search?: string;
}): Promise<{ events: ActivityEventDto[] }> {
  const qs = new URLSearchParams();
  if (params?.action && params.action !== "all") qs.set("action", params.action);
  if (params?.entityType && params.entityType !== "all") {
    qs.set("entity_type", params.entityType);
  }
  if (params?.search?.trim()) qs.set("search", params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await fetch(`${API_BASE}/api/activity${suffix}`, { cache: "no-store" });
  return handleJson(res);
}

export type SettingsStatusDto = {
  fastapi: { connected: boolean; service: string };
  d1: { configured: boolean; mode: string; database_name: string };
  r2: { bucket: string; configured: boolean };
  openai: { configured: boolean };
};

export async function getSettingsStatus(): Promise<SettingsStatusDto> {
  const res = await fetch(`${API_BASE}/api/settings/status`, { cache: "no-store" });
  return handleJson(res);
}
