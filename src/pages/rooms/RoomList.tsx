import { useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Lock, LockOpen, Trash2, Users, X, Globe, GlobeLock } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { useDeleteManyResources } from "../../hooks/useResourceMutation";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { ConfirmDialog } from "../../components/shared/ConfirmDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Separator } from "../../components/ui/separator";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { useTranslate } from "../../i18n/provider";
import { useNotify } from "../../hooks/useNotify";
import { cn } from "../../lib/utils";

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

  const { data, total, pageInfo, isLoading, error, refetch } = useResourceList({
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
      key: "name",
      header: translate("resources.rooms.fields.name"),
      sortable: true,
      className: "min-w-[200px]",
      render: (_value: string | undefined, record: RoomRecord) => (
        <div className="flex flex-col min-w-0">
          <span className="truncate font-medium text-foreground text-sm leading-tight">
            {record.name || record.canonical_alias || record.id}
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
      key: "joined_members",
      header: translate("resources.rooms.fields.joined_members"),
      sortable: true,
      className: "w-[100px]",
      render: (value: number) => (
        <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs tabular-nums">
          <Users size={12} className="shrink-0 opacity-50" />
          {value?.toLocaleString() ?? 0}
        </span>
      ),
    },
    {
      key: "is_encrypted",
      header: translate("resources.rooms.fields.encryption"),
      className: "w-[120px]",
      render: (value: boolean) =>
        value ? (
          <Badge variant="outline" className="gap-1 text-[11px] font-medium px-1.5 py-0.5 bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20">
            <Lock size={11} />
            {translate("ra.boolean.true")}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
    {
      key: "public",
      header: translate("resources.rooms.fields.public"),
      className: "w-[100px]",
      render: (value: boolean) =>
        value ? (
          <Badge variant="outline" className="gap-1 text-[11px] font-medium px-1.5 py-0.5 bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20">
            <Globe size={11} />
            {translate("ra.boolean.true")}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
    {
      key: "federatable",
      header: translate("resources.rooms.fields.federatable"),
      className: "w-[120px]",
      render: (value: boolean) =>
        value ? (
          <Badge variant="outline" className="gap-1 text-[11px] font-medium px-1.5 py-0.5 bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20">
            <GlobeLock size={11} />
            {translate("ra.boolean.true")}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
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

  const hasSelection = selectedIds.length > 0;

  return (
    <div className="flex flex-col gap-4">
      <Card className="gap-0 py-4 overflow-hidden">
        <CardContent className="px-0 py-0">
          <ResourceList<RoomRecord>
            inCard
            data={data as RoomRecord[]}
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
            rowsPerPageOptions={[10, 25, 50, 100, 500, 1000]}
            sort={sort}
            onSort={handleSort}
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder={translate("ra.action.search")}
            filters={filterControls}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            mobilePrimaryText={record => (
              <div className="flex flex-col min-w-0">
                <span className="truncate font-medium text-sm">{record.name || record.canonical_alias || record.id}</span>
                {record.canonical_alias && record.name && (
                  <span className="truncate text-xs text-muted-foreground">{record.canonical_alias}</span>
                )}
              </div>
            )}
            mobileSecondaryText={record => (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground tabular-nums">
                  <Users size={10} />
                  {record.joined_members ?? 0}
                </span>
                {record.is_encrypted && (
                  <Badge
                    variant="outline"
                    className="h-5 gap-0.5 bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20 text-[10px] px-1.5"
                  >
                    <Lock size={10} />
                  </Badge>
                )}
                {record.public && (
                  <Badge
                    variant="outline"
                    className="h-5 gap-0.5 bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20 text-[10px] px-1.5"
                  >
                    <Globe size={10} />
                  </Badge>
                )}
              </div>
            )}
          />
        </CardContent>
      </Card>

      {/* ---- Floating bottom selection toolbar ---- */}
      <div
        className={cn(
          "fixed bottom-4 left-1/2 z-50 -translate-x-1/2 max-w-[calc(100vw-2rem)]",
          "flex items-center gap-2 sm:gap-3 rounded-xl border bg-card px-3 sm:px-5 py-2.5 sm:py-3 shadow-lg",
          "transition-all duration-200 ease-out",
          hasSelection ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
        )}
      >
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="flex h-6 min-w-6 items-center justify-center rounded-md bg-primary px-1.5 text-xs font-bold text-primary-foreground tabular-nums">
            {selectedIds.length}
          </span>
          <span className="text-sm text-muted-foreground hidden sm:inline">selected</span>
        </div>

        <Separator orientation="vertical" className="h-6" />

        <Button
          variant="destructive"
          size="sm"
          onClick={() => setShowDeleteConfirm(true)}
        >
          <Trash2 size={14} />
          {translate("ra.action.delete")}
        </Button>

        <button
          type="button"
          onClick={() => setSelectedIds([])}
          className="ml-1 shrink-0 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          aria-label="Clear selection"
        >
          <X size={14} />
        </button>
      </div>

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
    </div>
  );
}

export default RoomList;
