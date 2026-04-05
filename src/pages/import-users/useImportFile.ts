import { useState, useCallback } from "react";
import Papa from "papaparse";
import type { ImportUser } from "./types";

interface UseImportFileResult {
  data: ImportUser[];
  errors: { line: number; message: string }[];
  isLoading: boolean;
  parseFile: (file: File) => void;
  reset: () => void;
}

const MAX_FILE_SIZE_MB = 200;
const BOOLEAN_FIELDS = ["admin", "deactivated", "is_guest"];

function parseBooleanField(value: string | undefined): boolean | undefined {
  if (value === undefined || value === "") return undefined;
  const lower = value.toLowerCase().trim();
  if (lower === "true" || lower === "1" || lower === "yes") return true;
  if (lower === "false" || lower === "0" || lower === "no") return false;
  return undefined;
}

export function useImportFile(): UseImportFileResult {
  const [data, setData] = useState<ImportUser[]>([]);
  const [errors, setErrors] = useState<{ line: number; message: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const parseFile = useCallback((file: File) => {
    const sizeMB = file.size / (1024 * 1024);
    if (sizeMB > MAX_FILE_SIZE_MB) {
      setErrors([{ line: 0, message: `File too large: ${sizeMB.toFixed(1)} MB (max ${MAX_FILE_SIZE_MB} MB)` }]);
      return;
    }

    setIsLoading(true);
    setErrors([]);
    setData([]);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: result => {
        const parsedErrors: { line: number; message: string }[] = [];
        const parsedUsers: ImportUser[] = [];

        // Check for CSV parse errors
        if (result.errors.length > 0) {
          for (const err of result.errors) {
            parsedErrors.push({
              line: (err.row ?? 0) + 2, // +2 for 1-based line + header row
              message: err.message,
            });
          }
        }

        // Check that id column exists
        const fields = result.meta.fields ?? [];
        if (!fields.includes("id")) {
          parsedErrors.push({ line: 0, message: "Required field 'id' is not present in CSV headers" });
          setErrors(parsedErrors);
          setIsLoading(false);
          return;
        }

        // Validate and transform rows
        for (let i = 0; i < result.data.length; i++) {
          const row = result.data[i] as Record<string, string>;
          const lineNum = i + 2; // 1-based + header

          if (!row.id || row.id.trim() === "") {
            parsedErrors.push({ line: lineNum, message: "Missing required field 'id'" });
            continue;
          }

          const user: ImportUser = {
            id: row.id.trim(),
          };

          if (row.displayname !== undefined && row.displayname !== "") {
            user.displayname = row.displayname;
          }

          if (row.password !== undefined && row.password !== "") {
            user.password = row.password;
          }

          // Parse boolean fields
          for (const field of BOOLEAN_FIELDS) {
            if (row[field] !== undefined && row[field] !== "") {
              const parsed = parseBooleanField(row[field]);
              if (parsed === undefined) {
                parsedErrors.push({
                  line: lineNum,
                  message: `Invalid value for '${field}': '${row[field]}'. Expected 'true' or 'false'.`,
                });
              } else {
                (user as Record<string, unknown>)[field] = parsed;
              }
            }
          }

          // Copy any extra fields
          for (const key of Object.keys(row)) {
            if (!["id", "displayname", "password", ...BOOLEAN_FIELDS].includes(key) && row[key] !== "") {
              user[key] = row[key];
            }
          }

          parsedUsers.push(user);
        }

        setData(parsedUsers);
        setErrors(parsedErrors);
        setIsLoading(false);
      },
      error: err => {
        setErrors([{ line: 0, message: err.message }]);
        setIsLoading(false);
      },
    });
  }, []);

  const reset = useCallback(() => {
    setData([]);
    setErrors([]);
    setIsLoading(false);
  }, []);

  return { data, errors, isLoading, parseFile, reset };
}
