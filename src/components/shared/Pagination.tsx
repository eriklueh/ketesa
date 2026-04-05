import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "~/components/ui/select";

export interface PaginationProps {
  page: number;
  perPage: number;
  total?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
  onPageChange: (page: number) => void;
  onPerPageChange?: (perPage: number) => void;
  rowsPerPageOptions?: number[];
  className?: string;
}

const defaultPerPageOptions = [10, 25, 50, 100];

/**
 * Pagination controls with per-page selector.
 * Replaces react-admin's Pagination.
 */
export function Pagination({
  page,
  perPage,
  total,
  hasNextPage,
  hasPreviousPage,
  onPageChange,
  onPerPageChange,
  rowsPerPageOptions = defaultPerPageOptions,
  className,
}: PaginationProps) {
  const from = (page - 1) * perPage + 1;
  const to = total !== undefined ? Math.min(page * perPage, total) : page * perPage;

  const canGoPrev = hasPreviousPage ?? page > 1;
  const canGoNext = hasNextPage ?? (total !== undefined ? page * perPage < total : false);

  const rangeLabel = total !== undefined ? `${from}\u2013${to} of ${total.toLocaleString()}` : `${from}\u2013${to}`;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-4 px-2 py-3 text-sm text-muted-foreground ${className || ""}`}
    >
      {/* Left: rows per page */}
      {onPerPageChange && (
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline">Rows per page:</span>
          <Select
            value={String(perPage)}
            onValueChange={value => {
              onPerPageChange(Number(value));
              onPageChange(1);
            }}
          >
            <SelectTrigger className="w-[70px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {rowsPerPageOptions.map(opt => (
                <SelectItem key={opt} value={String(opt)}>
                  {opt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Right: range + prev/next */}
      <div className="flex items-center gap-3">
        <span>{rangeLabel}</span>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            disabled={!canGoPrev}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
            className="h-8 w-8"
          >
            <ChevronLeft size={16} />
          </Button>
          <Button
            variant="outline"
            size="icon"
            disabled={!canGoNext}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
            className="h-8 w-8"
          >
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default Pagination;
