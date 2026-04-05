import { useState } from "react";
import { Trash2, Loader2 } from "lucide-react";

import { ConfirmDialog } from "../../../components/shared/ConfirmDialog";
import { useDataProvider } from "../../../hooks/useDataProvider";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";

interface DeviceRemoveButtonProps {
  userId: string;
  deviceIds: string[];
}

export function DeviceRemoveButton({ userId, deviceIds }: DeviceRemoveButtonProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const notify = useNotify();
  const translate = useTranslate();
  const dataProvider = useDataProvider();

  const handleConfirm = async () => {
    setLoading(true);
    try {
      const result = await dataProvider.deleteDevices(userId, deviceIds);
      if (result.success) {
        notify("resources.users.action.device_remove.success", { type: "success" });
        setOpen(false);
      } else {
        notify(result.error || "resources.users.action.device_remove.failure", { type: "error" });
      }
    } catch {
      notify("resources.users.action.device_remove.failure", { type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={loading || deviceIds.length === 0}
        className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors text-destructive border border-destructive/30 hover:bg-destructive/10 disabled:opacity-50"
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
        {translate("resources.users.action.device_remove.label")}
      </button>

      <ConfirmDialog
        open={open}
        title={translate("resources.users.action.device_remove.title")}
        content={
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              {translate("resources.users.action.device_remove.helper", { count: String(deviceIds.length) })}
            </p>
            <ul className="max-h-40 overflow-y-auto rounded-md border border-border bg-muted p-2 text-sm font-mono">
              {deviceIds.map(id => (
                <li key={id} className="truncate py-0.5 px-1">
                  {id}
                </li>
              ))}
            </ul>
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

export default DeviceRemoveButton;
