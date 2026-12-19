/**
 * The shape of Equine's demo data. The data modules next to this file (stables, transport,
 * village) are plain typed constants; `scripts/demo.ts` turns them into
 * `migrations/0007_demo.sql` and gives everything its photos.
 *
 * Everything here is fictional: stables, people, horses, results, stands and products.
 * Sires and grandsires may be real, famous stallions (as in any real jumping pedigree),
 * but no horse, stable or person here is real.
 */
import type { Currency } from "../../shared/currency.ts";
import type { Locale } from "../../shared/locales.ts";
import type { Department, OptionName, ShopKind } from "../../shared/village.ts";
import type {
  Color,
  Condition,
  HorseRole,
  Living,
  SaleStatus,
  Semen,
  SellerType,
  Sex,
  Suitability,
  Trait,
  VehicleFeature,
  VehicleType,
} from "../../shared/vocabulary.ts";

/** A day, "2026-11-03". */
export type Day = string;

/**
 * Words that describe the photo a thing should get, matched against the photo library's
 * titles and notes ("grey jumper", "foal", "horsebox", "saddle"). Best effort.
 */
export type PhotoHint = string;

/** A seller: a stud, a sales or competition stable, a dealer, or a private owner. */
export interface DemoSeller {
  /** Also the seller's id. Lowercase, hyphens: "gestuet-lindenhof". */
  readonly slug: string;
  readonly name: string;
  readonly type: SellerType;
  /** ISO 3166-1 alpha-2. */
  readonly country: string;
  readonly region?: string;
  readonly city?: string;
  readonly founded?: number;
  /** The language the tagline, bio, posts and descriptions are written in. */
  readonly language: Locale;
  /** Languages the seller answers in. */
  readonly languages: ReadonlyArray<Locale>;
  readonly verified: boolean;
  /** One line under the name, in `language`. */
  readonly tagline: string;
  /** About the stable, 2–4 short paragraphs separated by blank lines, in `language`. */
  readonly bio: string;
  readonly coverHint?: PhotoHint;
  /** When they joined Equine. */
  readonly joined: Day;
}

/** A show result. Every result is show jumping. */
export interface DemoResult {
  readonly date: Day;
  /** "CSI2* Opglabbeek", "Springpferdeprüfung Kl. M**, Elmshorn". Made-up or generic. */
  readonly event: string;
  readonly country: string;
  /** The class as the show names it: "1.45 m", "Grand Prix 1.50 m", "6yo final". */
  readonly className: string;
  /** 1 for a win; omit when not placed. */
  readonly placing?: number;
  /** Faults and time as published: "0 / 38.21 s", "4 / 71.02 s", "0 / 0 / 41.55 s". */
  readonly score: string;
}

/** A horse's listing, when it is for sale. */
export interface DemoSale {
  /** Listing slug, unique across the site. */
  readonly slug: string;
  /** In the seller's language: "Careful 8yo Holsteiner mare, 1.40 m with an amateur". */
  readonly title: string;
  /** The ad: 2–4 short paragraphs, blank-line separated, in the seller's language. */
  readonly description: string;
  /** Null: price on request. */
  readonly price: number | null;
  readonly currency: Currency;
  /** True for dealers and businesses quoting a price plus VAT. */
  readonly plusVat?: boolean;
  readonly levelCompetedCm?: number;
  readonly levelSchooledCm?: number;
  readonly traits: ReadonlyArray<Trait>;
  readonly suitability: ReadonlyArray<Suitability>;
  readonly trial?: boolean;
  readonly xrays?: boolean;
  readonly vetCheck?: boolean;
  readonly breeder?: string;
  readonly saleStatus?: SaleStatus;
  readonly featured?: boolean;
  readonly hasVideo?: boolean;
  readonly listed: Day;
  readonly views: number;
}

