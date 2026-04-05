import { useState, useRef, useCallback, useEffect } from "react";
import { History, Loader2 } from "lucide-react";

import { ConfirmDialog } from "../../../components/shared/ConfirmDialog";
import { useDataProvider } from "../../../hooks/useDataProvider";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";

interface PurgeHistoryButtonProps {
  roomId: string;
}

export function PurgeHistoryButton({ roomId }: PurgeHistoryButtonProps) {
  const [open, setOpen] = useState(false);
  const [purgeDate, setPurgeDate] = useState("");
  const [deleteLocal, setDeleteLocal] = useState(false);
  const [loading, setLoading] = useState(false);
  const notify = useNotify();
  const translate = useTranslate();
  const dataProvider = useDataProvider();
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

  const handleOpen = () => {
    setPurgeDate("");
    setDeleteLocal(false);
    setOpen(true);
  };

  const handleConfirm = async () => {
    if (!purgeDate) {
      notify("resources.rooms.action.purge_history.error_no_date", { type: "error" });
      return;
    }

    setLoading(true);
    try {
      const timestamp = new Date(purgeDate).getTime();
      const result = await dataProvider.purgeHistory(roomId, timestamp, deleteLocal);

      if (result.success && result.purge_id) {
        notify("resources.rooms.action.purge_history.in_progress", { type: "info" });

        pollRef.current = setInterval(async () => {
          try {
            const status = await dataProvider.getPurgeHistoryStatus(result.purge_id!);
            if (status.status === "complete") {
              stopPolling();
              setLoading(false);
              setOpen(false);
              notify("resources.rooms.action.purge_history.success", { type: "success" });
            } else if (status.status === "failed") {
              stopPolling();
              setLoading(false);
              notify(status.error || "resources.rooms.action.purge_history.failure", { type: "error" });
            }
          } catch {
            stopPolling();
            setLoading(false);
            notify("resources.rooms.action.purge_history.failure", { type: "error" });
          }
        }, 2000);
      } else {
        setLoading(false);
        notify(result.error || "resources.rooms.action.purge_history.failure", { type: "error" });
      }
    } catch {
      setLoading(false);
      notify("resources.rooms.action.purge_history.failure", { type: "error" });
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors border border-border hover:bg-accent disabled:opacity-50"
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <History size={14} />}
        {translate("resources.rooms.action.purge_history.label")}
      </button>

      <ConfirmDialog
        open={open}
        title={translate("resources.rooms.action.purge_history.title")}
        content={
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              {translate("resources.rooms.action.purge_history.helper", { room: roomId })}
            </p>
            <label className="text-sm text-foreground">
              {translate("resources.rooms.action.purge_history.date_label")}
            </label>
            <input
              type="datetime-local"
              value={purgeDate}
              onChange={e => setPurgeDate(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={deleteLocal}
                onChange={e => setDeleteLocal(e.target.checked)}
                className="rounded"
              />
              {translate("resources.rooms.action.purge_history.delete_local")}
            </label>
          </div>
        }
        onConfirm={handleConfirm}
        onClose={() => setOpen(false)}
        confirmLabel={translate("ra.action.confirm")}
        cancelLabel={translate("ra.action.cancel")}
        confirmVariant="destructive"
        isPending={loading}
      />
    </>
  );
}

export default PurgeHistoryButton;
