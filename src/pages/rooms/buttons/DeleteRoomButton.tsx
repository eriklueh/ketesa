import { useState, useRef, useCallback, useEffect } from "react";
import { Trash2, Loader2 } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";

import { ConfirmDialog } from "../../../components/shared/ConfirmDialog";
import { useDataProvider } from "../../../hooks/useDataProvider";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";

interface DeleteRoomButtonProps {
  roomId: string;
}

export function DeleteRoomButton({ roomId }: DeleteRoomButtonProps) {
  const [open, setOpen] = useState(false);
  const [block, setBlock] = useState(false);
  const [loading, setLoading] = useState(false);
  const notify = useNotify();
  const translate = useTranslate();
  const dataProvider = useDataProvider();
  const navigate = useNavigate();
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

  const handleConfirm = async () => {
    setLoading(true);
    try {
      const result = await dataProvider.deleteRoom(roomId, block);
      if (result.success && result.delete_id) {
        notify("resources.rooms.action.delete_room.in_progress", { type: "info" });

        pollRef.current = setInterval(async () => {
          try {
            const status = await dataProvider.getRoomDeleteStatus(result.delete_id!);
            if (status.status === "complete") {
              stopPolling();
              setLoading(false);
              setOpen(false);
              notify("resources.rooms.action.delete_room.success", { type: "success" });
              void navigate({ to: "/rooms" });
            } else if (status.status === "failed") {
              stopPolling();
              setLoading(false);
              notify(status.error || "resources.rooms.action.delete_room.failure", { type: "error" });
            }
          } catch {
            stopPolling();
            setLoading(false);
            notify("resources.rooms.action.delete_room.failure", { type: "error" });
          }
        }, 2000);
      } else {
        // Some Synapse versions return success without delete_id (synchronous deletion)
        setLoading(false);
        setOpen(false);
        notify("resources.rooms.action.delete_room.success", { type: "success" });
        void navigate({ to: "/rooms" });
      }
    } catch {
      setLoading(false);
      notify("resources.rooms.action.delete_room.failure", { type: "error" });
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors text-destructive border border-destructive/30 hover:bg-destructive/10 disabled:opacity-50"
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
        {translate("resources.rooms.action.delete_room.label")}
      </button>

      <ConfirmDialog
        open={open}
        title={translate("resources.rooms.action.delete_room.title")}
        content={
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              {translate("resources.rooms.action.delete_room.helper", { room: roomId })}
            </p>
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={block}
                onChange={e => setBlock(e.target.checked)}
                disabled={loading}
                className="rounded"
              />
              {translate("resources.rooms.action.delete_room.block_after")}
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

export default DeleteRoomButton;
