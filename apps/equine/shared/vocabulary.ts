/**
 * The fixed vocabulary of listings. Values are stable English slugs, stored in the database
 * and used in URLs; their labels are translated in `src/app/i18n/messages/*.ts` (breeds keep
 * their own names, which are proper nouns).
 */

/**
 * What a listing sells: a horse, or a trailer or horsebox to take it to shows. Also the search
 * page's path: `/en/horses`, `/en/transport`. (Tack and gear are sold by the village's stands.)
 */
export const CATEGORIES = ["horses", "transport"] as const;
export type Category = (typeof CATEGORIES)[number];

export const isCategory = (value: unknown): value is Category =>
  typeof value === "string" && (CATEGORIES as ReadonlyArray<string>).includes(value);

export const SEXES = ["mare", "gelding", "stallion"] as const;
export type Sex = (typeof SEXES)[number];

export const COLORS = [
  "bay",
  "dark-bay",
  "chestnut",
  "black",
  "grey",
  "palomino",
  "buckskin",
  "dun",
  "roan",
  "pinto",
  "appaloosa",
  "cremello",
  "other",
] as const;
export type Color = (typeof COLORS)[number];

export const DISCIPLINES = [
  "dressage",
  "show-jumping",
  "eventing",
  "hunter",
  "endurance",
  "leisure",
  "western",
  "reining",
  "cutting",
  "barrel-racing",
  "driving",
  "racing",
  "polo",
  "baroque",
  "working-equitation",
  "gaited",
  "breeding",
] as const;
export type Discipline = (typeof DISCIPLINES)[number];

/** How far the horse's training has come. (Older listings; jumpers use heights instead.) */
export const LEVELS = [
  "unbroken",
  "green",
  "novice",
  "intermediate",
  "advanced",
  "professional",
] as const;
export type Level = (typeof LEVELS)[number];

/** The riders a horse suits, as jumping sales describe them. */
export const SUITABILITIES = [
  "children",
  "junior",
  "amateur",
  "young-rider",
  "professional",
] as const;
export type Suitability = (typeof SUITABILITIES)[number];

/** Class heights in centimetres, from a first show to Grand Prix. */
export const JUMP_HEIGHTS = [80, 90, 100, 110, 120, 130, 135, 140, 145, 150, 155, 160] as const;

/** Up to this age (in years) a jumper counts as a young horse. */
export const YOUNG_MAX_AGE = 6;

/** How the jumping market groups horses by level: the bands on the home page and in search. */
export const LEVEL_BANDS = [
  { slug: "young", max: null, min: null },
  { slug: "up-to-110", min: null, max: 110 },
  { slug: "115-130", min: 115, max: 130 },
  { slug: "135-145", min: 135, max: 145 },
  { slug: "150-plus", min: 150, max: null },
] as const;
export type LevelBand = (typeof LEVEL_BANDS)[number]["slug"];

/** What sellers say about a jumper: in the ring, and around the yard. */
export const TRAITS = [
  "careful",
  "scopey",
  "brave",
  "rideable",
  "fast",
  "consistent",
  "loads",
  "clips",
  "farrier",
  "hacks",
  "turnout",
  "vice-free",
] as const;
export type Trait = (typeof TRAITS)[number];

/**
 * Horse transport, as buyers search for it: by hitch in North America, by what you may drive
 * in Europe (up to 3.5 t on a car licence, 7.5 t on C1, heavier on C).
 */
export const VEHICLE_TYPES = [
  "trailer",
  "gooseneck",
  "lq-trailer",
  "box-35",
  "box-75",
  "truck",
] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];

/** The European licence a vehicle needs (a trailer counts with the car that pulls it). */
export const LICENCES: Readonly<Record<VehicleType, string>> = {
  trailer: "B / BE",
  gooseneck: "BE",
  "lq-trailer": "BE",
  "box-35": "B",
  "box-75": "C1",
  truck: "C",
};

export const LIVING = ["none", "day", "full"] as const;
export type Living = (typeof LIVING)[number];

export const VEHICLE_FEATURES = [
  "front-unload",
  "side-ramp",
  "rear-facing",
  "slant-load",
  "tack-room",
  "camera",
  "air-con",
  "shower",
  "toilet",
  "slide-out",
  "generator",
  "awning",
] as const;
export type VehicleFeature = (typeof VEHICLE_FEATURES)[number];

/** How a stallion's semen is sent. */
export const SEMEN = ["fresh", "frozen"] as const;
export type Semen = (typeof SEMEN)[number];

/** The badge on a listing: still for sale, reserved for a buyer, or sold. */
export const SALE_STATUSES = ["available", "reserved", "sold"] as const;
export type SaleStatus = (typeof SALE_STATUSES)[number];

export const SELLER_TYPES = ["private", "breeder", "dealer", "stable"] as const;
export type SellerType = (typeof SELLER_TYPES)[number];

/**
 * What a horse is to the seller showing it in their store: a stallion at stud, a broodmare,
 * a sport horse, a young horse, or retired. Not every horse in a store is for sale.
 */
export const HORSE_ROLES = ["stallion", "broodmare", "sport", "youngster", "retired"] as const;
export type HorseRole = (typeof HORSE_ROLES)[number];

