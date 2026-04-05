import { useState, useEffect } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, ArrowLeft } from "lucide-react";

import { useScheduledCommands } from "../../../hooks/useScheduledCommands";
import { useDataProvider } from "../../../hooks/useDataProvider";
import { useAppContext } from "../../../Context";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../components/ui/select";
import { useTranslate, useLocale } from "../../../i18n/provider";
import { useNotify } from "../../../hooks/useNotify";
import { useDocTitle } from "../../../components/hooks/useDocTitle";
import { dateFormatter } from "../../../utils/date";
import type { ServerCommand, ScheduledCommand } from "../../../providers/types";

export function ScheduledCommandEdit() {
  const translate = useTranslate();
  const locale = useLocale();
  const navigate = useNavigate();
  const notify = useNotify();
  const dataProvider = useDataProvider();
  const { etkeccAdmin } = useAppContext();
  const queryClient = useQueryClient();

  const params = useParams({ strict: false }) as { id?: string };
  const isCreate = !params.id;

  useDocTitle(
    isCreate ? translate("etkecc.actions.scheduled_title_create") : translate("etkecc.actions.scheduled_title_edit")
  );

  const { data: existingCommands, isLoading: isLoadingExisting } = useScheduledCommands();

  const { data: commandsData, isLoading: isLoadingCommands } = useQuery({
    queryKey: ["serverCommands", etkeccAdmin, locale],
    queryFn: () => dataProvider.getServerCommands(etkeccAdmin!, locale),
    enabled: !!etkeccAdmin,
  });

  const existing = !isCreate && existingCommands ? existingCommands.find(c => c.id === params.id) : undefined;

  const [command, setCommand] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [args, setArgs] = useState("");

  useEffect(() => {
    if (existing) {
      setCommand(existing.command);
      setScheduledAt(
        existing.scheduled_at
          ? dateFormatter(existing.scheduled_at.includes("Z") ? existing.scheduled_at : existing.scheduled_at + "Z")
          : ""
      );
      setArgs(existing.args || "");
    }
  }, [existing]);

  const availableCommands = commandsData?.commands
    ? Object.keys({ ...commandsData.commands } as unknown as Record<string, ServerCommand>)
    : [];

  const createMutation = useMutation({
    mutationFn: (data: Partial<ScheduledCommand>) => dataProvider.createScheduledCommand(etkeccAdmin!, locale, data),
    onSuccess: () => {
      notify("etkecc.actions.scheduled.action.create_success", { type: "success" });
      void queryClient.invalidateQueries({ queryKey: ["scheduledCommands"] });
      void navigate({ to: "/server-actions" });
    },
    onError: (err: Error) => {
      notify(err.message || translate("etkecc.actions.scheduled.action.update_failure"), { type: "error", raw: true });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: ScheduledCommand) => dataProvider.updateScheduledCommand(etkeccAdmin!, locale, data),
    onSuccess: () => {
      notify("etkecc.actions.scheduled.action.update_success", { type: "success" });
      void queryClient.invalidateQueries({ queryKey: ["scheduledCommands"] });
      void navigate({ to: "/server-actions" });
    },
    onError: (err: Error) => {
      notify(err.message || translate("etkecc.actions.scheduled.action.update_failure"), { type: "error", raw: true });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const atUTC = scheduledAt ? new Date(scheduledAt).toISOString() : "";

    if (isCreate) {
      createMutation.mutate({
        command,
        scheduled_at: atUTC,
        args,
      });
    } else {
      updateMutation.mutate({
        id: params.id!,
        command,
        scheduled_at: atUTC,
        args,
        is_recurring: existing?.is_recurring ?? false,
      });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;
  const isLoading = isLoadingExisting || isLoadingCommands;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isCreate && !existing && !isLoadingExisting) {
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
        <h2 className="text-lg font-semibold text-foreground">
          {isCreate
            ? translate("etkecc.actions.scheduled_title_create")
            : translate("etkecc.actions.scheduled_title_edit")}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-md">
        <div className="flex flex-col gap-1">
          <label htmlFor="command" className="text-sm font-medium text-foreground">
            {translate("etkecc.actions.form.command")}
          </label>
          <Select value={command} onValueChange={v => setCommand(v === "__none__" ? "" : v)} required>
            <SelectTrigger id="command" className="w-full">
              <SelectValue placeholder={`${translate("etkecc.actions.form.command")}...`} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">{translate("etkecc.actions.form.command")}...</SelectItem>
              {availableCommands.map(cmd => (
                <SelectItem key={cmd} value={cmd}>
                  {cmd}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="scheduledAt" className="text-sm font-medium text-foreground">
            {translate("etkecc.actions.form.scheduled_at")}
          </label>
          <input
            id="scheduledAt"
            type="datetime-local"
            value={scheduledAt}
            onChange={e => setScheduledAt(e.target.value)}
            required
            className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="args" className="text-sm font-medium text-foreground">
            {translate("etkecc.actions.table.arguments")}
          </label>
          <textarea
            id="args"
            value={args}
            onChange={e => setArgs(e.target.value)}
            rows={3}
            placeholder="optional"
            className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={isPending || !command}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending && <Loader2 size={16} className="animate-spin" />}
            {isCreate ? translate("etkecc.actions.buttons.create") : translate("etkecc.actions.buttons.update")}
          </button>
          <button
            type="button"
            onClick={() => void navigate({ to: "/server-actions" })}
            className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
          >
            {translate("etkecc.actions.buttons.back")}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ScheduledCommandEdit;
