import { useRef, useState, useCallback } from "react";
import { Upload, FileText } from "lucide-react";
import { useTranslate } from "../../i18n/provider";

interface UploadCardProps {
  onFileParsed: (file: File) => void;
  isLoading: boolean;
}

export function UploadCard({ onFileParsed, isLoading }: UploadCardProps) {
  const translate = useTranslate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFile = useCallback(
    (file: File) => {
      setFileName(file.name);
      onFileParsed(file);
    },
    [onFileParsed]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <h3 className="mb-2 text-sm font-semibold text-foreground">{translate("import_users.cards.upload.header")}</h3>
      <p className="mb-3 text-xs text-muted-foreground">{translate("import_users.cards.upload.explanation")}</p>

      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 transition-colors ${
          isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-accent/30"
        }`}
      >
        {isLoading ? (
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        ) : fileName ? (
          <>
            <FileText className="h-8 w-8 text-primary" />
            <span className="text-sm font-medium text-foreground">{fileName}</span>
            <span className="text-xs text-muted-foreground">Click or drag to replace</span>
          </>
        ) : (
          <>
            <Upload className="h-8 w-8 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Drop a CSV file here or click to browse</span>
          </>
        )}
      </div>

      <input ref={fileInputRef} type="file" accept=".csv,text/csv" onChange={handleChange} className="hidden" />
    </div>
  );
}
