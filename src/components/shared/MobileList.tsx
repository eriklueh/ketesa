/* eslint-disable @typescript-eslint/no-explicit-any */
import { cn } from "../../lib/utils";

export interface MobileListProps<T = any> {
  data: T[];
  primaryText: (record: T) => React.ReactNode;
  secondaryText?: (record: T) => React.ReactNode;
  tertiaryText?: (record: T) => React.ReactNode;
  leftIcon?: (record: T) => React.ReactNode;
  onClick?: (record: T) => void;
  rowKey?: string;
  isLoading?: boolean;
}

function getNestedValue(obj: any, path: string): any {
  return path.split(".").reduce((acc, part) => acc?.[part], obj);
}

/**
 * Card-based list for mobile viewports.
 * Replaces react-admin's SimpleList.
 */
export function MobileList<T = any>({
  data,
  primaryText,
  secondaryText,
  tertiaryText,
  leftIcon,
  onClick,
  rowKey = "id",
  isLoading = false,
}: MobileListProps<T>) {
  /* ---------- Loading skeleton ---------- */
  if (isLoading) {
    const skeletonRows = 5;
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: skeletonRows }).map((_, i) => (
          <div key={i} className={cn("flex items-center gap-3 rounded-md border px-4 py-3", "border-border bg-card")}>
            {/* Icon placeholder */}
            <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-muted" />

            {/* Text placeholders */}
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
            </div>

            {/* Tertiary placeholder */}
            <div className="h-3 w-12 shrink-0 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    );
  }

  /* ---------- Empty state ---------- */
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-md border border-border py-12 text-sm text-muted-foreground">
        No data to display.
      </div>
    );
  }

  /* ---------- List ---------- */
  return (
    <div className="flex flex-col gap-2">
      {data.map(record => {
        const id = getNestedValue(record, rowKey);
        return (
          <div
            key={id}
            role={onClick ? "button" : undefined}
            tabIndex={onClick ? 0 : undefined}
            onClick={() => onClick?.(record)}
            onKeyDown={e => {
              if (onClick && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                onClick(record);
              }
            }}
            className={cn(
              "flex items-center gap-3 rounded-md border px-4 py-3 transition-colors",
              "border-border bg-card text-card-foreground",
              onClick && "cursor-pointer hover:bg-muted/50",
              "focus:outline-none focus:ring-2 focus:ring-ring"
            )}
          >
            {/* Left icon / avatar */}
            {leftIcon && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                {leftIcon(record)}
              </div>
            )}

            {/* Text content */}
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-semibold text-foreground">{primaryText(record)}</span>
              {secondaryText && <span className="truncate text-xs text-muted-foreground">{secondaryText(record)}</span>}
            </div>

            {/* Tertiary text (right-aligned) */}
            {tertiaryText && <span className="shrink-0 text-xs text-muted-foreground">{tertiaryText(record)}</span>}
          </div>
        );
      })}
    </div>
  );
}

export default MobileList;
