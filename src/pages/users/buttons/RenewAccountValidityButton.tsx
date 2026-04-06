import { useState } from "react";
import { CalendarClock, Loader2 } from "lucide-react";

import { ConfirmDialog } from "../../../components/shared/ConfirmDialog";
import { useDataProvider } from "../../../hooks/useDataProvider";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";

interface RenewAccountValidityButtonProps {
  userId: string;
  iconOnly?: boolean;
  menuItem?: boolean;
}

export function RenewAccountValidityButton({ userId, iconOnly, menuItem }: RenewAccountValidityButtonProps) {
  const [open, setOpen] = useState(false);
  const [expiryDate, setExpiryDate] = useState("");
  const [loading, setLoading] = useState(false);
  const notify = useNotify();
  const translate = useTranslate();
  const dataProvider = useDataProvider();

  const handleOpen = () => {
    setExpiryDate("");
    setOpen(true);
  };

  const handleConfirm = async () => {
    setLoading(true);
    try {
      const expirationTs = expiryDate ? new Date(expiryDate).getTime() : undefined;
      const result = await dataProvider.renewAccountValidity(userId, expirationTs);
      if (result.success) {
        const expirationDate = result.expiration_ts ? new Date(result.expiration_ts).toLocaleString() : "";
        notify(
          `${translate("resources.users.action.renew_account.success")}${expirationDate ? `: ${expirationDate}` : ""}`,
          { type: "success", raw: true }
        );
        setOpen(false);
      } else {
        notify(result.error || "resources.users.action.renew_account.failure", { type: "error" });
      }
    } catch {
      notify("resources.users.action.renew_account.failure", { type: "error" });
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
        title={translate("resources.users.action.renew_account.label")}
        className={iconOnly
          ? "inline-flex items-center justify-center rounded-md size-7 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
          : menuItem
          ? "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-foreground transition-colors hover:bg-accent disabled:opacity-50 cursor-default"
          : "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors border border-border hover:bg-accent disabled:opacity-50"
        }
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <CalendarClock size={14} />}
        {!iconOnly && translate("resources.users.action.renew_account.label")}
      </button>

      <ConfirmDialog
        open={open}
        title={translate("resources.users.action.renew_account.title")}
        content={
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              {translate("resources.users.action.renew_account.helper", { user: userId })}
            </p>
            <label className="text-sm text-foreground">
              {translate("resources.users.action.renew_account.expiry_label")}
            </label>
            <input
              type="datetime-local"
              value={expiryDate}
              onChange={e => setExpiryDate(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <p className="text-xs text-muted-foreground">
              {translate("resources.users.action.renew_account.expiry_hint")}
            </p>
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

export default RenewAccountValidityButton;
