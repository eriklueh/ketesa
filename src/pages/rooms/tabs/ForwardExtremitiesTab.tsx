import { useState } from "react";

import { useResourceManyRef } from "../../../hooks/useResourceManyRef";
import { useTranslate, useLocale } from "../../../i18n/provider";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { Pagination } from "../../../components/shared/Pagination";
import { DATE_FORMAT } from "../../../utils/date";

interface ForwardExtremityRecord {
  id: string;
  received_ts: number;
  depth: number;
  state_group: number;
}

interface ForwardExtremitiesTabProps {
  roomId: string;
}

export function ForwardExtremitiesTab({ roomId }: ForwardExtremitiesTabProps) {
  const translate = useTranslate();
  const locale = useLocale();

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const { data, total, isLoading } = useResourceManyRef({
    resource: "forward_extremities",
    target: "room_id",
    id: roomId,
    pagination: { page, perPage },
  });

  const columns: Column<ForwardExtremityRecord>[] = [
    {
      key: "id",
      header: translate("resources.forward_extremities.fields.id", { _: "ID" }),
      render: (value: string) => <span className="break-all font-mono text-xs">{value}</span>,
    },
    {
      key: "received_ts",
      header: translate("resources.forward_extremities.fields.received_ts", { _: "Received" }),
      render: (value: number) => {
        if (!value) return "\u2014";
        return new Date(value).toLocaleString(locale, DATE_FORMAT);
      },
    },
    {
      key: "depth",
      header: translate("resources.forward_extremities.fields.depth", { _: "Depth" }),
      render: (value: number) => (value != null ? String(value) : "\u2014"),
    },
    {
      key: "state_group",
      header: translate("resources.forward_extremities.fields.state_group", { _: "State Group" }),
      render: (value: number) => (value != null ? String(value) : "\u2014"),
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{translate("resources.rooms.helper.forward_extremities")}</p>
      <DataTable<ForwardExtremityRecord>
        data={data as ForwardExtremityRecord[]}
        columns={columns}
        isLoading={isLoading}
        rowKey="id"
      />
      {(data.length > 0 || (total !== undefined && total > 0)) && (
        <Pagination
          page={page}
          perPage={perPage}
          total={total}
          onPageChange={setPage}
          onPerPageChange={setPerPage}
          rowsPerPageOptions={[10, 25, 50]}
        />
      )}
    </div>
  );
}

export default ForwardExtremitiesTab;
