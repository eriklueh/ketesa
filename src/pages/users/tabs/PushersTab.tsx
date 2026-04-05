import { useState } from "react";
import { Loader2 } from "lucide-react";

import { useResourceManyRef } from "../../../hooks/useResourceManyRef";
import { useTranslate } from "../../../i18n/provider";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { Pagination } from "../../../components/shared/Pagination";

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
      key: "kind",
      header: translate("resources.pushers.fields.kind"),
    },
    {
      key: "app_display_name",
      header: translate("resources.pushers.fields.app_display_name"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "app_id",
      header: translate("resources.pushers.fields.app_id"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "device_display_name",
      header: translate("resources.pushers.fields.device_display_name"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "pushkey",
      header: translate("resources.pushers.fields.pushkey"),
      render: (value: string | undefined) => (
        <span className="break-all max-w-[200px] inline-block" title={value}>
          {value || "\u2014"}
        </span>
      ),
    },
    {
      key: "lang",
      header: translate("resources.pushers.fields.lang"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "data.url",
      header: translate("resources.pushers.fields.data.url"),
      render: (value: string | undefined) => (
        <span className="break-all max-w-[200px] inline-block" title={value}>
          {value || "\u2014"}
        </span>
      ),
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
      <DataTable<PusherRecord> data={data as PusherRecord[]} columns={columns} rowKey="id" isLoading={isLoading} />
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

export default PushersTab;
