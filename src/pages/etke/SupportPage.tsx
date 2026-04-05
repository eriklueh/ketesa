import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Plus, Headphones } from "lucide-react";
import { useState } from "react";

import { useAppContext } from "../../Context";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useNotify } from "../../hooks/useNotify";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import createLogger from "../../utils/logger";

const log = createLogger("support");

const CreateRequestForm = ({
  onSubmit,
  onCancel,
}: {
  onSubmit: (subject: string, message: string) => Promise<void>;
  onCancel: () => void;
}) => {
  const translate = useTranslate();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedScope, setConfirmedScope] = useState(false);

  const handleSubmit = async () => {
    if (!subject.trim() || !message.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit(subject.trim(), message.trim());
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <h3 className="mb-4 text-base font-semibold text-foreground">{translate("etkecc.support.create_title")}</h3>
      <div className="flex flex-col gap-4">
        <div className="rounded-md border border-border bg-muted p-3">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-foreground">
              {translate("etkecc.support.helper.before_contact_title")}
            </p>
            <p className="text-sm text-muted-foreground">
              {translate("etkecc.support.helper.help_pages_prompt")}{" "}
              <a href="https://etke.cc/help/" target="_blank" rel="noreferrer" className="text-primary underline">
                etke.cc/help
              </a>
            </p>
            <p className="text-sm text-muted-foreground">
              {translate("etkecc.support.helper.services_prompt")}{" "}
              <a href="https://etke.cc/services/" target="_blank" rel="noreferrer" className="text-primary underline">
                etke.cc/services
              </a>
            </p>
            <p className="text-sm text-muted-foreground">
              {translate("etkecc.support.helper.topics_prompt")}{" "}
              <a
                href="https://etke.cc/services/support/#topics"
                target="_blank"
                rel="noreferrer"
                className="text-primary underline"
              >
                etke.cc/services/support/#topics
              </a>
            </p>
            <label className="mt-2 flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={confirmedScope}
                onChange={e => setConfirmedScope(e.target.checked)}
                className="rounded border-border"
              />
              {translate("etkecc.support.helper.scope_confirm_label")}
            </label>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">
            {translate("etkecc.support.fields.subject")} *
          </label>
          <input
            type="text"
            value={subject}
            onChange={e => setSubject(e.target.value)}
            disabled={submitting}
            required
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">
            {translate("etkecc.support.fields.message")} *
          </label>
          <textarea
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder={translate("etkecc.support.helper.reply_placeholder")}
            disabled={submitting}
            rows={4}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !subject.trim() || !message.trim() || !confirmedScope}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            )}
            {translate("etkecc.support.buttons.submit")}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-md px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
          >
            {translate("etkecc.support.buttons.cancel")}
          </button>
        </div>
      </div>
    </div>
  );
};

const statusColor = (status: string | undefined) => {
  if (!status) return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
  if (status === "active" || status === "open")
    return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300";
  if (status === "closed") return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
  return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300";
};

export function SupportPage() {
  const { etkeccAdmin } = useAppContext();
  const dataProvider = useDataProvider();
  const navigate = useNavigate();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const translate = useTranslate();
  const locale = useLocale();
  const [showCreateForm, setShowCreateForm] = useState(false);

  useDocTitle(translate("etkecc.support.name"));

  const {
    data: requests,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["supportRequests", etkeccAdmin, locale],
    queryFn: () => dataProvider.getSupportRequests(etkeccAdmin!, locale),
    enabled: !!etkeccAdmin,
  });

  const createMutation = useMutation({
    mutationFn: ({ subject, message }: { subject: string; message: string }) =>
      dataProvider.createSupportRequest(etkeccAdmin!, locale, subject, message),
    onSuccess: created => {
      notify("etkecc.support.actions.create_success", { type: "success" });
      queryClient.invalidateQueries({ queryKey: ["supportRequests"] });
      void navigate({ to: "/support/$requestId", params: { requestId: String(created.id) } });
    },
    onError: err => {
      log.error("failed to create support request", err);
      notify(err instanceof Error ? err.message : "etkecc.support.actions.create_failure", {
        type: "error",
        raw: err instanceof Error,
      });
    },
  });

  const handleCreate = async (subject: string, message: string) => {
    await createMutation.mutateAsync({ subject, message });
  };

  const failure = error instanceof Error ? error.message : error ? String(error) : null;
  const requestList = requests ?? [];

  const header = (
    <div>
      <h2 className="flex items-center gap-2 text-2xl font-bold text-foreground">
        <Headphones className="h-6 w-6" />
        {translate("etkecc.support.name")}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{translate("etkecc.support.description")}</p>
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 p-6">
        {header}
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-muted-foreground">{translate("etkecc.support.helper.loading")}</p>
        </div>
      </div>
    );
  }

  if (failure) {
    return (
      <div className="flex flex-col gap-6 p-6">
        {header}
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 dark:border-red-700 dark:bg-red-950/30">
          <p className="text-sm text-red-800 dark:text-red-200">{failure}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {header}

      {showCreateForm ? (
        <CreateRequestForm onSubmit={handleCreate} onCancel={() => setShowCreateForm(false)} />
      ) : (
        <div>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            onClick={() => setShowCreateForm(true)}
          >
            <Plus className="h-4 w-4" />
            {translate("etkecc.support.buttons.new_request")}
          </button>
        </div>
      )}

      {requestList.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-muted-foreground">{translate("etkecc.support.no_requests")}</p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-lg border border-border sm:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted">
                  <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                    {translate("etkecc.support.fields.subject")}
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                    {translate("etkecc.support.fields.status")}
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                    {translate("etkecc.support.fields.created_at")}
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-muted-foreground">
                    {translate("etkecc.support.fields.updated_at")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {requestList.map(req => (
                  <tr
                    key={req.id}
                    className="cursor-pointer border-b border-border last:border-0 hover:bg-accent"
                    onClick={() =>
                      void navigate({
                        to: "/support/$requestId",
                        params: { requestId: String(req.id) },
                      })
                    }
                  >
                    <td className="px-4 py-2 font-medium text-foreground">{req.subject || req.id}</td>
                    <td className="px-4 py-2">
                      {req.status && (
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${statusColor(req.status)}`}
                        >
                          {translate(`etkecc.support.status.${req.status}`, { _: req.status })}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-muted-foreground">
                      {req.created_at ? new Date(req.created_at).toLocaleString(locale) : ""}
                    </td>
                    <td className="px-4 py-2 text-muted-foreground">
                      {req.updated_at ? new Date(req.updated_at).toLocaleString(locale) : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="flex flex-col gap-2 sm:hidden">
            {requestList.map(req => (
              <button
                key={req.id}
                type="button"
                className="flex w-full flex-col items-start gap-1 rounded-lg border border-border bg-card p-3 text-left hover:bg-accent"
                onClick={() =>
                  void navigate({
                    to: "/support/$requestId",
                    params: { requestId: String(req.id) },
                  })
                }
              >
                <span className="font-medium text-foreground">{req.subject || req.id}</span>
                {req.updated_at && (
                  <span className="text-xs text-muted-foreground">
                    {translate("etkecc.support.fields.updated_at")}: {new Date(req.updated_at).toLocaleString(locale)}
                  </span>
                )}
                {req.status && (
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${statusColor(req.status)}`}
                  >
                    {translate(`etkecc.support.status.${req.status}`, { _: req.status })}
                  </span>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default SupportPage;
