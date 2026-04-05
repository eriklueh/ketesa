import { useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";

import { useResourceManyRef } from "../../../hooks/useResourceManyRef";
import { useTranslate } from "../../../i18n/provider";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { Pagination } from "../../../components/shared/Pagination";

interface MembershipRecord {
  id: string;
  membership: string;
}

interface MembershipsTabProps {
  record: Record<string, unknown>;
}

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
      render: (value: string) => (
        <span className="break-all max-w-[300px] inline-block" title={value}>
          {value}
        </span>
      ),
    },
    {
      key: "membership",
      header: translate("resources.users.membership", { smart_count: 1 }),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded-md border border-border p-6 text-center text-sm text-muted-foreground">
        {translate("ra.navigation.no_results")}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <DataTable<MembershipRecord>
        data={data as MembershipRecord[]}
        columns={columns}
        rowKey="id"
        isLoading={isLoading}
        onRowClick={handleRowClick}
      />
      {(total ?? 0) > perPage && (
        <Pagination
          page={page}
          perPage={perPage}
          total={total}
          onPageChange={setPage}
          onPerPageChange={setPerPage}
          rowsPerPageOptions={[10, 25, 50, 100]}
        />
      )}
    </div>
  );
}

export default MembershipsTab;
