import { useState, useEffect, useRef, useCallback } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, LogIn, KeyRound, Globe, Languages } from "lucide-react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "~/components/ui/card";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "~/components/ui/select";

import { useTranslate, useLocaleState, useLocales } from "../../i18n/provider";
import { useAppContext } from "../../Context";
import { useInstanceConfig } from "../../utils/instanceConfig";
import authProvider from "../../providers/auth";
import {
  isValidBaseUrl,
  getSupportedLoginFlows,
  getAuthMetadata,
  resolveBaseUrlWithWellKnown,
  splitMxid,
  getWellKnownUrl,
} from "../../providers/matrix";
import { SetExternalAuthProvider } from "../../utils/config";
import createLogger from "../../utils/logger";

const log = createLogger("login");

// ---------------------------------------------------------------------------
// Types & schema
// ---------------------------------------------------------------------------

export type LoginMethod = "credentials" | "accessToken";

interface LoginFormValues {
  base_url: string;
  username?: string;
  password?: string;
  accessToken?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function useRestrictedBaseUrl(): [string | null, string[] | null] {
  const { restrictBaseUrl } = useAppContext();
  if (!restrictBaseUrl) return [null, null];

  if (typeof restrictBaseUrl === "string") {
    return restrictBaseUrl === "" ? [null, null] : [restrictBaseUrl, null];
  }

  if (Array.isArray(restrictBaseUrl)) {
    if (restrictBaseUrl.length === 0) return [null, null];
    let items = restrictBaseUrl.filter(item => item && item.trim() !== "");
    items = Array.from(new Set(items));
    if (items.length === 0) return [null, null];
    if (items.length === 1) return [items[0], null];
    return [null, items];
  }

  return [null, null];
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const LoginPage = () => {
  const translate = useTranslate();
  const navigate = useNavigate();
  const [locale, setLocale] = useLocaleState();
  const locales = useLocales();
  const icfg = useInstanceConfig();

  const [restrictBaseUrlSingle, restrictBaseUrlMultiple] = useRestrictedBaseUrl();
  const baseUrlChoices = restrictBaseUrlMultiple ?? [];

  // Resolve initial base_url from config / localStorage
  const localStorageBaseUrl = localStorage.getItem("base_url");
  let initialBaseUrl = restrictBaseUrlSingle
    ? restrictBaseUrlSingle
    : restrictBaseUrlMultiple
      ? restrictBaseUrlMultiple[0]
      : null;
  if (!initialBaseUrl) {
    if (localStorageBaseUrl && restrictBaseUrlMultiple?.includes(localStorageBaseUrl)) {
      initialBaseUrl = localStorageBaseUrl;
    }
  }

  // Form
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors },
  } = useForm<LoginFormValues>({
    defaultValues: { base_url: initialBaseUrl ?? "" },
    mode: "onBlur",
  });

  const watchedBaseUrl = watch("base_url");

