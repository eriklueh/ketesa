import { Save } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useDataProvider } from "../../hooks/useDataProvider";
import { useNotify } from "../../hooks/useNotify";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import { DATE_FORMAT } from "../../utils/date";
import type { MASPolicyData } from "../../providers/types";

export function MASPolicyDataPage() {
  const translate = useTranslate();
  const notify = useNotify();
  const locale = useLocale();
  const dataProvider = useDataProvider();
  const [policy, setPolicy] = useState<MASPolicyData | null | undefined>(undefined);
  const [newJson, setNewJson] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useDocTitle(translate("resources.mas_policy_data.name"));

  const fetchPolicy = useCallback(async () => {
    const data = await dataProvider.getMASPolicyData();
    setPolicy(data);
  }, [dataProvider]);

  useEffect(() => {
    fetchPolicy();
  }, [fetchPolicy]);

  const handleJsonChange = (value: string) => {
    setNewJson(value);
    if (!value) {
      setJsonError(null);
      return;
    }
    try {
      JSON.parse(value);
      setJsonError(null);
    } catch {
      setJsonError(translate("resources.mas_policy_data.invalid_json"));
    }
  };

  const isValidJson = newJson !== "" && jsonError === null;

  const handleSave = async () => {
    if (!isValidJson) return;
    setSaving(true);
    try {
      const parsed = JSON.parse(newJson);
      const result = await dataProvider.setMASPolicyData(parsed);
      if (result.success) {
        notify("resources.mas_policy_data.action.save.success");
        setNewJson("");
        setJsonError(null);
        await fetchPolicy();
      } else {
        notify(result.error || "resources.mas_policy_data.action.save.failure", { type: "error" });
      }
    } catch {
      notify("resources.mas_policy_data.action.save.failure", {
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  // Loading state
  if (policy === undefined) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <h2 className="text-lg font-semibold text-foreground">{translate("resources.mas_policy_data.name")}</h2>

      {/* Current policy card */}
      <div className="rounded-lg border border-border bg-card text-card-foreground">
        <div className="p-5">
          <h3 className="mb-3 text-base font-semibold">{translate("resources.mas_policy_data.current_policy")}</h3>
          {policy ? (
            <div className="flex flex-col gap-2">
              <pre className="m-0 overflow-auto whitespace-pre-wrap break-all rounded-md bg-accent p-4 font-mono text-xs">
                {JSON.stringify(policy.data, null, 2)}
              </pre>
              <p className="text-sm text-muted-foreground">
                {translate("resources.mas_policy_data.fields.created_at")}:{" "}
                {new Date(policy.created_at).toLocaleString(locale, DATE_FORMAT)}
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{translate("resources.mas_policy_data.no_policy")}</p>
          )}
        </div>
      </div>

      {/* Set new policy card */}
      <div className="rounded-lg border border-border bg-card text-card-foreground">
        <div className="p-5">
          <h3 className="mb-4 text-base font-semibold">{translate("resources.mas_policy_data.set_policy")}</h3>
          <div className="flex flex-col items-start gap-3">
            <div className="w-full">
              <textarea
                value={newJson}
                onChange={e => handleJsonChange(e.target.value)}
                placeholder={translate("resources.mas_policy_data.fields.json_placeholder")}
                rows={4}
                className={`w-full rounded-md border bg-background px-3 py-2 font-mono text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring ${
                  jsonError ? "border-destructive" : "border-border"
                }`}
              />
              {jsonError && <p className="mt-1 text-xs text-destructive">{jsonError}</p>}
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !isValidJson}
              className="inline-flex items-center gap-2 self-start rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed sm:self-auto"
            >
              <Save size={16} />
              {translate("resources.mas_policy_data.action.save.label")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MASPolicyDataPage;
