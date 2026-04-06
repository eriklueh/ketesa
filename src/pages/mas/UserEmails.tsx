import { useState, useCallback } from "react";
import { Trash2, Calendar, Mail } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { useDeleteResource } from "../../hooks/useResourceMutation";
import { useNotify } from "../../hooks/useNotify";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { ConfirmDialog } from "../../components/shared/ConfirmDialog";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";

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
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        disabled={deleteResource.isPending}
        className="h-7 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
      >
        <Trash2 size={12} />
        {translate("resources.mas_user_emails.action.remove.label")}
      </Button>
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

export function MASUserEmailsPage() {
  const translate = useTranslate();
  const locale = useLocale();
  useDocTitle(translate("resources.mas_user_emails.name", { smart_count: 2 }));

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{ field: string; order: "ASC" | "DESC" }>({
    field: "created_at",
    order: "DESC",
  });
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

  const formatDate = useCallback(
    (value: string | null | undefined) => {
      if (!value) return "\u2014";
      const date = new Date(value);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays === 0) return "Today";
      if (diffDays === 1) return "Yesterday";
      if (diffDays < 30) return `${diffDays}d ago`;
      return date.toLocaleDateString(locale, { year: "numeric", month: "short", day: "numeric" });
    },
    [locale]
  );

  const columns: Column<UserEmailRecord>[] = [
    {
      key: "email",
      header: translate("resources.mas_user_emails.fields.email"),
      className: "min-w-[220px]",
      render: (value: string) => (
        <div className="flex items-center gap-2">
          <Mail size={14} className="shrink-0 text-muted-foreground opacity-50" />
          <span className="font-medium text-foreground text-sm">{value}</span>
        </div>
      ),
    },
    {
      key: "user_id",
      header: translate("resources.mas_user_emails.fields.user_id"),
      className: "min-w-[200px]",
      render: (value: string) => (
        <span className="truncate text-sm text-muted-foreground max-w-[200px] inline-block" title={value}>{value}</span>
      ),
    },
    {
      key: "created_at",
      header: translate("resources.mas_user_emails.fields.created_at"),
      className: "w-[130px]",
      render: (value: string) => {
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
    {
      key: "_actions",
      header: "",
      className: "w-[100px]",
      render: (_: unknown, record: UserEmailRecord) => <DeleteEmailButton record={record} onSuccess={refetch} />,
    },
  ];

  return (
    <Card className="gap-0 py-4 overflow-hidden">
      <CardContent className="px-0 py-0">
        <ResourceList<UserEmailRecord>
          inCard
          data={data as UserEmailRecord[]}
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
          sort={sort}
          onSort={handleSort}
          searchValue={search}
          onSearchChange={v => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder={translate("resources.mas_user_emails.fields.email")}
          mobilePrimaryText={record => (
            <div className="flex items-center gap-2">
              <Mail size={14} className="shrink-0 text-muted-foreground opacity-50" />
              <span className="font-medium text-sm">{record.email}</span>
            </div>
          )}
          mobileSecondaryText={record => (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-muted-foreground truncate">{record.user_id}</span>
              <span className="text-[10px] text-muted-foreground ml-auto tabular-nums">{formatDate(record.created_at)}</span>
            </div>
          )}
        />
      </CardContent>
    </Card>
  );
}

export default MASUserEmailsPage;
