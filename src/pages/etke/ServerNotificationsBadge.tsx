import { useQuery } from "@tanstack/react-query";
import { Bell } from "lucide-react";

import { useAppContext } from "../../Context";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useLocale } from "../../i18n/provider";

/**
 * Small badge showing the count of unread server notifications.
 * Renders a Bell icon with a red dot/counter when notifications > 0.
 */
export function ServerNotificationsBadge() {
  const { etkeccAdmin } = useAppContext();
  const dataProvider = useDataProvider();
  const locale = useLocale();

  const { data } = useQuery({
    queryKey: ["serverNotifications", etkeccAdmin, locale],
    queryFn: () => dataProvider.getServerNotifications(etkeccAdmin!, locale),
    enabled: !!etkeccAdmin,
    refetchInterval: 5 * 60 * 1000,
  });

  const count = data?.notifications?.length ?? 0;

  if (count === 0) return null;

  return (
    <a
      href="#/server_notifications"
      className="relative inline-flex items-center rounded-md p-2 hover:bg-accent"
      aria-label={`${count} notification${count === 1 ? "" : "s"}`}
    >
      <Bell size={18} />
      <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
        {count > 99 ? "99+" : count}
      </span>
    </a>
  );
}

export default ServerNotificationsBadge;
