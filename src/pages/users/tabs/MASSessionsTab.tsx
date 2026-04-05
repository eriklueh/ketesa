import { useState } from "react";
import { Loader2, X } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useResourceManyRef } from "../../../hooks/useResourceManyRef";
import { useDataProvider } from "../../../hooks/useDataProvider";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";
import { useLocale } from "../../../i18n/provider";
import { cn } from "../../../lib/utils";
import { DATE_FORMAT } from "../../../utils/date";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { Pagination } from "../../../components/shared/Pagination";

type SubTab = "compat" | "browser" | "oauth2" | "personal";

interface MASSessionsTabProps {
  record: Record<string, unknown>;
}

/* ---------- Compat Sessions ---------- */
interface CompatSessionRecord {
  id: string;
  device_id?: string;
  human_name?: string;
  last_active_at?: string;
  last_active_ip?: string;
  active?: boolean;
}

function CompatSessionsPanel({ record }: MASSessionsTabProps) {
  const translate = useTranslate();
  const locale = useLocale();
  const notify = useNotify();
  const dataProvider = useDataProvider();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const masId = record.mas_id as string | undefined;

  const { data, total, isLoading, refetch } = useResourceManyRef({
    resource: "mas_compat_sessions",
    target: "user_id",
    id: masId ?? "",
    pagination: { page, perPage },
    sort: { field: "id", order: "ASC" },
    enabled: !!masId,
  });

  const finishMutation = useMutation({
    mutationFn: (sessionId: string) => dataProvider.masFinishSession("mas_compat_sessions", sessionId),
    onSuccess: () => {
      notify("ra.notification.updated", { type: "success" });
      refetch();
      void queryClient.invalidateQueries({ queryKey: ["mas_compat_sessions"] });
    },
    onError: () => {
      notify("ra.notification.http_error", { type: "error" });
    },
  });

  const columns: Column<CompatSessionRecord>[] = [
    {
      key: "device_id",
      header: translate("resources.devices.fields.device_id"),
    },
    {
      key: "human_name",
      header: translate("resources.devices.fields.display_name"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "last_active_at",
      header: translate("resources.devices.fields.last_seen_ts"),
      render: (value: string | undefined) => (value ? new Date(value).toLocaleString(locale, DATE_FORMAT) : "\u2014"),
    },
    {
      key: "last_active_ip",
      header: translate("resources.devices.fields.last_seen_ip"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "id",
      header: "",
      render: (_value: string, row: CompatSessionRecord) =>
        row.active !== false ? (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              finishMutation.mutate(row.id);
            }}
            disabled={finishMutation.isPending}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
          >
            <X size={14} />
            {translate("ra.action.delete")}
          </button>
        ) : null,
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
      <DataTable<CompatSessionRecord>
        data={data as CompatSessionRecord[]}
        columns={columns}
        rowKey="id"
        isLoading={isLoading}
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

/* ---------- Browser Sessions ---------- */
interface BrowserSessionRecord {
  id: string;
  user_agent?: string;
  last_active_at?: string;
  last_active_ip?: string;
  created_at?: string;
  active?: boolean;
}

function BrowserSessionsPanel({ record }: MASSessionsTabProps) {
  const translate = useTranslate();
  const locale = useLocale();
  const notify = useNotify();
  const dataProvider = useDataProvider();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const masId = record.mas_id as string | undefined;

  const { data, total, isLoading, refetch } = useResourceManyRef({
    resource: "mas_user_sessions",
    target: "user_id",
    id: masId ?? "",
    pagination: { page, perPage },
    sort: { field: "id", order: "ASC" },
    enabled: !!masId,
  });

  const finishMutation = useMutation({
    mutationFn: (sessionId: string) => dataProvider.masFinishUserSession(sessionId),
    onSuccess: () => {
      notify("ra.notification.updated", { type: "success" });
      refetch();
      void queryClient.invalidateQueries({ queryKey: ["mas_user_sessions"] });
    },
    onError: () => {
      notify("ra.notification.http_error", { type: "error" });
    },
  });

  const columns: Column<BrowserSessionRecord>[] = [
    {
      key: "user_agent",
      header: "User Agent",
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "created_at",
      header: translate("resources.registration_tokens.fields.created_at"),
      render: (value: string | undefined) => (value ? new Date(value).toLocaleString(locale, DATE_FORMAT) : "\u2014"),
    },
    {
      key: "last_active_at",
      header: translate("resources.devices.fields.last_seen_ts"),
      render: (value: string | undefined) => (value ? new Date(value).toLocaleString(locale, DATE_FORMAT) : "\u2014"),
    },
    {
      key: "last_active_ip",
      header: translate("resources.devices.fields.last_seen_ip"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "id",
      header: "",
      render: (_value: string, row: BrowserSessionRecord) =>
        row.active !== false ? (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              finishMutation.mutate(row.id);
            }}
            disabled={finishMutation.isPending}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
          >
            <X size={14} />
            {translate("ra.action.delete")}
          </button>
        ) : null,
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
      <DataTable<BrowserSessionRecord>
        data={data as BrowserSessionRecord[]}
        columns={columns}
        rowKey="id"
        isLoading={isLoading}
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

/* ---------- OAuth2 Sessions ---------- */
interface OAuth2SessionRecord {
  id: string;
  client_id?: string;
  scope?: string;
  human_name?: string;
  last_active_at?: string;
  last_active_ip?: string;
  active?: boolean;
}

function OAuth2SessionsPanel({ record }: MASSessionsTabProps) {
  const translate = useTranslate();
  const locale = useLocale();
  const notify = useNotify();
  const dataProvider = useDataProvider();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const masId = record.mas_id as string | undefined;

  const { data, total, isLoading, refetch } = useResourceManyRef({
    resource: "mas_oauth2_sessions",
    target: "user_id",
    id: masId ?? "",
    pagination: { page, perPage },
    sort: { field: "id", order: "ASC" },
    enabled: !!masId,
  });

  const finishMutation = useMutation({
    mutationFn: (sessionId: string) => dataProvider.masFinishSession("mas_oauth2_sessions", sessionId),
    onSuccess: () => {
      notify("ra.notification.updated", { type: "success" });
      refetch();
      void queryClient.invalidateQueries({ queryKey: ["mas_oauth2_sessions"] });
    },
    onError: () => {
      notify("ra.notification.http_error", { type: "error" });
    },
  });

  const columns: Column<OAuth2SessionRecord>[] = [
    {
      key: "client_id",
      header: "Client ID",
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "scope",
      header: "Scope",
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "human_name",
      header: translate("resources.devices.fields.display_name"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "last_active_at",
      header: translate("resources.devices.fields.last_seen_ts"),
      render: (value: string | undefined) => (value ? new Date(value).toLocaleString(locale, DATE_FORMAT) : "\u2014"),
    },
    {
      key: "last_active_ip",
      header: translate("resources.devices.fields.last_seen_ip"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "id",
      header: "",
      render: (_value: string, row: OAuth2SessionRecord) =>
        row.active !== false ? (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              finishMutation.mutate(row.id);
            }}
            disabled={finishMutation.isPending}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
          >
            <X size={14} />
            {translate("ra.action.delete")}
          </button>
        ) : null,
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
      <DataTable<OAuth2SessionRecord>
        data={data as OAuth2SessionRecord[]}
        columns={columns}
        rowKey="id"
        isLoading={isLoading}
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

/* ---------- Personal Sessions ---------- */
interface PersonalSessionRecord {
  id: string;
  human_name?: string;
  scope?: string;
  last_active_at?: string;
  last_active_ip?: string;
  created_at?: string;
  active?: boolean;
}

function PersonalSessionsPanel({ record }: MASSessionsTabProps) {
  const translate = useTranslate();
  const locale = useLocale();
  const notify = useNotify();
  const dataProvider = useDataProvider();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const masId = record.mas_id as string | undefined;

  const { data, total, isLoading, refetch } = useResourceManyRef({
    resource: "mas_personal_sessions",
    target: "user_id",
    id: masId ?? "",
    pagination: { page, perPage },
    sort: { field: "id", order: "ASC" },
    enabled: !!masId,
  });

  const revokeMutation = useMutation({
    mutationFn: (sessionId: string) => dataProvider.masRevokePersonalSession(sessionId),
    onSuccess: () => {
      notify("ra.notification.updated", { type: "success" });
      refetch();
      void queryClient.invalidateQueries({ queryKey: ["mas_personal_sessions"] });
    },
    onError: () => {
      notify("ra.notification.http_error", { type: "error" });
    },
  });

  const columns: Column<PersonalSessionRecord>[] = [
    {
      key: "human_name",
      header: translate("resources.devices.fields.display_name"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "scope",
      header: "Scope",
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "created_at",
      header: translate("resources.registration_tokens.fields.created_at"),
      render: (value: string | undefined) => (value ? new Date(value).toLocaleString(locale, DATE_FORMAT) : "\u2014"),
    },
    {
      key: "last_active_at",
      header: translate("resources.devices.fields.last_seen_ts"),
      render: (value: string | undefined) => (value ? new Date(value).toLocaleString(locale, DATE_FORMAT) : "\u2014"),
    },
    {
      key: "last_active_ip",
      header: translate("resources.devices.fields.last_seen_ip"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "id",
      header: "",
      render: (_value: string, row: PersonalSessionRecord) =>
        row.active !== false ? (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              revokeMutation.mutate(row.id);
            }}
            disabled={revokeMutation.isPending}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
          >
            <X size={14} />
            {translate("ra.action.delete")}
          </button>
        ) : null,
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
      <DataTable<PersonalSessionRecord>
        data={data as PersonalSessionRecord[]}
        columns={columns}
        rowKey="id"
        isLoading={isLoading}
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

/* ---------- Main MAS Sessions Tab ---------- */
const SUB_TABS: { id: SubTab; label: string }[] = [
  { id: "compat", label: "Compat Sessions" },
  { id: "browser", label: "Browser Sessions" },
  { id: "oauth2", label: "OAuth2 Sessions" },
  { id: "personal", label: "Personal Sessions" },
];

export function MASSessionsTab({ record }: MASSessionsTabProps) {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("compat");

  return (
    <div className="flex flex-col gap-4">
      {/* Sub-tab bar */}
      <div className="flex border-b border-border">
        {SUB_TABS.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSubTab(tab.id)}
            className={cn(
              "px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px",
              activeSubTab === tab.id
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sub-tab content */}
      {activeSubTab === "compat" && <CompatSessionsPanel record={record} />}
      {activeSubTab === "browser" && <BrowserSessionsPanel record={record} />}
      {activeSubTab === "oauth2" && <OAuth2SessionsPanel record={record} />}
      {activeSubTab === "personal" && <PersonalSessionsPanel record={record} />}
    </div>
  );
}

export default MASSessionsTab;
