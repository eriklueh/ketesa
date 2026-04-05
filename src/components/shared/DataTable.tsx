/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback } from "react";
import { ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";
import { cn } from "../../lib/utils";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "~/components/ui/table";
import { Checkbox } from "~/components/ui/checkbox";

export interface Column<T = any> {
  key: string;
  header: string;
  sortable?: boolean;
  render?: (value: any, record: T) => React.ReactNode;
  className?: string;
}

export interface DataTableProps<T = any> {
  data: T[];
  columns: Column<T>[];
  sort?: { field: string; order: "ASC" | "DESC" };
  onSort?: (field: string) => void;
  onRowClick?: (record: T) => void;
  isLoading?: boolean;
  selectedIds?: (string | number)[];
  onSelectionChange?: (ids: (string | number)[]) => void;
  rowKey?: string;
}

function getNestedValue(obj: any, path: string): any {
  return path.split(".").reduce((acc, part) => acc?.[part], obj);
}

/**
 * Generic sortable data table built with shadcn Table components.
 * Replaces react-admin's DatagridConfigurable.
 */
export function DataTable<T = any>({
  data,
  columns,
  sort,
  onSort,
  onRowClick,
  isLoading = false,
  selectedIds,
  onSelectionChange,
  rowKey = "id",
}: DataTableProps<T>) {
  const selectable = Boolean(onSelectionChange);
  const allIds = data.map(row => getNestedValue(row, rowKey));
  const allSelected = allIds.length > 0 && selectedIds?.length === allIds.length;
  const someSelected = (selectedIds?.length ?? 0) > 0 && !allSelected;

  const toggleAll = useCallback(() => {
    if (!onSelectionChange) return;
    onSelectionChange(allSelected ? [] : allIds);
  }, [allSelected, allIds, onSelectionChange]);

  const toggleRow = useCallback(
    (id: string | number) => {
      if (!onSelectionChange || !selectedIds) return;
      if (selectedIds.includes(id)) {
        onSelectionChange(selectedIds.filter(s => s !== id));
      } else {
        onSelectionChange([...selectedIds, id]);
      }
    },
    [selectedIds, onSelectionChange]
  );

  const renderSortIcon = (col: Column<T>) => {
    if (!col.sortable) return null;
    if (sort?.field === col.key) {
      return sort.order === "ASC" ? (
        <ArrowUp size={14} className="ml-1 inline-block" />
      ) : (
        <ArrowDown size={14} className="ml-1 inline-block" />
      );
    }
    return <ArrowUpDown size={14} className="ml-1 inline-block opacity-40" />;
  };

  /* ---------- Loading skeleton ---------- */
  if (isLoading) {
    const skeletonRows = 6;
    return (
      <div className="w-full">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 border-b border-border/60">
              {selectable && <TableHead className="w-10 px-4 py-3" />}
              {columns.map(col => (
                <TableHead
                  key={col.key}
                  className={cn(
                    "px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground",
                    col.className
                  )}
                >
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: skeletonRows }).map((_, i) => (
              <TableRow key={i} className="border-b border-border/40">
                {selectable && (
                  <TableCell className="px-4 py-3.5">
                    <div className="h-4 w-4 animate-pulse rounded bg-muted" />
                  </TableCell>
                )}
                {columns.map(col => (
                  <TableCell key={col.key} className={cn("px-4 py-3.5", col.className)}>
                    <div className="h-4 w-3/4 animate-pulse rounded-md bg-muted" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  /* ---------- Empty state ---------- */
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">No data to display.</div>
    );
  }

  /* ---------- Table ---------- */
  return (
    <div className="w-full">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50 border-b border-border/60 hover:bg-muted/50">
            {selectable && (
              <TableHead className="w-10 px-4 py-3">
                <Checkbox
                  checked={allSelected ? true : someSelected ? "indeterminate" : false}
                  onCheckedChange={toggleAll}
                  aria-label="Select all rows"
                />
              </TableHead>
            )}
            {columns.map(col => (
              <TableHead
                key={col.key}
                className={cn(
                  "px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground",
                  col.sortable && "cursor-pointer select-none hover:text-foreground transition-colors",
                  col.className
                )}
                onClick={col.sortable && onSort ? () => onSort(col.key) : undefined}
              >
                {col.header}
                {renderSortIcon(col)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map(row => {
            const id = getNestedValue(row, rowKey);
            const isSelected = selectedIds?.includes(id);
            return (
              <TableRow
                key={id}
                className={cn(
                  "transition-colors border-b border-border/40 last:border-0",
                  onRowClick && "cursor-pointer",
                  isSelected ? "bg-primary/[0.06]" : "hover:bg-muted/40"
                )}
                onClick={() => onRowClick?.(row)}
              >
                {selectable && (
                  <TableCell className="px-4 py-3">
                    <Checkbox
                      checked={isSelected ?? false}
                      onCheckedChange={() => toggleRow(id)}
                      onClick={(e: React.MouseEvent) => e.stopPropagation()}
                      aria-label={`Select row ${id}`}
                    />
                  </TableCell>
                )}
                {columns.map(col => {
                  const value = getNestedValue(row, col.key);
                  return (
                    <TableCell key={col.key} className={cn("px-4 py-3 text-foreground", col.className)}>
                      {col.render ? col.render(value, row) : (value ?? "\u2014")}
                    </TableCell>
                  );
                })}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

export default DataTable;
