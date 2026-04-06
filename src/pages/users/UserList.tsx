import { useState, useCallback } from "react";
import { useNavigate, Link } from "@tanstack/react-router";
import { Plus, Upload, Shield, Lock, UserX, EyeOff, Trash2, Ghost, AlertTriangle, Calendar, X } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Card, CardContent } from "../../components/ui/card";
import { Separator } from "../../components/ui/separator";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { useTranslate } from "../../i18n/provider";
import { useLocale } from "../../i18n/provider";
import { useNotify } from "../../hooks/useNotify";
import { isMAS } from "../../providers/data/mas";
import { GetConfig } from "../../utils/config";
import { getLocalpart, isSystemUser } from "../../utils/mxid";
import { cn } from "../../lib/utils";
import { AvatarField } from "./fields/AvatarField";
import { DeleteUserButton } from "./buttons/DeleteUserButton";

interface UserRecord {
  id: string;
  name?: string;
  displayname?: string;
  avatar_src?: string;
  is_guest?: boolean;
  admin?: boolean;
  deactivated?: boolean;
  locked?: boolean;
  shadow_banned?: boolean;
  erased?: boolean;
  suspended?: boolean;
  creation_ts_ms?: number;
  mas_id?: string;
  user_type?: string;
}

/** Compact status badge with icon + label, only shown when active */
function StatusBadge({
  icon: Icon,
  label,
  colorClass,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  colorClass: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="outline" className={cn("gap-1 text-[11px] font-medium px-1.5 py-0.5", colorClass)}>
          <Icon size={11} />
          {label}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Returns all active status badges for a user record */
function UserStatusBadges({
  record,
  translate,
}: {
  record: UserRecord;
  translate: (key: string, opts?: Record<string, unknown>) => string;
}) {
  const badges: React.ReactNode[] = [];

  if (record.admin) {
    badges.push(
      <StatusBadge
        key="admin"
        icon={Shield}
        label={translate("resources.users.fields.admin")}
        colorClass="bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20"
      />
    );
  }
  if (record.is_guest) {
    badges.push(
      <StatusBadge
        key="guest"
        icon={Ghost}
        label={translate("resources.users.fields.is_guest")}
        colorClass="bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20"
      />
    );
  }
  if (record.deactivated) {
    badges.push(
      <StatusBadge
        key="deactivated"
        icon={UserX}
        label={translate("resources.users.fields.deactivated")}
        colorClass="bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20"
      />
    );
  }
  if (record.locked) {
    badges.push(
      <StatusBadge
        key="locked"
        icon={Lock}
        label={translate("resources.users.fields.locked")}
        colorClass="bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20"
      />
    );
  }
  if (record.shadow_banned) {
    badges.push(
      <StatusBadge
        key="shadow_banned"
        icon={EyeOff}
        label={translate("resources.users.fields.shadow_banned")}
        colorClass="bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20"
      />
    );
  }
  if (record.erased) {
    badges.push(
      <StatusBadge
        key="erased"
        icon={Trash2}
        label={translate("resources.users.fields.erased")}
        colorClass="bg-zinc-500/10 text-zinc-700 dark:text-zinc-400 border-zinc-500/20"
      />
    );
  }

  if (badges.length === 0) {
    return <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>;
  }

  return <div className="flex flex-wrap items-center gap-1">{badges}</div>;
}

export function UserList() {
  const translate = useTranslate();
  const locale = useLocale();
  const navigate = useNavigate();
  const _notify = useNotify();
  const masMode = isMAS();

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{ field: string; order: "ASC" | "DESC" }>({
    field: "name",
    order: "ASC",
  });
  const [search, setSearch] = useState("");

  // Synapse filters
  const [deactivatedFilter, setDeactivatedFilter] = useState<string>("false");
  const [lockedFilter, setLockedFilter] = useState<string>("false");
  const [guestsFilter, setGuestsFilter] = useState<string>("false");
  const [systemUsersFilter, setSystemUsersFilter] = useState<string>("");

  // MAS filters
  const [masStatusFilter, setMasStatusFilter] = useState<string>("");

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);

  // Build filter
  const filter: Record<string, unknown> = {};
  if (search) filter.name = search;

  if (masMode) {
    if (search) filter.search = search;
    if (masStatusFilter) filter.status = masStatusFilter;
  } else {
    if (deactivatedFilter === "true") filter.deactivated = true;
    if (deactivatedFilter === "false") filter.deactivated = false;
    if (lockedFilter === "true") filter.locked = true;
    if (lockedFilter === "false") filter.locked = false;
    if (guestsFilter === "true") filter.guests = true;
    if (guestsFilter === "false") filter.guests = false;
    if (systemUsersFilter === "true") filter.system_users = true;
    if (systemUsersFilter === "false") filter.system_users = false;
  }

  const { data, total, pageInfo, isLoading, error, refetch } = useResourceList({
    resource: "users",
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
    (record: UserRecord) => {
      void navigate({
        to: "/users/$userId",
        params: { userId: encodeURIComponent(String(record.id)) },
      });
    },
    [navigate]
  );

  /** Format a relative date like "2 days ago" or fall back to short date */
  const formatDate = useCallback(
    (ts: number | undefined) => {
      if (!ts) return "\u2014";
      const date = new Date(ts);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffDays === 0) return translate("resources.users.fields.date_today") || "Today";
      if (diffDays === 1) return translate("resources.users.fields.date_yesterday") || "Yesterday";
      if (diffDays < 30) return `${diffDays}d ago`;

      return date.toLocaleDateString(locale, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    },
    [locale, translate]
  );

  const columns: Column<UserRecord>[] = [
    {
      key: "id",
      header: translate("resources.users.fields.id"),
      sortable: true,
      className: "min-w-[280px]",
      render: (_value: string, record: UserRecord) => (
        <div className="flex items-center gap-3">
          <AvatarField record={record as unknown as Record<string, unknown>} source="avatar_src" size={36} />
          <div className="flex flex-col min-w-0">
            <span className="truncate font-medium text-foreground text-sm leading-tight">
              {record.displayname || getLocalpart(record.id)}
            </span>
            <span className="truncate text-xs text-muted-foreground leading-tight mt-0.5">{record.id}</span>
          </div>
        </div>
      ),
    },
    {
      key: "admin",
      header: "Status",
      className: "min-w-[120px]",
      render: (_value: boolean | undefined, record: UserRecord) => (
        <UserStatusBadges record={record} translate={translate} />
      ),
    },
    {
      key: "creation_ts_ms",
      header: translate("resources.users.fields.creation_ts_ms"),
      sortable: true,
      className: "w-[140px]",
      render: (value: number | undefined) => {
        const fullDate = value ? new Date(value).toLocaleString(locale) : "";
        return (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs tabular-nums">
                <Calendar size={12} className="shrink-0 opacity-50" />
                {formatDate(value)}
              </span>
            </TooltipTrigger>
            {fullDate && <TooltipContent>{fullDate}</TooltipContent>}
          </Tooltip>
        );
      },
    },
  ];

  // MAS sort alert
  const masSortWarning = masMode && !(sort.field === "name" && sort.order === "ASC");

  // Build masIdMap for bulk delete
  const masIdMap: Record<string, string> = {};
  if (masMode) {
    for (const r of data as UserRecord[]) {
      if (r.mas_id) masIdMap[String(r.id)] = String(r.mas_id);
    }
  }

  // Filter controls
  const filterControls = masMode ? (
    <>
      <Select
        value={masStatusFilter}
        onValueChange={v => {
          setMasStatusFilter(v === "__all__" ? "" : v);
          setPage(1);
        }}
      >
        <SelectTrigger className="h-9 w-auto">
          <SelectValue placeholder="Status: --" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">Status: --</SelectItem>
          <SelectItem value="active">{translate("resources.mas_users.filter.status_active")}</SelectItem>
          <SelectItem value="locked">{translate("resources.mas_users.filter.status_locked")}</SelectItem>
          <SelectItem value="deactivated">{translate("resources.mas_users.filter.status_deactivated")}</SelectItem>
        </SelectContent>
      </Select>
    </>
  ) : (
    <>
      <Select
        value={deactivatedFilter || "__all__"}
        onValueChange={v => {
          setDeactivatedFilter(v === "__all__" ? "" : v);
          setPage(1);
        }}
      >
        <SelectTrigger className="h-9 w-auto">
          <SelectValue placeholder={`${translate("resources.users.fields.show_deactivated")}: --`} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">{translate("resources.users.fields.show_deactivated")}: --</SelectItem>
          <SelectItem value="true">{translate("resources.users.fields.filter_deactivated_true")}</SelectItem>
          <SelectItem value="false">{translate("resources.users.fields.filter_deactivated_false")}</SelectItem>
        </SelectContent>
      </Select>
      <Select
        value={lockedFilter || "__all__"}
        onValueChange={v => {
          setLockedFilter(v === "__all__" ? "" : v);
          setPage(1);
        }}
      >
        <SelectTrigger className="h-9 w-auto">
          <SelectValue placeholder={`${translate("resources.users.fields.show_locked")}: --`} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">{translate("resources.users.fields.show_locked")}: --</SelectItem>
          <SelectItem value="true">{translate("resources.users.fields.filter_locked_true")}</SelectItem>
          <SelectItem value="false">{translate("resources.users.fields.filter_locked_false")}</SelectItem>
        </SelectContent>
      </Select>
      {!GetConfig().externalAuthProvider && (
        <Select
          value={guestsFilter || "__all__"}
          onValueChange={v => {
            setGuestsFilter(v === "__all__" ? "" : v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-9 w-auto">
            <SelectValue placeholder={`${translate("resources.users.fields.show_guests")}: --`} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">{translate("resources.users.fields.show_guests")}: --</SelectItem>
            <SelectItem value="true">{translate("resources.users.fields.filter_guests_true")}</SelectItem>
            <SelectItem value="false">{translate("resources.users.fields.filter_guests_false")}</SelectItem>
          </SelectContent>
        </Select>
      )}
      {(GetConfig().asManagedUsers?.length ?? 0) > 0 && (
        <Select
          value={systemUsersFilter || "__all__"}
          onValueChange={v => {
            setSystemUsersFilter(v === "__all__" ? "" : v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-9 w-auto">
            <SelectValue placeholder={`${translate("resources.users.fields.show_system_users")}: --`} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">{translate("resources.users.fields.show_system_users")}: --</SelectItem>
            <SelectItem value="true">{translate("resources.users.fields.filter_system_users_true")}</SelectItem>
            <SelectItem value="false">{translate("resources.users.fields.filter_system_users_false")}</SelectItem>
          </SelectContent>
        </Select>
      )}
    </>
  );

  // Inline action buttons — rendered inside the filter bar, pushed right
  const inlineActions = (
    <div className="flex items-center gap-2 sm:ml-auto">
      <Button variant="outline" size="sm" asChild>
        <Link to="/import-users">
          <Upload size={14} />
          <span className="hidden sm:inline">CSV Import</span>
        </Link>
      </Button>
      <Button size="sm" asChild>
        <Link to="/users/create">
          <Plus size={14} />
          {translate("ra.action.create")}
        </Link>
      </Button>
    </div>
  );

  // Bulk selection state
  const ownUserId = localStorage.getItem("user_id");
  const ownUserIsSelected = selectedIds.includes(ownUserId || "");
  const systemUserIsSelected = selectedIds.some(id => isSystemUser(String(id)));
  const hasSelection = selectedIds.length > 0;

  return (
    <div className="flex flex-col gap-4">
      {/* ---- MAS sort warning ---- */}
      {masSortWarning && (
        <div className="flex items-center gap-3 rounded-lg border border-yellow-500/30 bg-yellow-500/5 px-4 py-3 text-sm text-yellow-700 dark:text-yellow-400">
          <AlertTriangle size={16} className="shrink-0" />
          <span className="flex-1">{translate("resources.users.helper.mas_synapse_sort")}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSort({ field: "name", order: "ASC" })}
            className="border-yellow-500/30 text-yellow-700 hover:bg-yellow-500/10 dark:text-yellow-400"
          >
            {translate("resources.users.helper.mas_synapse_sort_reset")}
          </Button>
        </div>
      )}

      {/* ---- Main content card ---- */}
      <Card className="gap-0 py-4 overflow-hidden">
        <CardContent className="px-0 py-0">
          <ResourceList<UserRecord>
            inCard
            data={data as UserRecord[]}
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
            filters={
              <>
                {filterControls}
                {inlineActions}
              </>
            }
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            mobilePrimaryText={(record: UserRecord) => (
              <div className="flex items-center gap-2.5">
                <AvatarField record={record as unknown as Record<string, unknown>} source="avatar_src" size={32} />
                <div className="flex flex-col min-w-0">
                  <span className="truncate font-medium text-sm">{record.displayname || getLocalpart(record.id)}</span>
                  <span className="truncate text-xs text-muted-foreground">{record.id}</span>
                </div>
              </div>
            )}
            mobileSecondaryText={(record: UserRecord) => (
              <div className="flex items-center gap-1.5 flex-wrap">
                {record.admin && (
                  <Badge
                    variant="outline"
                    className="h-5 gap-0.5 bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20 text-[10px] px-1.5"
                  >
                    <Shield size={10} />
                    Admin
                  </Badge>
                )}
                {record.locked && (
                  <Badge
                    variant="outline"
                    className="h-5 gap-0.5 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20 text-[10px] px-1.5"
                  >
                    <Lock size={10} />
                  </Badge>
                )}
                {record.deactivated && (
                  <Badge
                    variant="outline"
                    className="h-5 gap-0.5 bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20 text-[10px] px-1.5"
                  >
                    <UserX size={10} />
                  </Badge>
                )}
                {record.shadow_banned && (
                  <Badge
                    variant="outline"
                    className="h-5 gap-0.5 bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20 text-[10px] px-1.5"
                  >
                    <EyeOff size={10} />
                  </Badge>
                )}
                {record.creation_ts_ms && (
                  <span className="text-[10px] text-muted-foreground ml-auto tabular-nums">
                    {formatDate(record.creation_ts_ms)}
                  </span>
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
        {/* Selection count */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="flex h-6 min-w-6 items-center justify-center rounded-md bg-primary px-1.5 text-xs font-bold text-primary-foreground tabular-nums">
            {selectedIds.length}
          </span>
          <span className="text-sm text-muted-foreground hidden sm:inline">selected</span>
        </div>

        <Separator orientation="vertical" className="h-6" />

        {/* Actions or warnings */}
        {ownUserIsSelected && (
          <span className="text-xs text-destructive truncate">
            {translate("resources.users.helper.erase_admin_error")}
          </span>
        )}
        {systemUserIsSelected && !ownUserIsSelected && (
          <span className="text-xs text-destructive truncate">
            {translate("resources.users.helper.modify_managed_user_error")}
          </span>
        )}
        {!ownUserIsSelected && !systemUserIsSelected && (
          <DeleteUserButton
            selectedIds={selectedIds}
            confirmTitle="resources.users.helper.erase"
            confirmContent="resources.users.helper.erase_text"
            masIdMap={masIdMap}
            onSuccess={() => setSelectedIds([])}
          />
        )}

        {/* Dismiss */}
        <button
          type="button"
          onClick={() => setSelectedIds([])}
          className="ml-1 shrink-0 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          aria-label="Clear selection"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

export default UserList;
