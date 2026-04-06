import { useParams, useNavigate } from "@tanstack/react-router";
import { Loader2, Trash2, ArrowLeft, AlertCircle, RefreshCw } from "lucide-react";
import { useState } from "react";

import { useResourceOne } from "../../hooks/useResourceOne";
import { useDeleteResource } from "../../hooks/useResourceMutation";
import { useTranslate, useLocale } from "../../i18n/provider";
import { DATE_FORMAT } from "../../utils/date";
import { CopyableId } from "../../components/shared/CopyableId";
import { ConfirmDialog } from "../../components/shared/ConfirmDialog";
import { Button } from "../../components/ui/button";

function formatDate(value: number | null | undefined, locale: string): string {
  if (!value || value === 0) return "\u2014";
  return new Date(value).toLocaleString(locale, DATE_FORMAT);
}

function LabeledField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-3">
      <span className="block text-xs font-medium text-muted-foreground mb-0.5">{label}</span>
      <div className="text-sm text-foreground">{children}</div>
    </div>
  );
}

export function ReportShow() {
  const translate = useTranslate();
  const locale = useLocale();
  const navigate = useNavigate();
  const { reportId } = useParams({ strict: false }) as { reportId: string };
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const {
    data: record,
    isLoading,
    error,
    refetch,
  } = useResourceOne({
    resource: "reports",
    id: reportId,
  });

  const deleteMutation = useDeleteResource("reports");

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await deleteMutation.mutateAsync({ id: reportId, previousData: record });
      void navigate({ to: "/reports" });
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        <AlertCircle size={16} className="shrink-0" />
        <span className="flex-1">{error.message || "Failed to load report."}</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="shrink-0 text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
        >
          <RefreshCw size={14} />
        </Button>
      </div>
    );
  }

  if (!record) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => void navigate({ to: "/reports" })}
            className="text-muted-foreground"
          >
            <ArrowLeft size={16} />
          </Button>
          <h2 className="text-lg font-semibold text-foreground">
            {translate("resources.reports.name", { smart_count: 1 })} #{record.id}
          </h2>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowDeleteConfirm(true)}
          className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 size={14} />
          {translate("ra.action.delete")}
        </Button>
      </div>

      {/* Card layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Basic info card */}
        <div className="rounded-md border border-border p-4">
          <LabeledField label={translate("resources.reports.fields.id")}>{record.id}</LabeledField>
          <LabeledField label={translate("resources.reports.fields.received_ts")}>
            {formatDate(record.received_ts, locale)}
          </LabeledField>
          <LabeledField label={translate("resources.reports.fields.score")}>
            {record.score != null ? record.score : "\u2014"}
          </LabeledField>
          <LabeledField label={translate("resources.reports.fields.reason")}>{record.reason || "\u2014"}</LabeledField>
        </div>

        {/* Identifiers card */}
        <div className="rounded-md border border-border p-4">
          <LabeledField label={translate("resources.reports.fields.user_id")}>
            {record.user_id ? <CopyableId value={record.user_id} className="text-sm" /> : "\u2014"}
          </LabeledField>
          <LabeledField label={translate("resources.reports.fields.sender")}>
            {record.sender ? <CopyableId value={record.sender} className="text-sm" /> : "\u2014"}
          </LabeledField>
          <LabeledField label={translate("resources.rooms.fields.room_id")}>
            {record.room_id ? <CopyableId value={record.room_id} className="text-sm" /> : "\u2014"}
          </LabeledField>
          <LabeledField label={translate("resources.reports.fields.event_id")}>
            {record.event_id ? <CopyableId value={record.event_id} className="text-sm" /> : "\u2014"}
          </LabeledField>
        </div>
      </div>

      {/* Event JSON */}
      {record.event_json && (
        <div className="rounded-md border border-border">
          <div className="border-b border-border px-4 py-2">
            <span className="text-sm font-medium text-foreground">
              {translate("resources.reports.fields.event_json")}
            </span>
          </div>
          <pre className="whitespace-pre-wrap break-all m-0 p-4 text-xs bg-muted/30 overflow-auto max-w-full">
            {JSON.stringify(record.event_json, null, 4)}
          </pre>
        </div>
      )}

      <ConfirmDialog
        open={showDeleteConfirm}
        title={translate("resources.reports.action.erase.title")}
        content={translate("resources.reports.action.erase.content")}
        onConfirm={handleDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        confirmLabel={translate("ra.action.delete")}
        confirmVariant="destructive"
        isPending={isDeleting}
      />
    </div>
  );
}

export default ReportShow;
