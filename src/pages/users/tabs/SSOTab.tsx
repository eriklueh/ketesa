import { KeyRound } from "lucide-react";

import { useTranslate } from "../../../i18n/provider";
import { DataTable, type Column } from "../../../components/shared/DataTable";
import { EmptyState } from "../../../components/shared/EmptyState";

interface ExternalIdRecord {
  auth_provider: string;
  external_id: string;
}

interface SSOTabProps {
  record: Record<string, unknown>;
}

export function SSOTab({ record }: SSOTabProps) {
  const translate = useTranslate();

  const externalIds = (record.external_ids as ExternalIdRecord[] | undefined) ?? [];

  if (externalIds.length === 0) {
    return <EmptyState icon={<KeyRound size={32} />} title={translate("ra.navigation.no_results")} />;
  }

  const columns: Column<ExternalIdRecord>[] = [
    {
      key: "auth_provider",
      header: translate("resources.users.fields.auth_provider"),
    },
    {
      key: "external_id",
      header: translate("resources.users.action.find_user.external_id"),
    },
  ];

  return <DataTable<ExternalIdRecord> data={externalIds} columns={columns} rowKey="external_id" />;
}

export default SSOTab;
