import { useCallback } from "react";
import { Copy, Check } from "lucide-react";
import { useState } from "react";

import { Tooltip, TooltipTrigger, TooltipContent } from "~/components/ui/tooltip";
import { useNotify } from "~/hooks/useNotify";
import { cn } from "~/lib/utils";

interface CopyableIdProps {
  value: string;
  className?: string;
  mono?: boolean;
}

/**
 * Displays a value with a small copy-to-clipboard button.
 * Used for long Matrix IDs (user IDs, room IDs, event IDs, etc.)
 */
export function CopyableId({ value, className, mono = true }: CopyableIdProps) {
  const notify = useNotify();
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      try {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        notify("Copied to clipboard", { type: "success", raw: true });
        setTimeout(() => setCopied(false), 2000);
      } catch {
        notify("Failed to copy", { type: "error", raw: true });
      }
    },
    [value, notify]
  );

  if (!value) {
    return <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>;
  }

  return (
    <span className={cn("inline-flex items-center gap-1 min-w-0 group", className)}>
      <span className={cn("break-all", mono && "font-mono")}>{value}</span>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={handleCopy}
            className="shrink-0 rounded p-0.5 text-muted-foreground/40 opacity-0 group-hover:opacity-100 hover:text-foreground hover:bg-accent transition-all focus:opacity-100 focus:outline-none focus:ring-1 focus:ring-ring"
            aria-label="Copy to clipboard"
          >
            {copied ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
          </button>
        </TooltipTrigger>
        <TooltipContent>{copied ? "Copied!" : "Copy"}</TooltipContent>
      </Tooltip>
    </span>
  );
}

export default CopyableId;
