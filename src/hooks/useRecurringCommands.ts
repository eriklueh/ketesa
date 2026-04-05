import { useQuery } from "@tanstack/react-query";
import { useDataProvider } from "./useDataProvider";
import { useAppContext } from "../Context";
import { useLocale } from "../i18n/provider";

export const useRecurringCommands = () => {
  const dataProvider = useDataProvider();
  const { etkeccAdmin } = useAppContext();
  const locale = useLocale();
  return useQuery({
    queryKey: ["recurringCommands", locale],
    queryFn: () => dataProvider.getRecurringCommands(etkeccAdmin!, locale),
    enabled: !!etkeccAdmin,
  });
};
