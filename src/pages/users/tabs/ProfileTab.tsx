import { useEffect, useState, useRef, useCallback } from "react";
import { Lock, Ban, EyeOff, UserX, Trash2, ShieldAlert, AlertTriangle } from "lucide-react";

import { useTranslate } from "~/i18n/provider";
import { isMAS } from "~/providers/data/mas";
import { isSystemUser } from "~/utils/mxid";
import { EditableAvatarField } from "../fields/EditableAvatarField";
import { fetchAuthenticatedMedia } from "~/utils/fetchMedia";
import { cn } from "~/lib/utils";

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Checkbox } from "~/components/ui/checkbox";

interface ProfileTabProps {
  record: Record<string, unknown>;
  onChange: (field: string, value: unknown) => void;
  formData: Record<string, unknown>;
}

function BooleanToggle({
  label,
  helperText,
  icon,
  checked,
  onChange,
  disabled,
  destructive,
}: {
  label: string;
  helperText?: string;
  icon?: React.ReactNode;
  checked: boolean;
  onChange: (val: boolean) => void;
  disabled?: boolean;
  destructive?: boolean;
}) {
  const id = `toggle-${label.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 rounded-lg border px-4 py-3 transition-colors",
        disabled ? "opacity-50 cursor-not-allowed bg-muted/30" : "hover:bg-accent/50 cursor-pointer",
        destructive && "border-destructive/30"
      )}
      onClick={() => {
        if (!disabled) onChange(!checked);
      }}
      role="button"
      tabIndex={disabled ? -1 : 0}
      onKeyDown={e => {
        if (!disabled && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onChange(!checked);
        }
      }}
    >
      <div className="flex items-start gap-3 min-w-0">
        {icon && (
          <span className={cn("mt-0.5 shrink-0", destructive ? "text-destructive" : "text-muted-foreground")}>
            {icon}
          </span>
        )}
        <div className="flex flex-col gap-0.5 min-w-0">
          <Label
            htmlFor={id}
            className={cn("text-sm font-medium leading-tight cursor-[inherit]", destructive && "text-destructive")}
          >
            {label}
          </Label>
          {helperText && <span className="text-xs text-muted-foreground leading-snug">{helperText}</span>}
        </div>
      </div>
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={val => {
          if (!disabled) onChange(val === true);
        }}
        disabled={disabled}
        className={cn(
          "shrink-0",
          destructive && "data-[state=checked]:bg-destructive data-[state=checked]:border-destructive"
        )}
        onClick={e => e.stopPropagation()}
      />
    </div>
  );
}

export function ProfileTab({ record, onChange, formData }: ProfileTabProps) {
  const translate = useTranslate();
  const masMode = isMAS();

  const ownUserId = localStorage.getItem("user_id");
  const isOwnUser = record.id === ownUserId;
  const isSystem = isSystemUser(record.id as string);
  const isProtected = isOwnUser || isSystem;

  // For erased toggle: only allow when deactivated
  const deactivated = formData.deactivated as boolean;
  const erased = formData.erased as boolean;

  // If user unchecks erased, also uncheck deactivated
  useEffect(() => {
    if (record.erased === true && erased === false) {
      onChange("deactivated", false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [erased]);

  // Resolve mxc avatar URL into an HTTP blob URL for the editable avatar
  const mxcURL = record.avatar_src as string | undefined;
  const [resolvedAvatarUrl, setResolvedAvatarUrl] = useState<string | undefined>();
  const blobRef = useRef<string>("");

  const resolveAvatar = useCallback(async (mxc: string) => {
    try {
      const resp = await fetchAuthenticatedMedia(mxc, "thumbnail");
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      blobRef.current = url;
      setResolvedAvatarUrl(url);
    } catch {
      // silently fail
    }
  }, []);

  useEffect(() => {
    if (mxcURL) {
      resolveAvatar(mxcURL);
    } else {
      setResolvedAvatarUrl(undefined);
    }
    return () => {
      if (blobRef.current) {
        URL.revokeObjectURL(blobRef.current);
      }
    };
  }, [mxcURL, resolveAvatar]);

  return (
    <div className="flex flex-col gap-5">
      {/* ---- Profile ---- */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-6">
            {/* Avatar */}
            <div className="flex flex-col items-center justify-start gap-3 sm:min-w-[120px]">
              <EditableAvatarField
                currentAvatarUrl={resolvedAvatarUrl}
                onChange={file => {
                  if (file) {
                    onChange("avatar_file", { rawFile: file, title: file.name });
                    onChange("avatar_erase", false);
                  }
                }}
                onErase={() => {
                  onChange("avatar_erase", true);
                  onChange("avatar_file", null);
                  setResolvedAvatarUrl(undefined);
                }}
              />
            </div>

            {/* Form fields */}
            <div className="flex-1 flex flex-col gap-4">
              {/* Display Name */}
              <div className="space-y-2">
                <Label htmlFor="displayname">{translate("resources.users.fields.displayname")}</Label>
                <Input
                  id="displayname"
                  type="text"
                  value={String(formData.displayname || "")}
                  onChange={e => onChange("displayname", e.target.value)}
                />
              </div>

              {/* User ID (read-only) */}
              <div className="space-y-2">
                <Label htmlFor="user-id" className="text-muted-foreground text-xs">
                  {translate("resources.users.fields.id")}
                </Label>
                <Input
                  id="user-id"
                  type="text"
                  readOnly
                  disabled
                  value={String(record.id || "")}
                  className="bg-muted text-xs h-8"
                />
              </div>

              {/* MAS ID (read-only, conditional) */}
              {masMode && Boolean(record.mas_id) && (
                <div className="space-y-2">
                  <Label htmlFor="mas-id" className="text-muted-foreground text-xs">
                    {translate("resources.mas_users.fields.id")}
                  </Label>
                  <Input
                    id="mas-id"
                    type="text"
                    readOnly
                    disabled
                    value={String(record.mas_id || "")}
                    className="bg-muted text-xs h-8"
                  />
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ---- Account Restrictions ---- */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            {translate("ketesa.users.tabs.account_status") || "Account status"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            {!masMode && (
              <BooleanToggle
                label={translate("resources.users.fields.suspended")}
                helperText={translate("resources.users.helper.suspend")}
                icon={<Ban size={16} />}
                checked={!!formData.suspended}
                onChange={v => onChange("suspended", v)}
                disabled={isProtected}
              />
            )}
            <BooleanToggle
              label={translate("resources.users.fields.locked")}
              helperText={translate("resources.users.helper.lock")}
              icon={<Lock size={16} />}
              checked={!!formData.locked}
              onChange={v => onChange("locked", v)}
              disabled={isProtected}
            />
            {masMode && (
              <BooleanToggle
                label={translate("resources.users.fields.suspended")}
                helperText={translate("resources.users.helper.suspend")}
                icon={<Ban size={16} />}
                checked={!!formData.suspended}
                onChange={v => onChange("suspended", v)}
                disabled={isProtected}
              />
            )}
            <BooleanToggle
              label={translate("resources.users.fields.shadow_banned")}
              helperText={translate("resources.users.helper.shadow_ban")}
              icon={<EyeOff size={16} />}
              checked={!!formData.shadow_banned}
              onChange={v => onChange("shadow_banned", v)}
              disabled={isProtected}
            />
          </div>
        </CardContent>
      </Card>

      {/* ---- Danger Zone ---- */}
      <Card className="border-destructive/30">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-medium uppercase tracking-wider text-destructive">
            <AlertTriangle size={14} />
            {translate("ketesa.users.danger_zone")}
          </CardTitle>
          <CardDescription>{translate("resources.users.helper.deactivate")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            <BooleanToggle
              label={translate("resources.users.fields.admin")}
              helperText={translate("resources.users.helper.admin")}
              icon={<ShieldAlert size={16} />}
              checked={!!formData.admin}
              onChange={v => onChange("admin", v)}
              disabled={isProtected}
              destructive
            />
            <BooleanToggle
              label={translate("resources.users.fields.deactivated")}
              helperText={translate("resources.users.helper.deactivate")}
              icon={<UserX size={16} />}
              checked={!!formData.deactivated}
              onChange={v => onChange("deactivated", v)}
              disabled={isProtected}
              destructive
            />
            {!masMode && (
              <div className="ml-6">
                <BooleanToggle
                  label={translate("resources.users.fields.erased")}
                  helperText={translate("resources.users.helper.erase")}
                  icon={<Trash2 size={16} />}
                  checked={!!formData.erased}
                  onChange={v => onChange("erased", v)}
                  disabled={isProtected || !deactivated}
                  destructive
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default ProfileTab;
