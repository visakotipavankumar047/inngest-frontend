export type MatchingMethod =
  | "exact"
  | "fuzzy"
  | "template"
  | "manual"
  | "ai"
  | "unmapped";

export type MappingStatus = "approved" | "suggested" | "pending" | "unmapped";

export type TargetFieldOption = {
  field: string;
  label: string;
  type: string;
  required: boolean;
};

export type MappingRow = {
  id: string;
  sourceColumn: string;
  examples: string[];
  detectedType: string;
  targetField: string;
  method: MatchingMethod;
  confidence: number;
  status: MappingStatus;
  aiSuggestion?: {
    targetField: string;
    confidence: number;
    reason: string;
  };
};

export type MappingTemplateOption = {
  id: string;
  name: string;
  mappings: Record<string, string>;
};

export const TARGET_FIELDS: TargetFieldOption[] = [
  { field: "company_name", label: "company_name", type: "string", required: true },
  { field: "contact_person", label: "contact_person", type: "string", required: true },
  { field: "email", label: "email", type: "email", required: true },
  { field: "external_id", label: "external_id", type: "string", required: true },
  { field: "employee_count", label: "employee_count", type: "integer", required: false },
  { field: "trade_category", label: "trade_category", type: "enum", required: false },
  { field: "certification_expiry", label: "certification_expiry", type: "date", required: false },
  { field: "phone", label: "phone", type: "string", required: false },
  { field: "notes", label: "notes", type: "string", required: false },
];

export const INITIAL_MAPPING_ROWS: MappingRow[] = [
  {
    id: "m1",
    sourceColumn: "email",
    examples: ["j.weber@bauertiefbau.de", "office@alpenelektro.de"],
    detectedType: "email",
    targetField: "email",
    method: "exact",
    confidence: 1.0,
    status: "approved",
  },
  {
    id: "m2",
    sourceColumn: "Firmenname",
    examples: ["Bauer Tiefbau GmbH", "Alpen Elektro AG"],
    detectedType: "string",
    targetField: "company_name",
    method: "template",
    confidence: 0.98,
    status: "approved",
  },
  {
    id: "m3",
    sourceColumn: "Ansprechpartner",
    examples: ["Jonas Weber", "Hannah Klein"],
    detectedType: "string",
    targetField: "contact_person",
    method: "template",
    confidence: 0.96,
    status: "approved",
  },
  {
    id: "m4",
    sourceColumn: "Mitarbeiteranzahl",
    examples: ["42", "18"],
    detectedType: "integer",
    targetField: "employee_count",
    method: "fuzzy",
    confidence: 0.87,
    status: "pending",
  },
  {
    id: "m5",
    sourceColumn: "Steuer_ID",
    examples: ["DE298114022", "DE301994511"],
    detectedType: "string",
    targetField: "",
    method: "unmapped",
    confidence: 0.0,
    status: "unmapped",
    aiSuggestion: {
      targetField: "external_id",
      confidence: 0.91,
      reason: "Tax ID pattern matches unique company identifier.",
    },
  },
  {
    id: "m6",
    sourceColumn: "Gewerk_Code",
    examples: ["ELEK-01", "ROOF-04"],
    detectedType: "string",
    targetField: "",
    method: "unmapped",
    confidence: 0.0,
    status: "unmapped",
    aiSuggestion: {
      targetField: "trade_category",
      confidence: 0.84,
      reason: "German construction trade code values detected.",
    },
  },
  {
    id: "m7",
    sourceColumn: "Zertifikat_Bis",
    examples: ["2027-06-30", "14.09.2027"],
    detectedType: "date",
    targetField: "certification_expiry",
    method: "ai",
    confidence: 0.89,
    status: "suggested",
  },
  {
    id: "m8",
    sourceColumn: "Tel_Buero",
    examples: ["+49 30 555010", "+49 40 555022"],
    detectedType: "string",
    targetField: "phone",
    method: "manual",
    confidence: 1.0,
    status: "approved",
  },
];

export const INITIAL_TEMPLATES: MappingTemplateOption[] = [
  {
    id: "tpl_de_sub",
    name: "DE Subcontractors v2",
    mappings: {
      email: "email",
      Firmenname: "company_name",
      Ansprechpartner: "contact_person",
      Mitarbeiteranzahl: "employee_count",
      Steuer_ID: "external_id",
      Gewerk_Code: "trade_category",
      Zertifikat_Bis: "certification_expiry",
      Tel_Buero: "phone",
    },
  },
  {
    id: "tpl_minimal",
    name: "Required Fields Only",
    mappings: {
      email: "email",
      Firmenname: "company_name",
      Ansprechpartner: "contact_person",
      Steuer_ID: "external_id",
    },
  },
];

export const METHOD_LABELS: Record<MatchingMethod, { label: string; className: string }> = {
  exact: { label: "Exact", className: "bg-signal-dim text-signal" },
  template: { label: "Template", className: "bg-surface text-foreground border border-hairline-strong" },
  fuzzy: { label: "Fuzzy", className: "bg-surface text-ink-muted border border-hairline" },
  ai: { label: "AI suggestion", className: "bg-foreground text-background" },
  manual: { label: "Manual", className: "bg-surface text-foreground border border-hairline-strong" },
  unmapped: { label: "Unmapped", className: "bg-destructive/10 text-destructive" },
};
