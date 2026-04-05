import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";

import { useResourceManyRef } from "../../../hooks/useResourceManyRef";
import { useTranslate } from "../../../i18n/provider";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { Pagination } from "../../../components/shared/Pagination";

interface MemberRecord {
  id: string;
  displayname?: string;
  is_guest?: boolean;
  deactivated?: boolean;
  locked?: boolean;
  erased?: boolean;
}

interface MembersTabProps {
  roomId: string;
}

function BoolCell({ value }: { value?: boolean }) {
  if (value == null) return <span className="text-muted-foreground">{"\u2014"}</span>;
  return <span className={value ? "text-destructive" : "text-muted-foreground"}>{value ? "Yes" : "No"}</span>;
}

export function MembersTab({ roomId }: MembersTabProps) {
  const translate = useTranslate();
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const { data, total, isLoading } = useResourceManyRef({
    resource: "room_members",
    target: "room_id",
    id: roomId,
    pagination: { page, perPage },
  });

  const handleRowClick = (record: MemberRecord) => {
    void navigate({ to: "/users/$userId", params: { userId: record.id } });
  };

  const columns: Column<MemberRecord>[] = [
    {
      key: "id",
      header: translate("resources.users.fields.id"),
      render: (value: string) => <span className="break-all">{value}</span>,
    },
    {
      key: "displayname",
      header: translate("resources.users.fields.displayname"),
      render: (value: string | undefined) => value || "\u2014",
    },
    {
      key: "is_guest",
      header: translate("resources.users.fields.is_guest"),
      render: (value: boolean | undefined) => <BoolCell value={value} />,
    },
    {
      key: "deactivated",
      header: translate("resources.users.fields.deactivated"),
      render: (value: boolean | undefined) => <BoolCell value={value} />,
    },
    {
      key: "locked",
      header: translate("resources.users.fields.locked"),
      render: (value: boolean | undefined) => <BoolCell value={value} />,
    },
    {
      key: "erased",
      header: translate("resources.users.fields.erased"),
      render: (value: boolean | undefined) => <BoolCell value={value} />,
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      <DataTable<MemberRecord>
        data={data as MemberRecord[]}
        columns={columns}
        isLoading={isLoading}
        onRowClick={handleRowClick}
        rowKey="id"
      />
      {(data.length > 0 || (total !== undefined && total > 0)) && (
        <Pagination
          page={page}
          perPage={perPage}
          total={total}
          onPageChange={setPage}
          onPerPageChange={setPerPage}
          rowsPerPageOptions={[10, 25, 50, 100, 500, 1000]}
        />
      )}
    </div>
  );
}

export default MembersTab;
