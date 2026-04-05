export interface ImportUser {
  id: string;
  displayname?: string;
  password?: string;
  admin?: boolean;
  deactivated?: boolean;
  is_guest?: boolean;
  [key: string]: unknown;
}

export type ConflictMode = "skip" | "update";

export interface ImportResult {
  total: number;
  created: number;
  updated: number;
  skipped: number;
  errors: { line: number; id: string; error: string }[];
}
