import { Context, Effect, Layer, Option } from "effect";
import { SqlClient } from "effect/sql";
import type { InboxMessage, ListingMessageInput } from "../../shared/domain";

interface SellerContactRow {
  readonly listingId: number;
  readonly slug: string;
  readonly title: string;
  readonly sellerId: string;
  readonly sellerName: string;
  /** Null for imported sellers who haven't claimed their account. */
  readonly email: string | null;
  readonly phone: string | null;
  readonly whatsapp: number;
}

/** Messages from buyers to sellers, and the seller contact details behind them. */
const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const sellerContact = Effect.fn("InboxRepo.sellerContact")(function* (slug: string) {
    const rows = yield* sql<SellerContactRow>`
      SELECT l.id AS listing_id, l.slug, l.title, u.id AS seller_id, u.name AS seller_name,
        u.email, u.phone, u.whatsapp
      FROM listings l JOIN users u ON u.id = l.user_id
      WHERE l.slug = ${slug} AND l.status = 'published'`;
    return Option.fromNullishOr(rows[0]);
  });

  const send = Effect.fn("InboxRepo.send")(function* (
    target: { readonly listingId: number; readonly sellerId: string },
    input: ListingMessageInput,
  ) {
    yield* sql`
      INSERT INTO listing_messages (id, listing_id, seller_id, name, email, phone, message)
      VALUES (${crypto.randomUUID()}, ${target.listingId}, ${target.sellerId}, ${input.name.trim()},
        ${input.email.trim()}, ${input.phone?.trim() || null}, ${input.message.trim()})`;
  });

  const forSeller = Effect.fn("InboxRepo.forSeller")(function* (sellerId: string) {
    return yield* sql<InboxMessage>`
      SELECT m.id, m.listing_id, l.title AS listing_title, l.slug AS listing_slug,
        m.name, m.email, m.phone, m.message, m.created_at
      FROM listing_messages m JOIN listings l ON l.id = m.listing_id
      WHERE m.seller_id = ${sellerId}
      ORDER BY m.created_at DESC
      LIMIT 200`;
  });

  const remove = Effect.fn("InboxRepo.remove")(function* (id: string, sellerId: string) {
    const rows = yield* sql<{ id: string }>`
      DELETE FROM listing_messages WHERE id = ${id} AND seller_id = ${sellerId} RETURNING id`;
    return rows.length > 0;
  });

  return { sellerContact, send, forSeller, remove } as const;
});

export class InboxRepo extends Context.Service<InboxRepo, Effect.Success<typeof make>>()(
  "InboxRepo",
  { make },
) {
  static readonly layer = Layer.effect(this, make);
}

/** wa.me link for a phone number (digits only), with a prefilled message. */
export const whatsappUrl = (phone: string, text: string) =>
  `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
