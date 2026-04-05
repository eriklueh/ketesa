import { useState } from "react";
import { Loader2 } from "lucide-react";

import { useResourceManyRef } from "../../../hooks/useResourceManyRef";
import { useTranslate } from "../../../i18n/provider";
import { useLocale } from "../../../i18n/provider";
import { DATE_FORMAT } from "../../../utils/date";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { Pagination } from "../../../components/shared/Pagination";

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

  const columns: Column<DeviceRecord>[] = [
    {
      key: "device_id",
      header: translate("resources.devices.fields.device_id"),
    },
    {
      key: "display_name",
      header: translate("resources.devices.fields.display_name"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "last_seen_ip",
      header: translate("resources.devices.fields.last_seen_ip"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "last_seen_ts",
      header: translate("resources.devices.fields.last_seen_ts"),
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
      <DataTable<DeviceRecord>
        data={data as DeviceRecord[]}
        columns={columns}
        rowKey="device_id"
        isLoading={isLoading}
      />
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

export default DevicesTab;
