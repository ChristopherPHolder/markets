import { inject, InjectionToken } from "@angular/core";

export interface ResponseStatus {
  code: number;
}

/**
 * Mutable HTTP status for the SSR response. Provided by the server renderer; in the browser
 * it is a throwaway object, so setting it is a no-op.
 */
export const RESPONSE_STATUS = new InjectionToken<ResponseStatus>("RESPONSE_STATUS", {
  providedIn: "platform",
  factory: () => ({ code: 200 }),
});

/** Set the SSR response status (e.g. 404 from a not-found page). Call in an injection context. */
export function setResponseStatus(code: number): void {
  inject(RESPONSE_STATUS).code = code;
}

/** A setter for the SSR response status, usable later (e.g. from an effect once data loads). */
export function injectResponseStatus(): (code: number) => void {
  const status = inject(RESPONSE_STATUS);
  return (code) => {
    status.code = code;
  };
}
