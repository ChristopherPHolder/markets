/**
 * The demo data (scripts/demo, loaded by the demo migration) doubles as the test fixtures.
 * Tests derive what they expect from it, so they keep passing when the data is edited.
 */
import { STABLES_1 } from "../../scripts/demo/stables-1.ts";
import { STABLES_2 } from "../../scripts/demo/stables-2.ts";
import { TRANSPORT } from "../../scripts/demo/transport.ts";
import type { DemoHorse, DemoSale, DemoStable } from "../../scripts/demo/types.ts";
import { SHOPS } from "../../scripts/demo/village.ts";

export { SHOPS, TRANSPORT };

export const STABLES: ReadonlyArray<DemoStable> = [...STABLES_1, ...STABLES_2];

export interface ForSale {
  readonly stable: DemoStable;
  readonly horse: DemoHorse;
  readonly sale: DemoSale;
}

/** Every horse for sale, with its horse and stable. */
export const HORSES_FOR_SALE: ReadonlyArray<ForSale> = STABLES.flatMap((stable) =>
  stable.horses.flatMap((horse) => (horse.sale ? [{ stable, horse, sale: horse.sale }] : [])),
);

/** Listed: everything not sold, as search shows by default. */
export const listed = <T extends { readonly saleStatus?: string }>(items: ReadonlyArray<T>) =>
  items.filter((i) => i.saleStatus !== "sold");

export const VEHICLES = TRANSPORT.flatMap((seller) =>
  seller.vehicles.map((vehicle) => ({ seller, vehicle })),
);

export const SELLERS = [...STABLES, ...TRANSPORT];
