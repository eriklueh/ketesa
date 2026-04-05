import { toast } from "sonner";
import { useTranslate } from "../i18n/provider";

type NotifyType = "success" | "error" | "warning" | "info";

interface NotifyOptions {
  type?: NotifyType;
  /** Auto-close duration in ms. Defaults to sonner's default. */
  autoHideDuration?: number;
  /** If true, the message is NOT translated (already human-readable). */
  raw?: boolean;
}

/**
 * Replacement for react-admin's useNotify().
 * Shows a toast notification using sonner.
 *
 * Usage:
 *   const notify = useNotify();
 *   notify("resources.users.notification.created", { type: "success" });
 *   notify("Something went wrong", { type: "error", raw: true });
 */
export const useNotify = () => {
  const translate = useTranslate();

  return (message: string, options?: NotifyOptions) => {
    const text = options?.raw ? message : translate(message);
    const type = options?.type ?? "info";
    const duration = options?.autoHideDuration;

    switch (type) {
      case "success":
        toast.success(text, { duration });
        break;
      case "error":
        toast.error(text, { duration });
        break;
      case "warning":
        toast.warning(text, { duration });
        break;
      case "info":
      default:
        toast.info(text, { duration });
        break;
    }
  };
};
