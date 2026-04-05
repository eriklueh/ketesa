import { useState } from "react";
import { ShieldCheck, Loader2 } from "lucide-react";

import { ConfirmDialog } from "../../../components/shared/ConfirmDialog";
import { useDataProvider } from "../../../hooks/useDataProvider";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";

interface AllowCrossSigningButtonProps {
  userId: string;
}

export function AllowCrossSigningButton({ userId }: AllowCrossSigningButtonProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const notify = useNotify();
  const translate = useTranslate();
  const dataProvider = useDataProvider();

  const handleConfirm = async () => {
    setLoading(true);
    try {
      const result = await dataProvider.allowCrossSigningReplacement(userId);
      if (result.success) {
        notify("resources.users.action.allow_cross_signing.success", { type: "success" });
        setOpen(false);
      } else {
        notify(result.error || "resources.users.action.allow_cross_signing.failure", { type: "error" });
      }
    } catch {
      notify("resources.users.action.allow_cross_signing.failure", { type: "error" });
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
        {loading ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
        {translate("resources.users.action.allow_cross_signing.label")}
      </button>

      <ConfirmDialog
        open={open}
        title={translate("resources.users.action.allow_cross_signing.title")}
        content={
          <p className="text-sm text-muted-foreground">
            {translate("resources.users.action.allow_cross_signing.helper", { user: userId })}
          </p>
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

export default AllowCrossSigningButton;
