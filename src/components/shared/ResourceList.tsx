/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "../ui/button";
import { cn } from "../../lib/utils";
import { DataTable, type Column } from "./DataTable";
import { MobileList } from "./MobileList";
import { Pagination } from "./Pagination";
import { SearchInput } from "./SearchInput";
import { EmptyState } from "./EmptyState";

export type { Column };

export interface ResourceListProps<T = any> {
  // Data
  data: T[];
  total?: number;
  pageInfo?: { hasPreviousPage: boolean; hasNextPage: boolean };
  isLoading: boolean;
  error?: Error | null;
  onRetry?: () => void;

  // Table config
  columns: Column<T>[];
  rowKey?: string;
  onRowClick?: (record: T) => void;

  // Pagination
  page: number;
  perPage: number;
  onPageChange: (page: number) => void;
  onPerPageChange?: (perPage: number) => void;
  rowsPerPageOptions?: number[];

  // Sort
  sort?: { field: string; order: "ASC" | "DESC" };
  onSort?: (field: string) => void;

  // Search
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;

  // Filters (extra content rendered between search and table)
  filters?: React.ReactNode;

  // Actions (rendered top-right)
  actions?: React.ReactNode;

  // Bulk selection
  selectedIds?: (string | number)[];
  onSelectionChange?: (ids: (string | number)[]) => void;
  bulkActions?: React.ReactNode;

  // Mobile
  mobilePrimaryText?: (record: T) => React.ReactNode;
  mobileSecondaryText?: (record: T) => React.ReactNode;

  // Title
  title?: string;

  // When true, adds horizontal padding to toolbar/filters/pagination
  // while keeping the table edge-to-edge. Use when wrapping in a Card.
  inCard?: boolean;
}

/**
 * Determines whether the viewport is "mobile" (<768px).
 * Re-evaluates on window resize.
 */
function useIsMobile(breakpoint = 768): boolean {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < breakpoint : false
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);

    setIsMobile(mql.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, [breakpoint]);

  return isMobile;
}

/**
 * High-level resource list that composes SearchInput, DataTable / MobileList,
 * Pagination, and empty / error states.
 * Replaces react-admin's List + Datagrid combination.
 */
export function ResourceList<T = any>({
  data,
  total,
  pageInfo,
  isLoading,
  error,
  onRetry,
  columns,
  rowKey = "id",
  onRowClick,
  page,
  perPage,
  onPageChange,
  onPerPageChange,
  rowsPerPageOptions,
  sort,
  onSort,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  filters,
  actions,
  selectedIds,
  onSelectionChange,
  bulkActions,
  mobilePrimaryText,
  mobileSecondaryText,
  title,
  inCard = false,
}: ResourceListProps<T>) {
  const isMobile = useIsMobile();
  const sectionPx = inCard ? "px-3 sm:px-4" : "";

  const hasSearch = onSearchChange !== undefined;
  const hasSelection = (selectedIds?.length ?? 0) > 0;
  const showPagination = data.length > 0 || (total !== undefined && total > 0);

  /* Default mobile primary text: first column value */
  const defaultPrimaryText = useCallback(
    (record: T) => {
      const col = columns[0];
      if (!col) return null;
      const value = (record as any)?.[col.key];
      return col.render ? col.render(value, record) : (value ?? "\u2014");
    },
    [columns]
  );

  /* Default mobile secondary text: second column value */
  const defaultSecondaryText = useCallback(
    (record: T) => {
      const col = columns[1];
      if (!col) return null;
      const value = (record as any)?.[col.key];
      return col.render ? col.render(value, record) : (value ?? "\u2014");
    },
    [columns]
  );

  return (
    <div className="flex flex-col gap-4">
      {/* ---------- Header: title + actions ---------- */}
      {(title || actions) && (
        <div className={cn("flex flex-wrap items-center justify-between gap-3", sectionPx)}>
          {title && <h2 className="text-lg font-semibold text-foreground">{title}</h2>}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}

      {/* ---------- Search + filters ---------- */}
      {(hasSearch || filters) && (
        <div className={cn("flex flex-wrap items-center gap-3", sectionPx)}>
          {hasSearch && (
            <SearchInput
              value={searchValue ?? ""}
              onChange={onSearchChange!}
              placeholder={searchPlaceholder}
              className="w-full md:w-72"
            />
          )}
          {filters}
        </div>
      )}

      {/* ---------- Bulk actions ---------- */}
      {hasSelection && bulkActions && (
        <div
          className={cn(
            "flex items-center gap-3 rounded-md border px-4 py-2",
            "border-primary/30 bg-primary/5",
            sectionPx
          )}
        >
          <span className="text-sm font-medium text-foreground">{selectedIds!.length} selected</span>
          <div className="flex items-center gap-2">{bulkActions}</div>
        </div>
      )}

      {/* ---------- Error state ---------- */}
      {error && (
        <div
          className={cn(
            "flex items-center gap-2 rounded-md border px-4 py-3 text-sm",
            "border-destructive/30 bg-destructive/5 text-destructive",
            sectionPx
          )}
        >
          <AlertCircle size={16} className="shrink-0" />
          <span className="flex-1">{error.message || "An error occurred while loading data."}</span>
          {onRetry && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="shrink-0 text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
            >
              <RefreshCw size={14} />
            </Button>
          )}
        </div>
      )}

      {/* ---------- Data view ---------- */}
      {!error && !isLoading && data.length === 0 ? (
        <EmptyState />
      ) : isMobile ? (
        <MobileList
          data={data}
          primaryText={mobilePrimaryText ?? defaultPrimaryText}
          secondaryText={mobileSecondaryText ?? defaultSecondaryText}
          onClick={onRowClick}
          rowKey={rowKey}
          isLoading={isLoading}
        />
      ) : (
        <DataTable
          data={data}
          columns={columns}
          sort={sort}
          onSort={onSort}
          onRowClick={onRowClick}
          isLoading={isLoading}
          selectedIds={selectedIds}
          onSelectionChange={onSelectionChange}
          rowKey={rowKey}
        />
      )}

      {/* ---------- Pagination ---------- */}
      {showPagination && (
        <Pagination
          className={sectionPx}
          page={page}
          perPage={perPage}
          total={total}
          hasNextPage={pageInfo?.hasNextPage}
          hasPreviousPage={pageInfo?.hasPreviousPage}
          onPageChange={onPageChange}
          onPerPageChange={onPerPageChange}
          rowsPerPageOptions={rowsPerPageOptions}
        />
      )}
    </div>
  );
}

export default ResourceList;
