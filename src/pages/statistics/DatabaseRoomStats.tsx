import { useState, useCallback } from "react";

import { useResourceList } from "../../hooks/useResourceList";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { useTranslate } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import { formatBytes } from "../../utils/formatBytes";

interface DatabaseRoomRecord {
  id: string;
  room_id: string;
  estimated_size: number;
}

export function DatabaseRoomStats() {
  const translate = useTranslate();
  useDocTitle(translate("resources.database_room_statistics.name", { smart_count: 2 }));

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(100);
  const [sort, setSort] = useState<{ field: string; order: "ASC" | "DESC" }>({
    field: "estimated_size",
    order: "DESC",
  });
  const [filter] = useState<Record<string, unknown>>({});

  const { data, total, pageInfo, isLoading, error } = useResourceList({
    resource: "database_room_statistics",
    pagination: { page, perPage },
    sort,
    filter,
  });

  const handleSort = useCallback((field: string) => {
    setSort(prev => ({
      field,
      order: prev.field === field && prev.order === "ASC" ? "DESC" : "ASC",
    }));
  }, []);

  const columns: Column<DatabaseRoomRecord>[] = [
    {
      key: "room_id",
      header: translate("resources.rooms.fields.room_id", { _: "Room ID" }),
      className: "break-all",
    },
    {
      key: "estimated_size",
      header: translate("resources.database_room_statistics.fields.estimated_size", { _: "Estimated Size" }),
      render: (value: number) => formatBytes(value),
    },
  ];

  return (
    <ResourceList<DatabaseRoomRecord>
      title={translate("resources.database_room_statistics.name", { smart_count: 2 })}
      data={data as DatabaseRoomRecord[]}
      total={total}
      pageInfo={pageInfo}
      isLoading={isLoading}
      error={error}
      columns={columns}
      rowKey="id"
      page={page}
      perPage={perPage}
      onPageChange={setPage}
      onPerPageChange={setPerPage}
      rowsPerPageOptions={[10, 25, 50, 100, 500, 1000]}
      sort={sort}
      onSort={handleSort}
      mobilePrimaryText={record => <span className="break-all">{record.room_id || record.id}</span>}
      mobileSecondaryText={record => formatBytes(record.estimated_size)}
    />
  );
}

export default DatabaseRoomStats;
