import { useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Users } from "lucide-react";

import { useResourceManyRef } from "../../../hooks/useResourceManyRef";
import { useTranslate } from "../../../i18n/provider";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { Pagination } from "../../../components/shared/Pagination";
import { EmptyState } from "../../../components/shared/EmptyState";
import { Card, CardContent } from "../../../components/ui/card";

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
      key: "name",
      header: translate("resources.rooms.fields.name"),
      className: "min-w-[200px]",
      render: (value: string | undefined, record: RoomRecord) => (
        <div className="flex flex-col min-w-0">
          <span className="truncate text-sm font-medium text-foreground max-w-[300px]">
            {value || record.id}
          </span>
          {value && (
            <span className="truncate text-xs text-muted-foreground font-mono max-w-[300px]" title={record.id}>
              {record.id}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "joined_members",
      header: translate("resources.rooms.fields.joined_members"),
      className: "w-[100px]",
      render: (value: number | undefined) => (
        <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs tabular-nums">
          <Users size={12} className="shrink-0 opacity-50" />
          {value?.toLocaleString() ?? 0}
        </span>
      ),
    },
  ];

  if (!isLoading && (!data || data.length === 0)) {
    return <EmptyState />;
  }

  return (
    <Card className="gap-0 py-0 overflow-hidden">
      <CardContent className="p-0">
        <DataTable<RoomRecord>
          data={(data as RoomRecord[]) ?? []}
          columns={columns}
          rowKey="id"
          isLoading={isLoading}
          onRowClick={handleRowClick}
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

export default RoomsTab;