  // UI state
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginMethod, setLoginMethod] = useState<LoginMethod>("credentials");
  const [supportPassAuth, setSupportPassAuth] = useState(false);
  const [ssoBaseUrl, setSSOBaseUrl] = useState("");
  const [oidcUrl, setOIDCUrl] = useState("");
  const [oidcVisible, setOIDCVisible] = useState(true);
  const [authMetadata, setAuthMetadata] = useState<Record<string, unknown>>({});
  const [resolvedBaseUrl, setResolvedBaseUrl] = useState(initialBaseUrl ?? "");
  const [serverDetecting, setServerDetecting] = useState(false);
  const [serverVersion, setServerVersion] = useState("");
  const [matrixVersions, setMatrixVersions] = useState("");
  const hasInitializedUrlParams = useRef(false);

  // Branding
  let welcomeTo = "Ketesa";
  let logoUrl = "./images/logo.webp";
  if (icfg.name) welcomeTo = icfg.name;
  if (icfg.logo_url) logoUrl = icfg.logo_url;

  // ------------------------------------------------------------------
  // Server capability detection
  // ------------------------------------------------------------------

  const checkServerInfo = useCallback(
    async (url: string) => {
      if (!isValidBaseUrl(url)) {
        setServerVersion("");
        setMatrixVersions("");
        setOIDCUrl("");
        setResolvedBaseUrl("");
        setSupportPassAuth(false);
        setSSOBaseUrl("");
        return;
      }

      // Server version (Synapse)
      try {
        const { getServerVersion } = await import("../../providers/data/synapse");
        const sv = await getServerVersion(url);
        setServerVersion(`${translate("ketesa.auth.server_version")} ${sv}`);
      } catch {
        setServerVersion("");
      }

      // Matrix spec versions
      try {
        const { getSupportedFeatures } = await import("../../providers/matrix");
        const features = await getSupportedFeatures(url);
        setMatrixVersions(`${translate("ketesa.auth.supports_specs")} ${features.versions.join(", ")}`);
      } catch {
        setMatrixVersions("");
      }

      // Login flows & OIDC
      try {
        const loginFlows = await getSupportedLoginFlows(url);
        const supportPass = loginFlows.find((f: { type: string }) => f.type === "m.login.password") !== undefined;
        const supportSSO = loginFlows.find((f: { type: string }) => f.type === "m.login.sso") !== undefined;

        setResolvedBaseUrl(url);
        setSupportPassAuth(supportPass);
        setSSOBaseUrl(supportSSO ? url : "");

        // Check for delegated OIDC
        const delegatedOIDC = loginFlows.find(
          (f: Record<string, unknown>) =>
            f.type === "m.login.sso" &&
            (f["org.matrix.msc3824.delegated_oidc_compatibility"] || f["delegated_oidc_compatibility"])
        );

        if (supportSSO && delegatedOIDC) {
          SetExternalAuthProvider(true);
          setSSOBaseUrl("");

          const metadata = await getAuthMetadata(url);
          if (!metadata) throw new Error("Failed to fetch authentication metadata");
          setAuthMetadata(metadata as unknown as Record<string, unknown>);
          setOIDCUrl(metadata.issuer);
          setSupportPassAuth(false);
        } else {
          setOIDCVisible(false);
          setOIDCUrl("");
          setAuthMetadata({});
        }
      } catch {
        setSupportPassAuth(false);
        setSSOBaseUrl("");
        setOIDCUrl("");
        setResolvedBaseUrl("");
      }
    },
    [translate]
  );

  const resolveAndCheckServerInfo = useCallback(
    async (url: string) => {
      if (!url) return;

      if (!isValidBaseUrl(url)) {
        await checkServerInfo(url);
        return;
      }

      setServerDetecting(true);
      try {
        const resolved = await resolveBaseUrlWithWellKnown(url);
        if (resolved !== url && !restrictBaseUrlMultiple && !restrictBaseUrlSingle) {
          setValue("base_url", resolved, { shouldValidate: true, shouldDirty: true });
        }
        await checkServerInfo(resolved);
      } finally {
        setServerDetecting(false);
      }
    },
    [checkServerInfo, setValue, restrictBaseUrlMultiple, restrictBaseUrlSingle]
  );

  // On mount: detect initial server
  const initialBaseUrlRef = useRef(initialBaseUrl);
  useEffect(() => {
    if (initialBaseUrlRef.current) {
      void resolveAndCheckServerInfo(initialBaseUrlRef.current);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle SSO login token from URL
  useEffect(() => {
    const loginToken = new URLSearchParams(window.location.search).get("loginToken");
    if (!loginToken) return;

    const previousUrl = new URL(window.location.toString());
    previousUrl.searchParams.delete("loginToken");
    window.history.replaceState({}, "", previousUrl.toString());

    const sso_base_url = localStorage.getItem("sso_base_url");
    localStorage.removeItem("sso_base_url");

    if (sso_base_url) {
      setLoading(true);
      authProvider
        .login({
          base_url: sso_base_url,
          username: "",
          password: "",
          loginToken,
          accessToken: "",
          clientUrl: "",
          authMetadata: null as unknown as Parameters<typeof authProvider.login>[0]["authMetadata"],
        })
        .then(result => {
          void navigate({ to: result?.redirectTo || "/" });
        })
        .catch(error => {
          setLoading(false);
          setLoginError(typeof error === "string" ? error : error?.message || "ra.auth.sign_in_error");
          log.error("login with token failed", error);
        });
    }
  }, [navigate]);

  // Read URL params on mount (username, server, etc.)
  useEffect(() => {
    if (hasInitializedUrlParams.current) return;
    hasInitializedUrlParams.current = true;

    const timer = setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const hostname = window.location.hostname;
      const username = params.get("username");
      const password = params.get("password");
      const accessToken = params.get("accessToken");
      let serverURL = params.get("server");

      if (username) setValue("username", username);

      if (hostname === "localhost" || hostname === "127.0.0.1") {
        if (password) setValue("password", password);
        if (accessToken) {
          setLoginMethod("accessToken");
          setValue("accessToken", accessToken);
        }
      }

      if (serverURL) {
        if (!/^https?:\/\//.test(serverURL)) serverURL = `https://${serverURL}`;
        setValue("base_url", serverURL, { shouldValidate: true, shouldDirty: true });
        void resolveAndCheckServerInfo(serverURL);
      }
    }, 0);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ------------------------------------------------------------------
  // Handlers
  // ------------------------------------------------------------------

  const handleBaseUrlBlur = () => {
    let value = watchedBaseUrl;
    if (!value) return;

    if (!/^https?:\/\//.test(value)) {
      value = `https://${value}`;
      if (!restrictBaseUrlMultiple && !restrictBaseUrlSingle) {
        setValue("base_url", value, { shouldValidate: true, shouldDirty: true });
      }
    }

    void trigger("base_url");
    void resolveAndCheckServerInfo(value);
  };

  const handleBaseUrlSelectChange = (value: string) => {
    setValue("base_url", value, { shouldValidate: true, shouldDirty: true });
    void resolveAndCheckServerInfo(value);
  };

  const handleUsernameBlur = async () => {
    const username = watch("username");
    if (watchedBaseUrl || restrictBaseUrlSingle || !username) return;

    const domain = splitMxid(username)?.domain;
    if (domain) {
      const url = await getWellKnownUrl(domain);
      if (!restrictBaseUrlMultiple || restrictBaseUrlMultiple.includes(url)) {
        setValue("base_url", url, { shouldValidate: true, shouldDirty: true });
        setResolvedBaseUrl(url);
        await checkServerInfo(url);
      }
    }
  };

  const onSubmit = async (data: LoginFormValues) => {
    setLoading(true);
    setLoginError("");

    try {
      const result = await authProvider.login({
        base_url: resolvedBaseUrl || data.base_url,
        username: data.username ?? "",
        password: data.password ?? "",
        loginToken: "",
        accessToken: loginMethod === "accessToken" ? (data.accessToken ?? "") : "",
        clientUrl: "",
        authMetadata: null as unknown as Parameters<typeof authProvider.login>[0]["authMetadata"],
      });
      void navigate({ to: result?.redirectTo || "/" });
    } catch (error) {
      setLoading(false);
      setLoginError(
        typeof error === "string" ? error : error instanceof Error ? error.message : "ra.auth.sign_in_error"
      );
    }
  };

  const handleSSO = () => {
    localStorage.setItem("sso_base_url", ssoBaseUrl);
    const ssoFullUrl = `${ssoBaseUrl}/_matrix/client/v3/login/sso/redirect?redirectUrl=${encodeURIComponent(
      window.location.href
    )}`;
    window.location.href = ssoFullUrl;
  };

  const handleOIDC = () => {
    log.debug("OIDC login initiated", { baseUrl: watchedBaseUrl });
    setLoading(true);
    authProvider
      .login({
        base_url: watchedBaseUrl,
        username: "",
        password: "",
        loginToken: "",
        accessToken: "",
        clientUrl: window.location.origin + window.location.pathname,
        authMetadata: authMetadata as Parameters<typeof authProvider.login>[0]["authMetadata"],
      })
      .catch(error => {
        setLoading(false);
        setLoginError(
          typeof error === "string" ? error : error instanceof Error ? error.message : "ra.auth.sign_in_error"
        );
      });
  };

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------

  const isDisabled = loading || serverDetecting;

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-start overflow-hidden bg-background">
      {/* Animated background orbs */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -right-[5%] -top-[5%] h-[400px] w-[400px] animate-[float3_22s_ease-in-out_infinite] rounded-full bg-primary/10 blur-[60px]" />
        <div className="absolute -left-[3%] bottom-[10%] h-[300px] w-[300px] animate-[float1_18s_ease-in-out_infinite_reverse] rounded-full bg-primary/7 blur-[60px]" />
        <div className="absolute right-[20%] top-[40%] h-[250px] w-[250px] animate-[float2_30s_ease-in-out_infinite] rounded-full bg-primary/5 blur-[60px]" />
      </div>

      {/* Card */}
      <Card className="relative z-10 mt-24 mb-24 w-full max-w-[30rem] border-border bg-card/80 shadow-lg backdrop-blur-2xl max-sm:mt-0 max-sm:mb-8 max-sm:rounded-none max-sm:border-none">
        {/* Avatar / Logo */}
        <CardHeader className="items-center pb-0">
          <div className="flex justify-center">
            {loading ? (
              <Loader2 className="h-20 w-20 animate-spin text-primary sm:h-[120px] sm:w-[120px]" />
            ) : (
              <img
                src={logoUrl}
                alt={welcomeTo}
                className="h-20 w-20 rounded-full object-cover sm:h-[120px] sm:w-[120px]"
              />
            )}
          </div>

          {/* Welcome text */}
          <CardTitle className="mt-2 text-center text-lg font-medium text-muted-foreground">
            {translate("ketesa.auth.welcome", { name: welcomeTo })}
          </CardTitle>
          <CardDescription className="max-w-[22rem] text-center text-sm text-muted-foreground/80">
            {translate("ketesa.auth.description")}
          </CardDescription>
        </CardHeader>

        {/* Form */}
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Login method tabs */}
            <div className="flex w-full rounded-md border border-border">
              <Button
                type="button"
                variant={loginMethod === "credentials" ? "default" : "ghost"}
                onClick={() => setLoginMethod("credentials")}
                className={`flex-1 rounded-r-none ${loginMethod !== "credentials" ? "text-muted-foreground" : ""}`}
              >
                {translate("ketesa.auth.credentials")}
              </Button>
              <Button
                type="button"
                variant={loginMethod === "accessToken" ? "default" : "ghost"}
                onClick={() => setLoginMethod("accessToken")}
                className={`flex-1 rounded-l-none ${loginMethod !== "accessToken" ? "text-muted-foreground" : ""}`}
              >
                {translate("ketesa.auth.access_token")}
              </Button>
            </div>

            {/* Base URL field */}
            {restrictBaseUrlMultiple ? (
              <div className="space-y-2">
                <Label htmlFor="base_url">{translate("ketesa.auth.base_url")}</Label>
                <Select disabled={isDisabled} value={watchedBaseUrl} onValueChange={handleBaseUrlSelectChange}>
                  <SelectTrigger id="base_url" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {baseUrlChoices.map(url => (
                      <SelectItem key={url} value={url}>
                        {url}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : !restrictBaseUrlSingle ? (
              <div className="space-y-2">
                <Label htmlFor="base_url">{translate("ketesa.auth.base_url")}</Label>
                <div className="relative">
                  <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="base_url"
                    type="url"
                    autoComplete="url"
                    disabled={isDisabled}
                    placeholder="https://matrix.example.com"
                    className="pl-9 pr-9"
                    {...register("base_url", {
                      required: "Required",
                      validate: {
                        protocol: v => /^https?:\/\//.test(v) || translate("ketesa.auth.protocol_error"),
                        validUrl: v => isValidBaseUrl(v) || translate("ketesa.auth.url_error"),
                      },
                    })}
                    onBlur={handleBaseUrlBlur}
                  />
                  {serverDetecting && (
                    <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                  )}
                </div>
                {errors.base_url && <p className="text-xs text-destructive">{errors.base_url.message}</p>}
              </div>
            ) : null}

            {/* Credentials fields */}
            {loginMethod === "credentials" && supportPassAuth && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="username">{translate("ra.auth.username")}</Label>
                  <Input
                    id="username"
                    type="text"
                    autoComplete="username"
                    disabled={isDisabled}
                    {...register("username", { required: true })}
                    onBlur={() => void handleUsernameBlur()}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">{translate("ra.auth.password")}</Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    disabled={isDisabled}
                    {...register("password", { required: true })}
                  />
                </div>
              </>
            )}

            {/* Access token field */}
            {loginMethod === "accessToken" && (
              <div className="space-y-2">
                <Label htmlFor="accessToken">{translate("ketesa.auth.access_token")}</Label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="accessToken"
                    type="password"
                    disabled={isDisabled}
                    className="pl-9"
                    {...register("accessToken", { required: true })}
                  />
                </div>
              </div>
            )}

            {/* Server info */}
            {serverVersion && <p className="break-words text-xs text-muted-foreground">{serverVersion}</p>}
            {matrixVersions && <p className="break-words text-xs text-muted-foreground/80">{matrixVersions}</p>}

            {/* Error message */}
            {loginError && (
              <div className="rounded-md border border-destructive/30 bg-destructive/8 px-3 py-2 text-sm text-destructive">
                {loginError}
              </div>
            )}

            {/* Action buttons */}
            <div className="flex flex-col gap-2 pt-1">
              {loginMethod === "credentials" && (
                <>
                  {supportPassAuth && (
                    <Button type="submit" disabled={isDisabled} size="lg" className="w-full">
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                      {translate("ra.auth.sign_in")}
                    </Button>
                  )}
                  {ssoBaseUrl !== "" && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSSO}
                      disabled={isDisabled}
                      size="lg"
                      className="w-full"
                    >
                      {translate("ketesa.auth.sso_sign_in")}
                    </Button>
                  )}
                  {(oidcVisible || oidcUrl !== "") && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleOIDC}
                      disabled={isDisabled || oidcUrl === ""}
                      size="lg"
                      className="w-full"
                    >
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                      {translate("ra.auth.sign_in")}
                    </Button>
                  )}
                </>
              )}
              {loginMethod === "accessToken" && (
                <Button type="submit" disabled={isDisabled} size="lg" className="w-full">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                  {translate("ra.auth.sign_in")}
                </Button>
              )}
            </div>
          </form>
        </CardContent>

        {/* Locale selector */}
        <CardFooter className="justify-center pb-4">
          <div className="flex items-center gap-1.5 opacity-60 transition-opacity hover:opacity-85">
            <Languages className="h-4 w-4 text-muted-foreground" />
            <Select disabled={loading} value={locale} onValueChange={v => void setLocale(v)}>
              <SelectTrigger className="h-auto border-none bg-transparent py-0 pl-0 pr-5 text-xs text-muted-foreground shadow-none focus:ring-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {locales.map(l => (
                  <SelectItem key={l.locale} value={l.locale}>
                    {l.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};

export default LoginPage;
