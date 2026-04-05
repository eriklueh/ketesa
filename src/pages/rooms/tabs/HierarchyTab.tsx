import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, ChevronRight, Users, Building, Home } from "lucide-react";

import { useDataProvider } from "../../../hooks/useDataProvider";
import { useTranslate } from "../../../i18n/provider";
import { useNotify } from "../../../hooks/useNotify";
import type { RaRecord } from "../../../providers/types/ra-compat";
import type { HierarchyRoom } from "../../../providers/types/rooms";

interface HierarchyTabProps {
  record: RaRecord;
}

export function HierarchyTab({ record }: HierarchyTabProps) {
  const roomId = record.room_id as string;
  const translate = useTranslate();
  const navigate = useNavigate();
  const notify = useNotify();
  const dataProvider = useDataProvider();

  const [nextBatch, setNextBatch] = useState<string | undefined>(undefined);
  const [allRooms, setAllRooms] = useState<HierarchyRoom[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);

  const { isLoading, isFetching } = useQuery({
    queryKey: ["room_hierarchy", roomId],
    queryFn: async () => {
      const result = await dataProvider.getRoomHierarchy(roomId, { limit: 50 });
      if (!result.success || !result.data) {
        throw new Error("Failed to load hierarchy");
      }
      setAllRooms(result.data.rooms);
      setNextBatch(result.data.next_batch);
      setHasLoaded(true);
      return result.data;
    },
  });

  const handleLoadMore = useCallback(async () => {
    if (!nextBatch) return;
    try {
      const result = await dataProvider.getRoomHierarchy(roomId, {
        limit: 50,
        from: nextBatch,
      });
      if (!result.success || !result.data) {
        notify("resources.rooms.action.hierarchy.failure", { type: "error" });
        return;
      }
      setAllRooms(prev => [...prev, ...result.data!.rooms]);
      setNextBatch(result.data.next_batch);
    } catch {
      notify("resources.rooms.action.hierarchy.failure", { type: "error" });
    }
  }, [nextBatch, roomId, dataProvider, notify]);

  const handleRowClick = (childRoomId: string) => {
    void navigate({ to: "/rooms/$roomId", params: { roomId: childRoomId } });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (hasLoaded && allRooms.length === 0) {
    return (
      <div className="rounded-md border border-border p-6 text-center text-sm text-muted-foreground">
        {translate("resources.rooms.action.hierarchy.no_children")}
      </div>
    );
  }

  // Build a depth map: the first room is the root (depth 0), all its direct children
  // are depth 1. For deeper nesting we would need to recursively walk children_state,
  // but the flat list from the API already returns rooms in traversal order.
  // We detect depth by checking if a room appears as a child of a preceding room.
  const parentChildSet = new Set<string>();
  for (const room of allRooms) {
    for (const child of room.children_state ?? []) {
      if (child.state_key) {
        parentChildSet.add(child.state_key);
      }
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-md border border-border overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-4 py-2.5 text-xs font-medium text-muted-foreground bg-muted/50 border-b border-border">
          <span>{translate("resources.rooms.fields.room_id")}</span>
          <span>{translate("resources.rooms.fields.name")}</span>
          <span className="text-center">{translate("resources.rooms.fields.joined_members")}</span>
          <span className="text-center">Type</span>
        </div>

        {/* Rows */}
        {allRooms.map((room, index) => {
          const isRoot = index === 0;
          const isChild = parentChildSet.has(room.room_id);
          const depth = isRoot ? 0 : isChild ? 1 : 0;
          const isSpace = room.room_type === "m.space";

          return (
            <button
              key={room.room_id}
              type="button"
              onClick={() => handleRowClick(room.room_id)}
              className="grid grid-cols-[1fr_auto_auto_auto] gap-4 w-full items-center px-4 py-2.5 text-sm text-left transition-colors hover:bg-accent/50 border-b border-border last:border-b-0"
            >
              <span className="break-all font-mono text-xs text-foreground" style={{ paddingLeft: depth * 20 }}>
                {depth > 0 && <ChevronRight size={12} className="inline-block mr-1 text-muted-foreground" />}
                {room.room_id}
              </span>
              <span className="text-foreground truncate max-w-[200px]">
                {room.name || room.canonical_alias || "\u2014"}
              </span>
              <span className="inline-flex items-center gap-1 text-muted-foreground justify-center">
                <Users size={12} />
                {room.num_joined_members}
              </span>
              <span className="inline-flex items-center gap-1 justify-center">
                {isSpace ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 px-2 py-0.5 text-xs font-medium text-primary bg-primary/[0.08]">
                    <Building size={10} />
                    {translate("resources.rooms.action.hierarchy.space")}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    <Home size={10} />
                    {translate("resources.rooms.action.hierarchy.room")}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Load more */}
      {nextBatch && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium transition-colors border border-border hover:bg-accent disabled:opacity-50"
          >
            {isFetching && <Loader2 size={14} className="animate-spin" />}
            {translate("resources.rooms.action.hierarchy.load_more")}
          </button>
        </div>
      )}
    </div>
  );
}

export default HierarchyTab;
