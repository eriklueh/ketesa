import { useNavigate } from "@tanstack/react-router";
import { useFormContext } from "react-hook-form";
import { z } from "zod";

import { ResourceForm } from "../../components/shared/ResourceForm";
import { useCreateResource } from "../../hooks/useResourceMutation";
import { useTranslate } from "../../i18n/provider";

const tokenSchema = z.object({
  token: z
    .string()
    .regex(/^[A-Za-z0-9._~-]{0,64}$/, "Invalid token format")
    .optional()
    .or(z.literal("")),
  length: z.number().int().max(64).optional().nullable(),
  uses_allowed: z.number().int().optional().nullable(),
  expiry_time: z.string().optional().or(z.literal("")),
});

type TokenFormData = z.infer<typeof tokenSchema>;

function TokenFields() {
  const translate = useTranslate();
  const {
    register,
    formState: { errors },
  } = useFormContext<TokenFormData>();

  return (
    <div className="flex flex-col gap-4 max-w-md">
      <div className="flex flex-col gap-1">
        <label htmlFor="token" className="text-sm font-medium text-foreground">
          {translate("resources.registration_tokens.fields.token")}
        </label>
        <input
          id="token"
          type="text"
          autoComplete="off"
          {...register("token")}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          placeholder={translate("resources.registration_tokens.fields.token")}
        />
        {errors.token && <span className="text-xs text-destructive">{errors.token.message}</span>}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="length" className="text-sm font-medium text-foreground">
          {translate("resources.registration_tokens.fields.length")}
        </label>
        <input
          id="length"
          type="number"
          step={1}
          {...register("length", { valueAsNumber: true })}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <span className="text-xs text-muted-foreground">
          {translate("resources.registration_tokens.helper.length")}
        </span>
        {errors.length && <span className="text-xs text-destructive">{errors.length.message}</span>}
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

export function TokenCreate() {
  const translate = useTranslate();
  const navigate = useNavigate();
  const createMutation = useCreateResource("registration_tokens");

  const handleSubmit = async (formData: TokenFormData) => {
    const payload: Record<string, unknown> = {};

    if (formData.token) {
      payload.token = formData.token;
    }
    if (formData.length != null && !Number.isNaN(formData.length)) {
      payload.length = formData.length;
    }
    if (formData.uses_allowed != null && !Number.isNaN(formData.uses_allowed)) {
      payload.uses_allowed = formData.uses_allowed;
    }
    if (formData.expiry_time) {
      payload.expiry_time = new Date(formData.expiry_time).getTime();
    }

    await createMutation.mutateAsync({ data: payload });
    void navigate({ to: "/registration-tokens" });
  };

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold text-foreground">
        {translate("resources.registration_tokens.action.create")}
      </h2>
      <ResourceForm
        schema={tokenSchema}
        onSubmit={handleSubmit}
        submitLabel={translate("ra.action.save")}
        cancelHref="/registration-tokens"
      >
        <TokenFields />
      </ResourceForm>
    </div>
  );
}

export default TokenCreate;
