import { useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Users, Loader2 } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { useCreateResource, useDeleteResource } from "../../hooks/useResourceMutation";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { useTranslate } from "../../i18n/provider";

interface RoomDirectoryRecord {
  id: string;
  room_id: string;
  name: string;
  num_joined_members: number;
  topic: string;
  canonical_alias: string;
  avatar_src: string;
  world_readable: boolean;
  guest_can_join: boolean;
}

function UnpublishButton({
  record,
  onToggle,
  isToggling,
}: {
  record: RoomDirectoryRecord;
  onToggle: (record: RoomDirectoryRecord, publish: boolean) => void;
  isToggling: string | null;
}) {
  const translate = useTranslate();
  const isBusy = isToggling === record.id;

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={e => {
        e.stopPropagation();
        onToggle(record, false);
      }}
      disabled={isBusy}
      className="h-7 text-xs text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
    >
      {isBusy && <Loader2 size={12} className="animate-spin" />}
      {translate("resources.room_directory.action.erase")}
    </Button>
  );
}

export function RoomDirectoryList() {
  const translate = useTranslate();
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(100);
  const [sort, setSort] = useState<{ field: string; order: "ASC" | "DESC" }>({
    field: "name",
    order: "ASC",
  });

  const [isToggling, setIsToggling] = useState<string | null>(null);

  const { data, total, pageInfo, isLoading, error, refetch } = useResourceList({
    resource: "room_directory",
    pagination: { page, perPage },
    sort,
    filter: {},
  });

  const deleteMutation = useDeleteResource("room_directory");
  const createMutation = useCreateResource("room_directory");

  const handleSort = useCallback((field: string) => {
    setSort(prev => ({
      field,
      order: prev.field === field && prev.order === "ASC" ? "DESC" : "ASC",
    }));
  }, []);

  const handleRowClick = useCallback(
    (record: RoomDirectoryRecord) => {
      void navigate({ to: "/rooms/$roomId", params: { roomId: record.id } });
    },
    [navigate]
  );

  const handleToggle = useCallback(
    async (record: RoomDirectoryRecord, publish: boolean) => {
      setIsToggling(record.id);
      try {
        if (publish) {
          await createMutation.mutateAsync({ data: { id: record.id } });
        } else {
          await deleteMutation.mutateAsync({ id: record.id });
        }
        refetch();
      } finally {
        setIsToggling(null);
      }
    },
    [createMutation, deleteMutation, refetch]
  );

  const columns: Column<RoomDirectoryRecord>[] = [
    {
      key: "name",
      header: translate("resources.rooms.fields.name"),
      sortable: true,
      className: "min-w-[200px]",
      render: (_value: string, record: RoomDirectoryRecord) => (
        <div className="flex flex-col min-w-0">
          <span className="truncate font-medium text-foreground text-sm leading-tight">
            {record.name || record.canonical_alias || record.room_id}
          </span>
          {record.canonical_alias && record.name && (
            <span className="truncate text-xs text-muted-foreground leading-tight mt-0.5">
              {record.canonical_alias}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "num_joined_members",
      header: translate("resources.rooms.fields.joined_members"),
      className: "w-[100px]",
      render: (value: number) => (
        <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs tabular-nums">
          <Users size={12} className="shrink-0 opacity-50" />
          {value?.toLocaleString() ?? 0}
        </span>
      ),
    },
    {
      key: "topic",
      header: translate("resources.rooms.fields.topic"),
      className: "min-w-[200px]",
      render: (value: string) =>
        value ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="line-clamp-1 text-sm text-muted-foreground max-w-xs">{value}</span>
            </TooltipTrigger>
            <TooltipContent className="max-w-sm">{value}</TooltipContent>
          </Tooltip>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
    {
      key: "__actions",
      header: "",
      className: "w-[100px]",
      render: (_: unknown, record: RoomDirectoryRecord) => (
        <UnpublishButton record={record} onToggle={handleToggle} isToggling={isToggling} />
      ),
    },
  ];

  return (
    <Card className="gap-0 py-4 overflow-hidden">
      <CardContent className="px-0 py-0">
        <ResourceList<RoomDirectoryRecord>
          inCard
          data={data as RoomDirectoryRecord[]}
          total={total}
          pageInfo={pageInfo}
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
          columns={columns}
          rowKey="id"
          onRowClick={handleRowClick}
          page={page}
          perPage={perPage}
          onPageChange={setPage}
          onPerPageChange={setPerPage}
          rowsPerPageOptions={[100, 500, 1000, 2000]}
          sort={sort}
          onSort={handleSort}
          mobilePrimaryText={record => (
            <div className="flex flex-col min-w-0">
              <span className="truncate font-medium text-sm">{record.name || record.canonical_alias || record.room_id}</span>
              {record.canonical_alias && record.name && (
                <span className="truncate text-xs text-muted-foreground">{record.canonical_alias}</span>
              )}
            </div>
          )}
          mobileSecondaryText={record => (
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground tabular-nums">
                <Users size={10} />
                {record.num_joined_members ?? 0}
              </span>
            </div>
          )}
        />
      </CardContent>
    </Card>
  );
}

export default RoomDirectoryList;
