import { useState, useCallback } from "react";
import { Calendar, Clock, CheckCircle2, XCircle, AlertTriangle, Loader2 } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import { JSONStringify } from "../../utils/safety";

interface ScheduledTaskRecord {
  id: string;
  action: string;
  status: string;
  timestamp_ms: number;
  resource_id: string | null;
  result: unknown;
  error: string | null;
}

const statusConfig: Record<string, { icon: React.ComponentType<{ size?: number; className?: string }>; colorClass: string }> = {
  scheduled: {
    icon: Clock,
    colorClass: "bg-zinc-500/10 text-zinc-700 dark:text-zinc-400 border-zinc-500/20",
  },
  active: {
    icon: Loader2,
    colorClass: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  },
  complete: {
    icon: CheckCircle2,
    colorClass: "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20",
  },
  cancelled: {
    icon: XCircle,
    colorClass: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20",
  },
  failed: {
    icon: AlertTriangle,
    colorClass: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
  },
};

function TaskStatusBadge({
  status,
  translate,
}: {
  status: string;
  translate: (key: string, opts?: Record<string, unknown>) => string;
}) {
  const config = statusConfig[status] || statusConfig.scheduled;
  const Icon = config.icon;
  return (
    <Badge variant="outline" className={`gap-1 text-[11px] font-medium px-1.5 py-0.5 ${config.colorClass}`}>
      <Icon size={11} className={status === "active" ? "animate-spin" : ""} />
      {translate(`resources.scheduled_tasks.status.${status}`, { _: status })}
    </Badge>
  );
}

export function ScheduledTasksList() {
  const translate = useTranslate();
  const locale = useLocale();
  useDocTitle(translate("resources.scheduled_tasks.name", { smart_count: 2 }));

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{ field: string; order: "ASC" | "DESC" }>({
    field: "id",
    order: "DESC",
  });
  const [filter] = useState<Record<string, unknown>>({});

  const { data, total, pageInfo, isLoading, error, refetch } = useResourceList({
    resource: "scheduled_tasks",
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

  /** Format a relative date */
  const formatDate = useCallback(
    (ts: number | undefined) => {
      if (!ts) return "\u2014";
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

  const columns: Column<ScheduledTaskRecord>[] = [
    {
      key: "id",
      header: translate("resources.scheduled_tasks.fields.id"),
      className: "w-[60px]",
      render: (value: string) => (
        <span className="text-xs font-medium text-muted-foreground tabular-nums">#{value}</span>
      ),
    },
    {
      key: "action",
      header: translate("resources.scheduled_tasks.fields.action"),
      className: "min-w-[150px]",
      render: (value: string) => (
        <span className="text-sm font-medium text-foreground">{value}</span>
      ),
    },
    {
      key: "status",
      header: translate("resources.scheduled_tasks.fields.status"),
      className: "w-[130px]",
      render: (value: string) => <TaskStatusBadge status={value} translate={translate} />,
    },
    {
      key: "timestamp_ms",
      header: translate("resources.scheduled_tasks.fields.timestamp"),
      className: "w-[140px]",
      render: (value: number) => {
        if (!value) return <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>;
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
      key: "resource_id",
      header: translate("resources.scheduled_tasks.fields.resource_id"),
      className: "min-w-[180px]",
      render: (value: string | null) =>
        value ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="truncate text-xs text-muted-foreground max-w-[200px] inline-block">{value}</span>
            </TooltipTrigger>
            <TooltipContent className="max-w-md break-all">{value}</TooltipContent>
          </Tooltip>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
    {
      key: "error",
      header: translate("resources.scheduled_tasks.fields.error"),
      className: "min-w-[120px]",
      render: (value: string | null) =>
        value ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="truncate text-xs text-destructive max-w-[200px] inline-block">{value}</span>
            </TooltipTrigger>
            <TooltipContent className="max-w-md break-all text-destructive">{value}</TooltipContent>
          </Tooltip>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
  ];

  return (
    <Card className="gap-0 py-4 overflow-hidden">
      <CardContent className="px-0 py-0">
        <ResourceList<ScheduledTaskRecord>
          inCard
          data={data as ScheduledTaskRecord[]}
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
          mobilePrimaryText={record => (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground tabular-nums">#{record.id}</span>
              <span className="font-medium text-sm">{record.action}</span>
              <TaskStatusBadge status={record.status} translate={translate} />
            </div>
          )}
          mobileSecondaryText={record => (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground tabular-nums">
                <Calendar size={10} />
                {formatDate(record.timestamp_ms)}
              </span>
              {record.resource_id && (
                <span className="text-[10px] text-muted-foreground truncate max-w-[200px]">
                  {record.resource_id}
                </span>
              )}
              {record.error && (
                <span className="text-[10px] text-destructive truncate max-w-[150px]">
                  {record.error}
                </span>
              )}
            </div>
          )}
        />
      </CardContent>
    </Card>
  );
}

export default ScheduledTasksList;
