import { useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";

import { useResourceList } from "../../hooks/useResourceList";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { useTranslate, useLocale } from "../../i18n/provider";
import { DATE_FORMAT } from "../../utils/date";

interface ReportRecord {
  id: number;
  event_id: string;
  room_id: string;
  sender: string;
  reason: string;
  score: number | null;
  received_ts: number;
  user_id: string;
  name: string;
}

function formatDate(value: number | null | undefined, locale: string): string {
  if (!value || value === 0) return "\u2014";
  return new Date(value).toLocaleString(locale, DATE_FORMAT);
}

export function ReportsList() {
  const translate = useTranslate();
  const locale = useLocale();
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{ field: string; order: "ASC" | "DESC" }>({
    field: "received_ts",
    order: "DESC",
  });

  const { data, total, pageInfo, isLoading, error } = useResourceList({
    resource: "reports",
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

  const handleRowClick = useCallback(
    (record: ReportRecord) => {
      void navigate({ to: "/reports/$reportId", params: { reportId: String(record.id) } });
    },
    [navigate]
  );

  const columns: Column<ReportRecord>[] = [
    {
      key: "id",
      header: translate("resources.reports.fields.id"),
    },
    {
      key: "event_id",
      header: translate("resources.reports.fields.event_id"),
      render: (value: string) => (
        <span className="break-all max-w-[200px] inline-block truncate" title={value}>
          {value}
        </span>
      ),
    },
    {
      key: "room_id",
      header: translate("resources.rooms.fields.room_id"),
      render: (value: string) => (
        <span className="break-all max-w-[200px] inline-block truncate" title={value}>
          {value}
        </span>
      ),
    },
    {
      key: "sender",
      header: translate("resources.reports.fields.sender"),
      render: (value: string) => (
        <span className="break-all max-w-[200px] inline-block truncate" title={value}>
          {value ?? "\u2014"}
        </span>
      ),
    },
    {
      key: "reason",
      header: translate("resources.reports.fields.reason"),
      render: (value: string) =>
        value ? (
          <span className="line-clamp-2 max-w-xs" title={value}>
            {value}
          </span>
        ) : (
          "\u2014"
        ),
    },
    {
      key: "score",
      header: translate("resources.reports.fields.score"),
      render: (value: number | null) => (value != null ? String(value) : "\u2014"),
    },
    {
      key: "received_ts",
      header: translate("resources.reports.fields.received_ts"),
      sortable: true,
      render: (value: number) => formatDate(value, locale),
    },
  ];

  return (
    <ResourceList<ReportRecord>
      title={translate("resources.reports.name", { smart_count: 2 })}
      data={data as ReportRecord[]}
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
      mobilePrimaryText={record => (
        <span className="break-all">
          #{record.id} {record.name || record.room_id}
        </span>
      )}
      mobileSecondaryText={record => {
        const date = formatDate(record.received_ts, locale);
        const score =
          record.score != null ? ` \u00B7 ${translate("resources.reports.fields.score")}: ${record.score}` : "";
        return (
          <span>
            {date}
            {score}
          </span>
        );
      }}
    />
  );
}

export default ReportsList;
