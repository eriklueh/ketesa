import { useState } from "react";
import { Loader2, ChevronRight, ChevronDown, Copy, Check } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { useDataProvider } from "../../../hooks/useDataProvider";
import { useTranslate } from "../../../i18n/provider";
import { useNotify } from "../../../hooks/useNotify";
import { EmptyState } from "../../../components/shared/EmptyState";
import { Card, CardContent } from "~/components/ui/card";
import { Badge } from "~/components/ui/badge";
import { cn } from "~/lib/utils";

interface AccountDataTabProps {
  record: Record<string, unknown>;
}

/** A single collapsible JSON entry (key → value) */
function JsonEntry({ entryKey, value }: { entryKey: string; value: unknown }) {
  const [expanded, setExpanded] = useState(false);
  const notify = useNotify();
  const [copied, setCopied] = useState(false);

  const jsonStr = JSON.stringify(value, null, 2);
  const isObject = typeof value === "object" && value !== null;
  const summary = isObject
    ? Array.isArray(value)
      ? `[${value.length} items]`
      : `{${Object.keys(value).length} keys}`
    : String(value);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(jsonStr);
      setCopied(true);
      notify("Copied to clipboard", { type: "success", raw: true });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify("Failed to copy", { type: "error", raw: true });
    }
  };

  return (
    <div className="border-b border-border/40 last:border-0">
      <button
        type="button"
        onClick={() => setExpanded(prev => !prev)}
        className="flex items-center gap-2 w-full px-3 py-2 text-left hover:bg-accent/50 transition-colors group"
      >
        {isObject ? (
          expanded ? (
            <ChevronDown size={14} className="shrink-0 text-muted-foreground" />
          ) : (
            <ChevronRight size={14} className="shrink-0 text-muted-foreground" />
          )
        ) : (
          <span className="w-3.5 shrink-0" />
        )}
        <span className="text-xs font-medium text-foreground font-mono truncate">{entryKey}</span>
        {!expanded && (
          <span className="text-[10px] text-muted-foreground/60 truncate ml-auto mr-1 font-mono max-w-[200px]">
            {summary}
          </span>
        )}
        <button
          type="button"
          onClick={handleCopy}
          className="shrink-0 rounded p-0.5 text-muted-foreground/30 opacity-0 group-hover:opacity-100 hover:text-foreground hover:bg-accent transition-all"
          aria-label="Copy value"
        >
          {copied ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
        </button>
      </button>
      {expanded && (
        <div className="px-3 pb-2 pl-8">
          <pre className="text-[11px] text-foreground/80 font-mono whitespace-pre-wrap break-all bg-muted/40 rounded-md p-2.5 max-h-[300px] overflow-auto">
            {jsonStr}
          </pre>
        </div>
      )}
    </div>
  );
}

/** Card with collapsible JSON entries */
function JsonSection({
  title,
  data,
  count,
}: {
  title: string;
  data: Record<string, unknown>;
  count: number;
}) {
  const entries = Object.entries(data);

  return (
    <Card className="gap-0 py-0 overflow-hidden">
      <div className="flex items-center justify-between border-b border-border/60 bg-muted/50 px-3 py-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</span>
        <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-normal tabular-nums">
          {count} {count === 1 ? "key" : "keys"}
        </Badge>
      </div>
      <CardContent className="p-0">
        {entries.map(([key, value]) => (
          <JsonEntry key={key} entryKey={key} value={value} />
        ))}
      </CardContent>
    </Card>
  );
}

export function AccountDataTab({ record }: AccountDataTabProps) {
  const translate = useTranslate();
  const dataProvider = useDataProvider();
  const userId = record.id as string;

  const { data, isLoading, error } = useQuery({
    queryKey: ["accountData", userId],
    queryFn: () => dataProvider.getAccountData(userId),
    enabled: !!userId,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        {(error as Error).message || translate("ra.notification.http_error")}
      </div>
    );
  }

  const accountData = data?.account_data;
  const globalData = (accountData?.global ?? {}) as Record<string, unknown>;
  const roomsData = (accountData?.rooms ?? {}) as Record<string, unknown>;

  const globalCount = Object.keys(globalData).length;
  const roomsCount = Object.keys(roomsData).length;

  if (globalCount === 0 && roomsCount === 0) {
    return <EmptyState />;
  }

  return (
    <div className="flex flex-col gap-4">
      {globalCount > 0 && (
        <JsonSection title="Global" data={globalData} count={globalCount} />
      )}
      {roomsCount > 0 && (
        <JsonSection title="Rooms" data={roomsData} count={roomsCount} />
      )}
    </div>
  );
}

export default AccountDataTab;
