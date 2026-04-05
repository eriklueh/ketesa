import { useNavigate, useParams } from "@tanstack/react-router";
import { useFormContext } from "react-hook-form";
import { z } from "zod";

import { ResourceForm } from "../../components/shared/ResourceForm";
import { useResourceOne } from "../../hooks/useResourceOne";
import { useUpdateResource, useDeleteResource } from "../../hooks/useResourceMutation";
import { useTranslate } from "../../i18n/provider";
import { dateFormatter } from "../../utils/date";
import { Loader2, Trash2 } from "lucide-react";
import { useState } from "react";

const tokenEditSchema = z.object({
  uses_allowed: z.number().int().optional().nullable(),
  expiry_time: z.string().optional().or(z.literal("")),
});

type TokenEditFormData = z.infer<typeof tokenEditSchema>;

function TokenEditFields({ record }: { record: Record<string, unknown> }) {
  const translate = useTranslate();
  const {
    register,
    formState: { errors },
  } = useFormContext<TokenEditFormData>();

  return (
    <div className="flex flex-col gap-4 max-w-md">
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-foreground">
          {translate("resources.registration_tokens.fields.token")}
        </label>
        <input
          type="text"
          value={String(record.token ?? "")}
          disabled
          className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground cursor-not-allowed"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-foreground">
          {translate("resources.registration_tokens.fields.pending")}
        </label>
        <input
          type="number"
          value={record.pending != null ? Number(record.pending) : 0}
          disabled
          className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground cursor-not-allowed"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-foreground">
          {translate("resources.registration_tokens.fields.completed")}
        </label>
        <input
          type="number"
          value={record.completed != null ? Number(record.completed) : 0}
          disabled
          className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground cursor-not-allowed"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="uses_allowed" className="text-sm font-medium text-foreground">
          {translate("resources.registration_tokens.fields.uses_allowed")}
        </label>
        <input
          id="uses_allowed"
          type="number"
          step={1}
          {...register("uses_allowed", { valueAsNumber: true })}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
        {errors.uses_allowed && <span className="text-xs text-destructive">{errors.uses_allowed.message}</span>}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="expiry_time" className="text-sm font-medium text-foreground">
          {translate("resources.registration_tokens.fields.expiry_time")}
        </label>
        <input
          id="expiry_time"
          type="datetime-local"
          {...register("expiry_time")}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
        {errors.expiry_time && <span className="text-xs text-destructive">{errors.expiry_time.message}</span>}
      </div>
    </div>
  );
}

export function TokenEdit() {
  const translate = useTranslate();
  const navigate = useNavigate();
  const { tokenId } = useParams({ strict: false }) as { tokenId: string };
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    data: record,
    isLoading,
    error,
  } = useResourceOne({
    resource: "registration_tokens",
    id: tokenId,
  });

  const updateMutation = useUpdateResource("registration_tokens");
  const deleteMutation = useDeleteResource("registration_tokens");

  const handleSubmit = async (formData: TokenEditFormData) => {
    const payload: Record<string, unknown> = {};

    if (formData.uses_allowed != null && !Number.isNaN(formData.uses_allowed)) {
      payload.uses_allowed = formData.uses_allowed;
    }
    if (formData.expiry_time) {
      payload.expiry_time = new Date(formData.expiry_time).getTime();
    } else {
      payload.expiry_time = null;
    }

    await updateMutation.mutateAsync({
      id: tokenId,
      data: payload,
      previousData: record,
    });
    void navigate({ to: "/registration-tokens" });
  };

  const handleDelete = async () => {
    if (!window.confirm(translate("ra.message.delete_content"))) return;
    setIsDeleting(true);
    try {
      await deleteMutation.mutateAsync({ id: tokenId, previousData: record });
      void navigate({ to: "/registration-tokens" });
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
        {error.message || "Failed to load token."}
      </div>
    );
  }

  if (!record) {
    return null;
  }

  const defaultValues: TokenEditFormData = {
    uses_allowed: record.uses_allowed != null ? Number(record.uses_allowed) : undefined,
    expiry_time: record.expiry_time ? dateFormatter(record.expiry_time) : "",
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">
          {translate("ra.action.edit")} {translate("resources.registration_tokens.name")}
        </h2>
        <button
          type="button"
          onClick={handleDelete}
          disabled={isDeleting}
          className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors text-destructive border border-destructive/30 hover:bg-destructive/10 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isDeleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
          {translate("ra.action.delete")}
        </button>
      </div>
      <ResourceForm
        schema={tokenEditSchema}
        defaultValues={defaultValues}
        onSubmit={handleSubmit}
        submitLabel={translate("ra.action.save")}
        cancelHref="/registration-tokens"
      >
        <TokenEditFields record={record} />
      </ResourceForm>
    </div>
  );
}

export default TokenEdit;
