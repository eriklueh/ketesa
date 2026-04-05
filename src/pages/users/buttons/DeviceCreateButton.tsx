import { useState } from "react";
import { Plus, Loader2 } from "lucide-react";

import { ConfirmDialog } from "../../../components/shared/ConfirmDialog";
import { jsonClient } from "../../../providers/http";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";

interface DeviceCreateButtonProps {
  userId: string;
  onSuccess?: () => void;
}

export function DeviceCreateButton({ userId, onSuccess }: DeviceCreateButtonProps) {
  const [open, setOpen] = useState(false);
  const [deviceId, setDeviceId] = useState("");
  const [loading, setLoading] = useState(false);
  const notify = useNotify();
  const translate = useTranslate();

  const handleOpen = () => {
    setDeviceId("");
    setOpen(true);
  };

  const handleConfirm = async () => {
    if (!deviceId.trim()) {
      notify("resources.users.action.device_create.error_no_id", { type: "error" });
      return;
    }

    setLoading(true);
    try {
      const baseUrl = localStorage.getItem("base_url");
      await jsonClient(
        `${baseUrl}/_synapse/admin/v2/users/${encodeURIComponent(userId)}/devices/${encodeURIComponent(deviceId.trim())}`,
        { method: "PUT", body: JSON.stringify({}) }
      );
      notify("resources.users.action.device_create.success", { type: "success" });
      setOpen(false);
      onSuccess?.();
    } catch {
      notify("resources.users.action.device_create.failure", { type: "error" });
    } finally {
      setLoading(false);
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
        {loading ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
        {translate("resources.users.action.device_create.label")}
      </button>

      <ConfirmDialog
        open={open}
        title={translate("resources.users.action.device_create.title")}
        content={
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              {translate("resources.users.action.device_create.helper", { user: userId })}
            </p>
            <input
              type="text"
              autoFocus
              value={deviceId}
              onChange={e => setDeviceId(e.target.value)}
              placeholder={translate("resources.users.action.device_create.device_id_placeholder")}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        }
        onConfirm={handleConfirm}
        onClose={() => setOpen(false)}
        confirmLabel={translate("ra.action.confirm")}
        cancelLabel={translate("ra.action.cancel")}
        isPending={loading}
      />
    </>
  );
}

export default DeviceCreateButton;
