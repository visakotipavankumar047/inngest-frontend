export type ImportMode = "insert" | "update" | "upsert";

export type TargetSchemaOption = {
  id: string;
  name: string;
  version: number;
  fields: number;
  description: string;
};

export type SheetPreview = {
  name: string;
  headers: string[];
  rows: string[][];
  totalRows: number;
};

export const WORKFLOW_STEPS = [
  { id: "upload", label: "Upload" },
  { id: "schema", label: "Schema" },
  { id: "mapping", label: "Mapping" },
  { id: "validation", label: "Validation" },
  { id: "review", label: "Review" },
  { id: "import", label: "Import" },
] as const;

export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export const SUPPORTED_EXTENSIONS = ["csv", "xlsx", "xls", "json"] as const;

export const TARGET_SCHEMAS: TargetSchemaOption[] = [
  {
    id: "subcontractors_v2",
    name: "Subcontractors",
    version: 2,
    fields: 11,
    description: "Company details, contacts, trades, tax IDs, and compliance.",
  },
  {
    id: "workers_v1",
    name: "Workers",
    version: 1,
    fields: 8,
    description: "Crew members, site assignments, emails, and badge IDs.",
  },
  {
    id: "projects_v3",
    name: "Construction Projects",
    version: 3,
    fields: 14,
    description: "Sites, schedules, budgets, managers, and status tracking.",
  },
  {
    id: "certifications_v1",
    name: "Certifications",
    version: 1,
    fields: 7,
    description: "Safety certificates, issuers, holders, and expiry dates.",
  },
  {
    id: "equipment_v1",
    name: "Equipment",
    version: 1,
    fields: 9,
    description: "Fleet asset IDs, availability, maintenance, and location.",
  },
  {
    id: "companies_v2",
    name: "Companies",
    version: 2,
    fields: 10,
    description: "Partner organizations, legal entities, and billing contacts.",
  },
];

export const IMPORT_MODES: { id: ImportMode; label: string; detail: string }[] = [
  {
    id: "upsert",
    label: "Upsert",
    detail: "Insert new records and update existing ones by unique ID.",
  },
  {
    id: "insert",
    label: "Insert",
    detail: "Add new records only; flag matching IDs as duplicates.",
  },
  {
    id: "update",
    label: "Update",
    detail: "Update existing records only; skip unknown IDs.",
  },
];

export const SAMPLE_EXCEL_SHEETS: SheetPreview[] = [
  {
    name: "Subcontractors",
    headers: ["Firmenname", "Ansprechpartner", "E-Mail", "Mitarbeiteranzahl", "Gewerk"],
    rows: [
      ["Bauer Tiefbau GmbH", "Jonas Weber", "j.weber@bauertiefbau.de", "42", "Civil Works"],
      ["Nordic Steel Works", "Hannah Klein", "h.klein@nordicsteel.eu", "18", "Structural Steel"],
      ["Alpen Elektro AG", "Lukas Meyer", "office@alpenelektro.de", "64", "Electrical"],
      ["Rhein Beton GmbH", "Sofia Becker", "missing", "29", "Concrete"],
      ["Kraft Dachbau KG", "Tim Hoffmann", "t.hoffmann@kraftdach.de", "15", "Roofing"],
    ],
    totalRows: 124,
  },
  {
    name: "Contacts",
    headers: ["company_id", "full_name", "role", "email", "phone"],
    rows: [
      ["SUB-104", "Jonas Weber", "Managing Director", "j.weber@bauertiefbau.de", "+49 30 555010"],
      ["SUB-105", "Hannah Klein", "Operations Lead", "h.klein@nordicsteel.eu", "+49 40 555022"],
      ["SUB-106", "Lukas Meyer", "Site Engineer", "l.meyer@alpenelektro.de", "+49 89 555038"],
    ],
    totalRows: 86,
  },
  {
    name: "Certifications",
    headers: ["company_id", "cert_type", "issuer", "valid_until"],
    rows: [
      ["SUB-104", "ISO 9001", "TÜV Süd", "2027-06-30"],
      ["SUB-105", "SCC** Safety", "DEKRA", "14.09.2027"],
      ["SUB-106", "DIN EN 1090", "TÜV Rheinland", "2026-11-15"],
    ],
    totalRows: 52,
  },
];

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
