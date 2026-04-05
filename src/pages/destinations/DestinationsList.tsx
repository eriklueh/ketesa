import { useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { AlertCircle } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { useTranslate, useLocale } from "../../i18n/provider";
import { DATE_FORMAT } from "../../utils/date";

interface DestinationRecord {
  id: string;
  destination: string;
  failure_ts: number | null;
  retry_last_ts: number | null;
  retry_interval: number | null;
  last_successful_stream_ordering: number | null;
}

function formatDate(value: number | null | undefined, locale: string): string {
  if (!value || value === 0) return "\u2014";
  return new Date(value).toLocaleString(locale, DATE_FORMAT);
}

export function DestinationsList() {
  const translate = useTranslate();
  const locale = useLocale();
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{ field: string; order: "ASC" | "DESC" }>({
    field: "destination",
    order: "ASC",
  });
  const [search, setSearch] = useState("");

  const filter = search ? { destination: search } : {};

  const { data, total, pageInfo, isLoading, error } = useResourceList({
    resource: "destinations",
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
    (record: DestinationRecord) => {
      // Navigate to the destination detail (show) page
      void navigate({ to: "/destinations", search: { id: record.id } });
    },
    [navigate]
  );

  const columns: Column<DestinationRecord>[] = [
    {
      key: "destination",
      header: translate("resources.destinations.fields.destination"),
      sortable: true,
      render: (value: string, record: DestinationRecord) => {
        if (record.retry_last_ts && record.retry_last_ts > 0) {
          return (
            <span className="inline-flex items-center gap-1">
              <AlertCircle size={14} className="shrink-0 text-destructive" />
              <span className="break-all">{value}</span>
            </span>
          );
        }
        return <span className="break-all">{value}</span>;
      },
    },
    {
      key: "failure_ts",
      header: translate("resources.destinations.fields.failure_ts"),
      sortable: true,
      render: (value: number | null) => formatDate(value, locale),
    },
    {
      key: "retry_last_ts",
      header: translate("resources.destinations.fields.retry_last_ts"),
      sortable: true,
      render: (value: number | null) => formatDate(value, locale),
    },
    {
      key: "retry_interval",
      header: translate("resources.destinations.fields.retry_interval"),
      sortable: true,
    },
    {
      key: "last_successful_stream_ordering",
      header: translate("resources.destinations.fields.last_successful_stream_ordering"),
      sortable: true,
    },
  ];

  return (
    <ResourceList<DestinationRecord>
      title={translate("resources.destinations.name", { smart_count: 2 })}
      data={data as DestinationRecord[]}
      total={total}
      pageInfo={pageInfo}
      isLoading={isLoading}
      error={error}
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
      searchPlaceholder={translate("resources.destinations.fields.destination")}
      mobilePrimaryText={record => <span className="break-all">{record.destination}</span>}
      mobileSecondaryText={record =>
        record.failure_ts ? (
          <span className="inline-flex items-center gap-1">
            <AlertCircle size={14} className="shrink-0 text-destructive" />
            {translate("resources.destinations.fields.failure_ts")}: {formatDate(record.failure_ts, locale)}
          </span>
        ) : null
      }
    />
  );
}

export default DestinationsList;
