import { useState, useEffect } from "react";
import { Ban, Loader2 } from "lucide-react";

import { useDataProvider } from "../../../hooks/useDataProvider";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";

interface BlockRoomButtonProps {
  roomId: string;
}

export function BlockRoomButton({ roomId }: BlockRoomButtonProps) {
  const [blocked, setBlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const notify = useNotify();
  const translate = useTranslate();
  const dataProvider = useDataProvider();

  useEffect(() => {
    let cancelled = false;
    const fetchStatus = async () => {
      try {
        const result = await dataProvider.getRoomBlockStatus(roomId);
        if (!cancelled && result.success) {
          setBlocked(result.block);
        }
      } catch {
        // silently ignore — default to unblocked
      } finally {
        if (!cancelled) setInitializing(false);
      }
    };
    void fetchStatus();
    return () => {
      cancelled = true;
    };
  }, [roomId, dataProvider]);

  const handleToggle = async () => {
    setLoading(true);
    try {
      const result = await dataProvider.blockRoom(roomId, !blocked);
      if (result.success) {
        setBlocked(!blocked);
        notify(blocked ? "resources.rooms.action.block_room.unblocked" : "resources.rooms.action.block_room.blocked", {
          type: "success",
        });
      } else {
        notify(result.error || "resources.rooms.action.block_room.failure", { type: "error" });
      }
    } catch {
      notify("resources.rooms.action.block_room.failure", { type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const isLoading = loading || initializing;

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isLoading}
      className={
        blocked
          ? "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors text-destructive border border-destructive/30 hover:bg-destructive/10 disabled:opacity-50"
          : "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors border border-border hover:bg-accent disabled:opacity-50"
      }
    >
      {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Ban size={14} />}
      {blocked
        ? translate("resources.rooms.action.block_room.unblock_label")
        : translate("resources.rooms.action.block_room.block_label")}
    </button>
  );
}

export default BlockRoomButton;
