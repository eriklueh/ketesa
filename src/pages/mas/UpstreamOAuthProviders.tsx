import { useState, useCallback } from "react";
import { CheckCircle2, Ban, Calendar } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";

interface UpstreamOAuthProviderRecord {
  id: string;
  human_name: string | null;
  brand_name: string | null;
  issuer: string | null;
  enabled: boolean;
  created_at: string;
  disabled_at: string | null;
}

export function MASUpstreamOAuthProvidersPage() {
  const translate = useTranslate();
  const locale = useLocale();
  useDocTitle(
    translate("resources.mas_upstream_oauth_providers.name", { smart_count: 2 })
  );

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{ field: string; order: "ASC" | "DESC" }>({
    field: "created_at",
    order: "DESC",
  });

  const { data, total, pageInfo, isLoading, error, refetch } = useResourceList({
    resource: "mas_upstream_oauth_providers",
    pagination: { page, perPage },
    sort,
    filter: {},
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

  const columns: Column<UpstreamOAuthProviderRecord>[] = [
    {
      key: "human_name",
      header: translate("resources.mas_upstream_oauth_providers.fields.human_name"),
      className: "min-w-[180px]",
      render: (value: string | null, record: UpstreamOAuthProviderRecord) => (
        <div className="flex flex-col min-w-0">
          <span className="truncate font-medium text-foreground text-sm leading-tight">
            {value || record.brand_name || String(record.id)}
          </span>
          {record.brand_name && value && (
            <span className="truncate text-xs text-muted-foreground leading-tight mt-0.5">
              {record.brand_name}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "issuer",
      header: translate("resources.mas_upstream_oauth_providers.fields.issuer"),
      className: "min-w-[200px]",
      render: (value: string | null) =>
        value ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="truncate text-xs text-muted-foreground font-mono max-w-[250px] inline-block">{value}</span>
            </TooltipTrigger>
            <TooltipContent className="max-w-md">{value}</TooltipContent>
          </Tooltip>
        ) : (
          <span className="text-xs text-muted-foreground/50">{"\u2014"}</span>
        ),
    },
    {
      key: "enabled",
      header: translate("resources.mas_upstream_oauth_providers.fields.enabled"),
      className: "w-[110px]",
      render: (value: boolean) =>
        value ? (
          <Badge variant="outline" className="gap-1 text-[11px] font-medium px-1.5 py-0.5 bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20">
            <CheckCircle2 size={11} />
            Enabled
          </Badge>
        ) : (
          <Badge variant="outline" className="gap-1 text-[11px] font-medium px-1.5 py-0.5 bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20">
            <Ban size={11} />
            Disabled
          </Badge>
        ),
    },
    {
      key: "created_at",
      header: translate("resources.mas_upstream_oauth_providers.fields.created_at"),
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
  ];

  return (
    <Card className="gap-0 py-4 overflow-hidden">
      <CardContent className="px-0 py-0">
        <ResourceList<UpstreamOAuthProviderRecord>
          inCard
          data={data as UpstreamOAuthProviderRecord[]}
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
          mobilePrimaryText={record => (
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm truncate">{record.human_name || record.brand_name || String(record.id)}</span>
              {record.enabled ? (
                <Badge variant="outline" className="h-5 gap-0.5 bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20 text-[10px] px-1.5">
                  <CheckCircle2 size={10} />
                </Badge>
              ) : (
                <Badge variant="outline" className="h-5 gap-0.5 bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20 text-[10px] px-1.5">
                  <Ban size={10} />
                </Badge>
              )}
            </div>
          )}
          mobileSecondaryText={record => (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-muted-foreground truncate">{record.issuer || "\u2014"}</span>
              <span className="text-[10px] text-muted-foreground ml-auto tabular-nums">{formatDate(record.created_at)}</span>
            </div>
          )}
        />
      </CardContent>
    </Card>
  );
}

export default MASUpstreamOAuthProvidersPage;
