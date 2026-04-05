import { useTranslate } from "../../i18n/provider";
import type { ConflictMode } from "./types";

interface ConflictModeCardProps {
  mode: ConflictMode;
  onChange: (mode: ConflictMode) => void;
}

export function ConflictModeCard({ mode, onChange }: ConflictModeCardProps) {
  const translate = useTranslate();

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <h3 className="mb-3 text-sm font-semibold text-foreground">{translate("import_users.cards.conflicts.header")}</h3>

      <div className="flex flex-col gap-2">
        <label className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 transition-colors hover:bg-accent/30">
          <input
            type="radio"
            name="conflictMode"
            value="skip"
            checked={mode === "skip"}
            onChange={() => onChange("skip")}
            className="h-4 w-4 accent-primary"
          />
          <span className="text-sm text-foreground">{translate("import_users.cards.conflicts.mode.skip")}</span>
        </label>

        <label className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 transition-colors hover:bg-accent/30">
          <input
            type="radio"
            name="conflictMode"
            value="update"
            checked={mode === "update"}
            onChange={() => onChange("update")}
            className="h-4 w-4 accent-primary"
          />
          <span className="text-sm text-foreground">{translate("import_users.cards.ids.mode.update")}</span>
        </label>
      </div>
    </div>
  );
}
