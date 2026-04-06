import { useState } from "react";
import { Bell, Globe, Smartphone } from "lucide-react";

import { useResourceManyRef } from "../../../hooks/useResourceManyRef";
import { useTranslate } from "../../../i18n/provider";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { Pagination } from "../../../components/shared/Pagination";
import { EmptyState } from "../../../components/shared/EmptyState";
import { Card, CardContent } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../../components/ui/tooltip";

interface PusherRecord {
  id: string;
  kind: string;
  app_display_name: string;
  app_id: string;
  device_display_name: string;
  pushkey: string;
  lang: string;
  data: { url?: string; format?: string };
}

interface PushersTabProps {
  record: Record<string, unknown>;
}

export function PushersTab({ record }: PushersTabProps) {
  const translate = useTranslate();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const { data, total, isLoading } = useResourceManyRef({
    resource: "pushers",
    target: "user_id",
    id: record.id as string,
    pagination: { page, perPage },
    sort: { field: "id", order: "ASC" },
  });

  const columns: Column<PusherRecord>[] = [
    {
      key: "app_display_name",
      header: translate("resources.pushers.fields.app_display_name"),
      className: "min-w-[180px]",
      render: (value: string | undefined, pusher: PusherRecord) => (
        <div className="flex items-center gap-2">
          {pusher.kind === "http" ? (
            <Globe size={14} className="shrink-0 text-muted-foreground opacity-50" />
          ) : (
            <Smartphone size={14} className="shrink-0 text-muted-foreground opacity-50" />
          )}
          <div className="flex flex-col min-w-0">
            <span className="truncate text-sm font-medium text-foreground">
              {value || pusher.app_id || "\u2014"}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {pusher.device_display_name || "\u2014"}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "kind",
      header: translate("resources.pushers.fields.kind"),
      className: "w-[80px]",
      render: (value: string) => (
        <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-normal">
          {value}
        </Badge>
      ),
    },
    {
      key: "pushkey",
      header: translate("resources.pushers.fields.pushkey"),
      className: "min-w-[150px]",
      render: (value: string | undefined) =>
        value ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="truncate text-xs text-muted-foreground font-mono max-w-[200px] inline-block">{value}</span>
            </TooltipTrigger>
            <TooltipContent className="max-w-md break-all">{value}</TooltipContent>
          </Tooltip>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
    {
      key: "lang",
      header: translate("resources.pushers.fields.lang"),
      className: "w-[60px]",
      render: (value: string | undefined) =>
        value ? (
          <span className="text-xs text-muted-foreground uppercase">{value}</span>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
    {
      key: "data.url",
      header: translate("resources.pushers.fields.data.url"),
      className: "min-w-[150px]",
      render: (value: string | undefined) =>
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
  ];

  if (!isLoading && (!data || data.length === 0)) {
    return <EmptyState />;
  }

  return (
    <Card className="gap-0 py-0 overflow-hidden">
      <CardContent className="p-0">
        <DataTable<PusherRecord>
          data={(data as PusherRecord[]) ?? []}
          columns={columns}
          rowKey="id"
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

export default PushersTab;
