import { Lock, LockOpen, Shield, Globe, Users, Hash, Cpu, Eye } from "lucide-react";

import { useTranslate } from "../../../i18n/provider";
import { CopyableId } from "../../../components/shared/CopyableId";
import { tt } from "../../../utils/safety";
import type { RaRecord } from "../../../providers/types/ra-compat";

function LabeledField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="block text-xs font-medium text-muted-foreground mb-0.5">{label}</span>
      <div className="text-sm text-foreground">{children}</div>
    </div>
  );
}

function Badge({
  children,
  variant = "default",
}: {
  children: React.ReactNode;
  variant?: "default" | "success" | "info";
}) {
  const colors = {
    default: "border-border text-foreground",
    success: "border-green-500/40 text-green-600 dark:text-green-400 bg-green-500/[0.08]",
    info: "border-primary/40 text-primary bg-primary/[0.08]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${colors[variant]}`}
    >
      {children}
    </span>
  );
}

interface OverviewTabProps {
  record: RaRecord;
}

export function OverviewTab({ record }: OverviewTabProps) {
  const translate = useTranslate();
  const isEncrypted = !!record.encryption;

  return (
    <div className="flex flex-col gap-5 py-2">
      {/* Header: avatar + name + badges */}
      <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
        <div className="flex-1 min-w-0 text-center sm:text-left">
          <h3 className="text-lg font-semibold text-foreground break-words">
            {record.name || record.canonical_alias || record.room_id}
          </h3>
          <CopyableId value={String(record.room_id)} className="text-sm text-muted-foreground" />
          {record.canonical_alias && (
            <p className="text-sm text-muted-foreground break-all">{record.canonical_alias}</p>
          )}
          {record.topic && <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{record.topic}</p>}
          <div className="flex flex-wrap gap-1.5 mt-2 justify-center sm:justify-start">
            <Badge variant={isEncrypted ? "success" : "default"}>
              {isEncrypted ? <Lock size={12} /> : <LockOpen size={12} />}
              {isEncrypted ? record.encryption : translate("resources.rooms.enums.unencrypted")}
            </Badge>
            <Badge>v{record.version}</Badge>
            {record.public && <Badge variant="info">{translate("resources.rooms.fields.public")}</Badge>}
            {record.federatable && <Badge>{translate("resources.rooms.fields.federatable")}</Badge>}
          </div>
        </div>
      </div>

      {/* Separator */}
      <div className="border-t border-border" />

      {/* Detail cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Details card */}
        <div className="rounded-md border border-border p-4">
          <h4 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-1.5">
            <Hash size={14} />
            {translate("ketesa.rooms.tabs.detail")}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <LabeledField label={translate("resources.rooms.fields.joined_members")}>
              <span className="inline-flex items-center gap-1">
                <Users size={14} className="text-muted-foreground" />
                {record.joined_members ?? "\u2014"}
              </span>
            </LabeledField>
            <LabeledField label={translate("resources.rooms.fields.joined_local_members")}>
              {record.joined_local_members ?? "\u2014"}
            </LabeledField>
            <LabeledField label={translate("resources.rooms.fields.joined_local_devices")}>
              <span className="inline-flex items-center gap-1">
                <Cpu size={14} className="text-muted-foreground" />
                {record.joined_local_devices ?? "\u2014"}
              </span>
            </LabeledField>
            <LabeledField label={translate("resources.rooms.fields.state_events")}>
              {record.state_events ?? "\u2014"}
            </LabeledField>
          </div>
        </div>

        {/* Permissions card */}
        <div className="rounded-md border border-border p-4">
          <h4 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-1.5">
            <Shield size={14} />
            {translate("ketesa.rooms.tabs.permission")}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <LabeledField label={translate("resources.rooms.fields.join_rules")}>
              {record.join_rules ? tt(translate, `resources.rooms.enums.join_rules.${record.join_rules}`, record.join_rules) : "\u2014"}
            </LabeledField>
            <LabeledField label={translate("resources.rooms.fields.guest_access")}>
              <span className="inline-flex items-center gap-1">
                <Globe size={14} className="text-muted-foreground" />
                {record.guest_access
                  ? tt(translate, `resources.rooms.enums.guest_access.${record.guest_access}`, record.guest_access)
                  : "\u2014"}
              </span>
            </LabeledField>
            <LabeledField label={translate("resources.rooms.fields.history_visibility")}>
              <span className="inline-flex items-center gap-1">
                <Eye size={14} className="text-muted-foreground" />
                {record.history_visibility
                  ? tt(translate, `resources.rooms.enums.history_visibility.${record.history_visibility}`, record.history_visibility)
                  : "\u2014"}
              </span>
            </LabeledField>
            <LabeledField label={translate("resources.rooms.fields.creator")}>
              <span className="break-all">{record.creator || "\u2014"}</span>
            </LabeledField>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OverviewTab;
