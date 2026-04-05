import { useState } from "react";

import { useResourceManyRef } from "../../../hooks/useResourceManyRef";
import { useTranslate, useLocale } from "../../../i18n/provider";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { Pagination } from "../../../components/shared/Pagination";
import { DATE_FORMAT } from "../../../utils/date";

interface StateRecord {
  id: string;
  type: string;
  origin_server_ts: number;
  content: Record<string, unknown>;
  sender: string;
}

interface StateTabProps {
  roomId: string;
}

export function StateTab({ roomId }: StateTabProps) {
  const translate = useTranslate();
  const locale = useLocale();

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const { data, total, isLoading } = useResourceManyRef({
    resource: "room_state",
    target: "room_id",
    id: roomId,
    pagination: { page, perPage },
  });

  const columns: Column<StateRecord>[] = [
    {
      key: "type",
      header: translate("resources.room_state.fields.type", { _: "Type" }),
    },
    {
      key: "origin_server_ts",
      header: translate("resources.room_state.fields.origin_server_ts", { _: "Timestamp" }),
      render: (value: number) => {
        if (!value) return "\u2014";
        return new Date(value).toLocaleString(locale, DATE_FORMAT);
      },
    },
    {
      key: "content",
      header: translate("resources.room_state.fields.content", { _: "Content" }),
      render: (value: Record<string, unknown>) => (
        <pre className="whitespace-pre-wrap break-all m-0 text-xs font-mono max-h-40 overflow-auto">
          {JSON.stringify(value, null, 2)}
        </pre>
      ),
    },
    {
      key: "sender",
      header: translate("resources.room_state.fields.sender", { _: "Sender" }),
      render: (value: string) => <span className="break-all">{value || "\u2014"}</span>,
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      <DataTable<StateRecord> data={data as StateRecord[]} columns={columns} isLoading={isLoading} rowKey="id" />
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

export default StateTab;