/** Tack, transport and property can be new or used. */
export const CONDITIONS = ["new", "used"] as const;
export type Condition = (typeof CONDITIONS)[number];

export const SORTS = [
  "newest",
  "level-desc",
  "price-asc",
  "price-desc",
  "age-asc",
  "age-desc",
  "height-desc",
] as const;
export type Sort = (typeof SORTS)[number];

/**
 * Breeds, by slug. Names are the breeds' own (they are proper nouns, used across languages);
 * `group` lets the search page list them in a sensible order.
 */
export const BREEDS = [
  { slug: "hanoverian", name: "Hanoverian", group: "warmblood" },
  { slug: "holsteiner", name: "Holsteiner", group: "warmblood" },
  { slug: "oldenburg", name: "Oldenburg", group: "warmblood" },
  { slug: "westphalian", name: "Westphalian", group: "warmblood" },
  { slug: "trakehner", name: "Trakehner", group: "warmblood" },
  { slug: "kwpn", name: "KWPN (Dutch Warmblood)", group: "warmblood" },
  { slug: "belgian-warmblood", name: "Belgian Warmblood (BWP)", group: "warmblood" },
  { slug: "zangersheide", name: "Zangersheide", group: "warmblood" },
  { slug: "selle-francais", name: "Selle Français", group: "warmblood" },
  { slug: "swedish-warmblood", name: "Swedish Warmblood", group: "warmblood" },
  { slug: "danish-warmblood", name: "Danish Warmblood", group: "warmblood" },
  { slug: "irish-sport-horse", name: "Irish Sport Horse", group: "warmblood" },
  { slug: "irish-draught", name: "Irish Draught", group: "warmblood" },
  { slug: "thoroughbred", name: "Thoroughbred", group: "hotblood" },
  { slug: "arabian", name: "Arabian", group: "hotblood" },
  { slug: "anglo-arab", name: "Anglo-Arab", group: "hotblood" },
  { slug: "akhal-teke", name: "Akhal-Teke", group: "hotblood" },
  { slug: "andalusian", name: "Andalusian", group: "baroque" },
  { slug: "pura-raza-espanola", name: "Pura Raza Española (PRE)", group: "baroque" },
  { slug: "lusitano", name: "Lusitano", group: "baroque" },
  { slug: "friesian", name: "Friesian", group: "baroque" },
  { slug: "lipizzaner", name: "Lipizzaner", group: "baroque" },
  { slug: "quarter-horse", name: "American Quarter Horse", group: "western" },
  { slug: "paint-horse", name: "American Paint Horse", group: "western" },
  { slug: "appaloosa", name: "Appaloosa", group: "western" },
  { slug: "mustang", name: "Mustang", group: "western" },
  { slug: "morgan", name: "Morgan", group: "western" },
  { slug: "criollo", name: "Criollo", group: "western" },
  { slug: "tennessee-walking-horse", name: "Tennessee Walking Horse", group: "gaited" },
  { slug: "paso-fino", name: "Paso Fino", group: "gaited" },
  { slug: "mangalarga-marchador", name: "Mangalarga Marchador", group: "gaited" },
  { slug: "icelandic", name: "Icelandic Horse", group: "gaited" },
  { slug: "standardbred", name: "Standardbred", group: "hotblood" },
  { slug: "haflinger", name: "Haflinger", group: "pony" },
  { slug: "fjord", name: "Norwegian Fjord", group: "pony" },
  { slug: "connemara", name: "Connemara", group: "pony" },
  { slug: "welsh", name: "Welsh Pony and Cob", group: "pony" },
  { slug: "new-forest", name: "New Forest Pony", group: "pony" },
  { slug: "shetland", name: "Shetland Pony", group: "pony" },
  { slug: "german-riding-pony", name: "German Riding Pony", group: "pony" },
  { slug: "gypsy-cob", name: "Gypsy Cob", group: "draft" },
  { slug: "clydesdale", name: "Clydesdale", group: "draft" },
  { slug: "percheron", name: "Percheron", group: "draft" },
  { slug: "shire", name: "Shire", group: "draft" },
  { slug: "camargue", name: "Camargue", group: "other" },
  { slug: "other", name: "Other breed", group: "other" },
] as const;
export type Breed = (typeof BREEDS)[number]["slug"];

const BREED_NAMES: ReadonlyMap<string, string> = new Map(BREEDS.map((b) => [b.slug, b.name]));

export const isBreed = (value: unknown): value is Breed =>
  typeof value === "string" && BREED_NAMES.has(value);

/** A breed's name, or the slug itself for breeds we don't know. */
export const breedName = (slug: string): string => BREED_NAMES.get(slug) ?? slug;

/**
 * Countries a listing can be in (ISO 3166-1 alpha-2). Their names come from
 * `Intl.DisplayNames` in the visitor's language.
 */
export const COUNTRIES = (
  "AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD " +
  "CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA " +
  "GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH " +
  "KI KM KN KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MR MT MU " +
  "MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW " +
  "SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW " +
  "TZ UA UG US UY UZ VC VE VN VU WS XK YE ZA ZM ZW"
).split(" ");

export const isCountry = (value: unknown): value is string =>
  typeof value === "string" && COUNTRIES.includes(value);
