import { useState } from "react";
import { useParams, useNavigate } from "@tanstack/react-router";
import { Loader2, ArrowLeft, List, Users, Image, FileText, MessageSquare, GitBranch, FastForward } from "lucide-react";

import { useResourceOne } from "../../hooks/useResourceOne";
import { useTranslate } from "../../i18n/provider";
import { cn } from "../../lib/utils";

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
      <div className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        {error.message || "Failed to load room."}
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
          {record.name && record.room_id && <p className="text-xs text-muted-foreground break-all">{record.room_id}</p>}
        </div>
      </div>

      {/* Tab buttons */}
      <div className="overflow-x-auto">
        <div className="flex border-b border-border min-w-max">
          {visibleTabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap border-b-2 -mb-px",
                currentTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div>
        {currentTab === "overview" && <OverviewTab record={record} />}
        {currentTab === "members" && <MembersTab roomId={roomId} />}
        {currentTab === "media" && <MediaTab roomId={roomId} />}
        {currentTab === "state" && <StateTab roomId={roomId} />}
        {currentTab === "messages" && <MessagesTab record={record} />}
        {currentTab === "hierarchy" && <HierarchyTab record={record} />}
        {currentTab === "forward_extremities" && <ForwardExtremitiesTab roomId={roomId} />}
      </div>
    </div>
  );
}

export default RoomShow;
