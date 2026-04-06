import { useState } from "react";
import { Calendar, Monitor } from "lucide-react";

import { useResourceManyRef } from "../../../hooks/useResourceManyRef";
import { useTranslate, useLocale } from "../../../i18n/provider";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { Pagination } from "../../../components/shared/Pagination";
import { EmptyState } from "../../../components/shared/EmptyState";
import { Card, CardContent } from "../../../components/ui/card";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../../components/ui/tooltip";

interface DeviceRecord {
  id: string;
  device_id: string;
  display_name?: string;
  last_seen_ip?: string;
  last_seen_ts?: number;
  last_seen_user_agent?: string;
  dehydrated?: boolean;
}

interface DevicesTabProps {
  userId: string;
}

export function DevicesTab({ userId }: DevicesTabProps) {
  const translate = useTranslate();
  const locale = useLocale();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const { data, total, isLoading } = useResourceManyRef({
    resource: "devices",
    target: "user_id",
    id: userId,
    pagination: { page, perPage },
    sort: { field: "device_id", order: "ASC" },
  });

  const formatDate = (ts: number | undefined) => {
    if (!ts) return "\u2014";
    const date = new Date(ts);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 30) return `${diffDays}d ago`;
    return date.toLocaleDateString(locale, { year: "numeric", month: "short", day: "numeric" });
  };

  const columns: Column<DeviceRecord>[] = [
    {
      key: "device_id",
      header: translate("resources.devices.fields.device_id"),
      className: "min-w-[180px]",
      render: (value: string, record: DeviceRecord) => (
        <div className="flex items-center gap-2">
          <Monitor size={14} className="shrink-0 text-muted-foreground opacity-50" />
          <div className="flex flex-col min-w-0">
            <span className="truncate text-sm font-medium text-foreground max-w-[220px]">
              {record.display_name || value}
            </span>
            {record.display_name && (
              <span className="truncate text-xs text-muted-foreground font-mono max-w-[220px]" title={value}>
                {value}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "last_seen_ip",
      header: translate("resources.devices.fields.last_seen_ip"),
      className: "w-[130px]",
      render: (value: string | undefined) =>
        value ? (
          <span className="text-xs text-muted-foreground font-mono">{value}</span>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
    {
      key: "last_seen_ts",
      header: translate("resources.devices.fields.last_seen_ts"),
      className: "w-[120px]",
      render: (value: number | undefined) => {
        if (!value) return <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>;
        const fullDate = new Date(value).toLocaleString(locale);
        return (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs tabular-nums">
                <Calendar size={11} className="shrink-0 opacity-50" />
                {formatDate(value)}
              </span>
            </TooltipTrigger>
            <TooltipContent>{fullDate}</TooltipContent>
          </Tooltip>
        );
      },
    },
  ];

  if (!isLoading && (!data || data.length === 0)) {
    return <EmptyState />;
  }

  return (
    <Card className="gap-0 py-0 overflow-hidden">
      <CardContent className="p-0">
        <DataTable<DeviceRecord>
          data={(data as DeviceRecord[]) ?? []}
          columns={columns}
          rowKey="device_id"
          isLoading={isLoading}
        />
      </CardContent>
      {(total ?? 0) > 0 && (
        <div className="border-t border-border/60 px-2">
          <Pagination
            page={page}
            perPage={perPage}
            total={total}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            rowsPerPageOptions={[10, 25, 50, 100]}
          />
        </div>
      )}
    </Card>
  );
}

export default DevicesTab;
