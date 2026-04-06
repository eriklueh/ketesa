import { useState, useCallback } from "react";
import { AlertCircle, Calendar, CheckCircle2 } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { useTranslate, useLocale } from "../../i18n/provider";

interface DestinationRecord {
  id: string;
  destination: string;
  failure_ts: number | null;
  retry_last_ts: number | null;
  retry_interval: number | null;
  last_successful_stream_ordering: number | null;
}

export function DestinationsList() {
  const translate = useTranslate();
  const locale = useLocale();

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{ field: string; order: "ASC" | "DESC" }>({
    field: "destination",
    order: "ASC",
  });
  const [search, setSearch] = useState("");

  const filter = search ? { destination: search } : {};

  const { data, total, pageInfo, isLoading, error, refetch } = useResourceList({
    resource: "destinations",
    pagination: { page, perPage },
    sort,
    filter,
  });

  const handleSort = useCallback((field: string) => {
    setSort(prev => ({
      field,
      order: prev.field === field && prev.order === "ASC" ? "DESC" : "ASC",
    }));
  }, []);

  /** Format a relative date or fall back to short date */
  const formatDate = useCallback(
    (ts: number | null | undefined) => {
      if (!ts || ts === 0) return "\u2014";
      const date = new Date(ts);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffDays === 0) return "Today";
      if (diffDays === 1) return "Yesterday";
      if (diffDays < 30) return `${diffDays}d ago`;

      return date.toLocaleDateString(locale, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    },
    [locale]
  );

  const columns: Column<DestinationRecord>[] = [
    {
      key: "destination",
      header: translate("resources.destinations.fields.destination"),
      sortable: true,
      className: "min-w-[200px]",
      render: (value: string, record: DestinationRecord) => {
        const hasError = record.retry_last_ts && record.retry_last_ts > 0;
        return (
          <div className="flex items-center gap-2">
            {hasError ? (
              <AlertCircle size={14} className="shrink-0 text-destructive" />
            ) : (
              <CheckCircle2 size={14} className="shrink-0 text-green-600 dark:text-green-400 opacity-60" />
            )}
            <span className="truncate font-medium text-sm text-foreground">{value}</span>
          </div>
        );
      },
    },
    {
      key: "failure_ts",
      header: translate("resources.destinations.fields.failure_ts"),
      sortable: true,
      className: "w-[140px]",
      render: (value: number | null) => {
        if (!value || value === 0) return <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>;
        const fullDate = new Date(value).toLocaleString(locale);
        return (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center gap-1.5 text-destructive text-xs tabular-nums">
                <Calendar size={12} className="shrink-0 opacity-50" />
                {formatDate(value)}
              </span>
            </TooltipTrigger>
            <TooltipContent>{fullDate}</TooltipContent>
          </Tooltip>
        );
      },
    },
    {
      key: "retry_last_ts",
      header: translate("resources.destinations.fields.retry_last_ts"),
      sortable: true,
      className: "w-[140px]",
      render: (value: number | null) => {
        if (!value || value === 0) return <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>;
        const fullDate = new Date(value).toLocaleString(locale);
        return (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs tabular-nums">
                <Calendar size={12} className="shrink-0 opacity-50" />
                {formatDate(value)}
              </span>
            </TooltipTrigger>
            <TooltipContent>{fullDate}</TooltipContent>
          </Tooltip>
        );
      },
    },
    {
      key: "retry_interval",
      header: translate("resources.destinations.fields.retry_interval"),
      sortable: true,
      className: "w-[120px]",
      render: (value: number | null) =>
        value ? (
          <span className="text-xs text-muted-foreground tabular-nums">{value.toLocaleString()}ms</span>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
    {
      key: "last_successful_stream_ordering",
      header: translate("resources.destinations.fields.last_successful_stream_ordering"),
      sortable: true,
      className: "w-[120px]",
      render: (value: number | null) =>
        value != null ? (
          <span className="text-xs text-muted-foreground tabular-nums">{value.toLocaleString()}</span>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
  ];

  return (
    <Card className="gap-0 py-4 overflow-hidden">
      <CardContent className="px-0 py-0">
        <ResourceList<DestinationRecord>
          inCard
          data={data as DestinationRecord[]}
          total={total}
          pageInfo={pageInfo}
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
          columns={columns}
          rowKey="id"
          page={page}
          perPage={perPage}
          onPageChange={setPage}
          onPerPageChange={setPerPage}
          rowsPerPageOptions={[10, 25, 50, 100, 500, 1000]}
          sort={sort}
          onSort={handleSort}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder={translate("resources.destinations.fields.destination")}
          mobilePrimaryText={record => (
            <div className="flex items-center gap-2">
              {record.retry_last_ts && record.retry_last_ts > 0 ? (
                <AlertCircle size={14} className="shrink-0 text-destructive" />
              ) : (
                <CheckCircle2 size={14} className="shrink-0 text-green-600 dark:text-green-400 opacity-60" />
              )}
              <span className="truncate font-medium text-sm">{record.destination}</span>
            </div>
          )}
          mobileSecondaryText={record =>
            record.failure_ts ? (
              <span className="inline-flex items-center gap-1.5 text-[10px] text-destructive">
                <Calendar size={10} />
                {formatDate(record.failure_ts)}
              </span>
            ) : (
              <span className="text-[10px] text-muted-foreground/50">{"\u2014"}</span>
            )
          }
        />
      </CardContent>
    </Card>
  );
}

export default DestinationsList;
