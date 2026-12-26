const LOCAL_URL = "http://localhost:3000";

function toOrigin(name: string, value: string): string {
  const url = URL.canParse(value) ? new URL(value) : undefined;
  if (url?.protocol !== "https:" && url?.protocol !== "http:") {
    throw new Error(
      `${name} must be a full http(s) address such as https://example.com, but it is "${value}".`,
    );
  }
  return url.origin;
}

/** The site's origin, without a trailing slash. An empty variable counts as unset. */
export function resolveSiteUrl(
  env: Readonly<Record<string, string | undefined>>,
): string {
  if (env.SITE_URL) return toOrigin("SITE_URL", env.SITE_URL);
  // Vercel gives a bare host.
  const host = env.VERCEL_PROJECT_PRODUCTION_URL;
  if (host) return toOrigin("VERCEL_PROJECT_PRODUCTION_URL", `https://${host}`);
  return LOCAL_URL;
}

/** Server only: the browser can't see these variables and would get localhost. */
export const siteUrl: string = resolveSiteUrl(process.env);
