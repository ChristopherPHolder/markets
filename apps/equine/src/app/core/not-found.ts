/** Whether an API call failed with the API's `NotFound` error. */
export const isNotFound = (error: unknown): boolean =>
  typeof error === "object" && error !== null && "_tag" in error && error._tag === "NotFound";
