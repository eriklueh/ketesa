import { useState, useCallback } from "react";
import { Trash2 } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useNotify } from "../../hooks/useNotify";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { ConfirmDialog } from "../../components/shared/ConfirmDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import { DATE_FORMAT } from "../../utils/date";

interface OAuth2SessionRecord {
  id: string;
  user_id: string | null;
  client_id: string;
  scope: string;
  human_name: string | null;
  active: boolean;
  created_at: string;
  last_active_at: string | null;
  last_active_ip: string | null;
  finished_at: string | null;
}

const STATUS_CHOICES = [
  { value: "", label: "All" },
  { value: "active", label: "resources.mas_sessions.status.active" },
  { value: "finished", label: "resources.mas_sessions.status.finished" },
];

function FinishButton({ record, onSuccess }: { record: OAuth2SessionRecord; onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const dataProvider = useDataProvider();
  const notify = useNotify();
  const translate = useTranslate();

  if (!record.active) return null;

  const handleConfirm = async () => {
    setIsPending(true);
    try {
      const result = await dataProvider.masFinishSession("mas_oauth2_sessions", record.id);
      if (result.success) {
        notify("resources.mas_oauth2_sessions.action.finish.success");
        onSuccess();
      } else {
        notify(result.error || "ra.notification.http_error", {
          type: "error",
        });
      }
    } catch {
      notify("ra.notification.http_error", { type: "error" });
    } finally {
      setIsPending(false);
      setOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={isPending}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"
      >
        <Trash2 size={14} />
        {translate("resources.mas_oauth2_sessions.action.finish.label")}
      </button>
      <ConfirmDialog
        open={open}
        title={translate("resources.mas_oauth2_sessions.action.finish.title")}
        content={translate("resources.mas_oauth2_sessions.action.finish.content")}
        onConfirm={handleConfirm}
        onClose={() => setOpen(false)}
        confirmVariant="destructive"
        isPending={isPending}
        confirmLabel={translate("resources.mas_oauth2_sessions.action.finish.label")}
      />
    </>
  );
}

function ScopeBadges({ scope }: { scope: string }) {
  if (!scope) return null;
  const parts = scope.split(" ").filter(Boolean);
  return (
    <span className="inline-flex flex-wrap gap-1">
      {parts.map(s => (
        <span key={s} className="inline-flex items-center rounded-full border border-border px-2 py-0.5 text-xs">
          {s}
        </span>
      ))}
    </span>
  );
}

function formatDate(value: string | null | undefined, locale: string): string {
  if (!value) return "\u2014";
  return new Date(value).toLocaleString(locale, DATE_FORMAT);
}

export function MASOAuth2SessionsPage() {
  const translate = useTranslate();
  const locale = useLocale();
  useDocTitle(translate("resources.mas_oauth2_sessions.name", { smart_count: 2 }));

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{
    field: string;
    order: "ASC" | "DESC";
  }>({ field: "created_at", order: "DESC" });
  const [statusFilter, setStatusFilter] = useState("");

  const filter: Record<string, unknown> = {};
  if (statusFilter) filter.status = statusFilter;

  const { data, total, pageInfo, isLoading, error, refetch } = useResourceList({
    resource: "mas_oauth2_sessions",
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

  const columns: Column<OAuth2SessionRecord>[] = [
    {
      key: "user_id",
      header: translate("resources.mas_oauth2_sessions.fields.user_id"),
      render: (value: string | null) => value ?? "\u2014",
    },
    {
      key: "client_id",
      header: translate("resources.mas_oauth2_sessions.fields.client_id"),
    },
    {
      key: "scope",
      header: translate("resources.mas_oauth2_sessions.fields.scope"),
      render: (value: string) => <ScopeBadges scope={value} />,
    },
    {
      key: "human_name",
      header: translate("resources.mas_oauth2_sessions.fields.human_name"),
      render: (value: string | null) => value ?? "\u2014",
    },
    {
      key: "active",
      header: translate("resources.mas_oauth2_sessions.fields.active"),
      render: (value: boolean) => (
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
            value
              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
              : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
          }`}
        >
          {value ? translate("ra.boolean.true") : translate("ra.boolean.false")}
        </span>
      ),
    },
    {
      key: "created_at",
      header: translate("resources.mas_oauth2_sessions.fields.created_at"),
      render: (value: string) => formatDate(value, locale),
    },
    {
      key: "last_active_at",
      header: translate("resources.mas_oauth2_sessions.fields.last_active_at"),
      render: (value: string | null) => formatDate(value, locale),
    },
    {
      key: "last_active_ip",
      header: translate("resources.mas_oauth2_sessions.fields.last_active_ip"),
      render: (value: string | null) => value ?? "\u2014",
    },
    {
      key: "finished_at",
      header: translate("resources.mas_oauth2_sessions.fields.finished_at"),
      render: (value: string | null) => formatDate(value, locale),
    },
    {
      key: "_actions",
      header: "",
      render: (_: unknown, record: OAuth2SessionRecord) => <FinishButton record={record} onSuccess={refetch} />,
    },
  ];

  const statusFilterNode = (
    <Select
      value={statusFilter || "__all__"}
      onValueChange={v => {
        setStatusFilter(v === "__all__" ? "" : v);
        setPage(1);
      }}
    >
      <SelectTrigger className="h-9 w-auto">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {STATUS_CHOICES.map(c => (
          <SelectItem key={c.value || "__all__"} value={c.value || "__all__"}>
            {c.value ? translate(c.label) : c.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <ResourceList<OAuth2SessionRecord>
      title={translate("resources.mas_oauth2_sessions.name", {
        smart_count: 2,
      })}
      data={data as OAuth2SessionRecord[]}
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
      sort={sort}
      onSort={handleSort}
      filters={statusFilterNode}
      mobilePrimaryText={record => record.human_name || record.client_id || String(record.id)}
      mobileSecondaryText={record => record.user_id || "\u2014"}
    />
  );
}

export default MASOAuth2SessionsPage;
