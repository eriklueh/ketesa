import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, AlertCircle } from "lucide-react";

import authProvider from "../../providers/auth";
import createLogger from "../../utils/logger";

const log = createLogger("auth-callback");

const AuthCallback = () => {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        if (!authProvider.handleCallback) {
          throw new Error("Auth callback handler is not configured");
        }
        const result = await authProvider.handleCallback();
        if (cancelled) return;
        void navigate({ to: result?.redirectTo || "/" });
      } catch (err) {
        if (cancelled) return;
        const message =
          err instanceof Error && err.message
            ? err.message
            : typeof err === "string"
              ? err
              : "Unexpected error during authentication.";
        log.error("OAuth callback error", { href: window.location.href, message });
        setError(message);
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <h1 className="text-2xl font-bold text-foreground">Authentication Error</h1>
        <p className="max-w-md text-sm text-muted-foreground break-words">{error}</p>
        <button
          type="button"
          onClick={() => void navigate({ to: "/login" })}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        >
          Back to Login
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">Completing authentication...</p>
    </div>
  );
};

export default AuthCallback;
