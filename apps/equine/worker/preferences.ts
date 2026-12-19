import {
  defaultPreferences,
  parsePreferences,
  type Preferences,
  preferencesCookie,
} from "../shared/preferences";

/**
 * The visitor's display preferences. A first visit gets the defaults for the country
 * Cloudflare places them in, stored in a cookie so the browser renders the same way.
 */
export function pagePreferences(request: Request): {
  readonly preferences: Preferences;
  readonly setCookie?: string;
} {
  const saved = parsePreferences(request.headers.get("cookie"));
  if (saved) return { preferences: saved };
  const country = (request.cf?.country as string | undefined) ?? null;
  const preferences = defaultPreferences(country);
  return { preferences, setCookie: preferencesCookie(preferences) };
}
