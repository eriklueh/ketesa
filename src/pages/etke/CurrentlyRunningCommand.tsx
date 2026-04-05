import { useQuery } from "@tanstack/react-query";
import { Wrench } from "lucide-react";

import { useAppContext } from "../../Context";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useTranslate, useLocale } from "../../i18n/provider";
import { getTimeSince } from "../../utils/date";

const CurrentlyRunningCommand = () => {
  const { etkeccAdmin } = useAppContext();
  const dataProvider = useDataProvider();
  const translate = useTranslate();
  const locale = useLocale();

  const { data: serverProcess } = useQuery({
    queryKey: ["serverProcess", etkeccAdmin, locale],
    queryFn: () => dataProvider.getServerRunningProcess(etkeccAdmin!, locale),
    enabled: !!etkeccAdmin,
    refetchInterval: 5000,
  });

  const command = serverProcess?.command ?? "";
  const locked_at = serverProcess?.locked_at ?? "";
  const maintenance = serverProcess?.maintenance ?? false;

  if (!command || !locked_at || maintenance) {
    return null;
  }

  const { timeI18Nkey, timeI18Nparams } = getTimeSince(locked_at);
  const timeSince = translate(timeI18Nkey, timeI18Nparams);

  return (
    <div className="flex items-start gap-3 rounded-lg border border-yellow-300 bg-yellow-50 p-4 dark:border-yellow-700 dark:bg-yellow-950/30">
      <Wrench className="mt-0.5 h-5 w-5 shrink-0 text-yellow-600 dark:text-yellow-400" />
      <div>
        <span className="text-lg font-semibold text-foreground">{translate("etkecc.currently_running.command")} </span>
        <a
          href={"https://etke.cc/help/extras/scheduler/#" + command}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline"
        >
          {command}
        </a>
        <span className="ml-2 text-sm text-muted-foreground" title={locked_at.toString()}>
          {translate("etkecc.currently_running.started_ago", { time: timeSince })}
        </span>
      </div>
    </div>
  );
};

export default CurrentlyRunningCommand;
