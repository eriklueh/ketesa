import { useState, useCallback } from "react";

import { useTranslate } from "../../i18n/provider";
import { useDocTitle } from "../../components/hooks/useDocTitle";
import { useDataProvider } from "../../hooks/useDataProvider";
import { useNotify } from "../../hooks/useNotify";

import { useImportFile } from "./useImportFile";
import { UploadCard } from "./UploadCard";
import { StatsCard } from "./StatsCard";
import { ConflictModeCard } from "./ConflictModeCard";
import { StartImportCard } from "./StartImportCard";
import { ResultsCard } from "./ResultsCard";
import { ErrorsCard } from "./ErrorsCard";
import type { ConflictMode, ImportResult, ImportUser } from "./types";

type Phase = "upload" | "preview" | "importing" | "results";

export function UserImport() {
  const translate = useTranslate();
  const notify = useNotify();
  const dataProvider = useDataProvider();
  useDocTitle(translate("import_users.title"));

  const { data: parsedData, errors: parseErrors, isLoading: isParsing, parseFile, reset } = useImportFile();

  const [phase, setPhase] = useState<Phase>("upload");
  const [conflictMode, setConflictMode] = useState<ConflictMode>("skip");
  const [importProgress, setImportProgress] = useState(0);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  const handleFileParsed = useCallback(
    (file: File) => {
      setImportResult(null);
      setImportProgress(0);
      parseFile(file);
      setPhase("preview");
    },
    [parseFile]
  );

  const handleStartImport = useCallback(async () => {
    if (parsedData.length === 0) return;

    setPhase("importing");
    setImportProgress(0);

    const result: ImportResult = {
      total: parsedData.length,
      created: 0,
      updated: 0,
      skipped: 0,
      errors: [],
    };

    for (let i = 0; i < parsedData.length; i++) {
      const user = parsedData[i];
      try {
        // Check if user exists by trying getOne
        let exists = false;
        try {
          const existing = await dataProvider.getOne("users", { id: user.id });
          exists = !!existing?.data;
        } catch {
          exists = false;
        }

        if (exists && conflictMode === "skip") {
          result.skipped++;
        } else if (exists && conflictMode === "update") {
          await dataProvider.update("users", {
            id: user.id,
            data: buildUserPayload(user),
            previousData: { id: user.id },
          });
          result.updated++;
        } else {
          await dataProvider.create("users", {
            data: buildUserPayload(user),
          });
          result.created++;
        }
      } catch (err) {
        result.errors.push({
          line: i + 2, // 1-based + header
          id: user.id,
          error: err instanceof Error ? err.message : String(err),
        });
      }

      setImportProgress(i + 1);
    }

    setImportResult(result);
    setPhase("results");

    if (result.errors.length === 0) {
      notify(translate("import_users.cards.results.successful", { smart_count: result.created + result.updated }), {
        type: "success",
        raw: true,
      });
    }
  }, [parsedData, conflictMode, dataProvider, notify, translate]);

  const handleReset = useCallback(() => {
    reset();
    setPhase("upload");
    setImportResult(null);
    setImportProgress(0);
  }, [reset]);

  return (
    <div className="flex flex-col gap-6 p-6">
      <h1 className="text-2xl font-bold text-foreground">{translate("import_users.title")}</h1>

      <UploadCard onFileParsed={handleFileParsed} isLoading={isParsing} />

      {(phase === "preview" || phase === "importing" || phase === "results") && parsedData.length > 0 && (
        <>
          <StatsCard data={parsedData} parseErrors={parseErrors} />

          {parseErrors.length > 0 && (
            <ErrorsCard errors={parseErrors.map(e => ({ line: e.line, id: "", error: e.message }))} />
          )}

          {phase === "preview" && (
            <>
              <ConflictModeCard mode={conflictMode} onChange={setConflictMode} />
              <StartImportCard
                onStart={handleStartImport}
                isImporting={false}
                progress={0}
                total={parsedData.length}
                disabled={parsedData.length === 0}
              />
            </>
          )}
        </>
      )}

      {phase === "importing" && (
        <StartImportCard
          onStart={handleStartImport}
          isImporting={true}
          progress={importProgress}
          total={parsedData.length}
          disabled={true}
        />
      )}

      {phase === "results" && importResult && (
        <>
          <ResultsCard result={importResult} />

          {importResult.errors.length > 0 && <ErrorsCard errors={importResult.errors} />}

          <div>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
            >
              Import another file
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function buildUserPayload(user: ImportUser): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: user.id,
  };

  if (user.displayname !== undefined) payload.displayname = user.displayname;
  if (user.password !== undefined) payload.password = user.password;
  if (user.admin !== undefined) payload.admin = user.admin;
  if (user.deactivated !== undefined) payload.deactivated = user.deactivated;
  if (user.is_guest !== undefined) payload.is_guest = user.is_guest;

  return payload;
}

export default UserImport;
