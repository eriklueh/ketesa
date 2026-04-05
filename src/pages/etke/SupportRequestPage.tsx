import { useQuery, useMutation } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft, Send } from "lucide-react";
import DOMPurify from "dompurify";
import { useEffect, useRef, useState } from "react";

import { useAppContext } from "../../Context";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useNotify } from "../../hooks/useNotify";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import { RichTextEditor } from "../../components/shared/RichTextEditor";
import type { SupportMessage } from "../../providers/types";
import { fetchAuthenticatedMedia } from "../../utils/fetchMedia";
import createLogger from "../../utils/logger";

const log = createLogger("support");

interface ResolvedProfile {
  displayName: string;
  avatarSrc?: string;
}

const MXID_REGEX = /^@[^:]+:[^:]+$/;
const isMXID = (value: string) => MXID_REGEX.test(value);

const statusColor = (status: string | undefined) => {
  if (!status) return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
  if (status === "active" || status === "open")
    return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300";
  if (status === "closed") return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
  return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300";
};

const MessageRow = ({
  msg,
  locale,
  resolvedProfile,
}: {
  msg: SupportMessage;
  locale: string;
  resolvedProfile?: ResolvedProfile;
}) => {
  const isCustomer = msg.type === "customer";
  const author = resolvedProfile?.displayName ?? msg.created_by?.firstName ?? msg.type;
  const avatarUrl = resolvedProfile?.avatarSrc ?? msg.created_by?.avatarUrl;
  const safeHtml = DOMPurify.sanitize(msg.text, { USE_PROFILES: { html: true } });
  const initial = author?.[0]?.toUpperCase() ?? "?";

  return (
    <div
      className={`overflow-hidden rounded-lg border border-border ${!isCustomer ? "border-l-4 border-l-primary" : ""}`}
    >
      <div className="flex flex-col sm:flex-row">
        <div className="flex shrink-0 items-center gap-2 border-b border-border bg-muted p-3 sm:w-[150px] sm:flex-col sm:border-b-0 sm:border-r">
          {avatarUrl ? (
            <img src={avatarUrl} alt={author} className="h-10 w-10 rounded-full object-cover" />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
              {initial}
            </div>
          )}
          <div className="flex flex-col sm:items-center">
            <span className="text-xs font-medium text-foreground break-all">{author}</span>
            {msg.created_at && (
              <span className="text-xs text-muted-foreground">{new Date(msg.created_at).toLocaleString(locale)}</span>
            )}
          </div>
        </div>
        <div className="flex-1 p-4 text-sm text-foreground" dangerouslySetInnerHTML={{ __html: safeHtml }} />
      </div>
    </div>
  );
};

