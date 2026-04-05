import { useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";

import { useResourceList } from "../../hooks/useResourceList";
import { useCreateResource, useDeleteResource } from "../../hooks/useResourceMutation";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { useTranslate } from "../../i18n/provider";
import { Loader2 } from "lucide-react";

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

function PublishToggle({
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

  // In the room directory list, all records are currently published.
  // The "unpublish" action removes them from the directory.
  return (
    <button
      type="button"
      onClick={e => {
        e.stopPropagation();
        onToggle(record, false);
      }}
      disabled={isBusy}
      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors border border-destructive/30 text-destructive hover:bg-destructive/10 disabled:opacity-60 disabled:cursor-not-allowed"
    >
      {isBusy && <Loader2 size={12} className="animate-spin" />}
      {translate("resources.room_directory.action.erase")}
    </button>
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
      key: "room_id",
      header: translate("resources.rooms.fields.room_id"),
      render: (value: string) => <span className="break-all text-xs">{value}</span>,
    },
    {
      key: "name",
      header: translate("resources.rooms.fields.name"),
      sortable: true,
    },
    {
      key: "num_joined_members",
      header: translate("resources.rooms.fields.joined_members"),
    },
    {
      key: "topic",
      header: translate("resources.rooms.fields.topic"),
      render: (value: string) =>
        value ? (
          <span className="line-clamp-2 max-w-xs" title={value}>
            {value}
          </span>
        ) : (
          "\u2014"
        ),
    },
    {
      key: "__actions",
      header: "",
      render: (_: unknown, record: RoomDirectoryRecord) => (
        <PublishToggle record={record} onToggle={handleToggle} isToggling={isToggling} />
      ),
    },
  ];

  return (
    <ResourceList<RoomDirectoryRecord>
      title={translate("resources.room_directory.name", { smart_count: 2 })}
      data={data as RoomDirectoryRecord[]}
      total={total}
      pageInfo={pageInfo}
      isLoading={isLoading}
      error={error}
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
        <span className="break-all">{record.name || record.canonical_alias || record.room_id}</span>
      )}
      mobileSecondaryText={record => (
        <span>
          {translate("resources.rooms.fields.joined_members")}: {record.num_joined_members ?? 0}
        </span>
      )}
    />
  );
}

export default RoomDirectoryList;
