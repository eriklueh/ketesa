import { useEffect, useState } from "react";
import {
  Lock,
  Ban,
  EyeOff,
  UserX,
  Trash2,
  ShieldAlert,
  AlertTriangle,
  Eye,
  EyeOff as EyeOffIcon,
  Wand2,
} from "lucide-react";

import { useTranslate } from "~/i18n/provider";
import { isMAS } from "~/providers/data/mas";
import { isSystemUser } from "~/utils/mxid";
import { generateRandomPassword } from "~/utils/password";
import { cn } from "~/lib/utils";

import { Card, CardContent } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Checkbox } from "~/components/ui/checkbox";
import { Button } from "~/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "~/components/ui/select";
import { Separator } from "~/components/ui/separator";

interface ProfileTabProps {
  record: Record<string, unknown>;
  onChange: (field: string, value: unknown) => void;
  formData: Record<string, unknown>;
}

/* ── Toggle row — clean, borderless ── */
function ToggleRow({
  label,
  helperText,
  icon,
  checked,
  onChange,
  disabled,
  destructive,
  indent,
}: {
  label: string;
  helperText?: string;
  icon?: React.ReactNode;
  checked: boolean;
  onChange: (val: boolean) => void;
  disabled?: boolean;
  destructive?: boolean;
  indent?: boolean;
}) {
  const id = `toggle-${label.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-md px-2.5 py-2 -mx-2.5 transition-colors",
        indent && "ml-5",
        disabled ? "opacity-40 cursor-not-allowed" : "hover:bg-accent/60 cursor-pointer",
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
      <div className="flex items-center gap-2.5 min-w-0">
        {icon && (
          <span
            className={cn(
              "shrink-0 size-4 flex items-center justify-center",
              destructive ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {icon}
          </span>
        )}
        <div className="flex flex-col min-w-0">
          <span className={cn("text-sm font-medium leading-tight", destructive && "text-destructive")}>
            {label}
          </span>
          {helperText && (
            <span className="text-[11px] text-muted-foreground leading-snug line-clamp-1">{helperText}</span>
          )}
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
          destructive && "data-[state=checked]:bg-destructive data-[state=checked]:border-destructive",
        )}
        onClick={e => e.stopPropagation()}
      />
    </div>
  );
}

/* ══════════════════════════════════════════
   ProfileTab — settings only (identity lives in header)
   ══════════════════════════════════════════ */
export function ProfileTab({ record, onChange, formData }: ProfileTabProps) {
  const translate = useTranslate();
  const masMode = isMAS();

  const ownUserId = localStorage.getItem("user_id");
  const isOwnUser = record.id === ownUserId;
  const isSystem = isSystemUser(record.id as string);
  const isProtected = isOwnUser || isSystem;

  const deactivated = formData.deactivated as boolean;
  const erased = formData.erased as boolean;

  useEffect(() => {
    if (record.erased === true && erased === false) {
      onChange("deactivated", false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [erased]);

  const [showPassword, setShowPassword] = useState(false);

  return (
    <Card>
      <CardContent className="pt-4 pb-4 flex flex-col gap-0">

        {/* ── Fields: User Type + Password ── */}
        {!masMode && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* User Type */}
              <div className="space-y-1">
                <Label htmlFor="user-type" className="text-xs">
                  {translate("resources.users.fields.user_type")}
                </Label>
                <Select
                  value={formData.user_type ? String(formData.user_type) : "__none__"}
                  onValueChange={val => onChange("user_type", val === "__none__" ? null : val)}
                >
                  <SelectTrigger className="h-8 w-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">{"\u2014"}</SelectItem>
                    <SelectItem value="bot">bot</SelectItem>
                    <SelectItem value="support">support</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Password */}
              <div className="space-y-1">
                <Label htmlFor="password" className="text-xs">
                  {translate("resources.users.fields.password")}
                </Label>
                <div className="flex gap-1">
                  <div className="relative flex-1">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={String(formData.password || "")}
                      onChange={e => onChange("password", e.target.value)}
                      className="h-8 pr-7 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(p => !p)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOffIcon size={13} /> : <Eye size={13} />}
                    </button>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onClick={() => {
                      onChange("password", generateRandomPassword());
                      setShowPassword(true);
                    }}
                    title={translate("resources.users.action.generate_password")}
                  >
                    <Wand2 size={14} />
                  </Button>
                </div>
                <p className="text-[10px] text-muted-foreground leading-tight">
                  {translate("resources.users.helper.password")}
                </p>
              </div>
            </div>

            <Separator className="my-4" />
          </>
        )}

        {/* MAS ID — read-only context info */}
        {masMode && Boolean(record.mas_id) && (
          <>
            <div className="space-y-1">
              <Label htmlFor="mas-id" className="text-muted-foreground text-[11px]">
                {translate("resources.mas_users.fields.id")}
              </Label>
              <Input
                id="mas-id"
                readOnly
                disabled
                value={String(record.mas_id || "")}
                className="bg-muted/50 text-[11px] h-7 border-transparent max-w-sm"
              />
            </div>
            <Separator className="my-4" />
          </>
        )}

        {/* ── Status toggles — two columns, max-width to keep checkboxes close ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0">
          {/* Account Status */}
          <div className="max-w-md">
            <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-1 px-2.5 -mx-2.5">
              {translate("ketesa.users.tabs.account_status") || "Account status"}
            </p>
            <ToggleRow
              label={translate("resources.users.fields.suspended")}
              helperText={translate("resources.users.helper.suspend")}
              icon={<Ban size={14} />}
              checked={!!formData.suspended}
              onChange={v => onChange("suspended", v)}
              disabled={isProtected}
            />
            <ToggleRow
              label={translate("resources.users.fields.locked")}
              helperText={translate("resources.users.helper.lock")}
              icon={<Lock size={14} />}
              checked={!!formData.locked}
              onChange={v => onChange("locked", v)}
              disabled={isProtected}
            />
            <ToggleRow
              label={translate("resources.users.fields.shadow_banned")}
              helperText={translate("resources.users.helper.shadow_ban")}
              icon={<EyeOff size={14} />}
              checked={!!formData.shadow_banned}
              onChange={v => onChange("shadow_banned", v)}
              disabled={isProtected}
            />
          </div>

          {/* Danger Zone */}
          <div className="max-w-md">
            <p className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-destructive mb-1 px-2.5 -mx-2.5">
              <AlertTriangle size={11} />
              {translate("ketesa.users.danger_zone")}
            </p>
            <ToggleRow
              label={translate("resources.users.fields.admin")}
              helperText={translate("resources.users.helper.admin")}
              icon={<ShieldAlert size={14} />}
              checked={!!formData.admin}
              onChange={v => onChange("admin", v)}
              disabled={isProtected}
              destructive
            />
            <ToggleRow
              label={translate("resources.users.fields.deactivated")}
              helperText={translate("resources.users.helper.deactivate")}
              icon={<UserX size={14} />}
              checked={!!formData.deactivated}
              onChange={v => onChange("deactivated", v)}
              disabled={isProtected}
              destructive
            />
            {!masMode && (
              <ToggleRow
                label={translate("resources.users.fields.erased")}
                helperText={translate("resources.users.helper.erase")}
                icon={<Trash2 size={14} />}
                checked={!!formData.erased}
                onChange={v => onChange("erased", v)}
                disabled={isProtected || !deactivated}
                destructive
                indent
              />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default ProfileTab;
