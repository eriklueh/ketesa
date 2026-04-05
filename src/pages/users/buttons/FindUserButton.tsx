import { useState } from "react";
import { Search, Loader2 } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";

import { ConfirmDialog } from "../../../components/shared/ConfirmDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../components/ui/select";
import { useDataProvider } from "../../../hooks/useDataProvider";
import { useNotify } from "../../../hooks/useNotify";
import { useTranslate } from "../../../i18n/provider";

type SearchMode = "email" | "msisdn" | "auth_provider";

export function FindUserButton() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<SearchMode>("email");
  const [address, setAddress] = useState("");
  const [externalId, setExternalId] = useState("");
  const [loading, setLoading] = useState(false);
  const notify = useNotify();
  const translate = useTranslate();
  const dataProvider = useDataProvider();
  const navigate = useNavigate();

  const handleOpen = () => {
    setMode("email");
    setAddress("");
    setExternalId("");
    setOpen(true);
  };

  const handleConfirm = async () => {
    if (mode === "auth_provider") {
      if (!address.trim() || !externalId.trim()) {
        notify("resources.users.action.find_user.error_no_input", { type: "error" });
        return;
      }
    } else {
      if (!address.trim()) {
        notify("resources.users.action.find_user.error_no_input", { type: "error" });
        return;
      }
    }

    setLoading(true);
    try {
      let result: { success: boolean; user_id?: string; error?: string };

      if (mode === "auth_provider") {
        result = await dataProvider.findUserByAuthProvider(address.trim(), externalId.trim());
      } else {
        result = await dataProvider.findUserByThreepid(mode, address.trim());
      }

      if (result.success && result.user_id) {
        setOpen(false);
        void navigate({ to: `/users/${encodeURIComponent(result.user_id)}` });
      } else {
        notify(result.error || "resources.users.action.find_user.not_found", { type: "error" });
      }
    } catch {
      notify("resources.users.action.find_user.failure", { type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const isAuthProvider = mode === "auth_provider";

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors border border-border hover:bg-accent disabled:opacity-50"
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
        {translate("resources.users.action.find_user.label")}
      </button>

      <ConfirmDialog
        open={open}
        title={translate("resources.users.action.find_user.title")}
        content={
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{translate("resources.users.action.find_user.helper")}</p>
            <Select
              value={mode}
              onValueChange={v => {
                setMode(v as SearchMode);
                setAddress("");
                setExternalId("");
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="email">{translate("resources.users.action.find_user.medium_email")}</SelectItem>
                <SelectItem value="msisdn">{translate("resources.users.action.find_user.medium_msisdn")}</SelectItem>
                <SelectItem value="auth_provider">
                  {translate("resources.users.action.find_user.medium_auth_provider")}
                </SelectItem>
              </SelectContent>
            </Select>
            {isAuthProvider ? (
              <>
                <input
                  type="text"
                  autoFocus
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder={translate("resources.users.action.find_user.provider_placeholder")}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <input
                  type="text"
                  value={externalId}
                  onChange={e => setExternalId(e.target.value)}
                  placeholder={translate("resources.users.action.find_user.external_id_placeholder")}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </>
            ) : (
              <input
                type="text"
                autoFocus
                value={address}
                onChange={e => setAddress(e.target.value)}
                placeholder={translate("resources.users.action.find_user.address_placeholder")}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            )}
          </div>
        }
        onConfirm={handleConfirm}
        onClose={() => setOpen(false)}
        confirmLabel={translate("ra.action.search")}
        cancelLabel={translate("ra.action.cancel")}
        isPending={loading}
      />
    </>
  );
}

export default FindUserButton;
