import { useState, useEffect } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, ArrowLeft } from "lucide-react";

import { useRecurringCommands } from "../../../hooks/useRecurringCommands";
import { useDataProvider } from "../../../hooks/useDataProvider";
import { useAppContext } from "../../../Context";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../components/ui/select";
import { useTranslate, useLocale } from "../../../i18n/provider";
import { useNotify } from "../../../hooks/useNotify";
import { useDocTitle } from "../../../components/hooks/useDocTitle";
import type { ServerCommand, RecurringCommand } from "../../../providers/types";

const DAYS_OF_WEEK = [
  { value: 0, key: "sunday" },
  { value: 1, key: "monday" },
  { value: 2, key: "tuesday" },
  { value: 3, key: "wednesday" },
  { value: 4, key: "thursday" },
  { value: 5, key: "friday" },
  { value: 6, key: "saturday" },
] as const;

function getDayOfWeekFromScheduledAt(scheduledAt: string): number {
  if (!scheduledAt) return 1; // default Monday
  const date = new Date(scheduledAt.includes("Z") ? scheduledAt : scheduledAt + "Z");
  return date.getUTCDay();
}

export function RecurringCommandEdit() {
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
    isCreate ? translate("etkecc.actions.recurring_title_create") : translate("etkecc.actions.recurring_title_edit")
  );

  const { data: existingCommands, isLoading: isLoadingExisting } = useRecurringCommands();

  const { data: commandsData, isLoading: isLoadingCommands } = useQuery({
    queryKey: ["serverCommands", etkeccAdmin, locale],
    queryFn: () => dataProvider.getServerCommands(etkeccAdmin!, locale),
    enabled: !!etkeccAdmin,
  });

  const existing = !isCreate && existingCommands ? existingCommands.find(c => c.id === params.id) : undefined;

  const [command, setCommand] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState(1); // Monday
  const [time, setTime] = useState("00:00");
  const [args, setArgs] = useState("");

  useEffect(() => {
    if (existing) {
      setCommand(existing.command);
      setDayOfWeek(getDayOfWeekFromScheduledAt(existing.scheduled_at));
      setTime(existing.time || "00:00");
      setArgs(existing.args || "");
    }
  }, [existing]);

  const availableCommands = commandsData?.commands
    ? Object.keys({ ...commandsData.commands } as unknown as Record<string, ServerCommand>)
    : [];

  const createMutation = useMutation({
    mutationFn: (data: Partial<RecurringCommand>) => dataProvider.createRecurringCommand(etkeccAdmin!, locale, data),
    onSuccess: () => {
      notify("etkecc.actions.recurring.action.create_success", { type: "success" });
      void queryClient.invalidateQueries({ queryKey: ["recurringCommands"] });
      void queryClient.invalidateQueries({ queryKey: ["scheduledCommands"] });
      void navigate({ to: "/server-actions" });
    },
    onError: (err: Error) => {
      notify(err.message || translate("etkecc.actions.recurring.action.update_failure"), { type: "error", raw: true });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: RecurringCommand) => dataProvider.updateRecurringCommand(etkeccAdmin!, locale, data),
    onSuccess: () => {
      notify("etkecc.actions.recurring.action.update_success", { type: "success" });
      void queryClient.invalidateQueries({ queryKey: ["recurringCommands"] });
      void queryClient.invalidateQueries({ queryKey: ["scheduledCommands"] });
      void navigate({ to: "/server-actions" });
    },
    onError: (err: Error) => {
      notify(err.message || translate("etkecc.actions.recurring.action.update_failure"), { type: "error", raw: true });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Build scheduled_at: next occurrence of that day-of-week at the given UTC time
    const now = new Date();
    const targetDay = dayOfWeek;
    const currentDay = now.getUTCDay();
    let daysUntil = targetDay - currentDay;
    if (daysUntil <= 0) daysUntil += 7;
    const nextDate = new Date(now);
    nextDate.setUTCDate(now.getUTCDate() + daysUntil);
    const [hh, mm] = time.split(":").map(Number);
    nextDate.setUTCHours(hh, mm, 0, 0);
    const scheduledAt = nextDate.toISOString();

    if (isCreate) {
      createMutation.mutate({
        command,
        scheduled_at: scheduledAt,
        time,
        args,
      });
    } else {
      updateMutation.mutate({
        id: params.id!,
        command,
        scheduled_at: scheduledAt,
        time,
        args,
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
          Recurring command not found.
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
            ? translate("etkecc.actions.recurring_title_create")
            : translate("etkecc.actions.recurring_title_edit")}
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
          <label htmlFor="dayOfWeek" className="text-sm font-medium text-foreground">
            {translate("etkecc.actions.form.day_of_week")}
          </label>
          <Select value={String(dayOfWeek)} onValueChange={v => setDayOfWeek(Number(v))}>
            <SelectTrigger id="dayOfWeek" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DAYS_OF_WEEK.map(day => (
                <SelectItem key={day.value} value={String(day.value)}>
                  {translate(`etkecc.actions.days.${day.key}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="time" className="text-sm font-medium text-foreground">
            {translate("etkecc.actions.table.time_utc")}
          </label>
          <input
            id="time"
            type="time"
            value={time}
            onChange={e => setTime(e.target.value)}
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

export default RecurringCommandEdit;
