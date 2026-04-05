import { useState, useCallback } from "react";

import { useResourceList } from "../../hooks/useResourceList";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import { DATE_FORMAT } from "../../utils/date";
import { JSONStringify } from "../../utils/safety";

interface ScheduledTaskRecord {
  id: string;
  action: string;
  status: string;
  timestamp_ms: number;
  resource_id: string | null;
  result: unknown;
  error: string | null;
}

const statusColors: Record<string, string> = {
  scheduled: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
  active: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  complete: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  cancelled: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  failed: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

function StatusBadge({
  status,
  translate,
}: {
  status: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  translate: (key: string, opts?: Record<string, any>) => string;
}) {
  const colorClasses = statusColors[status] || statusColors.scheduled;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colorClasses}`}>
      {translate(`resources.scheduled_tasks.status.${status}`, { _: status })}
    </span>
  );
}

export function ScheduledTasksList() {
  const translate = useTranslate();
  const locale = useLocale();
  useDocTitle(translate("resources.scheduled_tasks.name", { smart_count: 2 }));

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{ field: string; order: "ASC" | "DESC" }>({
    field: "id",
    order: "DESC",
  });
  const [filter] = useState<Record<string, unknown>>({});

  const { data, total, pageInfo, isLoading, error } = useResourceList({
    resource: "scheduled_tasks",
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

  const columns: Column<ScheduledTaskRecord>[] = [
    {
      key: "id",
      header: translate("resources.scheduled_tasks.fields.id"),
    },
    {
      key: "action",
      header: translate("resources.scheduled_tasks.fields.action"),
    },
    {
      key: "status",
      header: translate("resources.scheduled_tasks.fields.status"),
      render: (value: string) => <StatusBadge status={value} translate={translate} />,
    },
    {
      key: "timestamp_ms",
      header: translate("resources.scheduled_tasks.fields.timestamp"),
      render: (value: number) => {
        if (!value) return "\u2014";
        return new Date(value).toLocaleString(locale, DATE_FORMAT);
      },
    },
    {
      key: "resource_id",
      header: translate("resources.scheduled_tasks.fields.resource_id"),
      className: "break-all",
    },
    {
      key: "result",
      header: translate("resources.scheduled_tasks.fields.result"),
      render: (value: unknown) => JSONStringify(value),
    },
    {
      key: "error",
      header: translate("resources.scheduled_tasks.fields.error"),
    },
  ];

  return (
    <ResourceList<ScheduledTaskRecord>
      title={translate("resources.scheduled_tasks.name", { smart_count: 2 })}
      data={data as ScheduledTaskRecord[]}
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
      rowsPerPageOptions={[10, 25, 50, 100, 500, 1000]}
      sort={sort}
      onSort={handleSort}
      mobilePrimaryText={record => (
        <span className="inline-flex items-center gap-2">
          {record.action} <StatusBadge status={record.status} translate={translate} />
        </span>
      )}
      mobileSecondaryText={record => (
        <span>
          {new Date(record.timestamp_ms).toLocaleDateString(locale, DATE_FORMAT)}
          {record.resource_id && <span className="block break-all">{record.resource_id}</span>}
        </span>
      )}
    />
  );
}

export default ScheduledTasksList;
