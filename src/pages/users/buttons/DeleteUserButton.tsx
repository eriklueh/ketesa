import { useState, useRef, useCallback, useEffect } from "react";
import { Trash2, Loader2 } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";

import { ConfirmDialog } from "../../../components/shared/ConfirmDialog";
import { useDeleteManyResources } from "../../../hooks/useResourceMutation";
import { useDataProvider } from "../../../hooks/useDataProvider";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";
import { isMAS } from "../../../providers/data/mas";

interface DeleteUserButtonProps {
  selectedIds: (string | number)[];
  confirmTitle?: string;
  confirmContent?: string;
  masIdMap?: Record<string, string>;
  onSuccess?: () => void;
  variant?: "icon" | "default";
}

export function DeleteUserButton({
  selectedIds,
  confirmTitle = "resources.users.helper.erase",
  confirmContent = "resources.users.helper.erase_text",
  masIdMap,
  onSuccess,
  variant = "default",
}: DeleteUserButtonProps) {
  const [open, setOpen] = useState(false);
  const [deleteMedia, setDeleteMedia] = useState(false);
  const [redactEvents, setRedactEvents] = useState(false);
  const [redactStatus, setRedactStatus] = useState<null | "active" | "done">(null);
  const notify = useNotify();
  const translate = useTranslate();
  const navigate = useNavigate();
  const dataProvider = useDataProvider();
  const deleteMany = useDeleteManyResources("users");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => {
    return stopPolling;
  }, [stopPolling]);

  const performMASDeactivate = async () => {
    try {
      const masIds = selectedIds.map(id => {
        const masId = masIdMap?.[String(id)];
        return masId ?? String(id);
      });
      await Promise.all(masIds.map(masId => dataProvider.masDeactivateUser(masId, false)));
      notify("ra.notification.deleted", { type: "info" });
      onSuccess?.();
      void navigate({ to: "/users" });
    } catch {
      notify("ra.notification.data_provider_error", { type: "error" });
    }
  };

  const performDelete = async () => {
    if (isMAS()) {
      await performMASDeactivate();
      return;
    }
    try {
      await deleteMany.mutateAsync({ ids: selectedIds, meta: { deleteMedia, redactEvents: false } });
      notify("ra.notification.deleted", { type: "info" });
      onSuccess?.();
      void navigate({ to: "/users" });
    } catch {
      notify("ra.notification.data_provider_error", { type: "error" });
    }
  };

  const handleConfirm = async () => {
    if (!redactEvents) {
      setOpen(false);
      await performDelete();
      return;
    }

    // Redact events first, then poll, then delete
    setRedactStatus("active");

    try {
      const results = await Promise.all(selectedIds.map(id => dataProvider.redactUserEvents(id)));
      const redactIds = results.map(r => r.redact_id);
      const pending = new Set(redactIds);
      let totalFailed = 0;

      pollRef.current = setInterval(async () => {
        const statuses = await Promise.all(
          [...pending].map(async redactId => {
            const status = await dataProvider.getRedactStatus(redactId);
            return { redactId, ...status };
          })
        );

        for (const s of statuses) {
          if (s.status === "complete") {
            totalFailed += Object.keys(s.failed_redactions).length;
            pending.delete(s.redactId);
          } else if (s.status === "failed") {
            pending.delete(s.redactId);
          }
        }

        if (pending.size === 0) {
          stopPolling();
          setRedactStatus("done");
          setOpen(false);

          if (totalFailed > 0) {
            notify("resources.users.action.redact_failure", { type: "warning" });
          } else {
            notify("resources.users.action.redact_success", { type: "success" });
          }

          await performDelete();
        }
      }, 3000);
    } catch {
      stopPolling();
      setRedactStatus(null);
      notify("ra.notification.data_provider_error", { type: "error" });
    }
  };

  const handleClose = async () => {
    if (redactStatus === "active") {
      stopPolling();
      setRedactStatus(null);
      setOpen(false);
      await performDelete();
      return;
    }
    setOpen(false);
    setRedactStatus(null);
  };

  const loading = deleteMany.isPending || redactStatus === "active";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={loading}
        className={
          variant === "icon"
            ? "inline-flex items-center justify-center rounded-md p-1.5 text-destructive hover:bg-destructive/10 disabled:opacity-50"
            : "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors text-destructive border border-destructive/30 hover:bg-destructive/10 disabled:opacity-50"
        }
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
        {variant !== "icon" && translate("ra.action.delete")}
      </button>

      <ConfirmDialog
        open={open}
        title={translate(confirmTitle)}
        content={
          <div className="flex flex-col gap-3">
            <p className="text-sm">{translate(confirmContent)}</p>
            {!isMAS() && (
              <>
                <label className="flex items-center gap-2 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={deleteMedia}
                    onChange={e => setDeleteMedia(e.target.checked)}
                    disabled={loading}
                    className="rounded"
                  />
                  {translate("resources.users.action.delete_media")}
                </label>
                <label className="flex items-center gap-2 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={redactEvents}
                    onChange={e => setRedactEvents(e.target.checked)}
                    disabled={loading}
                    className="rounded"
                  />
                  {translate("resources.users.action.redact_events")}
                </label>
              </>
            )}
            {redactStatus === "active" && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 size={14} className="animate-spin" />
                {translate("resources.users.action.redact_in_progress")}
              </div>
            )}
          </div>
        }
        onConfirm={handleConfirm}
        onClose={handleClose}
        confirmLabel={translate("ra.action.confirm")}
        cancelLabel={translate("ra.action.cancel")}
        confirmVariant="destructive"
        isPending={loading}
      />
    </>
  );
}

export default DeleteUserButton;