export interface DemoHorse {
  /** Unique within its seller. */
  readonly slug: string;
  readonly name: string;
  readonly role: HorseRole;
  /** A breed slug from BREEDS (holsteiner, kwpn, belgian-warmblood, ...). */
  readonly breed: string;
  /** As the papers say: "Holsteiner Verband", "KWPN", "BWP", "SF", "Zangersheide". */
  readonly studbook?: string;
  readonly sex: Sex;
  readonly birthYear: number;
  readonly heightCm?: number;
  readonly color?: Color;
  readonly sire?: string;
  readonly dam?: string;
  readonly damSire?: string;
  readonly sireSire?: string;
  readonly sireDam?: string;
  readonly damDam?: string;
  /** "Holsteiner Stamm 104A", "Elisa line". */
  readonly damLine?: string;
  /** The highest class it has jumped at a show, in cm. */
  readonly levelCm?: number;
  /** Stallions at stud. */
  readonly studFee?: number;
  readonly studCurrency?: Currency;
  readonly semen?: ReadonlyArray<Semen>;
  /** A paragraph or two, in the seller's language. */
  readonly description: string;
  readonly photoHint?: PhotoHint;
  readonly results?: ReadonlyArray<DemoResult>;
  readonly sale?: DemoSale;
}

export interface DemoPost {
  readonly slug: string;
  readonly title: string;
  /** 1–3 short paragraphs, in the seller's language. */
  readonly body: string;
  readonly date: Day;
  /** The slug of one of the seller's horses it is about. */
  readonly horse?: string;
  readonly photoHint?: PhotoHint;
}

export interface DemoStable extends DemoSeller {
  readonly horses: ReadonlyArray<DemoHorse>;
  readonly posts: ReadonlyArray<DemoPost>;
}

/** A trailer, horsebox or truck for sale. */
export interface DemoVehicle {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly price: number | null;
  readonly currency: Currency;
  readonly plusVat?: boolean;
  readonly condition: Condition;
  readonly vehicleType: VehicleType;
  readonly horseCapacity: number;
  readonly year: number;
  /** Null for trailers (no engine) and new vehicles. */
  readonly mileageKm: number | null;
  readonly gvwKg: number;
  readonly payloadKg?: number;
  /** Trailer brand and model, or truck chassis: "Böckmann Big Champion", "Iveco Daily 70C18". */
  readonly make: string;
  /** The coachbuilder of a horsebox or truck body. */
  readonly builder?: string;
  readonly living: Living;
  readonly berths?: number;
  readonly features: ReadonlyArray<VehicleFeature>;
  readonly region?: string;
  readonly city?: string;
  readonly saleStatus?: SaleStatus;
  readonly featured?: boolean;
  readonly listed: Day;
  readonly views: number;
  readonly photoHint: PhotoHint;
}

export interface DemoVehicleSeller extends DemoSeller {
  readonly vehicles: ReadonlyArray<DemoVehicle>;
}

export interface DemoOption {
  readonly name: OptionName;
  readonly values: ReadonlyArray<string>;
}

export interface DemoProduct {
  /** Unique within its stand. */
  readonly slug: string;
  readonly name: string;
  /** 1–2 short paragraphs, in the stand's language. */
  readonly description: string;
  readonly department: Department;
  /** In euros, VAT included. */
  readonly price: number;
  /** The price before a reduction. */
  readonly wasPrice?: number;
  readonly options: ReadonlyArray<DemoOption>;
  /** A monogram can be added for this fee. */
  readonly monogramFee?: number;
  /** Units in stock; null: made to order. */
  readonly stock: number | null;
  /** Working days to make, when made to order. */
  readonly makeDays?: number;
  readonly featured?: boolean;
  readonly photoHint: PhotoHint;
}

/** A stand in the show village. */
export interface DemoShop {
  readonly slug: string;
  readonly name: string;
  readonly kind: ShopKind;
  readonly tagline: string;
  /** 2–3 short paragraphs, in `language`. */
  readonly about: string;
  readonly language: Locale;
  readonly languages: ReadonlyArray<Locale>;
  readonly country: string;
  readonly city: string;
  /** Avenue letter and number: "A 4", "C 12". */
  readonly stand: string;
  readonly founded?: number;
  readonly verified: boolean;
  readonly rating: number;
  readonly reviewCount: number;
  readonly shippingFee: number;
  readonly freeShippingOver?: number;
  readonly shipDaysMin: number;
  readonly shipDaysMax: number;
  /** Country codes; empty: worldwide. */
  readonly shipsTo: ReadonlyArray<string>;
  readonly returnDays: number;
  readonly coverHint: PhotoHint;
  readonly products: ReadonlyArray<DemoProduct>;
}
