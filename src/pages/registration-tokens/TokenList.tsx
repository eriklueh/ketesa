import { useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { useTranslate, useLocale } from "../../i18n/provider";
import { DATE_FORMAT } from "../../utils/date";

interface TokenRecord {
  id: string;
  token: string;
  uses_allowed: number | null;
  pending: number;
  completed: number;
  expiry_time: number | null;
}

function formatDate(value: number | null | undefined, locale: string): string {
  if (!value || value === 0) return "\u2014";
  return new Date(value).toLocaleString(locale, DATE_FORMAT);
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

  const { data, total, pageInfo, isLoading, error } = useResourceList({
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

  const columns: Column<TokenRecord>[] = [
    {
      key: "token",
      header: translate("resources.registration_tokens.fields.token"),
      render: (value: string) => <span className="break-all">{value}</span>,
    },
    {
      key: "uses_allowed",
      header: translate("resources.registration_tokens.fields.uses_allowed"),
      render: (value: number | null) => (value != null ? String(value) : "\u221E"),
    },
    {
      key: "pending",
      header: translate("resources.registration_tokens.fields.pending"),
    },
    {
      key: "completed",
      header: translate("resources.registration_tokens.fields.completed"),
    },
    {
      key: "expiry_time",
      header: translate("resources.registration_tokens.fields.expiry_time"),
      render: (value: number | null) => formatDate(value, locale),
    },
  ];

  return (
    <ResourceList<TokenRecord>
      title={translate("resources.registration_tokens.name", { smart_count: 2 })}
      data={data as TokenRecord[]}
      total={total}
      pageInfo={pageInfo}
      isLoading={isLoading}
      error={error}
      columns={columns}
      rowKey="token"
      onRowClick={handleRowClick}
      page={page}
      perPage={perPage}
      onPageChange={setPage}
      onPerPageChange={setPerPage}
      sort={sort}
      onSort={handleSort}
      actions={
        <a
          href="/registration-tokens/create"
          onClick={e => {
            e.preventDefault();
            void navigate({ to: "/registration-tokens/create" });
          }}
          className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus size={16} />
          {translate("ra.action.create")}
        </a>
      }
      mobilePrimaryText={record => <span className="break-all">{record.token}</span>}
      mobileSecondaryText={record => (
        <span>
          {translate("resources.registration_tokens.fields.uses_allowed")}: {record.uses_allowed ?? "\u221E"}
          {" \u00B7 "}
          {translate("resources.registration_tokens.fields.completed")}: {record.completed ?? 0}
        </span>
      )}
    />
  );
}

export default TokenList;
