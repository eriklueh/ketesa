import { useState, useCallback } from "react";
import { Trash2, Calendar, CheckCircle2, XCircle } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useNotify } from "../../hooks/useNotify";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { ConfirmDialog } from "../../components/shared/ConfirmDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";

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
        notify(result.error || "ra.notification.http_error", { type: "error" });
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
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        disabled={isPending}
        className="h-7 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
      >
        <Trash2 size={12} />
        {translate("resources.mas_oauth2_sessions.action.finish.label")}
      </Button>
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
  if (!scope) return <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>;
  const parts = scope.split(" ").filter(Boolean);
  return (
    <span className="inline-flex flex-wrap gap-1">
      {parts.map(s => (
        <Badge key={s} variant="outline" className="text-[10px] px-1.5 py-0 font-normal">
          {s}
        </Badge>
      ))}
    </span>
  );
}

export function MASOAuth2SessionsPage() {
  const translate = useTranslate();
  const locale = useLocale();
  useDocTitle(translate("resources.mas_oauth2_sessions.name", { smart_count: 2 }));

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{ field: string; order: "ASC" | "DESC" }>({
    field: "created_at",
    order: "DESC",
  });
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

  const columns: Column<OAuth2SessionRecord>[] = [
    {
      key: "user_id",
      header: translate("resources.mas_oauth2_sessions.fields.user_id"),
      className: "min-w-[180px]",
      render: (value: string | null) =>
        value ? (
          <span className="truncate font-medium text-foreground text-sm max-w-[200px] inline-block" title={value}>{value}</span>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
    {
      key: "client_id",
      header: translate("resources.mas_oauth2_sessions.fields.client_id"),
      className: "w-[120px]",
      render: (value: string) => (
        <span className="text-xs text-muted-foreground font-mono truncate max-w-[120px] inline-block" title={value}>{value}</span>
      ),
    },
    {
      key: "scope",
      header: translate("resources.mas_oauth2_sessions.fields.scope"),
      className: "min-w-[150px]",
      render: (value: string) => <ScopeBadges scope={value} />,
    },
    {
      key: "active",
      header: translate("resources.mas_oauth2_sessions.fields.active"),
      className: "w-[100px]",
      render: (value: boolean) =>
        value ? (
          <Badge variant="outline" className="gap-1 text-[11px] font-medium px-1.5 py-0.5 bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20">
            <CheckCircle2 size={11} />
            {translate("ra.boolean.true")}
          </Badge>
        ) : (
          <Badge variant="outline" className="gap-1 text-[11px] font-medium px-1.5 py-0.5 bg-zinc-500/10 text-zinc-700 dark:text-zinc-400 border-zinc-500/20">
            <XCircle size={11} />
            {translate("ra.boolean.false")}
          </Badge>
        ),
    },
    {
      key: "created_at",
      header: translate("resources.mas_oauth2_sessions.fields.created_at"),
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
      key: "last_active_at",
      header: translate("resources.mas_oauth2_sessions.fields.last_active_at"),
      className: "w-[130px]",
      render: (value: string | null) => {
        if (!value) return <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>;
        const fullDate = new Date(value).toLocaleString(locale);
        return (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs tabular-nums">
                <Calendar size={12} className="shrink-0 opacity-50" />
                {formatDate(value)}
              </span>
            </TooltipTrigger>
            <TooltipContent>{fullDate}</TooltipContent>
          </Tooltip>
        );
      },
    },
    {
      key: "_actions",
      header: "",
      className: "w-[100px]",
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
    <Card className="gap-0 py-4 overflow-hidden">
      <CardContent className="px-0 py-0">
        <ResourceList<OAuth2SessionRecord>
          inCard
          data={data as OAuth2SessionRecord[]}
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
          filters={statusFilterNode}
          mobilePrimaryText={record => (
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm truncate">{record.human_name || record.client_id || String(record.id)}</span>
              {record.active ? (
                <Badge variant="outline" className="h-5 gap-0.5 bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20 text-[10px] px-1.5">
                  <CheckCircle2 size={10} />
                </Badge>
              ) : (
                <Badge variant="outline" className="h-5 gap-0.5 bg-zinc-500/10 text-zinc-700 dark:text-zinc-400 border-zinc-500/20 text-[10px] px-1.5">
                  <XCircle size={10} />
                </Badge>
              )}
            </div>
          )}
          mobileSecondaryText={record => (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-muted-foreground truncate">{record.user_id || "\u2014"}</span>
              <span className="text-[10px] text-muted-foreground ml-auto tabular-nums">{formatDate(record.created_at)}</span>
            </div>
          )}
        />
      </CardContent>
    </Card>
  );
}

export default MASOAuth2SessionsPage;
