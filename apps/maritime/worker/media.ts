import { Context, Effect, Layer } from "effect";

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

const SIGNATURES: ReadonlyArray<{
  type: string;
  ext: string;
  matches: (b: Uint8Array) => boolean;
}> = [
  {
    type: "image/webp",
    ext: "webp",
    matches: (b) =>
      b[0] === 0x52 &&
      b[1] === 0x49 &&
      b[2] === 0x46 &&
      b[3] === 0x46 &&
      b[8] === 0x57 &&
      b[9] === 0x45 &&
      b[10] === 0x42 &&
      b[11] === 0x50,
  },
  {
    type: "image/jpeg",
    ext: "jpg",
    matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    type: "image/png",
    ext: "png",
    matches: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  },
];

/** The image type from the file's first bytes (never trust the declared content type). */
export const sniffImage = (bytes: Uint8Array) => SIGNATURES.find((s) => s.matches(bytes));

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
