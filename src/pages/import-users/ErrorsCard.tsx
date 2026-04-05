import { AlertCircle } from "lucide-react";
import { useTranslate } from "../../i18n/provider";

interface ImportError {
  line: number;
  id: string;
  error: string;
}

interface ErrorsCardProps {
  errors: ImportError[];
}

export function ErrorsCard({ errors }: ErrorsCardProps) {
  const translate = useTranslate();

  if (errors.length === 0) return null;

  return (
    <div className="rounded-lg border border-destructive/30 bg-destructive/[0.03] p-4">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-destructive">
        <AlertCircle className="h-4 w-4" />
        {translate("import_users.error.error")} ({errors.length})
      </h3>

      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-lg border border-border sm:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted">
              <th className="px-4 py-2 text-left font-medium text-muted-foreground">Line</th>
              <th className="px-4 py-2 text-left font-medium text-muted-foreground">User ID</th>
              <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                {translate("import_users.error.error")}
              </th>
            </tr>
          </thead>
          <tbody>
            {errors.map((err, i) => (
              <tr key={`${err.line}-${i}`} className="border-b border-border last:border-0">
                <td className="px-4 py-2 font-mono text-xs text-foreground">{err.line}</td>
                <td className="px-4 py-2 font-mono text-xs text-foreground">{err.id || "\u2014"}</td>
                <td className="px-4 py-2 text-xs text-destructive">{err.error}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="flex flex-col gap-2 sm:hidden">
        {errors.map((err, i) => (
          <div key={`${err.line}-${i}`} className="rounded-md border border-border bg-background p-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-muted-foreground">Line {err.line}</span>
              {err.id && <span className="font-mono text-xs text-foreground">{err.id}</span>}
            </div>
            <p className="mt-1 text-xs text-destructive">{err.error}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
