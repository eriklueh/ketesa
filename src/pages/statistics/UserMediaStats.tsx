import { useState, useCallback } from "react";

import { useResourceList } from "../../hooks/useResourceList";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { useTranslate } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import { formatBytes } from "../../utils/formatBytes";

interface UserMediaRecord {
  id: string;
  user_id: string;
  displayname: string;
  media_count: number;
  media_length: number;
}

export function UserMediaStats() {
  const translate = useTranslate();
  useDocTitle(translate("resources.user_media_statistics.name", { smart_count: 2 }));

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [sort, setSort] = useState<{ field: string; order: "ASC" | "DESC" }>({
    field: "media_length",
    order: "DESC",
  });
  const [search, setSearch] = useState("");

  const filter = search ? { search_term: search } : {};

  const { data, total, pageInfo, isLoading, error } = useResourceList({
    resource: "user_media_statistics",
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

  const columns: Column<UserMediaRecord>[] = [
    {
      key: "user_id",
      header: translate("resources.users.fields.id", { _: "User ID" }),
      className: "break-all",
    },
    {
      key: "displayname",
      header: translate("resources.users.fields.displayname", { _: "Display Name" }),
    },
    {
      key: "media_count",
      header: translate("resources.user_media_statistics.fields.media_count", { _: "Media Count" }),
    },
    {
      key: "media_length",
      header: translate("resources.user_media_statistics.fields.media_length", { _: "Media Size" }),
      render: (value: number) => formatBytes(value),
    },
  ];

  return (
    <ResourceList<UserMediaRecord>
      title={translate("resources.user_media_statistics.name", { smart_count: 2 })}
      data={data as UserMediaRecord[]}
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
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder={translate("ra.action.search", { _: "Search" })}
      mobilePrimaryText={record => <span className="break-all">{record.displayname || record.user_id}</span>}
      mobileSecondaryText={record => (
        <span>
          {translate("resources.user_media_statistics.fields.media_count", { _: "Media Count" })}: {record.media_count}
          {" \u00B7 "}
          {translate("resources.user_media_statistics.fields.media_length", { _: "Media Size" })}:{" "}
          {formatBytes(record.media_length)}
        </span>
      )}
    />
  );
}

export default UserMediaStats;
