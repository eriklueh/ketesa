import { CheckCircle2, SkipForward, AlertTriangle } from "lucide-react";
import { useTranslate } from "../../i18n/provider";
import type { ImportResult } from "./types";

interface ResultsCardProps {
  result: ImportResult;
}

export function ResultsCard({ result }: ResultsCardProps) {
  const translate = useTranslate();

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <h3 className="mb-3 text-sm font-semibold text-foreground">{translate("import_users.cards.results.header")}</h3>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2">
          <div>
            <p className="text-lg font-semibold text-foreground">{result.total}</p>
            <p className="text-xs text-muted-foreground">
              {translate("import_users.cards.results.total", { smart_count: result.total })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-green-300 bg-green-50 px-3 py-2 dark:border-green-700 dark:bg-green-950/30">
          <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
          <div>
            <p className="text-lg font-semibold text-green-800 dark:text-green-200">{result.created}</p>
            <p className="text-xs text-green-700 dark:text-green-300">Created</p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-blue-300 bg-blue-50 px-3 py-2 dark:border-blue-700 dark:bg-blue-950/30">
          <CheckCircle2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <div>
            <p className="text-lg font-semibold text-blue-800 dark:text-blue-200">{result.updated}</p>
            <p className="text-xs text-blue-700 dark:text-blue-300">Updated</p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2">
          <SkipForward className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="text-lg font-semibold text-foreground">{result.skipped}</p>
            <p className="text-xs text-muted-foreground">
              {translate("import_users.cards.results.skipped", { smart_count: result.skipped })}
            </p>
          </div>
        </div>
      </div>

      {result.errors.length > 0 && (
        <div className="mt-3 flex items-center gap-2 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4" />
          {translate("import_users.cards.results.with_error", { smart_count: result.errors.length })}
        </div>
      )}
    </div>
  );
}
