import { useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";

import { useResourceManyRef } from "../../../hooks/useResourceManyRef";
import { useTranslate } from "../../../i18n/provider";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { Pagination } from "../../../components/shared/Pagination";
import { EmptyState } from "../../../components/shared/EmptyState";
import { Card, CardContent } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";

interface MembershipRecord {
  id: string;
  membership: string;
}

interface MembershipsTabProps {
  record: Record<string, unknown>;
}

const membershipColors: Record<string, string> = {
  join: "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20",
  invite: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  leave: "bg-zinc-500/10 text-zinc-700 dark:text-zinc-400 border-zinc-500/20",
  ban: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
  knock: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20",
};

export function MembershipsTab({ record }: MembershipsTabProps) {
  const translate = useTranslate();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const { data, total, isLoading } = useResourceManyRef({
    resource: "memberships",
    target: "user_id",
    id: record.id as string,
    pagination: { page, perPage },
    sort: { field: "id", order: "ASC" },
  });

  const handleRowClick = useCallback(
    (row: MembershipRecord) => {
      void navigate({
        to: "/rooms/$roomId",
        params: { roomId: String(row.id) },
      });
    },
    [navigate]
  );

  const columns: Column<MembershipRecord>[] = [
    {
      key: "id",
      header: translate("resources.rooms.fields.room_id"),
      className: "min-w-[280px]",
      render: (value: string) => (
        <span className="truncate text-sm font-medium text-foreground font-mono max-w-[350px] inline-block" title={value}>
          {value}
        </span>
      ),
    },
    {
      key: "membership",
      header: translate("resources.users.membership", { smart_count: 1 }),
      className: "w-[100px]",
      render: (value: string) => (
        <Badge variant="outline" className={`text-[11px] font-medium px-1.5 py-0.5 ${membershipColors[value] || membershipColors.leave}`}>
          {value}
        </Badge>
      ),
    },
  ];

  if (!isLoading && (!data || data.length === 0)) {
    return <EmptyState />;
  }

  return (
    <Card className="gap-0 py-0 overflow-hidden">
      <CardContent className="p-0">
        <DataTable<MembershipRecord>
          data={(data as MembershipRecord[]) ?? []}
          columns={columns}
          rowKey="id"
          isLoading={isLoading}
          onRowClick={handleRowClick}
        />
      </CardContent>
      {(total ?? 0) > 0 && (
        <div className="border-t border-border/60 px-2">
          <Pagination
            page={page}
            perPage={perPage}
            total={total}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            rowsPerPageOptions={[10, 25, 50, 100]}
          />
        </div>
      )}
    </Card>
  );
}

export default MembershipsTab;
