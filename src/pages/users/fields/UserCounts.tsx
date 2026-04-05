import { useQuery } from "@tanstack/react-query";
import { Mail, DoorOpen } from "lucide-react";

import { useDataProvider } from "../../../hooks/useDataProvider";

interface UserCountsProps {
  userId: string;
}

/**
 * Small stat badges showing the user's sent invite count and
 * cumulative joined room count.
 */
export function UserCounts({ userId }: UserCountsProps) {
  const dataProvider = useDataProvider();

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

  return (
    <div className="flex flex-wrap gap-2">
      <span
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground"
        title="Sent invites"
      >
        <Mail size={12} className="text-muted-foreground" />
        {inviteCount ?? "\u2014"}
      </span>
      <span
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground"
        title="Joined rooms (cumulative)"
      >
        <DoorOpen size={12} className="text-muted-foreground" />
        {roomCount ?? "\u2014"}
      </span>
    </div>
  );
}

export default UserCounts;
