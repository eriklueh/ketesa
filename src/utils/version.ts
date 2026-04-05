import { execSync } from "node:child_process";

export function resolveVersion(): string {
  try {
    return execSync("git describe --tags", { encoding: "utf8" }).trim();
  } catch {
    // tag not found, fall back to short hash
  }
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
  } catch {
    // git not available
  }
  return process.env.KETESA_VERSION || process.env.SYNAPSE_ADMIN_VERSION || "unknown";
}

export function injectVersion(html: string, version: string): string {
  return html.replace(/__KETESA_VERSION__/g, JSON.stringify(version));
}
