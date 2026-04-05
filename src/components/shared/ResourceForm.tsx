import { useState } from "react";
import { useForm, FormProvider } from "react-hook-form";
import { Loader2, AlertCircle } from "lucide-react";
import { cn } from "../../lib/utils";
import type { z } from "zod";
import { Button } from "~/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "~/components/ui/card";

export interface ResourceFormProps<T extends z.ZodType> {
  schema: T;
  defaultValues?: Partial<z.infer<T>>;
  onSubmit: (data: z.infer<T>) => Promise<void>;
  children: React.ReactNode;
  isLoading?: boolean;
  submitLabel?: string;
  cancelHref?: string;
  title?: string;
}

/**
 * Form wrapper using react-hook-form + zod for create / edit operations.
 * Replaces react-admin's SimpleForm / TabbedForm.
 *
 * Provides FormProvider so children can use useFormContext() to access fields.
 * Validation is performed via the supplied zod schema.
 */
export function ResourceForm<T extends z.ZodType>({
  schema,
  defaultValues,
  onSubmit,
  children,
  isLoading = false,
  submitLabel = "Save",
  cancelHref,
  title,
}: ResourceFormProps<T>) {
  const [formError, setFormError] = useState<string | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const form = useForm<any>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    defaultValues: defaultValues as any,
    resolver: async (values, _context, options) => {
      const result = schema.safeParse(values);
      if (result.success) {
        return { values: result.data, errors: {} };
      }
      // Map zod issues to react-hook-form field errors
      const fieldErrors: Record<string, { type: string; message: string }> = {};
      for (const issue of result.error.issues) {
        const path = issue.path.join(".");
        if (path && !fieldErrors[path]) {
          fieldErrors[path] = { type: "validation", message: issue.message };
        }
      }

      // Build nested error structure expected by react-hook-form
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const errors: Record<string, any> = {};
      for (const [path, error] of Object.entries(fieldErrors)) {
        const parts = path.split(".");
        let current = errors;
        for (let i = 0; i < parts.length - 1; i++) {
          if (!current[parts[i]]) current[parts[i]] = {};
          current = current[parts[i]];
        }
        current[parts[parts.length - 1]] = error;
      }

      return {
        values: {},
        errors: options.fields ? errors : errors,
      };
    },
  });

  const handleSubmit = form.handleSubmit(async data => {
    try {
      setFormError(null);
      await onSubmit(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred.";
      setFormError(message);
    }
  });

  const isPending = isLoading || form.formState.isSubmitting;

  const formContent = (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
        {/* Form-level error */}
        {formError && (
          <div
            className={cn(
              "flex items-center gap-2 rounded-md border px-4 py-3 text-sm",
              "border-destructive/30 bg-destructive/5 text-destructive"
            )}
            role="alert"
          >
            <AlertCircle size={16} className="shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Root-level validation error (e.g. zod refinement on the whole object) */}
        {form.formState.errors.root && (
          <div
            className={cn(
              "flex items-center gap-2 rounded-md border px-4 py-3 text-sm",
              "border-destructive/30 bg-destructive/5 text-destructive"
            )}
            role="alert"
          >
            <AlertCircle size={16} className="shrink-0" />
            <span>{form.formState.errors.root.message}</span>
          </div>
        )}

        {/* Form fields */}
        {children}

        {/* Footer: action buttons */}
        <div className="flex items-center gap-3 pt-2">
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 size={16} className="animate-spin" />}
            {submitLabel}
          </Button>

          {cancelHref && (
            <Button variant="outline" asChild disabled={isPending}>
              <a href={cancelHref}>Cancel</a>
            </Button>
          )}
        </div>
      </form>
    </FormProvider>
  );

  if (title) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>{formContent}</CardContent>
      </Card>
    );
  }

  return formContent;
}

export default ResourceForm;
