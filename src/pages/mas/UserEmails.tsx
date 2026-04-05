import { useState, useCallback } from "react";
import { Trash2 } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { useDeleteResource } from "../../hooks/useResourceMutation";
import { useNotify } from "../../hooks/useNotify";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { ConfirmDialog } from "../../components/shared/ConfirmDialog";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import { DATE_FORMAT } from "../../utils/date";

interface UserEmailRecord {
  id: string;
  email: string;
  user_id: string;
  created_at: string;
}

function DeleteEmailButton({ record, onSuccess }: { record: UserEmailRecord; onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const deleteResource = useDeleteResource("mas_user_emails");
  const notify = useNotify();
  const translate = useTranslate();

  const handleConfirm = async () => {
    try {
      await deleteResource.mutateAsync({
        id: record.id,
        previousData: record,
      });
      notify("resources.mas_user_emails.action.remove.success");
      onSuccess();
    } catch {
      notify("ra.notification.http_error", { type: "error" });
    } finally {
      setOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={deleteResource.isPending}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"
      >
        <Trash2 size={14} />
        {translate("resources.mas_user_emails.action.remove.label")}
      </button>
      <ConfirmDialog
        open={open}
        title={translate("resources.mas_user_emails.action.remove.title")}
        content={translate("resources.mas_user_emails.action.remove.content", { email: record.email })}
        onConfirm={handleConfirm}
        onClose={() => setOpen(false)}
        confirmVariant="destructive"
        isPending={deleteResource.isPending}
        confirmLabel={translate("resources.mas_user_emails.action.remove.label")}
      />
    </>
  );
}

function formatDate(value: string | null | undefined, locale: string): string {
  if (!value) return "\u2014";
  return new Date(value).toLocaleString(locale, DATE_FORMAT);
}

export function MASUserEmailsPage() {
  const translate = useTranslate();
  const locale = useLocale();
  useDocTitle(translate("resources.mas_user_emails.name", { smart_count: 2 }));

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{
    field: string;
    order: "ASC" | "DESC";
  }>({ field: "created_at", order: "DESC" });
  const [search, setSearch] = useState("");

  const filter: Record<string, unknown> = {};
  if (search) filter.email = search;

  const { data, total, pageInfo, isLoading, error, refetch } = useResourceList({
    resource: "mas_user_emails",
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

  const columns: Column<UserEmailRecord>[] = [
    {
      key: "email",
      header: translate("resources.mas_user_emails.fields.email"),
    },
    {
      key: "user_id",
      header: translate("resources.mas_user_emails.fields.user_id"),
    },
    {
      key: "created_at",
      header: translate("resources.mas_user_emails.fields.created_at"),
      render: (value: string) => formatDate(value, locale),
    },
    {
      key: "_actions",
      header: "",
      render: (_: unknown, record: UserEmailRecord) => <DeleteEmailButton record={record} onSuccess={refetch} />,
    },
  ];

  return (
    <ResourceList<UserEmailRecord>
      title={translate("resources.mas_user_emails.name", {
        smart_count: 2,
      })}
      data={data as UserEmailRecord[]}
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
      searchValue={search}
      onSearchChange={v => {
        setSearch(v);
        setPage(1);
      }}
      searchPlaceholder={translate("resources.mas_user_emails.fields.email")}
      mobilePrimaryText={record => record.email || "\u2014"}
      mobileSecondaryText={record => record.user_id || "\u2014"}
    />
  );
}

export default MASUserEmailsPage;
