import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useParams, useNavigate, Link } from "@tanstack/react-router";
import {
  Loader2,
  ArrowLeft,
  User,
  Mail,
  KeyRound,
  Monitor,
  Cable,
  Image,
  List,
  Users,
  Bell,
  FlaskConical,
  Timer,
  FileText,
  Save,
  ShieldCheck,
  ShieldOff,
  Lock,
  Ban,
  Calendar,
  DoorOpen,
  Camera,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { useResourceOne } from "../../hooks/useResourceOne";
import { useUpdateResource } from "../../hooks/useResourceMutation";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useNotify } from "../../hooks/useNotify";
import { useTranslate } from "../../i18n/provider";
import { isMAS } from "../../providers/data/mas";
import { fetchAuthenticatedMedia } from "../../utils/fetchMedia";
import { DATE_FORMAT } from "../../utils/date";

import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Skeleton } from "../../components/ui/skeleton";
import { Input } from "../../components/ui/input";
import { Tabs, TabsContent } from "../../components/ui/tabs";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "../../components/ui/select";
import { cn } from "../../lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../components/ui/tooltip";

import { ProfileTab } from "./tabs/ProfileTab";
import { ThreepidsTab } from "./tabs/ThreepidsTab";
import { DevicesTab } from "./tabs/DevicesTab";
import { ConnectionsTab } from "./tabs/ConnectionsTab";
import { RoomsTab } from "./tabs/RoomsTab";
import { MediaTab } from "./tabs/MediaTab";
import { MembershipsTab } from "./tabs/MembershipsTab";
import { PushersTab } from "./tabs/PushersTab";
import { SSOTab } from "./tabs/SSOTab";
import { MASSessionsTab } from "./tabs/MASSessionsTab";
import { FeaturesTab } from "./tabs/FeaturesTab";
import { RateLimitsTab } from "./tabs/RateLimitsTab";
import { AccountDataTab } from "./tabs/AccountDataTab";
import { UserEditToolbar } from "./UserEditToolbar";
import { CopyableId } from "../../components/shared/CopyableId";

interface TabDef {
  id: string;
  label: string;
  icon: React.ReactNode;
  condition?: () => boolean;
}

