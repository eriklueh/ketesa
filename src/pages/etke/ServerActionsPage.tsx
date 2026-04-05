import { Clock, RotateCcw } from "lucide-react";

import { useTranslate } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import CurrentlyRunningCommand from "./CurrentlyRunningCommand";
import ServerCommandsPanel from "./ServerCommandsPanel";
import { ScheduledCommandsList } from "./schedules/ScheduledCommandsList";
import { RecurringCommandsList } from "./schedules/RecurringCommandsList";

export function ServerActionsPage() {
  const translate = useTranslate();
  useDocTitle(translate("etkecc.actions.name"));

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-4">
        <CurrentlyRunningCommand />
        <ServerCommandsPanel />
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <Clock className="h-5 w-5" />
          {translate("etkecc.actions.scheduled_title")}
        </h3>
        <p className="text-sm text-muted-foreground">{translate("etkecc.actions.scheduled_description")}</p>
        <p className="text-sm text-muted-foreground">
          {translate("etkecc.actions.scheduled_help_intro")}{" "}
          <a
            href="https://etke.cc/help/extras/scheduler/#schedule"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            etke.cc/help/extras/scheduler/#schedule
          </a>
          .
        </p>
        <ScheduledCommandsList />
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <RotateCcw className="h-5 w-5" />
          {translate("etkecc.actions.recurring_title")}
        </h3>
        <p className="text-sm text-muted-foreground">{translate("etkecc.actions.recurring_description")}</p>
        <p className="text-sm text-muted-foreground">
          {translate("etkecc.actions.recurring_help_intro")}{" "}
          <a
            href="https://etke.cc/help/extras/scheduler/#recurring"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            etke.cc/help/extras/scheduler/#recurring
          </a>
          .
        </p>
        <RecurringCommandsList />
      </div>
    </div>
  );
}

export default ServerActionsPage;
