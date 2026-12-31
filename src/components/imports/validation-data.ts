export type ValidationErrorType = "missing" | "type" | "duplicate";

export type EditableField =
  | "externalId"
  | "companyName"
  | "contactPerson"
  | "email"
  | "employeeCount"
  | "certExpiry";

export type CellIssue = {
  field: EditableField;
  type: ValidationErrorType;
  code: string;
  message: string;
  originalValue: string;
};

export type RawValidationRow = {
  rowNumber: number;
  externalId: string;
  companyName: string;
  contactPerson: string;
  email: string;
  employeeCount: string;
  certExpiry: string;
  excluded?: boolean;
};

export type EvaluatedRow = RawValidationRow & {
  issues: CellIssue[];
  status: "valid" | "invalid" | "excluded";
};

export const INITIAL_VALIDATION_ROWS: RawValidationRow[] = [
  {
    rowNumber: 1,
    externalId: "SUB-104",
    companyName: "Bauer Tiefbau GmbH",
    contactPerson: "Jonas Weber",
    email: "j.weber@bauertiefbau.de",
    employeeCount: "42",
    certExpiry: "2027-06-30",
  },
  {
    rowNumber: 2,
    externalId: "SUB-105",
    companyName: "Nordic Steel Works",
    contactPerson: "Hannah Klein",
    email: "hannah.klein@@nordicsteel.eu",
    employeeCount: "18",
    certExpiry: "2027-09-14",
  },
  {
    rowNumber: 3,
    externalId: "SUB-106",
    companyName: "Alpen Elektro AG",
    contactPerson: "Lukas Meyer",
    email: "office@alpenelektro.de",
    employeeCount: "64",
    certExpiry: "2026-11-15",
  },
  {
    rowNumber: 4,
    externalId: "SUB-107",
    companyName: "Rhein Beton GmbH",
    contactPerson: "Sofia Becker",
    email: "",
    employeeCount: "29",
    certExpiry: "2027-03-01",
  },
  {
    rowNumber: 5,
    externalId: "SUB-104",
    companyName: "Bauer Tiefbau Branch",
    contactPerson: "Maximilian Richter",
    email: "branch@bauertiefbau.de",
    employeeCount: "12",
    certExpiry: "2027-08-22",
  },
  {
    rowNumber: 6,
    externalId: "SUB-108",
    companyName: "Kraft Dachbau KG",
    contactPerson: "Tim Hoffmann",
    email: "t.hoffmann@kraftdach.de",
    employeeCount: "twenty",
    certExpiry: "2027-01-19",
  },
  {
    rowNumber: 7,
    externalId: "SUB-109",
    companyName: "",
    contactPerson: "Clara Neumann",
    email: "c.neumann@hamburgbau.de",
    employeeCount: "35",
    certExpiry: "2027-12-01",
  },
  {
    rowNumber: 8,
    externalId: "SUB-110",
    companyName: "Süd Montage GmbH",
    contactPerson: "Leon Schwarz",
    email: "info@suedmontage.de",
    employeeCount: "51",
    certExpiry: "invalid-date",
  },
  {
    rowNumber: 9,
    externalId: "SUB-111",
    companyName: "Isar Gerüstbau GmbH",
    contactPerson: "Marie Wolf",
    email: "m.wolf@isargeruest.de",
    employeeCount: "24",
    certExpiry: "2027-05-10",
  },
  {
    rowNumber: 10,
    externalId: "SUB-112",
    companyName: "Westfalen Solar AG",
    contactPerson: "Felix Braun",
    email: "f.braun@westfalensolar.de",
    employeeCount: "77",
    certExpiry: "2028-02-28",
  },
  {
    rowNumber: 11,
    externalId: "SUB-106",
    companyName: "Alpen Elektro Süd",
    contactPerson: "Paul Schäfer",
    email: "sued@alpenelektro.de",
    employeeCount: "19",
    certExpiry: "2027-04-12",
  },
  {
    rowNumber: 12,
    externalId: "SUB-113",
    companyName: "Mainz Sanitär GmbH",
    contactPerson: "Laura Krüger",
    email: "laura@mainzsanitaer.de",
    employeeCount: "14",
    certExpiry: "2027-07-07",
  },
];

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function evaluateRows(rows: RawValidationRow[]): EvaluatedRow[] {
  const seenIds = new Map<string, number>();

  return rows.map((row) => {
    const issues: CellIssue[] = [];

    if (!row.externalId.trim()) {
      issues.push({
        field: "externalId",
        type: "missing",
        code: "REQUIRED_MISSING",
        message: "External ID is required.",
        originalValue: row.externalId,
      });
    } else {
      const key = row.externalId.trim().toLowerCase();
      if (seenIds.has(key)) {
        issues.push({
          field: "externalId",
          type: "duplicate",
          code: "DUPLICATE_ID",
          message: `Duplicate ID '${row.externalId}' (first seen on row #${seenIds.get(key)}).`,
          originalValue: row.externalId,
        });
      } else {
        seenIds.set(key, row.rowNumber);
      }
    }

    if (!row.companyName.trim()) {
      issues.push({
        field: "companyName",
        type: "missing",
        code: "REQUIRED_MISSING",
        message: "Company name is required.",
        originalValue: row.companyName,
      });
    }

    if (!row.contactPerson.trim()) {
      issues.push({
        field: "contactPerson",
        type: "missing",
        code: "REQUIRED_MISSING",
        message: "Contact person is required.",
        originalValue: row.contactPerson,
      });
    }

    if (!row.email.trim()) {
      issues.push({
        field: "email",
        type: "missing",
        code: "REQUIRED_MISSING",
        message: "Email address is required.",
        originalValue: row.email,
      });
    } else if (!EMAIL_RE.test(row.email.trim())) {
      issues.push({
        field: "email",
        type: "type",
        code: "INVALID_EMAIL",
        message: `'${row.email}' is not a valid email address.`,
        originalValue: row.email,
      });
    }

    if (row.employeeCount.trim() && !/^\d+$/.test(row.employeeCount.trim())) {
      issues.push({
        field: "employeeCount",
        type: "type",
        code: "INVALID_INTEGER",
        message: `'${row.employeeCount}' must be a whole number.`,
        originalValue: row.employeeCount,
      });
    }

    if (row.certExpiry.trim() && !DATE_RE.test(row.certExpiry.trim())) {
      issues.push({
        field: "certExpiry",
        type: "type",
        code: "INVALID_DATE",
        message: `'${row.certExpiry}' must use YYYY-MM-DD format.`,
        originalValue: row.certExpiry,
      });
    }

    const status = row.excluded
      ? "excluded"
      : issues.length > 0
        ? "invalid"
        : "valid";

    return { ...row, issues, status };
  });
}

export const COLUMNS: { key: EditableField; label: string; width: string }[] = [
  { key: "externalId", label: "External ID *", width: "min-w-28" },
  { key: "companyName", label: "Company name *", width: "min-w-44" },
  { key: "contactPerson", label: "Contact *", width: "min-w-36" },
  { key: "email", label: "Email *", width: "min-w-52" },
  { key: "employeeCount", label: "Staff", width: "min-w-24" },
  { key: "certExpiry", label: "Cert expiry", width: "min-w-32" },
];
