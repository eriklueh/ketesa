import { useState, useCallback } from "react";
import { CheckCircle, Ban } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import { DATE_FORMAT } from "../../utils/date";

interface UpstreamOAuthProviderRecord {
  id: string;
  human_name: string | null;
  brand_name: string | null;
  issuer: string | null;
  enabled: boolean;
  created_at: string;
  disabled_at: string | null;
}

function formatDate(value: string | null | undefined, locale: string): string {
  if (!value) return "\u2014";
  return new Date(value).toLocaleString(locale, DATE_FORMAT);
}

export function MASUpstreamOAuthProvidersPage() {
  const translate = useTranslate();
  const locale = useLocale();
  useDocTitle(
    translate("resources.mas_upstream_oauth_providers.name", {
      smart_count: 2,
    })
  );

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{
    field: string;
    order: "ASC" | "DESC";
  }>({ field: "created_at", order: "DESC" });

  const { data, total, pageInfo, isLoading, error } = useResourceList({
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

  const columns: Column<UpstreamOAuthProviderRecord>[] = [
    {
      key: "human_name",
      header: translate("resources.mas_upstream_oauth_providers.fields.human_name"),
      render: (value: string | null) => value ?? "\u2014",
    },
    {
      key: "brand_name",
      header: translate("resources.mas_upstream_oauth_providers.fields.brand_name"),
      render: (value: string | null) => value ?? "\u2014",
    },
    {
      key: "issuer",
      header: translate("resources.mas_upstream_oauth_providers.fields.issuer"),
      render: (value: string | null) => value ?? "\u2014",
    },
    {
      key: "enabled",
      header: translate("resources.mas_upstream_oauth_providers.fields.enabled"),
      render: (value: boolean) =>
        value ? (
          <CheckCircle size={16} className="text-green-600 dark:text-green-400" />
        ) : (
          <Ban size={16} className="text-muted-foreground" />
        ),
    },
    {
      key: "created_at",
      header: translate("resources.mas_upstream_oauth_providers.fields.created_at"),
      render: (value: string) => formatDate(value, locale),
    },
  ];

  return (
    <ResourceList<UpstreamOAuthProviderRecord>
      title={translate("resources.mas_upstream_oauth_providers.name", {
        smart_count: 2,
      })}
      data={data as UpstreamOAuthProviderRecord[]}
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
      mobilePrimaryText={record => record.human_name || String(record.id)}
      mobileSecondaryText={record => (
        <span className="inline-flex items-center gap-1">
          {record.enabled ? (
            <CheckCircle size={14} className="text-green-600 dark:text-green-400" />
          ) : (
            <Ban size={14} className="text-muted-foreground" />
          )}
          {record.issuer || "\u2014"}
        </span>
      )}
    />
  );
}

export default MASUpstreamOAuthProvidersPage;
