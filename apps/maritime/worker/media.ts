import { Context, Effect, Layer } from "effect";

export { sniffImage } from "@markets/platform/images";

/** Optional photo storage binding (`r2_buckets` in `wrangler.jsonc`). */
export interface MediaEnv {
  readonly MEDIA?: R2Bucket;
}

/**
 * The R2 bucket for uploaded photos, or `undefined` when the binding isn't configured
 * (uploads are then refused and there is nothing to serve or delete).
 */
export class Media extends Context.Service<Media, R2Bucket | undefined>()("Media") {
  static readonly layer = (bucket: R2Bucket | undefined) => Layer.succeed(this, bucket);
}

/** Prefix of every object a user uploaded; used to check ownership before deleting. */
export const userPrefix = (userId: string) => `listings/${userId}/`;

export const MEDIA_PATH = "/media/";

/** Delete the user's own uploads among these URLs. Imported or foreign URLs are left alone. */
export const deleteOwnUploads = Effect.fn("deleteOwnUploads")(function* (
  userId: string,
  urls: ReadonlyArray<string>,
) {
  const bucket = yield* Media;
  const keys = urls
    .filter((url) => url.startsWith(MEDIA_PATH + userPrefix(userId)))
    .map((url) => url.slice(MEDIA_PATH.length));
  if (bucket && keys.length) yield* Effect.promise(() => bucket.delete(keys));
});

/** Serve `/media/<key>` from R2. Keys are random, so responses can be cached forever. */
export async function handleMedia(
  request: Request,
  bucket: R2Bucket | undefined,
): Promise<Response> {
  const key = decodeURIComponent(new URL(request.url).pathname.slice(MEDIA_PATH.length));
  if (!bucket || !key || key.includes("..")) return new Response("Not found", { status: 404 });
  const object = await bucket.get(key);
  if (!object) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "public, max-age=31536000, immutable");
  headers.set("x-content-type-options", "nosniff");
  return new Response(object.body, { headers });
}
