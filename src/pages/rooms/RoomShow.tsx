import { useState } from "react";
import { useParams, useNavigate } from "@tanstack/react-router";
import { Loader2, ArrowLeft, List, Users, Image, FileText, MessageSquare, GitBranch, FastForward, AlertCircle, RefreshCw } from "lucide-react";

import { useResourceOne } from "../../hooks/useResourceOne";
import { useTranslate } from "../../i18n/provider";
import { CopyableId } from "../../components/shared/CopyableId";
import { Tabs, TabsContent } from "../../components/ui/tabs";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "../../components/ui/select";
import { Button } from "../../components/ui/button";

import { OverviewTab } from "./tabs/OverviewTab";
import { MembersTab } from "./tabs/MembersTab";
import { MediaTab } from "./tabs/MediaTab";
import { StateTab } from "./tabs/StateTab";
import { MessagesTab } from "./tabs/MessagesTab";
import { HierarchyTab } from "./tabs/HierarchyTab";
import { ForwardExtremitiesTab } from "./tabs/ForwardExtremitiesTab";

interface TabDef {
  id: string;
  label: string;
  icon: React.ReactNode;
  condition?: (record: Record<string, unknown>) => boolean;
}

export function RoomShow() {
  const translate = useTranslate();
  const navigate = useNavigate();
  const { roomId } = useParams({ strict: false }) as { roomId: string };

  const {
    data: record,
    isLoading,
    error,
    refetch,
  } = useResourceOne({
    resource: "rooms",
    id: roomId,
  });

  const [activeTab, setActiveTab] = useState("overview");

  const tabs: TabDef[] = [
    { id: "overview", label: translate("ketesa.rooms.tabs.basic"), icon: <List size={16} /> },
    { id: "members", label: translate("ketesa.rooms.tabs.members"), icon: <Users size={16} /> },
    { id: "media", label: translate("ketesa.rooms.tabs.media"), icon: <Image size={16} /> },
    {
      id: "state",
      label: translate("resources.room_state.name", { smart_count: 2 }),
      icon: <FileText size={16} />,
    },
    {
      id: "messages",
      label: translate("ketesa.rooms.tabs.messages"),
      icon: <MessageSquare size={16} />,
    },
    {
      id: "hierarchy",
      label: translate("ketesa.rooms.tabs.hierarchy"),
      icon: <GitBranch size={16} />,
      condition: r => r.room_type === "m.space",
    },
    {
      id: "forward_extremities",
      label: translate("resources.forward_extremities.name"),
      icon: <FastForward size={16} />,
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        <AlertCircle size={16} className="shrink-0" />
        <span className="flex-1">{error.message || "Failed to load room."}</span>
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

  if (!record) {
    return null;
  }

  // Compute room display name
  const displayName = record.name || record.canonical_alias || record.room_id || roomId;

  // Filter tabs by condition
  const visibleTabs = tabs.filter(tab => !tab.condition || tab.condition(record as Record<string, unknown>));

  // If the active tab got hidden (e.g. hierarchy), fall back to overview
  const currentTab = visibleTabs.find(t => t.id === activeTab) ? activeTab : "overview";

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => void navigate({ to: "/rooms" })}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium transition-colors text-muted-foreground hover:text-foreground hover:bg-muted"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-foreground truncate">
            {translate("resources.rooms.name", { smart_count: 1 })}: {displayName}
          </h2>
          {record.name && record.room_id && <CopyableId value={String(record.room_id)} className="text-xs text-muted-foreground" />}
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={currentTab} onValueChange={setActiveTab} className="flex flex-col gap-3">
        {/* Tab selector — works at all screen sizes */}
        <Select value={currentTab} onValueChange={setActiveTab}>
          <SelectTrigger className="h-9 w-full sm:w-auto">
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

        <TabsContent value="overview">
          <OverviewTab record={record} />
        </TabsContent>
        <TabsContent value="members">
          <MembersTab roomId={roomId} />
        </TabsContent>
        <TabsContent value="media">
          <MediaTab roomId={roomId} />
        </TabsContent>
        <TabsContent value="state">
          <StateTab roomId={roomId} />
        </TabsContent>
        <TabsContent value="messages">
          <MessagesTab record={record} />
        </TabsContent>
        {visibleTabs.some(t => t.id === "hierarchy") && (
          <TabsContent value="hierarchy">
            <HierarchyTab record={record} />
          </TabsContent>
        )}
        <TabsContent value="forward_extremities">
          <ForwardExtremitiesTab roomId={roomId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default RoomShow;
