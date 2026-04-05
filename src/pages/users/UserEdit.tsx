import { useState, useEffect, useCallback } from "react";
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
} from "lucide-react";

import { useResourceOne } from "../../hooks/useResourceOne";
import { useUpdateResource } from "../../hooks/useResourceMutation";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useNotify } from "../../hooks/useNotify";
import { useTranslate } from "../../i18n/provider";
import { isMAS } from "../../providers/data/mas";
import { AvatarField } from "./fields/AvatarField";

import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Skeleton } from "../../components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../../components/ui/tabs";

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

interface TabDef {
  id: string;
  label: string;
  icon: React.ReactNode;
  condition?: () => boolean;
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

  // Form state: local mutable copy of the record for the profile tab
  const [formData, setFormData] = useState<Record<string, unknown>>({});

  // Sync form data when record loads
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
        password: "",
      });
    }
  }, [record]);

  const handleFormChange = useCallback((field: string, value: unknown) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSave = async () => {
    if (!record) return;

    try {
      // For MAS, handle admin/locked/deactivated via MAS API
      if (masMode && record.mas_id) {
        const masId = record.mas_id as string;

        if (formData.admin !== record.admin) {
          await dataProvider.masSetAdmin(masId, !!formData.admin);
        }
        if (formData.locked !== record.locked) {
          const { masLockUser } = await import("../../providers/data/mas");
          await masLockUser(masId, !!formData.locked);
        }
        if (formData.deactivated !== record.deactivated) {
          const { masDeactivateUser } = await import("../../providers/data/mas");
          await masDeactivateUser(masId, !formData.deactivated);
        }
      }

      // Update via Synapse API (displayname, password, suspended, shadow_banned, etc.)
      const updateData: Record<string, unknown> = {
        displayname: formData.displayname,
        admin: formData.admin,
        deactivated: formData.deactivated,
        locked: formData.locked,
        suspended: formData.suspended,
        shadow_banned: formData.shadow_banned,
        erased: formData.erased,
      };
      if (formData.password) {
        updateData.password = formData.password;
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

  const tabs: TabDef[] = [
    { id: "profile", label: translate("resources.users.name", { smart_count: 1 }), icon: <User className="size-4" /> },
    { id: "threepids", label: translate("resources.users.threepid"), icon: <Mail className="size-4" /> },
    {
      id: "sso",
      label: translate("ketesa.users.tabs.sso"),
      icon: <KeyRound className="size-4" />,
    },
    {
      id: "sessions",
      label: translate("ketesa.users.tabs.sessions"),
      icon: <KeyRound className="size-4" />,
      condition: () => masMode,
    },
    {
      id: "devices",
      label: translate("resources.devices.name", { smart_count: 2 }),
      icon: <Monitor className="size-4" />,
    },
    { id: "connections", label: translate("resources.connections.name"), icon: <Cable className="size-4" /> },
    {
      id: "media",
      label: translate("resources.users_media.name", { smart_count: 2 }),
      icon: <Image className="size-4" />,
    },
    {
      id: "rooms",
      label: translate("resources.rooms.name", { smart_count: 2 }),
      icon: <List className="size-4" />,
    },
    {
      id: "memberships",
      label: translate("resources.users.membership", { smart_count: 2 }),
      icon: <Users className="size-4" />,
    },
    {
      id: "pushers",
      label: translate("resources.pushers.name", { smart_count: 2 }),
      icon: <Bell className="size-4" />,
    },
    {
      id: "experimental",
      label: translate("ketesa.users.tabs.experimental"),
      icon: <FlaskConical className="size-4" />,
    },
    {
      id: "limits",
      label: translate("ketesa.users.tabs.limits"),
      icon: <Timer className="size-4" />,
    },
    {
      id: "accountdata",
      label: translate("ketesa.users.tabs.account_data"),
      icon: <FileText className="size-4" />,
    },
  ];

  // --- Loading state ---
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

  // --- Error state ---
  if (error) {
    return (
      <div className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        {error.message || "Failed to load user."}
      </div>
    );
  }

  if (!record) return null;

  // --- Derived display values ---
  const displayName = (record.displayname as string) || "";
  const userIdStr = String(record.name || record.id);
  const isAdmin = !!record.admin;
  const isDeactivated = !!record.deactivated;
  const isLocked = !!record.locked;
  const isSuspended = !!record.suspended;
  const _isShadowBanned = !!record.shadow_banned;
  const _isErased = !!record.erased;

  const visibleTabs = tabs.filter(tab => !tab.condition || tab.condition());
  const currentTab = visibleTabs.find(t => t.id === activeTab) ? activeTab : "profile";

  return (
    <div className="flex flex-col gap-4">
      {/* ---- Compact Header ---- */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="icon" className="shrink-0" asChild>
            <Link to="/users">
              <ArrowLeft className="size-4" />
              <span className="sr-only">{translate("ra.action.back")}</span>
            </Link>
          </Button>

          <AvatarField record={record as Record<string, unknown>} source="avatar_src" size={32} />

          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <h1 className="truncate text-lg font-semibold leading-tight text-foreground">{displayName || userIdStr}</h1>
            {displayName && (
              <span className="truncate text-sm text-muted-foreground hidden sm:inline">{userIdStr}</span>
            )}
            {isAdmin && (
              <Badge variant="default" className="gap-1 text-[11px]">
                <ShieldCheck className="size-3" />
                Admin
              </Badge>
            )}
            {isDeactivated && (
              <Badge variant="destructive" className="gap-1 text-[11px]">
                <Ban className="size-3" />
                Deactivated
              </Badge>
            )}
            {isLocked && (
              <Badge
                variant="outline"
                className="gap-1 text-[11px] border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
              >
                <Lock className="size-3" />
                Locked
              </Badge>
            )}
            {isSuspended && (
              <Badge variant="secondary" className="gap-1 text-[11px]">
                <ShieldOff className="size-3" />
                Suspended
              </Badge>
            )}
          </div>
        </div>

        {/* Save — visible only on profile tab */}
        {currentTab === "profile" && (
          <Button
            size="sm"
            onClick={handleSave}
            disabled={updateMutation.isPending}
            className="shrink-0 w-full sm:w-auto"
          >
            {updateMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {translate("ra.action.save")}
          </Button>
        )}
      </div>

      {/* ---- Tab Navigation + Content ---- */}
      <Tabs value={currentTab} onValueChange={setActiveTab} className="flex flex-col gap-4">
        {/* Scrollable tab bar with fade hint */}
        <div className="relative">
          <TabsList className="w-full justify-start overflow-x-auto scrollbar-none">
            {visibleTabs.map(tab => (
              <TabsTrigger key={tab.id} value={tab.id} title={tab.label}>
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
          {/* Right fade hint for scroll */}
          <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-background to-transparent sm:hidden" />
        </div>

        <TabsContent value="profile">
          <ProfileTab record={record as Record<string, unknown>} onChange={handleFormChange} formData={formData} />
        </TabsContent>
        <TabsContent value="threepids">
          <ThreepidsTab record={record as Record<string, unknown>} />
        </TabsContent>
        <TabsContent value="sso">
          <SSOTab record={record as Record<string, unknown>} />
        </TabsContent>
        <TabsContent value="sessions">
          <MASSessionsTab record={record as Record<string, unknown>} />
        </TabsContent>
        <TabsContent value="devices">
          <DevicesTab userId={userId} />
        </TabsContent>
        <TabsContent value="connections">
          <ConnectionsTab record={record as Record<string, unknown>} />
        </TabsContent>
        <TabsContent value="media">
          <MediaTab userId={userId} />
        </TabsContent>
        <TabsContent value="rooms">
          <RoomsTab userId={userId} />
        </TabsContent>
        <TabsContent value="memberships">
          <MembershipsTab record={record as Record<string, unknown>} />
        </TabsContent>
        <TabsContent value="pushers">
          <PushersTab record={record as Record<string, unknown>} />
        </TabsContent>
        <TabsContent value="experimental">
          <FeaturesTab record={record as Record<string, unknown>} />
        </TabsContent>
        <TabsContent value="limits">
          <RateLimitsTab record={record as Record<string, unknown>} />
        </TabsContent>
        <TabsContent value="accountdata">
          <AccountDataTab record={record as Record<string, unknown>} />
        </TabsContent>
      </Tabs>

      {/* ---- Secondary actions (profile tab only) ---- */}
      {currentTab === "profile" && <UserEditToolbar record={record as Record<string, unknown>} />}
    </div>
  );
}

export default UserEdit;
