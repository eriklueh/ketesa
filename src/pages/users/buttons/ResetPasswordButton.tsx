import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";

import { ConfirmDialog } from "../../../components/shared/ConfirmDialog";
import { useDataProvider } from "../../../hooks/useDataProvider";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";
import { generateRandomPassword } from "../../../utils/password";

interface ResetPasswordButtonProps {
  userId: string | number;
  iconOnly?: boolean;
  menuItem?: boolean;
}

export function ResetPasswordButton({ userId, iconOnly, menuItem }: ResetPasswordButtonProps) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [logoutDevices, setLogoutDevices] = useState(false);
  const [loading, setLoading] = useState(false);
  const notify = useNotify();
  const translate = useTranslate();
  const dataProvider = useDataProvider();

  const handleOpen = () => {
    setPassword("");
    setLogoutDevices(false);
    setOpen(true);
  };

  const handleGeneratePassword = () => {
    setPassword(generateRandomPassword());
  };

  const handleConfirm = async () => {
    if (!password) {
      notify("resources.users.action.reset_password.error_no_password", { type: "error" });
      return;
    }

    setLoading(true);
    try {
      const result = await dataProvider.resetPassword(userId, password, logoutDevices);
      if (result.success) {
        notify("resources.users.action.reset_password.success", { type: "success" });
        setOpen(false);
      } else {
        notify(result.error || "resources.users.action.reset_password.failure", { type: "error" });
      }
    } catch {
      notify("resources.users.action.reset_password.failure", { type: "error" });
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
        title={translate("resources.users.action.reset_password.label")}
        className={iconOnly
          ? "inline-flex items-center justify-center rounded-md size-7 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
          : menuItem
          ? "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-foreground transition-colors hover:bg-accent disabled:opacity-50 cursor-default"
          : "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors border border-border hover:bg-accent disabled:opacity-50"
        }
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />}
        {!iconOnly && translate("resources.users.action.reset_password.label")}
      </button>

      <ConfirmDialog
        open={open}
        title={translate("resources.users.action.reset_password.title")}
        content={
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              {translate("resources.users.action.reset_password.helper", { user: String(userId) })}
            </p>
            <input
              type="text"
              autoFocus
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={translate("resources.users.action.reset_password.password")}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="button"
              onClick={handleGeneratePassword}
              className="self-start rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-accent"
            >
              {translate("resources.users.action.generate_password")}
            </button>
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={logoutDevices}
                onChange={e => setLogoutDevices(e.target.checked)}
                className="rounded"
              />
              {translate("resources.users.action.reset_password.logout_devices")}
            </label>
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

export default ResetPasswordButton;
