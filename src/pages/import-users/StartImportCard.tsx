import { Loader2, Play } from "lucide-react";
import { useTranslate } from "../../i18n/provider";

interface StartImportCardProps {
  onStart: () => void;
  isImporting: boolean;
  progress: number;
  total: number;
  disabled: boolean;
}

export function StartImportCard({ onStart, isImporting, progress, total, disabled }: StartImportCardProps) {
  const translate = useTranslate();

  const pct = total > 0 ? Math.round((progress / total) * 100) : 0;

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <h3 className="mb-3 text-sm font-semibold text-foreground">
        {translate("import_users.cards.startImport.run_import")}
      </h3>

      {isImporting && (
        <div className="mb-3 flex flex-col gap-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {progress} / {total}
            </span>
            <span>{pct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onStart}
        disabled={disabled || isImporting}
        className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isImporting ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
        {translate("import_users.cards.startImport.run_import")}
      </button>
    </div>
  );
}
