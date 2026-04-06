import { useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Calendar, Flag, MessageSquare } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { useTranslate, useLocale } from "../../i18n/provider";

interface ReportRecord {
  id: number;
  event_id: string;
  room_id: string;
  sender: string;
  reason: string;
  score: number | null;
  received_ts: number;
  user_id: string;
  name: string;
}

export function ReportsList() {
  const translate = useTranslate();
  const locale = useLocale();
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{ field: string; order: "ASC" | "DESC" }>({
    field: "received_ts",
    order: "DESC",
  });

  const { data, total, pageInfo, isLoading, error, refetch } = useResourceList({
    resource: "reports",
    pagination: { page, perPage },
    sort,
    filter: {},
  });

  const handleSort = useCallback((field: string) => {
    setSort(prev => ({
      field,
      order: prev.field === field && prev.order === "ASC" ? "DESC" : "ASC",
    }));
  }, []);

  const handleRowClick = useCallback(
    (record: ReportRecord) => {
      void navigate({ to: "/reports/$reportId", params: { reportId: String(record.id) } });
    },
    [navigate]
  );

  /** Format a relative date like "2 days ago" or fall back to short date */
  const formatDate = useCallback(
    (ts: number | undefined) => {
      if (!ts) return "\u2014";
      const date = new Date(ts);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffDays === 0) return translate("resources.users.fields.date_today") || "Today";
      if (diffDays === 1) return translate("resources.users.fields.date_yesterday") || "Yesterday";
      if (diffDays < 30) return `${diffDays}d ago`;

      return date.toLocaleDateString(locale, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    },
    [locale, translate]
  );

  const columns: Column<ReportRecord>[] = [
    {
      key: "id",
      header: translate("resources.reports.fields.id"),
      className: "w-[60px]",
      render: (value: number) => (
        <span className="text-xs font-medium text-muted-foreground tabular-nums">#{value}</span>
      ),
    },
    {
      key: "sender",
      header: translate("resources.reports.fields.sender"),
      className: "min-w-[180px]",
      render: (value: string) => (
        <span className="truncate text-sm font-medium text-foreground max-w-[200px] inline-block" title={value}>
          {value ?? "\u2014"}
        </span>
      ),
    },
    {
      key: "room_id",
      header: translate("resources.rooms.fields.room_id"),
      className: "min-w-[180px]",
      render: (value: string) => (
        <span className="truncate text-xs text-muted-foreground max-w-[200px] inline-block" title={value}>
          {value}
        </span>
      ),
    },
    {
      key: "reason",
      header: translate("resources.reports.fields.reason"),
      className: "min-w-[200px]",
      render: (value: string) =>
        value ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="line-clamp-1 text-sm max-w-xs">{value}</span>
            </TooltipTrigger>
            <TooltipContent className="max-w-sm">{value}</TooltipContent>
          </Tooltip>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
    {
      key: "score",
      header: translate("resources.reports.fields.score"),
      className: "w-[80px]",
      render: (value: number | null) =>
        value != null ? (
          <Badge
            variant="outline"
            className={`text-[11px] font-medium px-1.5 py-0.5 tabular-nums ${
              value < -50
                ? "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20"
                : value < 0
                ? "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20"
                : "bg-zinc-500/10 text-zinc-700 dark:text-zinc-400 border-zinc-500/20"
            }`}
          >
            {value}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
    {
      key: "received_ts",
      header: translate("resources.reports.fields.received_ts"),
      sortable: true,
      className: "w-[140px]",
      render: (value: number) => {
        const fullDate = value ? new Date(value).toLocaleString(locale) : "";
        return (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs tabular-nums">
                <Calendar size={12} className="shrink-0 opacity-50" />
                {formatDate(value)}
              </span>
            </TooltipTrigger>
            {fullDate && <TooltipContent>{fullDate}</TooltipContent>}
          </Tooltip>
        );
      },
    },
  ];

  return (
    <Card className="gap-0 py-4 overflow-hidden">
      <CardContent className="px-0 py-0">
        <ResourceList<ReportRecord>
          inCard
          data={data as ReportRecord[]}
          total={total}
          pageInfo={pageInfo}
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
          columns={columns}
          rowKey="id"
          onRowClick={handleRowClick}
          page={page}
          perPage={perPage}
          onPageChange={setPage}
          onPerPageChange={setPerPage}
          rowsPerPageOptions={[10, 25, 50, 100, 500, 1000]}
          sort={sort}
          onSort={handleSort}
          mobilePrimaryText={record => (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground tabular-nums">#{record.id}</span>
              <span className="truncate font-medium text-sm">{record.name || record.room_id}</span>
            </div>
          )}
          mobileSecondaryText={record => (
            <div className="flex items-center gap-1.5 flex-wrap">
              {record.reason && (
                <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground truncate max-w-[200px]">
                  <MessageSquare size={10} />
                  {record.reason}
                </span>
              )}
              {record.score != null && (
                <Badge
                  variant="outline"
                  className={`h-5 text-[10px] px-1.5 tabular-nums ${
                    record.score < -50
                      ? "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20"
                      : "bg-zinc-500/10 text-zinc-700 dark:text-zinc-400 border-zinc-500/20"
                  }`}
                >
                  {record.score}
                </Badge>
              )}
              <span className="text-[10px] text-muted-foreground ml-auto tabular-nums">
                {formatDate(record.received_ts)}
              </span>
            </div>
          )}
        />
      </CardContent>
    </Card>
  );
}

export default ReportsList;
