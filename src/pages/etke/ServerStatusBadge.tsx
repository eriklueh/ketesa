import { useQuery } from "@tanstack/react-query";
import { HeartPulse } from "lucide-react";

import { useAppContext } from "../../Context";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useLocale } from "../../i18n/provider";

/**
 * Small sidebar badge showing server status via a colored dot indicator.
 * Polls the running process endpoint every 5 seconds and status every 5 minutes.
 */
export function ServerStatusBadge({ inSidebar = false }: { inSidebar?: boolean }) {
  const { etkeccAdmin } = useAppContext();
  const dataProvider = useDataProvider();
  const locale = useLocale();

  const { data: serverStatus } = useQuery({
    queryKey: ["serverStatus", etkeccAdmin, locale],
    queryFn: () => dataProvider.getServerStatus(etkeccAdmin!, locale),
    enabled: !!etkeccAdmin,
    refetchInterval: 5 * 60 * 1000,
  });

  const { data: serverProcess } = useQuery({
    queryKey: ["serverProcess", etkeccAdmin, locale],
    queryFn: () => dataProvider.getServerRunningProcess(etkeccAdmin!, locale),
    enabled: !!etkeccAdmin,
    refetchInterval: 5000,
  });

  const isLoaded = serverStatus?.success ?? false;
  const isMaintenance = serverStatus?.maintenance ?? false;
  const isOkay = serverStatus?.ok ?? false;
  const command = serverProcess?.command ?? "";
  const locked_at = serverProcess?.locked_at ?? "";

  let dotColor = "bg-gray-400"; // default: not loaded or maintenance
  if (isLoaded && !isMaintenance) {
    dotColor = isOkay ? "bg-green-500" : "bg-red-500";
  }
  if (command && locked_at) {
    dotColor = "bg-yellow-500";
  }

  const bgColor = inSidebar ? "bg-gray-500" : "bg-primary";

  return (
    <span className="relative inline-flex">
      <span className={`flex h-6 w-6 items-center justify-center rounded-full ${bgColor}`}>
        <HeartPulse className="h-[18px] w-[18px] text-white" />
      </span>
      <span className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-background ${dotColor}`} />
    </span>
  );
}

export default ServerStatusBadge;
