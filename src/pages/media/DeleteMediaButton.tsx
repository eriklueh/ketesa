import { useState } from "react";
import { Trash2, Loader2 } from "lucide-react";

import { ConfirmDialog } from "../../components/shared/ConfirmDialog";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useNotify } from "../../hooks/useNotify";
import { useTranslate } from "../../i18n/provider";
import { dateFormatter } from "../../utils/date";

export function DeleteMediaButton() {
  const [open, setOpen] = useState(false);
  const [beforeTs, setBeforeTs] = useState(dateFormatter(new Date()));
  const [sizeGt, setSizeGt] = useState(0);
  const [keepProfiles, setKeepProfiles] = useState(true);
  const [loading, setLoading] = useState(false);
  const notify = useNotify();
  const translate = useTranslate();
  const dataProvider = useDataProvider();

  const handleOpen = () => {
    setBeforeTs(dateFormatter(new Date()));
    setSizeGt(0);
    setKeepProfiles(true);
    setOpen(true);
  };

  const handleConfirm = async () => {
    if (!beforeTs) {
      notify("delete_media.fields.before_ts", { type: "error" });
      return;
    }

    setLoading(true);
    try {
      const timestamp = new Date(beforeTs).getTime();
      const result = await dataProvider.deleteMedia({
        before_ts: String(timestamp),
        size_gt: sizeGt,
        keep_profiles: keepProfiles,
      });

      if (result.total > 0) {
        notify(`${translate("delete_media.action.send_success", { smart_count: result.total })}`, {
          type: "success",
          raw: true,
        });
      } else {
        notify("delete_media.action.send_success_none", { type: "info" });
      }
      setOpen(false);
    } catch {
      notify("delete_media.action.send_failure", { type: "error" });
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
        {translate("delete_media.action.send")}
      </button>

      <ConfirmDialog
        open={open}
        title={translate("delete_media.action.send")}
        content={
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{translate("delete_media.helper.send")}</p>
            <label className="text-sm text-foreground">{translate("delete_media.fields.before_ts")}</label>
            <input
              type="datetime-local"
              value={beforeTs}
              onChange={e => setBeforeTs(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <label className="text-sm text-foreground">{translate("delete_media.fields.size_gt")}</label>
            <input
              type="number"
              min={0}
              value={sizeGt}
              onChange={e => setSizeGt(Number(e.target.value))}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={keepProfiles}
                onChange={e => setKeepProfiles(e.target.checked)}
                className="rounded"
              />
              {translate("delete_media.fields.keep_profiles")}
            </label>
          </div>
        }
        onConfirm={handleConfirm}
        onClose={() => setOpen(false)}
        confirmLabel={translate("delete_media.action.send")}
        cancelLabel={translate("ra.action.cancel")}
        confirmVariant="destructive"
        isPending={loading}
      />
    </>
  );
}

export default DeleteMediaButton;