export function SupportRequestPage() {
  const { requestId: id } = useParams({ strict: false }) as { requestId?: string };
  const { etkeccAdmin } = useAppContext();
  const dataProvider = useDataProvider();
  const navigate = useNavigate();
  const notify = useNotify();
  const translate = useTranslate();
  const locale = useLocale();
  const [newMessage, setNewMessage] = useState("");
  const [profiles, setProfiles] = useState<Record<string, ResolvedProfile>>({});
  const fetchedMxids = useRef<Set<string>>(new Set());
  const blobUrlsRef = useRef<string[]>([]);

  const {
    data: request,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["supportRequest", etkeccAdmin, locale, id],
    queryFn: () => dataProvider.getSupportRequest(etkeccAdmin!, locale, id!),
    enabled: !!etkeccAdmin && !!id,
  });

  const sendMutation = useMutation({
    mutationFn: (message: string) => dataProvider.postSupportMessage(etkeccAdmin!, locale, id!, message),
    onSuccess: () => {
      setNewMessage("");
      refetch();
    },
    onError: err => {
      log.error("failed to send message", { id, error: err });
      notify(err instanceof Error ? err.message : "etkecc.support.actions.send_failure", {
        type: "error",
        raw: err instanceof Error,
      });
    },
  });

  // Resolve Matrix profiles for customer messages
  useEffect(() => {
    if (!request) return;
    const baseUrl = localStorage.getItem("base_url");
    const token = localStorage.getItem("access_token");
    if (!baseUrl || !token) return;

    const mxids = [
      ...new Set(
        request.messages
          .filter(m => m.type === "customer" && m.created_by?.firstName && isMXID(m.created_by.firstName))
          .map(m => m.created_by!.firstName)
      ),
    ].filter(mxid => !fetchedMxids.current.has(mxid));
    if (mxids.length === 0) return;

    for (const mxid of mxids) {
      fetchedMxids.current.add(mxid);
    }

    Promise.all(
      mxids.map(async mxid => {
        try {
          const resp = await fetch(`${baseUrl}/_matrix/client/v3/profile/${encodeURIComponent(mxid)}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!resp.ok) return null;
          const json = await resp.json();
          let avatarSrc: string | undefined;
          if (json.avatar_url) {
            try {
              const mediaResp = await fetchAuthenticatedMedia(json.avatar_url as string, "thumbnail");
              if (mediaResp.ok) {
                const blob = await mediaResp.blob();
                avatarSrc = URL.createObjectURL(blob);
                blobUrlsRef.current.push(avatarSrc);
              }
            } catch {
              // avatar fetch failed
            }
          }
          return {
            mxid,
            displayName: (json.displayname as string | undefined) ?? mxid,
            avatarSrc,
          };
        } catch {
          return null;
        }
      })
    ).then(results => {
      const resolved: Record<string, ResolvedProfile> = {};
      for (const r of results) {
        if (r) resolved[r.mxid] = { displayName: r.displayName, avatarSrc: r.avatarSrc };
      }
      setProfiles(prev => ({ ...prev, ...resolved }));
    });
  }, [request]);

  // Cleanup blob URLs on unmount
  useEffect(() => {
    const urls = blobUrlsRef.current;
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  const failure = error instanceof Error ? error.message : error ? String(error) : null;
  const messages = request?.messages ?? [];

  const getResolvedProfile = (msg: SupportMessage): ResolvedProfile | undefined => {
    const firstName = msg.created_by?.firstName;
    if (msg.type === "customer" && firstName && isMXID(firstName)) {
      return profiles[firstName];
    }
    return undefined;
  };

  const handleSend = () => {
    if (!newMessage.trim()) return;
    sendMutation.mutate(newMessage.trim());
  };

  useDocTitle(request?.subject || translate("etkecc.support.name"));

  const statusChip = request?.status ? (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${statusColor(request.status)}`}>
      {translate(`etkecc.support.status.${request.status}`, { _: request.status })}
    </span>
  ) : null;

  const header = (
    <div className="flex items-start gap-3">
      <button
        type="button"
        onClick={() => void navigate({ to: "/support" })}
        className="mt-0.5 rounded-md p-1 hover:bg-accent"
      >
        <ArrowLeft className="h-5 w-5 text-foreground" />
      </button>
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          {request?.subject || translate("etkecc.support.name")}
        </h2>
        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          {request?.updated_at && (
            <span className="text-xs text-muted-foreground">
              {translate("etkecc.support.fields.updated_at")}: {new Date(request.updated_at).toLocaleString(locale)}
            </span>
          )}
          {statusChip}
        </div>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 p-6">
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
      <div className="flex flex-col gap-4 p-6">
        {header}
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 dark:border-red-700 dark:bg-red-950/30">
          <p className="text-sm text-red-800 dark:text-red-200">{failure}</p>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 self-start rounded-md px-3 py-1.5 text-sm font-medium text-foreground hover:bg-accent"
          onClick={() => void navigate({ to: "/support" })}
        >
          <ArrowLeft className="h-4 w-4" />
          {translate("etkecc.support.buttons.back")}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-6">
      {header}

      <hr className="border-border" />

      {messages.length === 0 ? (
        <p className="text-muted-foreground">{translate("etkecc.support.no_messages")}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {messages.map((msg, index) => (
            <MessageRow key={msg.id ?? index} msg={msg} locale={locale} resolvedProfile={getResolvedProfile(msg)} />
          ))}
        </div>
      )}

      {request?.status === "closed" ? (
        <div className="rounded-lg border border-blue-300 bg-blue-50 p-4 dark:border-blue-700 dark:bg-blue-950/30">
          <p className="text-sm">{translate("etkecc.support.closed_message")}</p>
        </div>
      ) : (
        request?.status !== "spam" && (
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="mb-3 flex flex-col gap-1">
              <div className="rounded-lg border border-blue-300 bg-blue-50 p-3 dark:border-blue-700 dark:bg-blue-950/30">
                <p className="text-sm">{translate("etkecc.support.helper.english_only_notice")}</p>
              </div>
              <p className="text-xs text-muted-foreground">
                {translate("etkecc.support.helper.response_time_prompt")}{" "}
                <a
                  href="https://etke.cc/services/support/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary underline"
                >
                  etke.cc/services/support
                </a>
              </p>
            </div>
            <label className="mb-1 block text-sm font-medium text-foreground">
              {translate("etkecc.support.fields.reply")}
            </label>
            <div className="flex flex-col gap-2">
              <RichTextEditor
                content={newMessage}
                onChange={setNewMessage}
                placeholder={translate("etkecc.support.helper.reply_placeholder")}
              />
              <div>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={handleSend}
                  disabled={sendMutation.isPending || !newMessage.trim()}
                >
                  {sendMutation.isPending ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  {translate("etkecc.support.buttons.send")}
                </button>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}

export default SupportRequestPage;
