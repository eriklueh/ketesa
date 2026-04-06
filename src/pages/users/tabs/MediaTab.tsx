import { useState } from "react";
import { Calendar, HardDrive, FileType } from "lucide-react";

import { useResourceManyRef } from "../../../hooks/useResourceManyRef";
import { useTranslate, useLocale } from "../../../i18n/provider";
import { formatBytes } from "../../../utils/formatBytes";
import { decodeURLComponent } from "../../../utils/safety";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { Pagination } from "../../../components/shared/Pagination";
import { EmptyState } from "../../../components/shared/EmptyState";
import { Card, CardContent } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../../components/ui/tooltip";

interface MediaRecord {
  id: string;
  media_id: string;
  media_type?: string;
  media_length?: number;
  upload_name?: string;
  created_ts?: number;
  last_access_ts?: number;
  quarantined_by?: string;
}

interface MediaTabProps {
  userId: string;
}

export function MediaTab({ userId }: MediaTabProps) {
  const translate = useTranslate();
  const locale = useLocale();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const { data, total, isLoading } = useResourceManyRef({
    resource: "users_media",
    target: "user_id",
    id: userId,
    pagination: { page, perPage },
    sort: { field: "created_ts", order: "DESC" },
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

  const columns: Column<MediaRecord>[] = [
    {
      key: "upload_name",
      header: translate("resources.users_media.fields.upload_name"),
      className: "min-w-[180px]",
      render: (value: string | undefined, record: MediaRecord) => (
        <div className="flex flex-col min-w-0">
          <span className="truncate text-sm font-medium text-foreground max-w-[250px]" title={value ? decodeURLComponent(value) : record.media_id}>
            {value ? decodeURLComponent(value) : record.media_id}
          </span>
          {value && (
            <span className="truncate text-xs text-muted-foreground max-w-[250px] font-mono" title={record.media_id}>
              {record.media_id}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "media_type",
      header: translate("resources.users_media.fields.media_type"),
      className: "w-[120px]",
      render: (value: string | undefined) =>
        value ? (
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-normal gap-1">
            <FileType size={10} />
            {value}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
    {
      key: "media_length",
      header: translate("resources.users_media.fields.media_length"),
      className: "w-[100px]",
      render: (value: number | undefined) =>
        value != null ? (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
            <HardDrive size={11} className="opacity-50" />
            {formatBytes(value)}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
    {
      key: "created_ts",
      header: translate("resources.users_media.fields.created_ts"),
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
        <DataTable<MediaRecord>
          data={(data as MediaRecord[]) ?? []}
          columns={columns}
          rowKey="media_id"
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

export default MediaTab;
