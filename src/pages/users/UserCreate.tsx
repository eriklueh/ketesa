import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Save, Trash2 } from "lucide-react";

import { useCreateResource } from "../../hooks/useResourceMutation";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useNotify } from "../../hooks/useNotify";
import { useTranslate } from "../../i18n/provider";
import { isMAS } from "../../providers/data/mas";
import { ConfirmDialog } from "../../components/shared/ConfirmDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";

export function UserCreate() {
  if (isMAS()) {
    return <MASUserCreate />;
  }
  return <SynapseUserCreate />;
}

// ---------------------------------------------------------------------------
// MAS Create
// ---------------------------------------------------------------------------

function MASUserCreate() {
  const translate = useTranslate();
  const navigate = useNavigate();
  const notify = useNotify();
  const dataProvider = useDataProvider();
  const createUser = useCreateResource("users");

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [admin, setAdmin] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username) return;

    try {
      const result = await createUser.mutateAsync({ data: { username } });
      const record = result?.data as Record<string, unknown> | undefined;
      const masId = record?.mas_id as string | undefined;

      if (masId && admin) {
        try {
          await dataProvider.masSetAdmin(masId, true);
        } catch (err) {
          console.error("masSetAdmin failed:", err);
        }
      }

      if (masId && password) {
        const pwResult = await dataProvider.masSetPassword(masId, password);
        if (!pwResult.success) {
          notify(pwResult.error || "resources.users.action.password.failure", { type: "warning" });
        }
      }

      notify("ra.notification.created", { type: "success" });
      const userId = record?.id as string;
      void navigate({
        to: "/users/$userId",
        params: { userId: encodeURIComponent(userId) },
      });
    } catch {
      notify("ra.notification.http_error", { type: "error" });
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => void navigate({ to: "/users" })}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium transition-colors text-muted-foreground hover:text-foreground hover:bg-muted"
        >
          <ArrowLeft size={16} />
        </button>
        <h2 className="text-lg font-semibold text-foreground">{translate("resources.users.action.create")}</h2>
      </div>

      <form onSubmit={handleSubmit} className="max-w-lg flex flex-col gap-4 rounded-md border border-border p-6">
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">
            {translate("resources.users.fields.username")} *
          </label>
          <input
            type="text"
            required
            autoComplete="off"
            value={username}
            onChange={e => setUsername(e.target.value)}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">
            {translate("resources.users.fields.password")}
          </label>
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input type="checkbox" checked={admin} onChange={e => setAdmin(e.target.checked)} className="rounded" />
          {translate("resources.users.fields.admin")}
        </label>
        <button
          type="submit"
          disabled={createUser.isPending || !username}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {createUser.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {translate("ra.action.save")}
        </button>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Synapse Create
// ---------------------------------------------------------------------------

interface ThreepidEntry {
  medium: string;
  address: string;
}

function SynapseUserCreate() {
  const translate = useTranslate();
  const navigate = useNavigate();
  const notify = useNotify();
  const dataProvider = useDataProvider();
  const createUser = useCreateResource("users");

  const [userId, setUserId] = useState("");
  const [displayname, setDisplayname] = useState("");
  const [password, setPassword] = useState("");
  const [admin, setAdmin] = useState(false);
  const [threepids, setThreepids] = useState<ThreepidEntry[]>([]);

  // Username availability
  const [userIsAvailable, setUserIsAvailable] = useState<boolean | undefined>();
  const [availabilityText, setAvailabilityText] = useState("");
  const [availabilityColor, setAvailabilityColor] = useState<"green" | "yellow" | "">("");

  // Overwrite confirm dialog
  const [showOverwriteConfirm, setShowOverwriteConfirm] = useState(false);

  const checkAvailability = async (username: string) => {
    if (!username) return;
    try {
      const result = await dataProvider.checkUsernameAvailability(username);
      setUserIsAvailable(!!result?.available);
      if (result?.available) {
        setAvailabilityText(translate("resources.users.helper.username_available"));
        setAvailabilityColor("green");
      } else {
        setAvailabilityText(result?.error || "unknown error");
        setAvailabilityColor("yellow");
      }
    } catch {
      setUserIsAvailable(undefined);
      setAvailabilityText("");
      setAvailabilityColor("");
    }
  };

  const doCreate = async () => {
    const data: Record<string, unknown> = {
      id: userId,
      displayname,
      password,
      admin,
      threepids: threepids.filter(tp => tp.medium && tp.address),
    };

    try {
      const result = await createUser.mutateAsync({ data });
      const record = result?.data as Record<string, unknown> | undefined;
      notify("ra.notification.created", { type: "success" });
      const id = record?.id as string;
      void navigate({
        to: "/users/$userId",
        params: { userId: encodeURIComponent(id) },
      });
    } catch {
      notify("ra.notification.http_error", { type: "error" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    if (!userIsAvailable) {
      setShowOverwriteConfirm(true);
      return;
    }

    await doCreate();
  };

  const handleOverwriteConfirm = async () => {
    setShowOverwriteConfirm(false);
    await doCreate();
  };

  const addThreepid = () => {
    setThreepids(prev => [...prev, { medium: "email", address: "" }]);
  };

  const removeThreepid = (index: number) => {
    setThreepids(prev => prev.filter((_, i) => i !== index));
  };

  const updateThreepid = (index: number, field: "medium" | "address", value: string) => {
    setThreepids(prev => prev.map((tp, i) => (i === index ? { ...tp, [field]: value } : tp)));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => void navigate({ to: "/users" })}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium transition-colors text-muted-foreground hover:text-foreground hover:bg-muted"
        >
          <ArrowLeft size={16} />
        </button>
        <h2 className="text-lg font-semibold text-foreground">{translate("resources.users.action.create")}</h2>
      </div>

      <form onSubmit={handleSubmit} className="max-w-lg flex flex-col gap-4 rounded-md border border-border p-6">
        {/* User ID */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">
            {translate("resources.users.fields.id")} *
          </label>
          <input
            type="text"
            required
            autoComplete="off"
            value={userId}
            onChange={e => setUserId(e.target.value)}
            onBlur={() => checkAvailability(userId)}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {availabilityText && (
            <p className={`mt-1 text-xs ${availabilityColor === "green" ? "text-green-600" : "text-yellow-600"}`}>
              {availabilityText}
            </p>
          )}
        </div>

        {/* Display name */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">
            {translate("resources.users.fields.displayname")}
          </label>
          <input
            type="text"
            value={displayname}
            onChange={e => setDisplayname(e.target.value)}
            maxLength={256}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Password */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">
            {translate("resources.users.fields.password")}
          </label>
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <p className="mt-1 text-xs text-muted-foreground">{translate("resources.users.helper.password")}</p>
        </div>

        {/* Admin */}
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input type="checkbox" checked={admin} onChange={e => setAdmin(e.target.checked)} className="rounded" />
          {translate("resources.users.fields.admin")}
        </label>

        {/* Threepids */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-foreground">{translate("resources.users.threepid")}</label>
            <button
              type="button"
              onClick={addThreepid}
              className="text-xs rounded-md border border-border px-2 py-1 hover:bg-accent"
            >
              + {translate("ra.action.add")}
            </button>
          </div>
          {threepids.map((tp, i) => (
            <div key={i} className="flex items-center gap-2 mb-2">
              <Select value={tp.medium} onValueChange={v => updateThreepid(i, "medium", v)}>
                <SelectTrigger className="h-9 w-auto">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">{translate("resources.users.email")}</SelectItem>
                  <SelectItem value="msisdn">{translate("resources.users.msisdn")}</SelectItem>
                </SelectContent>
              </Select>
              <input
                type="text"
                value={tp.address}
                onChange={e => updateThreepid(i, "address", e.target.value)}
                placeholder={translate("resources.users.fields.address")}
                className="flex-1 rounded-md border border-border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                type="button"
                onClick={() => removeThreepid(i)}
                className="text-destructive hover:bg-destructive/10 rounded-md p-1"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={createUser.isPending || !userId}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {createUser.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {translate("ra.action.save")}
        </button>
      </form>

      <ConfirmDialog
        open={showOverwriteConfirm}
        title={translate("resources.users.action.overwrite_title")}
        content={translate("resources.users.action.overwrite_content")}
        onConfirm={handleOverwriteConfirm}
        onClose={() => setShowOverwriteConfirm(false)}
        confirmLabel={translate("resources.users.action.overwrite_confirm")}
        cancelLabel={translate("resources.users.action.overwrite_cancel")}
        isPending={createUser.isPending}
      />
    </div>
  );
}

export default UserCreate;
