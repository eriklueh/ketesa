import { useState } from "react";
import { ShieldAlert, Loader2 } from "lucide-react";

import { ConfirmDialog } from "../../../components/shared/ConfirmDialog";
import { useDataProvider } from "../../../hooks/useDataProvider";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";

interface QuarantineAllMediaButtonProps {
  userId: string;
}

export function QuarantineAllMediaButton({ userId }: QuarantineAllMediaButtonProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const notify = useNotify();
  const translate = useTranslate();
  const dataProvider = useDataProvider();

  const handleConfirm = async () => {
    setLoading(true);
    try {
      const result = await dataProvider.quarantineUserMedia(userId);
      if (result.success) {
        notify(`${translate("resources.users.action.quarantine_media.success")}: ${result.num_quarantined}`, {
          type: "success",
          raw: true,
        });
        setOpen(false);
      } else {
        notify(result.error || "resources.users.action.quarantine_media.failure", { type: "error" });
      }
    } catch {
      notify("resources.users.action.quarantine_media.failure", { type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors border border-border hover:bg-accent disabled:opacity-50"
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <ShieldAlert size={14} />}
        {translate("resources.users.action.quarantine_media.label")}
      </button>

      <ConfirmDialog
        open={open}
        title={translate("resources.users.action.quarantine_media.title")}
        content={
          <p className="text-sm text-muted-foreground">
            {translate("resources.users.action.quarantine_media.helper", { user: userId })}
          </p>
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

export default QuarantineAllMediaButton;
