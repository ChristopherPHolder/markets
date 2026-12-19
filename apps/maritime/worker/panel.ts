import { Effect, Option } from "effect";
import { HttpServerRequest } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import { MAX_IMAGE_BYTES, MarketsApi } from "../shared/api";
import { CurrentUser, sessionCookie } from "../shared/auth";
import { InvalidInput, NotFound } from "../shared/domain";
import { deleteOwnUploads, Media, MEDIA_PATH, sniffImage, userPrefix } from "./media";
import { hashPassword, sessionId, verifyPassword } from "@markets/platform/crypto";
import { AccountsRepo } from "./repos/accounts";
import { InboxRepo } from "./repos/inbox";
import { SellerListingsRepo } from "./repos/seller-listings";

const notFound = () => new NotFound({ message: "Publicación no encontrada" });

export const PanelLive = HttpApiBuilder.group(MarketsApi, "panel", (handlers) =>
  Effect.gen(function* () {
    const listings = yield* SellerListingsRepo;
    const bucket = yield* Media;
    const inbox = yield* InboxRepo;
    const accounts = yield* AccountsRepo;

    return handlers
      .handle("listings", () =>
        Effect.gen(function* () {
          const user = yield* CurrentUser;
          return yield* listings.mine(user.id);
        }).pipe(Effect.orDie),
      )
      .handle("listing", ({ params }) =>
        Effect.gen(function* () {
          const user = yield* CurrentUser;
          const found = yield* listings.findOwned(params.id, user.id).pipe(Effect.orDie);
          if (Option.isNone(found)) return yield* Effect.fail(notFound());
          return found.value;
        }),
      )
      .handle("create", ({ payload }) =>
        Effect.gen(function* () {
          const user = yield* CurrentUser;
          return yield* listings.create(user.id, payload);
        }).pipe(Effect.orDie),
      )
      .handle("update", ({ params, payload }) =>
        Effect.gen(function* () {
          const user = yield* CurrentUser;
          const before = yield* listings.findOwned(params.id, user.id).pipe(Effect.orDie);
          if (Option.isNone(before)) return yield* Effect.fail(notFound());
          const saved = yield* listings.update(params.id, user.id, payload).pipe(Effect.orDie);
          if (Option.isNone(saved)) return yield* Effect.fail(notFound());
          // Photos removed in this edit are deleted from storage.
          const kept = new Set([
            ...payload.images,
            ...(payload.thumbnail ? [payload.thumbnail] : []),
          ]);
          const old = [
            ...before.value.images,
            ...(before.value.thumbnail ? [before.value.thumbnail] : []),
          ];
          yield* deleteOwnUploads(
            user.id,
            old.filter((url) => !kept.has(url)),
          ).pipe(Effect.provideService(Media, bucket));
          return saved.value;
        }),
      )
      .handle("remove", ({ params }) =>
        Effect.gen(function* () {
          const user = yield* CurrentUser;
          const images = yield* listings.remove(params.id, user.id).pipe(Effect.orDie);
          if (Option.isNone(images)) return yield* Effect.fail(notFound());
          yield* deleteOwnUploads(user.id, images.value).pipe(Effect.provideService(Media, bucket));
        }),
      )
      .handle("saleStatus", ({ params, payload }) =>
        Effect.gen(function* () {
          const user = yield* CurrentUser;
          const ok = yield* listings
            .setSaleStatus(params.id, user.id, payload.saleStatus)
            .pipe(Effect.orDie);
          if (!ok) return yield* Effect.fail(notFound());
        }),
      )
      .handle("upload", ({ payload }) =>
        Effect.gen(function* () {
          const user = yield* CurrentUser;
          if (!bucket) {
            return yield* Effect.fail(
              new InvalidInput({ message: "La subida de fotos aún no está disponible." }),
            );
          }
          if (payload.byteLength === 0 || payload.byteLength > MAX_IMAGE_BYTES) {
            return yield* Effect.fail(
              new InvalidInput({ message: "La foto debe pesar menos de 5 MB." }),
            );
          }
          const image = sniffImage(payload);
          if (!image) {
            return yield* Effect.fail(
              new InvalidInput({ message: "Formato no permitido. Usa JPG, PNG o WebP." }),
            );
          }
          const key = `${userPrefix(user.id)}${crypto.randomUUID()}.${image.ext}`;
          yield* Effect.promise(() =>
            bucket.put(key, payload, { httpMetadata: { contentType: image.type } }),
          );
          return { url: MEDIA_PATH + key };
        }),
      )
      .handle("messages", () =>
        Effect.gen(function* () {
          const user = yield* CurrentUser;
          return yield* inbox.forSeller(user.id);
        }).pipe(Effect.orDie),
      )
      .handle("deleteMessage", ({ params }) =>
        Effect.gen(function* () {
          const user = yield* CurrentUser;
          const ok = yield* inbox.remove(params.id, user.id).pipe(Effect.orDie);
          if (!ok) return yield* Effect.fail(new NotFound({ message: "Mensaje no encontrado" }));
        }),
      )
      .handle("profile", () =>
        Effect.gen(function* () {
          const user = yield* CurrentUser;
          return yield* accounts.settings(user.id);
        }).pipe(Effect.orDie),
      )
      .handle("updateProfile", ({ payload }) =>
        Effect.gen(function* () {
          const user = yield* CurrentUser;
          const before = yield* accounts.settings(user.id);
          const after = yield* accounts.updateProfile(user.id, payload);
          if (before.avatar && before.avatar !== after.avatar) {
            yield* deleteOwnUploads(user.id, [before.avatar]).pipe(
              Effect.provideService(Media, bucket),
            );
          }
          return after;
        }).pipe(Effect.orDie),
      )
      .handle("changePassword", ({ payload }) =>
        Effect.gen(function* () {
          const user = yield* CurrentUser;
          const hash = yield* accounts.passwordHash(user.id).pipe(Effect.orDie);
          const valid =
            hash !== null && (yield* Effect.promise(() => verifyPassword(payload.current, hash)));
          if (!valid) {
            return yield* Effect.fail(
              new InvalidInput({ message: "La contraseña actual no es correcta." }),
            );
          }
          const token = (yield* HttpServerRequest.HttpServerRequest).cookies[sessionCookie.key];
          const keep = token ? yield* Effect.promise(() => sessionId(token)) : null;
          const next = yield* Effect.promise(() => hashPassword(payload.next));
          yield* accounts.setPassword(user.id, next, keep).pipe(Effect.orDie);
        }),
      );
  }),
);
