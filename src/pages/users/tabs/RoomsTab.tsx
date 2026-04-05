import { useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";

import { useResourceManyRef } from "../../../hooks/useResourceManyRef";
import { useTranslate } from "../../../i18n/provider";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { Pagination } from "../../../components/shared/Pagination";

interface RoomRecord {
  id: string;
  room_id?: string;
  name?: string;
  joined_members?: number;
}

interface RoomsTabProps {
  userId: string;
}

export function RoomsTab({ userId }: RoomsTabProps) {
  const translate = useTranslate();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const { data, total, isLoading } = useResourceManyRef({
    resource: "joined_rooms",
    target: "user_id",
    id: userId,
    pagination: { page, perPage },
    sort: { field: "id", order: "ASC" },
  });

  const handleRowClick = useCallback(
    (record: RoomRecord) => {
      void navigate({
        to: "/rooms/$roomId",
        params: { roomId: String(record.id) },
      });
    },
    [navigate]
  );

  const columns: Column<RoomRecord>[] = [
    {
      key: "id",
      header: translate("resources.rooms.fields.room_id"),
      render: (value: string) => (
        <span className="break-all max-w-[300px] inline-block" title={value}>
          {value}
        </span>
      ),
    },
    {
      key: "name",
      header: translate("resources.rooms.fields.name"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "joined_members",
      header: translate("resources.rooms.fields.joined_members"),
      render: (value: number | undefined) => String(value ?? 0),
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
      <DataTable<RoomRecord>
        data={data as RoomRecord[]}
        columns={columns}
        rowKey="id"
        isLoading={isLoading}
        onRowClick={handleRowClick}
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

export default RoomsTab;
