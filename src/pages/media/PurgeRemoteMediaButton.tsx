import { useState } from "react";
import { Trash2, Loader2 } from "lucide-react";

import { ConfirmDialog } from "../../components/shared/ConfirmDialog";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useNotify } from "../../hooks/useNotify";
import { useTranslate } from "../../i18n/provider";
import { dateFormatter } from "../../utils/date";

export function PurgeRemoteMediaButton() {
  const [open, setOpen] = useState(false);
  const [beforeTs, setBeforeTs] = useState(dateFormatter(new Date()));
  const [loading, setLoading] = useState(false);
  const notify = useNotify();
  const translate = useTranslate();
  const dataProvider = useDataProvider();

  const handleOpen = () => {
    setBeforeTs(dateFormatter(new Date()));
    setOpen(true);
  };

  const handleConfirm = async () => {
    if (!beforeTs) {
      notify("purge_remote_media.fields.before_ts", { type: "error" });
      return;
    }

    setLoading(true);
    try {
      const timestamp = new Date(beforeTs).getTime();
      const result = await dataProvider.purgeRemoteMedia({
        before_ts: String(timestamp),
        size_gt: 0,
        keep_profiles: true,
      });

      if (result.total > 0) {
        notify(`${translate("purge_remote_media.action.send_success", { smart_count: result.total })}`, {
          type: "success",
          raw: true,
        });
      } else {
        notify("purge_remote_media.action.send_success_none", { type: "info" });
      }
      setOpen(false);
    } catch {
      notify("purge_remote_media.action.send_failure", { type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors border border-border hover:bg-accent disabled:opacity-50"
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
        {translate("purge_remote_media.action.send")}
      </button>

      <ConfirmDialog
        open={open}
        title={translate("purge_remote_media.action.send")}
        content={
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{translate("purge_remote_media.helper.send")}</p>
            <label className="text-sm text-foreground">{translate("purge_remote_media.fields.before_ts")}</label>
            <input
              type="datetime-local"
              value={beforeTs}
              onChange={e => setBeforeTs(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        }
        onConfirm={handleConfirm}
        onClose={() => setOpen(false)}
        confirmLabel={translate("purge_remote_media.action.send")}
        cancelLabel={translate("ra.action.cancel")}
        confirmVariant="destructive"
        isPending={loading}
      />
    </>
  );
}

export default PurgeRemoteMediaButton;
