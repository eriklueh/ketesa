import { useState } from "react";
import { LogIn, Loader2 } from "lucide-react";

import { ConfirmDialog } from "../../../components/shared/ConfirmDialog";
import { useDataProvider } from "../../../hooks/useDataProvider";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";
import { useLocale } from "../../../i18n/provider";

interface LoginAsUserButtonProps {
  userId: string | number;
  iconOnly?: boolean;
  menuItem?: boolean;
}

export function LoginAsUserButton({ userId, iconOnly, menuItem }: LoginAsUserButtonProps) {
  const [open, setOpen] = useState(false);
  const [resultOpen, setResultOpen] = useState(false);
  const [useExpiry, setUseExpiry] = useState(false);
  const [expiryDate, setExpiryDate] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [validUntilMs, setValidUntilMs] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const locale = useLocale();
  const notify = useNotify();
  const translate = useTranslate();
  const dataProvider = useDataProvider();

  const handleOpen = () => {
    setUseExpiry(false);
    setExpiryDate("");
    setOpen(true);
  };

  const handleConfirm = async () => {
    setLoading(true);
    try {
      const validUntil = useExpiry && expiryDate ? new Date(expiryDate).getTime() : undefined;
      const result = await dataProvider.loginAsUser(userId, validUntil);
      if (result.success && result.access_token) {
        setAccessToken(result.access_token);
        setValidUntilMs(validUntil);
        setOpen(false);
        setResultOpen(true);
      } else {
        notify(result.error || "resources.users.action.login_as.failure", { type: "error" });
      }
    } catch {
      notify("resources.users.action.login_as.failure", { type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleResultClose = () => {
    setResultOpen(false);
    setAccessToken("");
    setValidUntilMs(undefined);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        disabled={loading}
        title={translate("resources.users.action.login_as.label")}
        className={iconOnly
          ? "inline-flex items-center justify-center rounded-md size-7 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
          : menuItem
          ? "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-foreground transition-colors hover:bg-accent disabled:opacity-50 cursor-default"
          : "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors border border-border hover:bg-accent disabled:opacity-50"
        }
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <LogIn size={14} />}
        {!iconOnly && translate("resources.users.action.login_as.label")}
      </button>

      <ConfirmDialog
        open={open}
        title={translate("resources.users.action.login_as.title")}
        content={
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              {translate("resources.users.action.login_as.helper", { user: String(userId) })}
            </p>
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={useExpiry}
                onChange={e => setUseExpiry(e.target.checked)}
                className="rounded"
              />
              {translate("resources.users.action.login_as.valid_until")}
            </label>
            {useExpiry && (
              <input
                type="datetime-local"
                value={expiryDate}
                onChange={e => setExpiryDate(e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            )}
          </div>
        }
        onConfirm={handleConfirm}
        onClose={() => setOpen(false)}
        confirmLabel={translate("ra.action.confirm")}
        cancelLabel={translate("ra.action.cancel")}
        isPending={loading}
      />

      <ConfirmDialog
        open={resultOpen}
        title={translate("resources.users.action.login_as.result_title", { user: String(userId) })}
        content={
          <div className="flex flex-col gap-3">
            <input
              type="text"
              readOnly
              value={accessToken}
              onClick={e => (e.target as HTMLInputElement).select()}
              className="w-full rounded-md border border-border bg-muted px-3 py-2 text-sm text-foreground font-mono"
            />
            {validUntilMs && (
              <p className="text-sm text-muted-foreground">
                {translate("resources.users.action.login_as.expires_at", {
                  date: new Date(validUntilMs).toLocaleString(locale),
                })}
              </p>
            )}
          </div>
        }
        onConfirm={handleResultClose}
        onClose={handleResultClose}
        confirmLabel={translate("ra.action.close")}
        cancelLabel=""
      />
    </>
  );
}

export default LoginAsUserButton;
