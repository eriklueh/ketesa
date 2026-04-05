import { useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Lock, LockOpen, Trash2 } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { useDeleteManyResources } from "../../hooks/useResourceMutation";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { ConfirmDialog } from "../../components/shared/ConfirmDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { useTranslate } from "../../i18n/provider";
import { useNotify } from "../../hooks/useNotify";

interface RoomRecord {
  id: string;
  room_id: string;
  name?: string;
  canonical_alias?: string;
  joined_members: number;
  is_encrypted: boolean;
  encryption?: string;
  public: boolean;
  federatable: boolean;
}

export function RoomList() {
  const translate = useTranslate();
  const navigate = useNavigate();
  const notify = useNotify();

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{ field: string; order: "ASC" | "DESC" }>({
    field: "name",
    order: "ASC",
  });
  const [search, setSearch] = useState("");
  const [publicFilter, setPublicFilter] = useState<string>("");
  const [emptyFilter, setEmptyFilter] = useState<string>("");

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const deleteMany = useDeleteManyResources("rooms");

  const filter: Record<string, unknown> = {};
  if (search) filter.search_term = search;
  if (publicFilter === "true") filter.public_rooms = true;
  if (publicFilter === "false") filter.public_rooms = false;
  if (emptyFilter === "true") filter.empty_rooms = true;
  if (emptyFilter === "false") filter.empty_rooms = false;

  const { data, total, pageInfo, isLoading, error } = useResourceList({
    resource: "rooms",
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

  const handleRowClick = useCallback(
    (record: RoomRecord) => {
      void navigate({
        to: "/rooms/$roomId",
        params: { roomId: String(record.id) },
      });
    },
    [navigate]
  );

  const handleBulkDelete = async () => {
    try {
      await deleteMany.mutateAsync({ ids: selectedIds });
      notify("ra.notification.deleted", { type: "success" });
      setSelectedIds([]);
      setShowDeleteConfirm(false);
    } catch {
      notify("ra.notification.http_error", { type: "error" });
      setShowDeleteConfirm(false);
    }
  };

  const columns: Column<RoomRecord>[] = [
    {
      key: "id",
      header: translate("resources.rooms.fields.room_id"),
      render: (value: string) => (
        <span className="break-all max-w-[220px] inline-block truncate" title={value}>
          {value}
        </span>
      ),
    },
    {
      key: "name",
      header: translate("resources.rooms.fields.name"),
      sortable: true,
      render: (_value: string | undefined, record: RoomRecord) => (
        <span className="break-all">{record.name || record.canonical_alias || record.id}</span>
      ),
    },
    {
      key: "joined_members",
      header: translate("resources.rooms.fields.joined_members"),
      sortable: true,
    },
    {
      key: "canonical_alias",
      header: translate("resources.rooms.fields.canonical_alias"),
      render: (value: string | undefined) => (value ? <span className="break-all">{value}</span> : "\u2014"),
    },
    {
      key: "is_encrypted",
      header: translate("resources.rooms.fields.encryption"),
      render: (value: boolean) =>
        value ? (
          <span className="inline-flex items-center gap-1 text-green-600">
            <Lock size={14} /> Yes
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-destructive">
            <LockOpen size={14} /> No
          </span>
        ),
    },
    {
      key: "public",
      header: translate("resources.rooms.fields.public"),
      render: (value: boolean) => (value ? "Yes" : "No"),
    },
    {
      key: "federatable",
      header: translate("resources.rooms.fields.federatable"),
      render: (value: boolean) => (value ? "Yes" : "No"),
    },
  ];

  const filterControls = (
    <>
      <Select
        value={publicFilter || "__all__"}
        onValueChange={v => {
          setPublicFilter(v === "__all__" ? "" : v);
          setPage(1);
        }}
      >
        <SelectTrigger className="h-9 w-auto">
          <SelectValue placeholder={`${translate("resources.rooms.filter.public_rooms")}: --`} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">{translate("resources.rooms.filter.public_rooms")}: --</SelectItem>
          <SelectItem value="true">{translate("resources.rooms.filter.public_rooms")}: Yes</SelectItem>
          <SelectItem value="false">{translate("resources.rooms.filter.public_rooms")}: No</SelectItem>
        </SelectContent>
      </Select>
      <Select
        value={emptyFilter || "__all__"}
        onValueChange={v => {
          setEmptyFilter(v === "__all__" ? "" : v);
          setPage(1);
        }}
      >
        <SelectTrigger className="h-9 w-auto">
          <SelectValue placeholder={`${translate("resources.rooms.filter.empty_rooms")}: --`} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">{translate("resources.rooms.filter.empty_rooms")}: --</SelectItem>
          <SelectItem value="true">{translate("resources.rooms.filter.empty_rooms")}: Yes</SelectItem>
          <SelectItem value="false">{translate("resources.rooms.filter.empty_rooms")}: No</SelectItem>
        </SelectContent>
      </Select>
    </>
  );

  const bulkActionsUI = (
    <button
      type="button"
      onClick={() => setShowDeleteConfirm(true)}
      className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors text-destructive border border-destructive/30 hover:bg-destructive/10"
    >
      <Trash2 size={14} />
      {translate("ra.action.delete")}
    </button>
  );

  return (
    <>
      <ResourceList<RoomRecord>
        title={translate("resources.rooms.name", { smart_count: 2 })}
        data={data as RoomRecord[]}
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
        rowsPerPageOptions={[10, 25, 50, 100, 500, 1000]}
        sort={sort}
        onSort={handleSort}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={translate("ra.action.search")}
        filters={filterControls}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        bulkActions={bulkActionsUI}
        mobilePrimaryText={record => (
          <span className="break-all">{record.name || record.canonical_alias || record.id}</span>
        )}
        mobileSecondaryText={record => (
          <span className="inline-flex items-center gap-2">
            {translate("resources.rooms.fields.joined_members")}: {record.joined_members ?? 0}
            {record.is_encrypted ? (
              <Lock size={12} className="text-green-600" />
            ) : (
              <LockOpen size={12} className="text-destructive" />
            )}
          </span>
        )}
      />

      <ConfirmDialog
        open={showDeleteConfirm}
        title={translate("resources.rooms.action.erase.title")}
        content={translate("resources.rooms.action.erase.content")}
        onConfirm={handleBulkDelete}
        onClose={() => setShowDeleteConfirm(false)}
        confirmLabel={translate("ra.action.delete")}
        cancelLabel={translate("ra.action.cancel")}
        confirmVariant="destructive"
        isPending={deleteMany.isPending}
      />
    </>
  );
}

export default RoomList;
