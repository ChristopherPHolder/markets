/**
 * Limits shared by the API's schemas and the app's forms. They live apart from the schemas
 * so the browser can read them without loading Effect.
 */

/** Most photos on one listing, horse or product. */
export const MAX_PHOTOS = 12;
/** Largest photo the upload endpoint takes. The browser resizes to 1600 px JPEG first. */
export const MAX_UPLOAD_BYTES = 600 * 1024;

/** Longest message a buyer or a seller can send. */
export const MAX_MESSAGE = 2000;
/** Most horses side by side on the compare page. */
export const MAX_COMPARE = 4;
/** Most items one watchlist keeps. */
export const MAX_WATCHLIST = 200;
/** Most saved searches per account. */
export const MAX_SAVED_SEARCHES = 30;
