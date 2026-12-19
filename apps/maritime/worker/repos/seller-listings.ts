import { Context, Effect, Layer, Option } from "effect";
import { SqlClient } from "effect/sql";
import type {
  EditableListing,
  ListingInput,
  ListingStatus,
  PanelListing,
  SaleStatus,
} from "../../shared/domain";
import { slugify } from "@markets/platform/slug";
import { parseJson } from "@markets/platform/db";
import { type ListingRow, type SellerRow, SUMMARY_COLUMNS, toListing, toSummary } from "./listings";

interface PanelRow extends ListingRow {
  readonly status: ListingStatus;
  readonly updatedAt: string;
}

const SELLER_COLUMNS = `u.id AS seller_id, u.account_type AS seller_account_type,
  (u.whatsapp = 1 AND u.phone IS NOT NULL) AS seller_whatsapp, u.created_at AS seller_created_at`;

/** Listing URLs read like the original site's: "silvertone-44-convertible-11342". */
const slugFor = (title: string, id: number) => `${slugify(title).slice(0, 70)}-${id}`;

const blankToNull = (value: string | null) => (value?.trim() ? value.trim() : null);

/** Column values for an insert or update, from what the seller submitted. */
const columns = (input: ListingInput) => ({
  title: input.title.trim(),
  description: input.description.trim(),
  listing_type: input.listingType,
  category: input.category,
  price: input.price,
  currency: input.price === null ? null : (input.currency ?? "MXN"),
  condition: input.condition,
  brand: blankToNull(input.brand),
  model: blankToNull(input.model),
  boat_type: blankToNull(input.boatType),
  state: blankToNull(input.state),
  city: blankToNull(input.city),
  year: input.year,
  length_ft: input.lengthFt,
  fuel: blankToNull(input.fuel),
  engine_brand: blankToNull(input.engineBrand),
  engine_hours: input.engineHours,
  horsepower: blankToNull(input.horsepower),
  equipment: JSON.stringify([...new Set(input.equipment.map((e) => e.trim()).filter(Boolean))]),
  images: JSON.stringify(input.images),
  thumbnail: input.thumbnail,
  status: input.status,
  sale_status: input.saleStatus,
});

/** A seller's own listings, as managed from the panel. Every query is scoped to the owner. */
const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const mine = Effect.fn("SellerListingsRepo.mine")(function* (userId: string) {
    const rows = yield* sql<PanelRow>`
      SELECT ${sql.literal(SUMMARY_COLUMNS)}
      FROM listings l JOIN users u ON u.id = l.user_id
      WHERE l.user_id = ${userId}
      ORDER BY l.updated_at DESC, l.id DESC`;
    return rows.map((row): PanelListing => ({
      ...toSummary(row),
      status: row.status,
      views: row.views,
      updatedAt: row.updatedAt,
    }));
  });

  const findOwned = Effect.fn("SellerListingsRepo.findOwned")(function* (
    id: number,
    userId: string,
  ) {
    const rows = yield* sql<PanelRow & SellerRow>`
      SELECT ${sql.literal(SUMMARY_COLUMNS)}, ${sql.literal(SELLER_COLUMNS)}
      FROM listings l JOIN users u ON u.id = l.user_id
      WHERE l.id = ${id} AND l.user_id = ${userId}`;
    return Option.fromNullishOr(rows[0]).pipe(
      Option.map((row): EditableListing => ({
        ...toListing(row),
        status: row.status,
        thumbnail: row.thumbnail,
      })),
    );
  });

  const create = Effect.fn("SellerListingsRepo.create")(function* (
    userId: string,
    input: ListingInput,
  ) {
    const values = { ...columns(input), user_id: userId, slug: crypto.randomUUID() };
    const [row] = yield* sql<{
      id: number;
    }>`INSERT INTO listings ${sql.insert(values)} RETURNING id`;
    const id = row!.id;
    const slug = slugFor(input.title, id);
    yield* sql`UPDATE listings SET slug = ${slug} WHERE id = ${id}`;
    return { id, slug };
  });

  /** Updates in place. The slug stays the same so shared links keep working. */
  const update = Effect.fn("SellerListingsRepo.update")(function* (
    id: number,
    userId: string,
    input: ListingInput,
  ) {
    const rows = yield* sql<{ id: number; slug: string }>`
      UPDATE listings SET ${sql.update({ ...columns(input), updated_at: new Date().toISOString() })}
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING id, slug`;
    return Option.fromNullishOr(rows[0]);
  });

  /** Deletes the listing and returns its images, so uploaded files can be removed too. */
  const remove = Effect.fn("SellerListingsRepo.remove")(function* (id: number, userId: string) {
    const rows = yield* sql<{ images: string; thumbnail: string | null }>`
      DELETE FROM listings WHERE id = ${id} AND user_id = ${userId}
      RETURNING images, thumbnail`;
    return Option.fromNullishOr(rows[0]).pipe(
      Option.map((row) => [
        ...parseJson<string[]>(row.images, []),
        ...(row.thumbnail ? [row.thumbnail] : []),
      ]),
    );
  });

  const setSaleStatus = Effect.fn("SellerListingsRepo.setSaleStatus")(function* (
    id: number,
    userId: string,
    saleStatus: SaleStatus | null,
  ) {
    const rows = yield* sql<{ id: number }>`
      UPDATE listings SET sale_status = ${saleStatus}, updated_at = ${new Date().toISOString()}
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING id`;
    return rows.length > 0;
  });

  return { mine, findOwned, create, update, remove, setSaleStatus } as const;
});

export class SellerListingsRepo extends Context.Service<
  SellerListingsRepo,
  Effect.Success<typeof make>
>()("SellerListingsRepo", { make }) {
  static readonly layer = Layer.effect(this, make);
}
