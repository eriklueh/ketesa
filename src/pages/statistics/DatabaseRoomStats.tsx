import { useState, useCallback } from "react";
import { HardDrive } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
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

  const { data, total, pageInfo, isLoading, error, refetch } = useResourceList({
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
      className: "min-w-[300px]",
      render: (value: string) => (
        <span className="truncate font-medium text-foreground text-sm max-w-[400px] inline-block" title={value}>
          {value}
        </span>
      ),
    },
    {
      key: "estimated_size",
      header: translate("resources.database_room_statistics.fields.estimated_size", { _: "Estimated Size" }),
      className: "w-[140px]",
      render: (value: number) => (
        <Badge variant="outline" className="text-[11px] font-medium px-1.5 py-0.5 bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20 tabular-nums">
          <HardDrive size={11} className="mr-1" />
          {formatBytes(value)}
        </Badge>
      ),
    },
  ];

  return (
    <Card className="gap-0 py-4 overflow-hidden">
      <CardContent className="px-0 py-0">
        <ResourceList<DatabaseRoomRecord>
          inCard
          data={data as DatabaseRoomRecord[]}
          total={total}
          pageInfo={pageInfo}
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
          columns={columns}
          rowKey="id"
          page={page}
          perPage={perPage}
          onPageChange={setPage}
          onPerPageChange={setPerPage}
          rowsPerPageOptions={[10, 25, 50, 100, 500, 1000]}
          sort={sort}
          onSort={handleSort}
          mobilePrimaryText={record => (
            <span className="truncate font-medium text-sm">{record.room_id || record.id}</span>
          )}
          mobileSecondaryText={record => (
            <Badge
              variant="outline"
              className="h-5 text-[10px] px-1.5 bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20 tabular-nums"
            >
              <HardDrive size={10} className="mr-0.5" />
              {formatBytes(record.estimated_size)}
            </Badge>
          )}
        />
      </CardContent>
    </Card>
  );
}

export default DatabaseRoomStats;
