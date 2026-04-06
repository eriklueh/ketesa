import { Save, Calendar, FileJson } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useDataProvider } from "../../hooks/useDataProvider";
import { useNotify } from "../../hooks/useNotify";
import { useTranslate, useLocale } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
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
      notify("resources.mas_policy_data.action.save.failure", { type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const formatDate = useCallback(
    (value: string | null | undefined) => {
      if (!value) return "\u2014";
      const date = new Date(value);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays === 0) return "Today";
      if (diffDays === 1) return "Yesterday";
      if (diffDays < 30) return `${diffDays}d ago`;
      return date.toLocaleDateString(locale, { year: "numeric", month: "short", day: "numeric" });
    },
    [locale]
  );

  // Loading state
  if (policy === undefined) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Current policy card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">{translate("resources.mas_policy_data.current_policy")}</CardTitle>
              {policy && (
                <CardDescription className="mt-1">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex items-center gap-1.5 text-xs tabular-nums">
                        <Calendar size={12} className="opacity-50" />
                        {formatDate(policy.created_at)}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>{new Date(policy.created_at).toLocaleString(locale)}</TooltipContent>
                  </Tooltip>
                </CardDescription>
              )}
            </div>
            {policy && (
              <Badge variant="outline" className="gap-1 text-[11px] font-medium px-1.5 py-0.5 bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20">
                <FileJson size={11} />
                Active
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {policy ? (
            <pre className="m-0 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-muted/50 border border-border/60 p-4 font-mono text-xs text-foreground">
              {JSON.stringify(policy.data, null, 2)}
            </pre>
          ) : (
            <p className="text-sm text-muted-foreground">{translate("resources.mas_policy_data.no_policy")}</p>
          )}
        </CardContent>
      </Card>

      {/* Set new policy card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{translate("resources.mas_policy_data.set_policy")}</CardTitle>
          <CardDescription>
            {translate("resources.mas_policy_data.fields.json_placeholder")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3">
            <div className="w-full">
              <textarea
                value={newJson}
                onChange={e => handleJsonChange(e.target.value)}
                placeholder='{"policy": {...}}'
                rows={6}
                className={`w-full rounded-lg border bg-background px-3 py-2 font-mono text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring transition-colors ${
                  jsonError ? "border-destructive focus:ring-destructive/30" : "border-border"
                }`}
              />
              {jsonError && <p className="mt-1.5 text-xs text-destructive">{jsonError}</p>}
            </div>
            <Button
              onClick={handleSave}
              disabled={saving || !isValidJson}
              size="sm"
              className="self-start"
            >
              <Save size={14} />
              {translate("resources.mas_policy_data.action.save.label")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default MASPolicyDataPage;
