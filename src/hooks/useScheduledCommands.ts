import { useQuery } from "@tanstack/react-query";
import { useDataProvider } from "./useDataProvider";
import { useAppContext } from "../Context";
import { useLocale } from "../i18n/provider";

export const useScheduledCommands = () => {
  const dataProvider = useDataProvider();
  const { etkeccAdmin } = useAppContext();
  const locale = useLocale();
  return useQuery({
    queryKey: ["scheduledCommands", locale],
    queryFn: () => dataProvider.getScheduledCommands(etkeccAdmin!, locale),
    enabled: !!etkeccAdmin,
  });
};
