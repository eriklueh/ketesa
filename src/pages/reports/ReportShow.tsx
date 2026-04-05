import { useParams, useNavigate } from "@tanstack/react-router";
import { Loader2, Trash2, ArrowLeft } from "lucide-react";
import { useState } from "react";

import { useResourceOne } from "../../hooks/useResourceOne";
import { useDeleteResource } from "../../hooks/useResourceMutation";
import { useTranslate, useLocale } from "../../i18n/provider";
import { DATE_FORMAT } from "../../utils/date";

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

  const {
    data: record,
    isLoading,
    error,
  } = useResourceOne({
    resource: "reports",
    id: reportId,
  });

  const deleteMutation = useDeleteResource("reports");

  const handleDelete = async () => {
    if (!window.confirm(translate("resources.reports.action.erase.content"))) return;
    setIsDeleting(true);
    try {
      await deleteMutation.mutateAsync({ id: reportId, previousData: record });
      void navigate({ to: "/reports" });
    } finally {
      setIsDeleting(false);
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
      <div className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        {error.message || "Failed to load report."}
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
          <button
            type="button"
            onClick={() => void navigate({ to: "/reports" })}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium transition-colors text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            <ArrowLeft size={16} />
          </button>
          <h2 className="text-lg font-semibold text-foreground">
            {translate("resources.reports.name", { smart_count: 1 })} #{record.id}
          </h2>
        </div>
        <button
          type="button"
          onClick={handleDelete}
          disabled={isDeleting}
          className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors text-destructive border border-destructive/30 hover:bg-destructive/10 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isDeleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
          {translate("ra.action.delete")}
        </button>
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
            <span className="break-all">{record.user_id || "\u2014"}</span>
          </LabeledField>
          <LabeledField label={translate("resources.reports.fields.sender")}>
            <span className="break-all">{record.sender || "\u2014"}</span>
          </LabeledField>
          <LabeledField label={translate("resources.rooms.fields.room_id")}>
            <span className="break-all">{record.room_id || "\u2014"}</span>
          </LabeledField>
          <LabeledField label={translate("resources.reports.fields.event_id")}>
            <span className="break-all">{record.event_id || "\u2014"}</span>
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
    </div>
  );
}

export default ReportShow;
