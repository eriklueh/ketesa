import { useParams, useNavigate } from "@tanstack/react-router";
import { Loader2, ArrowLeft, AlertCircle, Info } from "lucide-react";

import { useScheduledCommands } from "../../../hooks/useScheduledCommands";
import { useTranslate, useLocale } from "../../../i18n/provider";
import { useDocTitle } from "../../../components/hooks/useDocTitle";
import { DATE_FORMAT } from "../../../utils/date";

export function ScheduledCommandShow() {
  const translate = useTranslate();
  const locale = useLocale();
  const navigate = useNavigate();

  useDocTitle(translate("etkecc.actions.scheduled_details_title"));

  const params = useParams({ strict: false }) as { id: string };
  const { data: commands, isLoading, error } = useScheduledCommands();

  const command = commands?.find(c => c.id === params.id);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {(error as Error).message || translate("etkecc.actions.errors.unknown")}
        </div>
      </div>
    );
  }

  if (!command) {
    return (
      <div className="p-6">
        <div className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          Scheduled command not found.
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => void navigate({ to: "/server-actions" })}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-lg font-semibold text-foreground">{translate("etkecc.actions.scheduled_details_title")}</h2>
      </div>

      {command.is_recurring && (
        <div className="flex items-start gap-3 rounded-lg border border-blue-300 bg-blue-50 p-4 dark:border-blue-700 dark:bg-blue-950/30">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
          <p className="text-sm text-blue-800 dark:text-blue-200">{translate("etkecc.actions.recurring_warning")}</p>
        </div>
      )}

      <div className="max-w-lg rounded-lg border border-border bg-card">
        <dl className="divide-y divide-border">
          <div className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:gap-4">
            <dt className="min-w-[140px] text-sm font-medium text-muted-foreground">
              {translate("etkecc.actions.form.id")}
            </dt>
            <dd className="font-mono text-sm text-foreground">{command.id}</dd>
          </div>
          <div className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:gap-4">
            <dt className="min-w-[140px] text-sm font-medium text-muted-foreground">
              {translate("etkecc.actions.table.command")}
            </dt>
            <dd className="text-sm text-foreground">
              {command.command}
              <span className="ml-2">
                <a
                  href={`https://etke.cc/help/extras/scheduler/#${command.command}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary underline"
                >
                  {translate("etkecc.actions.command_details_intro")} etke.cc
                </a>
              </span>
            </dd>
          </div>
          <div className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:gap-4">
            <dt className="min-w-[140px] text-sm font-medium text-muted-foreground">
              {translate("etkecc.actions.table.run_at")}
            </dt>
            <dd className="text-sm text-foreground">
              {command.scheduled_at
                ? new Date(
                    command.scheduled_at.includes("Z") ? command.scheduled_at : command.scheduled_at + "Z"
                  ).toLocaleString(locale, DATE_FORMAT)
                : "\u2014"}
            </dd>
          </div>
          <div className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:gap-4">
            <dt className="min-w-[140px] text-sm font-medium text-muted-foreground">
              {translate("etkecc.actions.table.is_recurring")}
            </dt>
            <dd className="text-sm text-foreground">{command.is_recurring ? "Yes" : "No"}</dd>
          </div>
          <div className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:gap-4">
            <dt className="min-w-[140px] text-sm font-medium text-muted-foreground">
              {translate("etkecc.actions.table.arguments")}
            </dt>
            <dd className="font-mono text-sm text-foreground whitespace-pre-wrap break-all">
              {command.args || "\u2014"}
            </dd>
          </div>
        </dl>
      </div>

      <div>
        <button
          type="button"
          onClick={() => void navigate({ to: "/server-actions" })}
          className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
        >
          {translate("etkecc.actions.buttons.back")}
        </button>
      </div>
    </div>
  );
}

export default ScheduledCommandShow;