/* ── Inline stat chip ── */
function StatChip({
  icon,
  label,
  value,
  tooltip,
}: {
  icon: React.ReactNode;
  label?: string;
  value: string | number | null;
  tooltip?: string;
}) {
  const chip = (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      {icon}
      {label && <span className="hidden sm:inline">{label}:</span>}
      <span className="tabular-nums font-medium text-foreground/70">{value ?? "\u2014"}</span>
    </span>
  );
  if (!tooltip) return chip;
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>{chip}</TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-[220px] text-xs">
          {tooltip}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export function UserEdit() {
  const translate = useTranslate();
  const _navigate = useNavigate();
  const notify = useNotify();
  const dataProvider = useDataProvider();
  const { userId: rawUserId } = useParams({ strict: false }) as { userId: string };
  const userId = decodeURIComponent(rawUserId);
  const masMode = isMAS();

  const {
    data: record,
    isLoading,
    error,
    refetch,
  } = useResourceOne({
    resource: "users",
    id: userId,
  });

  const updateMutation = useUpdateResource("users");

  // ── Form state ──
  const [formData, setFormData] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (record) {
      setFormData({
        displayname: record.displayname ?? "",
        admin: !!record.admin,
        locked: !!record.locked,
        deactivated: !!record.deactivated,
        suspended: !!record.suspended,
        shadow_banned: !!record.shadow_banned,
        erased: !!record.erased,
        user_type: record.user_type ?? null,
        password: "",
      });
    }
  }, [record]);

  const handleFormChange = useCallback((field: string, value: unknown) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  const isDirty = useMemo(() => {
    if (!record || Object.keys(formData).length === 0) return false;
    return (
      formData.displayname !== (record.displayname ?? "") ||
      formData.admin !== !!record.admin ||
      formData.deactivated !== !!record.deactivated ||
      formData.locked !== !!record.locked ||
      formData.suspended !== !!record.suspended ||
      formData.shadow_banned !== !!record.shadow_banned ||
      formData.erased !== !!record.erased ||
      formData.user_type !== (record.user_type ?? null) ||
      !!formData.password
    );
  }, [formData, record]);

  const handleSave = async () => {
    if (!record) return;
    try {
      if (masMode && record.mas_id) {
        const masId = record.mas_id as string;
        if (formData.admin !== record.admin) await dataProvider.masSetAdmin(masId, !!formData.admin);
        if (formData.locked !== record.locked) {
          const { masLockUser } = await import("../../providers/data/mas");
          await masLockUser(masId, !!formData.locked);
        }
        if (formData.deactivated !== record.deactivated) {
          const { masDeactivateUser } = await import("../../providers/data/mas");
          await masDeactivateUser(masId, !formData.deactivated);
        }
      }

      const updateData: Record<string, unknown> = {};
      if (formData.displayname !== (record.displayname ?? "")) updateData.displayname = formData.displayname;
      if (formData.admin !== !!record.admin) updateData.admin = formData.admin;
      if (formData.deactivated !== !!record.deactivated) updateData.deactivated = formData.deactivated;
      if (formData.locked !== !!record.locked) updateData.locked = formData.locked;
      if (formData.suspended !== !!record.suspended) updateData.suspended = formData.suspended;
      if (formData.shadow_banned !== !!record.shadow_banned) updateData.shadow_banned = formData.shadow_banned;
      if (formData.erased !== !!record.erased) updateData.erased = formData.erased;
      if (formData.user_type !== (record.user_type ?? null)) updateData.user_type = formData.user_type;
      if (formData.password) updateData.password = formData.password;

      if (Object.keys(updateData).length === 0) {
        notify("ra.notification.updated", { type: "success" });
        return;
      }

      await updateMutation.mutateAsync({
        id: record.id as string,
        data: updateData,
        previousData: record,
      });
      notify("ra.notification.updated", { type: "success" });
      refetch();
    } catch {
      notify("ra.notification.http_error", { type: "error" });
    }
  };

  const [activeTab, setActiveTab] = useState("profile");

  // ── Avatar resolution ──
  const mxcURL = record?.avatar_src as string | undefined;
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
      /* silently fail */
    }
  }, []);

  useEffect(() => {
    if (mxcURL) {
      resolveAvatar(mxcURL);
    } else {
      setResolvedAvatarUrl(undefined);
    }
    return () => {
      if (blobRef.current) URL.revokeObjectURL(blobRef.current);
    };
  }, [mxcURL, resolveAvatar]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── User stats ──
  const locale = typeof navigator !== "undefined" ? navigator.language : "en";

  const createdDate = record?.creation_ts_ms
    ? new Date(record.creation_ts_ms as number).toLocaleDateString(locale, DATE_FORMAT)
    : record?.created_at
      ? new Date(String(record.created_at)).toLocaleDateString(locale, DATE_FORMAT)
      : null;

  const { data: inviteCount } = useQuery({
    queryKey: ["sentInviteCount", userId],
    queryFn: () => dataProvider.getSentInviteCount(userId),
    enabled: !!userId,
  });

  const { data: roomCount } = useQuery({
    queryKey: ["cumulativeJoinedRoomCount", userId],
    queryFn: () => dataProvider.getCumulativeJoinedRoomCount(userId),
    enabled: !!userId,
  });

  // ── Tab definitions ──
  const tabs: TabDef[] = [
    { id: "profile", label: translate("resources.users.name", { smart_count: 1 }), icon: <User className="size-4" /> },
    { id: "threepids", label: translate("resources.users.threepid"), icon: <Mail className="size-4" /> },
    { id: "sso", label: translate("ketesa.users.tabs.sso"), icon: <KeyRound className="size-4" /> },
    { id: "sessions", label: translate("ketesa.users.tabs.sessions"), icon: <KeyRound className="size-4" />, condition: () => masMode },
    { id: "devices", label: translate("resources.devices.name", { smart_count: 2 }), icon: <Monitor className="size-4" /> },
    { id: "connections", label: translate("resources.connections.name"), icon: <Cable className="size-4" /> },
    { id: "media", label: translate("resources.users_media.name", { smart_count: 2 }), icon: <Image className="size-4" /> },
    { id: "rooms", label: translate("resources.rooms.name", { smart_count: 2 }), icon: <List className="size-4" /> },
    { id: "memberships", label: translate("resources.users.membership", { smart_count: 2 }), icon: <Users className="size-4" /> },
    { id: "pushers", label: translate("resources.pushers.name", { smart_count: 2 }), icon: <Bell className="size-4" /> },
    { id: "experimental", label: translate("ketesa.users.tabs.experimental"), icon: <FlaskConical className="size-4" /> },
    { id: "limits", label: translate("ketesa.users.tabs.limits"), icon: <Timer className="size-4" /> },
    { id: "accountdata", label: translate("ketesa.users.tabs.account_data"), icon: <FileText className="size-4" /> },
  ];

  // ── Loading / Error ──
  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <Skeleton className="size-9 rounded-md" />
          <Skeleton className="size-12 rounded-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <Skeleton className="h-9 w-full max-w-2xl rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        <AlertCircle size={16} className="shrink-0" />
        <span className="flex-1">{error.message || "Failed to load user."}</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="shrink-0 text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
        >
          <RefreshCw size={14} />
        </Button>
      </div>
    );
  }

  if (!record) return null;

  const displayName = (record.displayname as string) || "";
  const userIdStr = String(record.name || record.id);
  const isAdmin = !!record.admin;
  const isDeactivated = !!record.deactivated;
  const isLocked = !!record.locked;
  const isSuspended = !!record.suspended;

  const visibleTabs = tabs.filter(tab => !tab.condition || tab.condition());
  const currentTab = visibleTabs.find(t => t.id === activeTab) ? activeTab : "profile";

  const avatarLetter = displayName?.[0]?.toUpperCase() || userIdStr?.[0]?.toUpperCase() || "@";

  return (
    <div className="flex flex-col gap-4">

      {/* ════════ Identity Header ════════ */}
      <div className="flex flex-col gap-4">
        {/* Top row: Back + Actions */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground -ml-2" asChild>
            <Link to="/users">
              <ArrowLeft className="size-4" />
              <span className="hidden sm:inline">{translate("resources.users.name", { smart_count: 2 })}</span>
            </Link>
          </Button>
          <div className="flex items-center gap-1">
            {currentTab === "profile" && (
              <Button
                size="sm"
                onClick={handleSave}
                disabled={updateMutation.isPending || !isDirty}
                className="h-8 text-xs px-3"
              >
                {updateMutation.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
                {translate("ra.action.save")}
              </Button>
            )}
            <UserEditToolbar record={record as Record<string, unknown>} />
          </div>
        </div>

        {/* Identity card */}
        <div className="flex items-center gap-4">
          {/* Avatar — click to change, hover to remove */}
          <div className="relative group shrink-0">
            <div
              className="relative cursor-pointer overflow-hidden rounded-xl"
              style={{ width: 56, height: 56 }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              aria-label="Change avatar"
            >
              {resolvedAvatarUrl ? (
                <img src={resolvedAvatarUrl} alt="" className="h-full w-full rounded-xl object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center rounded-xl bg-muted text-muted-foreground text-lg font-semibold">
                  {avatarLetter}
                </span>
              )}
              <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                <Camera className="text-white" size={16} />
              </div>
            </div>
            {resolvedAvatarUrl && (
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  handleFormChange("avatar_erase", true);
                  handleFormChange("avatar_file", null);
                  setResolvedAvatarUrl(undefined);
                }}
                className="absolute -top-1.5 -right-1.5 flex items-center justify-center size-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110 shadow-sm"
                title="Remove avatar"
              >
                ×
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={e => {
                const file = e.target.files?.[0];
                if (file) {
                  handleFormChange("avatar_file", { rawFile: file, title: file.name });
                  handleFormChange("avatar_erase", false);
                  setResolvedAvatarUrl(URL.createObjectURL(file));
                }
                e.target.value = "";
              }}
            />
          </div>

          {/* Name + ID + badges */}
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            <Input
              value={String(formData.displayname ?? "")}
              onChange={e => handleFormChange("displayname", e.target.value)}
              placeholder={userIdStr}
              className="h-8 text-lg font-semibold border-transparent bg-transparent px-1 -ml-1 hover:bg-accent/40 focus:bg-background focus:border-input transition-colors rounded-sm"
            />
            <div className="flex items-center gap-1.5 flex-wrap">
              <CopyableId value={userIdStr} className="text-xs text-muted-foreground" />
            </div>
          </div>
        </div>

        {/* Status badges + Stats */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {/* Badges */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {isAdmin && (
              <Badge variant="outline" className="gap-1 text-[11px] font-medium px-1.5 py-0.5 bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20">
                <ShieldCheck size={11} /> Admin
              </Badge>
            )}
            {isDeactivated && (
              <Badge variant="outline" className="gap-1 text-[11px] font-medium px-1.5 py-0.5 bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20">
                <Ban size={11} /> Deactivated
              </Badge>
            )}
            {isLocked && (
              <Badge variant="outline" className="gap-1 text-[11px] font-medium px-1.5 py-0.5 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20">
                <Lock size={11} /> Locked
              </Badge>
            )}
            {isSuspended && (
              <Badge variant="outline" className="gap-1 text-[11px] font-medium px-1.5 py-0.5 bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20">
                <ShieldOff size={11} /> Suspended
              </Badge>
            )}
          </div>

          {/* Separator between badges and stats */}
          {(isAdmin || isDeactivated || isLocked || isSuspended) && (
            <div className="hidden sm:block w-px h-4 bg-border" />
          )}

          {/* Stats */}
          <div className="flex items-center gap-3">
            {createdDate && (
              <StatChip icon={<Calendar size={11} />} value={createdDate} tooltip={translate("resources.users.fields.creation_ts_ms")} />
            )}
            <StatChip icon={<Mail size={11} />} label={translate("resources.users.fields.sent_invite_count")} value={inviteCount ?? null} tooltip={translate("resources.users.helper.sent_invite_count")} />
            <StatChip icon={<DoorOpen size={11} />} label={translate("resources.users.fields.cumulative_joined_room_count")} value={roomCount ?? null} tooltip={translate("resources.users.helper.cumulative_joined_room_count")} />
          </div>
        </div>
      </div>

      {/* ════════ Navigation + Content ════════ */}
      <Tabs value={currentTab} onValueChange={setActiveTab}>
        {/* Mobile/Tablet: Select dropdown for section navigation */}
        <div className="md:hidden mb-3">
          <Select value={currentTab} onValueChange={setActiveTab}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue>
                <span className="inline-flex items-center gap-2">
                  {visibleTabs.find(t => t.id === currentTab)?.icon}
                  {visibleTabs.find(t => t.id === currentTab)?.label}
                </span>
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="max-h-[var(--radix-select-content-available-height,80svh)]">
              {visibleTabs.map(tab => (
                <SelectItem key={tab.id} value={tab.id}>
                  <span className="inline-flex items-center gap-2">
                    {tab.icon}
                    {tab.label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Two-column layout: sidebar nav + content */}
        <div className="flex gap-6">
          {/* Desktop sidebar navigation */}
          <nav className="hidden md:flex w-44 shrink-0 flex-col gap-0.5 sticky top-4 self-start">
            {visibleTabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors text-left",
                  currentTab === tab.id
                    ? "bg-accent text-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                )}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Content area */}
          <div className="flex-1 min-w-0">
            <TabsContent value="profile" className="mt-0">
              <ProfileTab record={record as Record<string, unknown>} onChange={handleFormChange} formData={formData} />
            </TabsContent>
            <TabsContent value="threepids" className="mt-0">
              <ThreepidsTab record={record as Record<string, unknown>} />
            </TabsContent>
            <TabsContent value="sso" className="mt-0">
              <SSOTab record={record as Record<string, unknown>} />
            </TabsContent>
            <TabsContent value="sessions" className="mt-0">
              <MASSessionsTab record={record as Record<string, unknown>} />
            </TabsContent>
            <TabsContent value="devices" className="mt-0">
              <DevicesTab userId={userId} />
            </TabsContent>
            <TabsContent value="connections" className="mt-0">
              <ConnectionsTab record={record as Record<string, unknown>} />
            </TabsContent>
            <TabsContent value="media" className="mt-0">
              <MediaTab userId={userId} />
            </TabsContent>
            <TabsContent value="rooms" className="mt-0">
              <RoomsTab userId={userId} />
            </TabsContent>
            <TabsContent value="memberships" className="mt-0">
              <MembershipsTab record={record as Record<string, unknown>} />
            </TabsContent>
            <TabsContent value="pushers" className="mt-0">
              <PushersTab record={record as Record<string, unknown>} />
            </TabsContent>
            <TabsContent value="experimental" className="mt-0">
              <FeaturesTab record={record as Record<string, unknown>} />
            </TabsContent>
            <TabsContent value="limits" className="mt-0">
              <RateLimitsTab record={record as Record<string, unknown>} />
            </TabsContent>
            <TabsContent value="accountdata" className="mt-0">
              <AccountDataTab record={record as Record<string, unknown>} />
            </TabsContent>
          </div>
        </div>
      </Tabs>
    </div>
  );
}

export default UserEdit;
