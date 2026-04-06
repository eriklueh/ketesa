import { useState, useCallback } from "react";
import { HardDrive, Image } from "lucide-react";

import { useResourceList } from "../../hooks/useResourceList";
import { ResourceList, type Column } from "../../components/shared/ResourceList";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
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

  const { data, total, pageInfo, isLoading, error, refetch } = useResourceList({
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
      className: "min-w-[250px]",
      render: (value: string, record: UserMediaRecord) => (
        <div className="flex flex-col min-w-0">
          <span className="truncate font-medium text-foreground text-sm leading-tight">
            {record.displayname || value}
          </span>
          {record.displayname && (
            <span className="truncate text-xs text-muted-foreground leading-tight mt-0.5">{value}</span>
          )}
        </div>
      ),
    },
    {
      key: "media_count",
      header: translate("resources.user_media_statistics.fields.media_count", { _: "Media Count" }),
      className: "w-[120px]",
      render: (value: number) => (
        <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs tabular-nums">
          <Image size={12} className="shrink-0 opacity-50" />
          {value?.toLocaleString() ?? 0}
        </span>
      ),
    },
    {
      key: "media_length",
      header: translate("resources.user_media_statistics.fields.media_length", { _: "Media Size" }),
      className: "w-[120px]",
      render: (value: number) => (
        <Badge variant="outline" className="text-[11px] font-medium px-1.5 py-0.5 bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20 tabular-nums">
          <HardDrive size={11} className="mr-1" />
          {formatBytes(value)}
        </Badge>
      ),
    },
  ];

  return (
    <Card className="gap-0 py-4 overflow-hidden">
      <CardContent className="px-0 py-0">
        <ResourceList<UserMediaRecord>
          inCard
          data={data as UserMediaRecord[]}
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
          rowsPerPageOptions={[10, 25, 50, 100, 500, 1000]}
          sort={sort}
          onSort={handleSort}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder={translate("ra.action.search", { _: "Search" })}
          mobilePrimaryText={record => (
            <div className="flex flex-col min-w-0">
              <span className="truncate font-medium text-sm">{record.displayname || record.user_id}</span>
              {record.displayname && (
                <span className="truncate text-xs text-muted-foreground">{record.user_id}</span>
              )}
            </div>
          )}
          mobileSecondaryText={record => (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground tabular-nums">
                <Image size={10} />
                {record.media_count}
              </span>
              <Badge
                variant="outline"
                className="h-5 text-[10px] px-1.5 bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20 tabular-nums"
              >
                {formatBytes(record.media_length)}
              </Badge>
            </div>
          )}
        />
      </CardContent>
    </Card>
  );
}

export default UserMediaStats;
