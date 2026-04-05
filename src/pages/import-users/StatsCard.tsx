import { Users, AlertCircle, CheckCircle2 } from "lucide-react";
import { useTranslate } from "../../i18n/provider";
import type { ImportUser } from "./types";

interface StatsCardProps {
  data: ImportUser[];
  parseErrors: { line: number; message: string }[];
}

export function StatsCard({ data, parseErrors }: StatsCardProps) {
  const translate = useTranslate();

  const totalRows = data.length + parseErrors.filter(e => e.line > 0).length;
  const validRows = data.length;
  const invalidRows = parseErrors.filter(e => e.line > 0).length;

  const guestCount = data.filter(u => u.is_guest === true).length;
  const adminCount = data.filter(u => u.admin === true).length;

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <h3 className="mb-3 text-sm font-semibold text-foreground">
        {translate("import_users.cards.importstats.header")}
      </h3>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2">
          <Users className="h-4 w-4 text-primary" />
          <div>
            <p className="text-lg font-semibold text-foreground">{totalRows}</p>
            <p className="text-xs text-muted-foreground">
              {translate("import_users.cards.importstats.users_total", { smart_count: totalRows })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2">
          <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
          <div>
            <p className="text-lg font-semibold text-foreground">{validRows}</p>
            <p className="text-xs text-muted-foreground">Valid rows</p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2">
          <AlertCircle className="h-4 w-4 text-destructive" />
          <div>
            <p className="text-lg font-semibold text-foreground">{invalidRows}</p>
            <p className="text-xs text-muted-foreground">Invalid rows</p>
          </div>
        </div>
      </div>

      {(guestCount > 0 || adminCount > 0) && (
        <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
          {adminCount > 0 && (
            <span>{translate("import_users.cards.importstats.admin_count", { smart_count: adminCount })}</span>
          )}
          {guestCount > 0 && (
            <span>{translate("import_users.cards.importstats.guest_count", { smart_count: guestCount })}</span>
          )}
        </div>
      )}
    </div>
  );
}
