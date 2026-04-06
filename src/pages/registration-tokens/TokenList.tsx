import { useState, useCallback } from "react";
import { useNavigate, Link } from "@tanstack/react-router";
import { Plus, Calendar, KeyRound, Infinity } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { useTranslate, useLocale } from "../../i18n/provider";

interface TokenRecord {
  id: string;
  token: string;
  uses_allowed: number | null;
  pending: number;
  completed: number;
  expiry_time: number | null;
}

export function TokenList() {
  const translate = useTranslate();
  const locale = useLocale();
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{ field: string; order: "ASC" | "DESC" }>({
    field: "token",
    order: "ASC",
  });
  const [filter] = useState<Record<string, unknown>>({ valid: true });

  const { data, total, pageInfo, isLoading, error, refetch } = useResourceList({
    resource: "registration_tokens",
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
    (record: TokenRecord) => {
      void navigate({ to: "/registration-tokens/$tokenId", params: { tokenId: record.token } });
    },
    [navigate]
  );

  /** Format a relative date or fall back to short date */
  const formatDate = useCallback(
    (ts: number | null | undefined) => {
      if (!ts || ts === 0) return "\u2014";
      const date = new Date(ts);
      const now = new Date();
      const diffMs = date.getTime() - now.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      if (diffDays < 0) return translate("resources.users.fields.date_today") || "Expired";
      if (diffDays === 0) return "Today";
      if (diffDays === 1) return "Tomorrow";
      if (diffDays < 30) return `in ${diffDays}d`;

      return date.toLocaleDateString(locale, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    },
    [locale, translate]
  );

  const columns: Column<TokenRecord>[] = [
    {
      key: "token",
      header: translate("resources.registration_tokens.fields.token"),
      className: "min-w-[200px]",
      render: (value: string) => (
        <div className="flex items-center gap-2">
          <KeyRound size={14} className="shrink-0 text-muted-foreground opacity-50" />
          <span className="font-mono text-sm font-medium text-foreground break-all">{value}</span>
        </div>
      ),
    },
    {
      key: "uses_allowed",
      header: translate("resources.registration_tokens.fields.uses_allowed"),
      className: "w-[120px]",
      render: (value: number | null) =>
        value != null ? (
          <span className="text-sm tabular-nums">{value}</span>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex items-center text-muted-foreground">
                <Infinity size={16} />
              </span>
            </TooltipTrigger>
            <TooltipContent>Unlimited</TooltipContent>
          </Tooltip>
        ),
    },
    {
      key: "pending",
      header: translate("resources.registration_tokens.fields.pending"),
      className: "w-[90px]",
      render: (value: number) =>
        value > 0 ? (
          <Badge variant="outline" className="text-[11px] font-medium px-1.5 py-0.5 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20 tabular-nums">
            {value}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground tabular-nums">{value ?? 0}</span>
        ),
    },
    {
      key: "completed",
      header: translate("resources.registration_tokens.fields.completed"),
      className: "w-[100px]",
      render: (value: number) =>
        value > 0 ? (
          <Badge variant="outline" className="text-[11px] font-medium px-1.5 py-0.5 bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20 tabular-nums">
            {value}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground tabular-nums">{value ?? 0}</span>
        ),
    },
    {
      key: "expiry_time",
      header: translate("resources.registration_tokens.fields.expiry_time"),
      className: "w-[140px]",
      render: (value: number | null) => {
        if (!value) return <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>;
        const fullDate = new Date(value).toLocaleString(locale);
        const isExpired = new Date(value).getTime() < Date.now();
        return (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className={`inline-flex items-center gap-1.5 text-xs tabular-nums ${isExpired ? "text-destructive" : "text-muted-foreground"}`}>
                <Calendar size={12} className="shrink-0 opacity-50" />
                {formatDate(value)}
              </span>
            </TooltipTrigger>
            <TooltipContent>{fullDate}</TooltipContent>
          </Tooltip>
        );
      },
    },
  ];

  const inlineActions = (
    <div className="flex items-center gap-2 sm:ml-auto">
      <Button size="sm" asChild>
        <Link to="/registration-tokens/create">
          <Plus size={14} />
          {translate("ra.action.create")}
        </Link>
      </Button>
    </div>
  );

  return (
    <Card className="gap-0 py-4 overflow-hidden">
      <CardContent className="px-0 py-0">
        <ResourceList<TokenRecord>
          inCard
          data={data as TokenRecord[]}
          total={total}
          pageInfo={pageInfo}
          isLoading={isLoading}
          error={error}
          onRetry={refetch}
          columns={columns}
          rowKey="token"
          onRowClick={handleRowClick}
          page={page}
          perPage={perPage}
          onPageChange={setPage}
          onPerPageChange={setPerPage}
          sort={sort}
          onSort={handleSort}
          filters={inlineActions}
          mobilePrimaryText={record => (
            <div className="flex items-center gap-2">
              <KeyRound size={14} className="shrink-0 text-muted-foreground opacity-50" />
              <span className="font-mono text-sm font-medium break-all">{record.token}</span>
            </div>
          )}
          mobileSecondaryText={record => (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] text-muted-foreground tabular-nums">
                {translate("resources.registration_tokens.fields.uses_allowed")}: {record.uses_allowed ?? "\u221E"}
              </span>
              {record.completed > 0 && (
                <Badge
                  variant="outline"
                  className="h-5 text-[10px] px-1.5 bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20 tabular-nums"
                >
                  {record.completed} used
                </Badge>
              )}
              {record.expiry_time && (
                <span className="text-[10px] text-muted-foreground ml-auto tabular-nums">
                  {formatDate(record.expiry_time)}
                </span>
              )}
            </div>
          )}
        />
      </CardContent>
    </Card>
  );
}

export default TokenList;
