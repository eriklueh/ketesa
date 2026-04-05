import { HttpError } from "./HttpError";

/**
 * Options for fetchJson, compatible with the react-admin fetchUtils.fetchJson signature.
 * Supports the `user` field for authentication.
 */
export interface FetchJsonOptions extends RequestInit {
  user?: {
    authenticated: boolean;
    token: string;
  };
}

/**
 * Replacement for react-admin's fetchUtils.fetchJson.
 * Makes an HTTP request and returns { json, status, headers }.
 * Throws HttpError on non-2xx responses.
 */
export const fetchJson = async (
  url: string,
  options: FetchJsonOptions = {}
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<{ json: any; status: number; headers: Headers }> => {
  const headers = new Headers(options.headers || {});

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  if (options.body && !headers.has("Content-Type") && typeof options.body === "string") {
    headers.set("Content-Type", "application/json");
  }

  if (options.user?.authenticated && options.user.token) {
    headers.set("Authorization", options.user.token);
  }

  const response = await fetch(url, { ...options, headers });
  const text = await response.text();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let json: any;
  try {
    json = text.length > 0 ? JSON.parse(text) : {};
  } catch {
    json = {};
  }

  if (response.status < 200 || response.status >= 300) {
    throw new HttpError(json?.error || response.statusText, response.status, json);
  }

  return { json, status: response.status, headers: response.headers };
};
