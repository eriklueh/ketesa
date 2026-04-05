import { useQuery, useMutation } from "@tanstack/react-query";
import { Play, HelpCircle, Wrench } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";

import { useAppContext } from "../../Context";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useInstanceConfig } from "../../utils/instanceConfig";
import type { ServerCommand } from "../../providers/types";
import createLogger from "../../utils/logger";

const log = createLogger("commands");

const ServerCommandsPanel = () => {
  const { etkeccAdmin } = useAppContext();
  const dataProvider = useDataProvider();
  const translate = useTranslate();
  const locale = useLocale();
  const icfg = useInstanceConfig();

  const [serverCommands, setServerCommands] = useState<Record<string, ServerCommand>>({});
  const [commandIsRunning, setCommandIsRunning] = useState(false);
  const [commandResult, setCommandResult] = useState<string[]>([]);

  const { data: commandsData, isLoading } = useQuery({
    queryKey: ["serverCommands", etkeccAdmin, locale],
    queryFn: () => dataProvider.getServerCommands(etkeccAdmin!, locale),
    enabled: !!etkeccAdmin,
  });

  const { data: unitsData } = useQuery({
    queryKey: ["serverUnits", etkeccAdmin, locale],
    queryFn: () => dataProvider.getUnits(etkeccAdmin!, locale),
    enabled: !!etkeccAdmin,
  });

  const units: Record<string, string> = {};
  if (unitsData) {
    for (const unit of unitsData) {
      let name = unit;
      if (name.startsWith("matrix-")) name = name.slice("matrix-".length);
      if (name.endsWith(".service")) name = name.slice(0, -".service".length);
      units[name] = unit;
    }
  }

  useEffect(() => {
    if (!commandsData?.commands) return;
    const cmds = { ...commandsData.commands } as unknown as Record<string, ServerCommand>;
    for (const key of Object.keys(cmds)) {
      cmds[key].additionalArgs = "";
    }
    if (icfg.disabled.payments || icfg.disabled.attributions) {
      delete cmds["price"];
      delete cmds["payments"];
    }
    setServerCommands(cmds);
  }, [commandsData, icfg.disabled.attributions, icfg.disabled.payments]);

  const runCommandMutation = useMutation({
    mutationFn: async ({ command, args }: { command: string; args: string }) => {
      const requestParams = args ? { args } : {};
      return dataProvider.runServerCommand(etkeccAdmin!, command, requestParams);
    },
    onMutate: () => {
      setCommandResult([]);
      setCommandIsRunning(true);
    },
    onSuccess: (response, { command, args }) => {
      if (response.maintenance) {
        setCommandIsRunning(false);
        setCommandResult([
          translate("etkecc.actions.maintenance_title") +
            " " +
            translate("etkecc.actions.maintenance_commands_blocked") +
            " " +
            translate("etkecc.actions.maintenance_note"),
        ]);
        return;
      }

      if (!response.success) {
        setCommandIsRunning(false);
        return;
      }

      let text = translate("etkecc.actions.command_scheduled", { command });
      if (args) {
        text += `, ${translate("etkecc.actions.command_scheduled_args", { args })}`;
      }
      setCommandResult([text]);

      // Reset args
      const updated = { ...serverCommands };
      if (updated[command]) {
        updated[command] = { ...updated[command], additionalArgs: "" };
        setServerCommands(updated);
      }
    },
    onError: error => {
      log.error("command execution failed", error);
      setCommandIsRunning(false);
    },
  });

  if (!etkeccAdmin) return null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (commandsData?.maintenance) {
    return (
      <div className="rounded-lg border border-blue-300 bg-blue-50 p-4 dark:border-blue-700 dark:bg-blue-950/30">
        <p>
          {translate("etkecc.actions.maintenance_title")}
          <br />
          {translate("etkecc.actions.maintenance_try_again")}
          <br />
          {translate("etkecc.actions.maintenance_note")}
        </p>
      </div>
    );
  }

  const setCommandAdditionalArgs = (command: string, additionalArgs: string) => {
    const updated = { ...serverCommands };
    updated[command] = { ...updated[command], additionalArgs };
    setServerCommands(updated);
  };

  return (
    <div className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2 text-lg font-semibold text-foreground">
        <Wrench className="h-5 w-5" />
        {translate("etkecc.actions.available_title")}
      </h3>
      <p className="text-sm text-muted-foreground">
        {translate("etkecc.actions.available_description")} {translate("etkecc.actions.available_help_intro")}{" "}
        <a
          href="https://etke.cc/help/extras/scheduler/#commands"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline"
        >
          etke.cc/help/extras/scheduler/#commands
        </a>
        .
      </p>

      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-lg border border-border sm:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted">
              <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                {translate("etkecc.actions.table.command")}
              </th>
              <th className="px-4 py-2 text-left font-medium text-muted-foreground" />
              <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                {translate("etkecc.actions.table.description")}
              </th>
              <th className="px-4 py-2 text-left font-medium text-muted-foreground" />
            </tr>
          </thead>
          <tbody>
            {Object.entries(serverCommands).map(([command, cmd]) => (
              <tr key={command} className="border-b border-border last:border-0">
                <td className="px-4 py-2 font-medium text-foreground">{command}</td>
                <td className="px-4 py-2">
                  <a
                    href={"https://etke.cc/help/extras/scheduler/#" + command}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-primary"
                    title={translate("etkecc.actions.command_help_title", { command })}
                  >
                    <HelpCircle className="h-4 w-4" />
                  </a>
                </td>
                <td className="px-4 py-2 text-muted-foreground">{cmd.description}</td>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-2">
                    {cmd.args && (
                      <input
                        type="text"
                        className="h-8 rounded-md border border-border bg-background px-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        placeholder={translate("etkecc.actions.table.arguments")}
                        value={cmd.additionalArgs ?? ""}
                        onChange={e => setCommandAdditionalArgs(command, e.target.value)}
                        list={command === "restart" ? "units-list" : undefined}
                      />
                    )}
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                      onClick={() =>
                        runCommandMutation.mutate({
                          command,
                          args: cmd.additionalArgs ?? "",
                        })
                      }
                      disabled={
                        commandIsRunning ||
                        (cmd.args && typeof cmd.additionalArgs === "string" && cmd.additionalArgs.length === 0)
                      }
                    >
                      <Play className="h-3.5 w-3.5" />
                      {translate("etkecc.actions.buttons.run")}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="flex flex-col gap-2 sm:hidden">
        {Object.entries(serverCommands).map(([command, cmd]) => (
          <div key={command} className="rounded-lg border border-border bg-card p-3">
            <div className="mb-1 flex items-center justify-between">
              <span className="font-medium text-foreground">{command}</span>
              <a
                href={"https://etke.cc/help/extras/scheduler/#" + command}
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-primary"
              >
                <HelpCircle className="h-4 w-4" />
              </a>
            </div>
            {cmd.description && <p className="mb-2 text-sm text-muted-foreground">{cmd.description}</p>}
            <div className="flex flex-col gap-2">
              {cmd.args && (
                <input
                  type="text"
                  className="h-8 w-full rounded-md border border-border bg-background px-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder={translate("etkecc.actions.table.arguments")}
                  value={cmd.additionalArgs ?? ""}
                  onChange={e => setCommandAdditionalArgs(command, e.target.value)}
                />
              )}
              <button
                type="button"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() =>
                  runCommandMutation.mutate({
                    command,
                    args: cmd.additionalArgs ?? "",
                  })
                }
                disabled={
                  commandIsRunning ||
                  (cmd.args && typeof cmd.additionalArgs === "string" && cmd.additionalArgs.length === 0)
                }
              >
                <Play className="h-4 w-4" />
                {translate("etkecc.actions.buttons.run")}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Datalist for restart unit autocomplete */}
      {Object.keys(units).length > 0 && (
        <datalist id="units-list">
          {Object.keys(units).map(name => (
            <option key={name} value={name} />
          ))}
        </datalist>
      )}

      {commandResult.length > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-green-300 bg-green-50 p-4 dark:border-green-700 dark:bg-green-950/30">
          <div className="flex flex-col gap-1">
            {commandResult.map((result, index) => (
              <p key={`cmd-result-${index}`} className="text-sm text-green-800 dark:text-green-200">
                {result}
              </p>
            ))}
            <p className="text-sm text-green-800 dark:text-green-200">
              {translate("etkecc.actions.expect_prefix")}{" "}
              <Link to="/server-notifications" className="text-primary underline">
                {translate("etkecc.actions.notifications_link")}
              </Link>{" "}
              {translate("etkecc.actions.expect_suffix")}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ServerCommandsPanel;
