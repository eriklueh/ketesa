import { useState } from "react";
import { Loader2 } from "lucide-react";

import { useResourceManyRef } from "../../../hooks/useResourceManyRef";
import { useTranslate } from "../../../i18n/provider";
import { useLocale } from "../../../i18n/provider";
import { DATE_FORMAT } from "../../../utils/date";
import { formatBytes } from "../../../utils/formatBytes";
import { decodeURLComponent } from "../../../utils/safety";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { Pagination } from "../../../components/shared/Pagination";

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

  const columns: Column<MediaRecord>[] = [
    {
      key: "media_id",
      header: translate("resources.users_media.fields.media_id"),
      render: (value: string) => (
        <span className="break-all max-w-[180px] inline-block truncate" title={value}>
          {value}
        </span>
      ),
    },
    {
      key: "upload_name",
      header: translate("resources.users_media.fields.upload_name"),
      render: (value: string | undefined) => (value ? decodeURLComponent(value) : "\u2014"),
    },
    {
      key: "media_type",
      header: translate("resources.users_media.fields.media_type"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "media_length",
      header: translate("resources.users_media.fields.media_length"),
      render: (value: number | undefined) => (value != null ? formatBytes(value) : "\u2014"),
    },
    {
      key: "created_ts",
      header: translate("resources.users_media.fields.created_ts"),
      render: (value: number | undefined) => (value ? new Date(value).toLocaleString(locale, DATE_FORMAT) : "\u2014"),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded-md border border-border p-6 text-center text-sm text-muted-foreground">
        {translate("ra.navigation.no_results")}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <DataTable<MediaRecord> data={data as MediaRecord[]} columns={columns} rowKey="media_id" isLoading={isLoading} />
      {(total ?? 0) > perPage && (
        <Pagination
          page={page}
          perPage={perPage}
          total={total}
          onPageChange={setPage}
          onPerPageChange={setPerPage}
          rowsPerPageOptions={[10, 25, 50, 100]}
        />
      )}
    </div>
  );
}

export default MediaTab;
