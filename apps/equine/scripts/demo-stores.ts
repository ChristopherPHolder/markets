/**
 * Generates `migrations/0004_demo_stores.sql`: the demo sellers' stores (cover, about text),
 * their horses (for sale or not) with competition records, and their news. Like
 * `demo-data.ts`, everything is fictional and flagged by its seller's `demo = 1`; photos
 * are freely licensed Wikimedia Commons images, credited where they appear.
 *
 * Event names are made up or generic ("Springpferdeprüfung, Lüneburg"); no result claims a
 * real show's records.
 *
 *   pnpm demo-stores
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Currency, toEur } from "../shared/currency.ts";
import type { Locale } from "../shared/locales.ts";
import type { Color, Discipline, HorseRole, Sex } from "../shared/vocabulary.ts";

interface Photo {
  readonly card: string;
  readonly full: string;
  readonly author: string;
  readonly license: string;
  readonly source: string;
}

const PHOTOS: Record<string, Photo> = JSON.parse(
  readFileSync(join(import.meta.dirname, "demo-photos.json"), "utf8"),
);

const photo = (key: string): Photo => {
  const p = PHOTOS[key];
  if (!p) throw new Error(`Unknown photo ${key}`);
  return p;
};

/** Commons' image URLs come with tracking parameters; the image is the same without them. */
const clean = (url: string) => url.split("?")[0]!;

const credit = (p: Photo) => ({ author: p.author, license: p.license, source: p.source });

interface StoreProfile {
  readonly seller: string;
  readonly language: Locale;
  readonly tagline?: string;
  readonly bio?: string;
  readonly cover?: string;
  readonly region?: string;
  readonly city?: string;
  readonly founded?: number;
}

interface Result {
  readonly date: string;
  readonly event: string;
  readonly country: string;
  readonly discipline: Discipline;
  readonly className?: string;
  readonly placing?: number;
  readonly score?: string;
}

interface DemoHorse {
  readonly seller: string;
  readonly slug: string;
  readonly name: string;
  readonly role: HorseRole;
  readonly breed: string;
  readonly studbook?: string;
  readonly sex: Sex;
  readonly birthYear: number;
  readonly heightCm?: number;
  readonly color?: Color;
  readonly sire?: string;
  readonly dam?: string;
  readonly damSire?: string;
  readonly disciplines?: ReadonlyArray<Discipline>;
  readonly language: Locale;
  readonly description: string;
  readonly photos?: ReadonlyArray<string>;
  /** The slug of this horse's listing in 0002, if it is for sale. */
  readonly listing?: string;
  readonly results?: ReadonlyArray<Result>;
}

interface DemoPost {
  readonly seller: string;
  readonly slug: string;
  readonly language: Locale;
  readonly title: string;
  readonly body: string;
  readonly photo?: string;
  readonly horse?: string;
  readonly date: string;
}

interface DemoListing {
  readonly slug: string;
  readonly seller: string;
  readonly category: "tack" | "transport";
  readonly language: Locale;
  readonly title: string;
  readonly description: string;
  readonly price: number;
  readonly currency: Currency;
  readonly country: string;
  readonly region: string;
  readonly photo?: string;
  readonly date: string;
}

const STORES: ReadonlyArray<StoreProfile> = [
  {
    seller: "demo-heidetal",
    language: "de",
    tagline: "Holsteiner Springpferde aus der Lüneburger Heide",
    bio: "Seit 1987 züchten wir in dritter Generation Holsteiner Springpferde. Auf 60 Hektar Weide wachsen unsere Fohlen in der Herde auf, bevor sie bei uns behutsam angeritten und im Sport vorgestellt werden.\n\nUnser Deckhengst Corvin H steht Züchtern im Natursprung und per Frischsamen zur Verfügung.",
    cover: "stud-hills",
    region: "Niedersachsen",
    city: "Lüneburg",
    founded: 1987,
  },
  {
    seller: "demo-los-olivos",
    language: "es",
    tagline: "Pura Raza Española criado en la dehesa",
    bio: "Yeguada familiar en la campiña sevillana. Criamos caballos PRE de morfología funcional y buen carácter, aptos para la doma clásica y la alta escuela.\n\nNuestros potros crecen en libertad en la dehesa hasta los tres años.",
    cover: "dehesa-stream",
    region: "Andalucía",
    city: "Sevilla",
    founded: 1994,
  },
  {
    seller: "demo-sorraia",
    language: "pt",
    tagline: "Cavalos Lusitanos do Ribatejo",
    bio: "Criamos cavalos Lusitanos há três gerações, com éguas de linhas tradicionais e garanhões aprovados para ensino e equitação de trabalho.\n\nRecebemos visitas com marcação e organizamos o transporte para toda a Europa.",
    cover: "dehesa-reservoir",
    region: "Ribatejo",
    city: "Coruche",
    founded: 1978,
  },
  {
    seller: "demo-pod-lipami",
    language: "pl",
    tagline: "Hodowla koni trakeńskich w Wielkopolsce",
    bio: "Od ponad dwudziestu lat hodujemy konie trakeńskie z myślą o ujeżdżeniu. Źrebięta wychowują się w stadzie na pastwiskach, a młode konie zajeżdżamy spokojnie i bez pośpiechu.",
    cover: "stud-pasture",
    region: "Wielkopolska",
    founded: 2003,
  },
  {
    seller: "demo-al-nakheel",
    language: "en",
    tagline: "Straight Egyptian and endurance Arabians",
    bio: "A small family stud in Al Ain, breeding Arabians for the show ring and for endurance. Our horses are raised on the oasis and conditioned in the desert.\n\nWe welcome visitors by appointment and ship worldwide.",
    cover: "arabian-stud-cover",
    region: "Abu Dhabi",
    city: "Al Ain",
    founded: 2001,
  },
  {
    seller: "demo-fjalla",
    language: "en",
    tagline: "Icelandic horses from the north of Iceland",
    bio: "We breed and train five-gaited Icelandic horses on a farm below the mountains of Skagafjörður. Every horse we sell has been ridden in the highlands, and we arrange export to mainland Europe.",
    cover: "icelandic-herd-2",
    region: "Norðurland vestra",
    founded: 1999,
  },
  {
    seller: "demo-bois-joli",
    language: "fr",
    tagline: "Élevage et valorisation de chevaux de sport en Normandie",
    bio: "Nous élevons des Selle Français destinés au saut d'obstacles et au complet, que nous valorisons nous-mêmes en Cycles Classiques avant de les confier à leurs nouveaux cavaliers.",
    cover: "paddock-trees",
    region: "Normandie",
    city: "Caen",
    founded: 1996,
  },
  {
    seller: "demo-glenmore",
    language: "en",
    tagline: "Event horses and retrained racehorses",
    bio: "We find, retrain and produce horses for eventing, many of them straight off the track. Every horse is hacked out, hunted and jumped cross-country before we sell it.",
    cover: "jump-paddock",
    region: "County Kildare",
    founded: 2011,
  },
  {
    seller: "demo-de-linde",
    language: "nl",
    tagline: "Friese paarden, trailers en materiaal",
    cover: "paddock-chestnut",
    region: "Friesland",
    city: "Sneek",
    founded: 2008,
  },
  {
    seller: "demo-lone-oak",
    language: "en",
    tagline: "Breeding and retraining in Wyoming and Kentucky",
    cover: "paddock-fields",
    region: "Wyoming",
    founded: 1985,
  },
  {
    seller: "demo-la-quercia",
    language: "it",
    tagline: "Maneggio e pony club in Toscana",
    cover: "paddock-pony",
    region: "Toscana",
    city: "Siena",
  },
  {
    seller: "demo-lindenhof",
    language: "de",
    tagline: "Pensionsstall und Freizeitreiterhof",
    cover: "paddock-essex",
    region: "Oberösterreich",
  },
  { seller: "demo-manade", language: "fr", region: "Camargue" },
  { seller: "demo-el-mirador", language: "es", region: "Jalisco", city: "Tlaquepaque" },
  {
    seller: "demo-sellerie-martin",
    language: "fr",
    tagline: "Selles et harnachement d'occasion, révisés à l'atelier",
    bio: "Notre atelier de sellerie reprend, révise et ajuste des selles d'occasion de toutes marques. Chaque selle est vendue avec un contrôle de l'arçon et un rembourrage adapté.",
    cover: "school-saddle",
    region: "Île-de-France",
    city: "Chantilly",
    founded: 1972,
  },
  {
    seller: "demo-horsebox-hub",
    language: "en",
    tagline: "Used horseboxes and trailers, inspected and serviced",
    bio: "Every trailer and horsebox we sell has its floor, brakes and partitions checked in our workshop, and comes with a three-month warranty.",
    cover: "trailer-row",
    region: "Gloucestershire",
    founded: 2014,
  },
  { seller: "demo-whitfield", language: "en" },
  { seller: "demo-lindqvist", language: "sv" },
];

const HORSES: ReadonlyArray<DemoHorse> = [
  // Heidetal Sporthorses
  {
    seller: "demo-heidetal",
    slug: "corvin-h",
    name: "Corvin H",
    role: "stallion",
    breed: "holsteiner",
    studbook: "Holsteiner Verband",
    sex: "stallion",
    birthYear: 2010,
    heightCm: 170,
    color: "grey",
    sire: "Cornelius H",
    dam: "Viola",
    damSire: "Valentin H",
    disciplines: ["show-jumping", "breeding"],
    language: "de",
    description:
      "Unser Deckhengst: großrahmig, mit enormem Vermögen und viel Vorsicht am Sprung. Erfolgreich bis 1,45 m, seit 2020 ausschließlich in der Zucht.\n\nSeine Nachkommen fallen durch Rittigkeit und gute Grundgangarten auf. Decktaxe auf Anfrage.",
    results: [
      {
        date: "2019-08-17",
        event: "Großer Preis, Winsen",
        country: "DE",
        discipline: "show-jumping",
        className: "1,45 m",
        placing: 2,
        score: "0 / 41,28 s",
      },
      {
        date: "2019-06-02",
        event: "Springturnier, Verden",
        country: "DE",
        discipline: "show-jumping",
        className: "1,40 m",
        placing: 1,
        score: "0 / 38,91 s",
      },
      {
        date: "2018-09-09",
        event: "Springturnier, Buchholz",
        country: "DE",
        discipline: "show-jumping",
        className: "1,40 m",
        placing: 4,
        score: "4 / 72,10 s",
      },
      {
        date: "2017-05-21",
        event: "Springpferdeprüfung, Elmshorn",
        country: "DE",
        discipline: "show-jumping",
        className: "Klasse M*",
        placing: 1,
        score: "8,7",
      },
    ],
  },
  {
    seller: "demo-heidetal",
    slug: "ramira",
    name: "Ramira",
    role: "broodmare",
    breed: "holsteiner",
    studbook: "Holsteiner Verband",
    sex: "mare",
    birthYear: 2008,
    heightCm: 166,
    color: "chestnut",
    sire: "Lancer H",
    dam: "Gesa",
    disciplines: ["breeding"],
    language: "de",
    description:
      "Staatsprämienstute und Mutter von Carla H. Ramira bringt verlässlich vermögende, gutmütige Fohlen; 2026 hat sie ein Hengstfohlen von Corvin H bekommen.",
    photos: ["mare-foal-chestnut"],
  },
  {
    seller: "demo-heidetal",
    slug: "carla-h",
    name: "Carla H",
    role: "sport",
    breed: "holsteiner",
    studbook: "Holsteiner Verband",
    sex: "mare",
    birthYear: 2019,
    heightCm: 168,
    color: "grey",
    sire: "Corvin H",
    dam: "Ramira",
    damSire: "Lancer H",
    disciplines: ["show-jumping"],
    language: "de",
    description:
      "Unsere Nachwuchshoffnung aus eigener Zucht: Carla springt mit viel Übersicht und Technik und hat ihre ersten Springpferdeprüfungen gewonnen.",
    photos: ["holsteiner-grey"],
    listing: "holsteiner-stute-springpferd",
    results: [
      {
        date: "2026-09-13",
        event: "Stilspringprüfung, Lüneburg",
        country: "DE",
        discipline: "show-jumping",
        className: "Klasse L",
        placing: 1,
        score: "8,5",
      },
      {
        date: "2026-07-05",
        event: "Reitturnier, Verden",
        country: "DE",
        discipline: "show-jumping",
        className: "Klasse A**",
        placing: 3,
        score: "8,2",
      },
      {
        date: "2026-05-24",
        event: "Reitturnier, Celle",
        country: "DE",
        discipline: "show-jumping",
        className: "Klasse A*",
        placing: 2,
        score: "8,0",
      },
    ],
  },
  {
    seller: "demo-heidetal",
    slug: "lordano-h",
    name: "Lordano H",
    role: "sport",
    breed: "holsteiner",
    studbook: "Holsteiner Verband",
    sex: "gelding",
    birthYear: 2016,
    heightCm: 170,
    color: "chestnut",
    sire: "Connor H",
    dam: "Lotti",
    damSire: "Lordan H",
    disciplines: ["show-jumping"],
    language: "de",
    description:
      "Erfahrener, fairer Parcourspartner mit Platzierungen bis 1,35 m, der auch Amateure sicher durch den Parcours trägt.",
    photos: ["holsteiner-chestnut"],
    listing: "holsteiner-wallach-springen-s",
    results: [
      {
        date: "2026-10-04",
        event: "Reitturnier, Lüneburg",
        country: "DE",
        discipline: "show-jumping",
        className: "1,35 m",
        placing: 2,
        score: "0 / 59,84 s",
      },
      {
        date: "2026-08-23",
        event: "Reitturnier, Bad Bevensen",
        country: "DE",
        discipline: "show-jumping",
        className: "1,30 m",
        placing: 1,
        score: "0 / 33,47 s",
      },
      {
        date: "2026-06-14",
        event: "Reitturnier, Uelzen",
        country: "DE",
        discipline: "show-jumping",
        className: "1,35 m",
        placing: 5,
        score: "4 / 61,02 s",
      },
      {
        date: "2025-09-07",
        event: "Reitturnier, Lüneburg",
        country: "DE",
        discipline: "show-jumping",
        className: "1,30 m",
        placing: 3,
        score: "0 / 36,12 s",
      },
    ],
  },
  // Yeguada Los Olivos
  {
    seller: "demo-los-olivos",
    slug: "hispano-lo",
    name: "Hispano LO",
    role: "stallion",
    breed: "pura-raza-espanola",
    studbook: "ANCCE",
    sex: "stallion",
    birthYear: 2009,
    heightCm: 164,
    color: "grey",
    disciplines: ["dressage", "breeding"],
    language: "es",
    description:
      "Semental calificado, padre de Olivo LO y de buena parte de nuestra yeguada. Transmite carácter noble, buenos aires y una morfología muy funcional.\n\nDisponible para cubriciones con monta natural y semen refrigerado.",
    photos: ["pre-head-1", "pre-head-2"],
    results: [
      {
        date: "2017-11-18",
        event: "Concurso morfológico regional, Sevilla",
        country: "ES",
        discipline: "breeding",
        className: "Sementales adultos",
        placing: 1,
        score: "80,2",
      },
      {
        date: "2016-11-19",
        event: "Concurso morfológico regional, Sevilla",
        country: "ES",
        discipline: "breeding",
        className: "Sementales 6–7 años",
        placing: 2,
        score: "78,9",
      },
    ],
  },
  {
    seller: "demo-los-olivos",
    slug: "olivo-lo",
    name: "Olivo LO",
    role: "stallion",
    breed: "pura-raza-espanola",
    studbook: "ANCCE",
    sex: "stallion",
    birthYear: 2015,
    heightCm: 163,
    color: "grey",
    sire: "Hispano LO",
    dam: "Gitana LO",
    disciplines: ["dressage", "working-equitation", "breeding"],
    language: "es",
    description:
      "Hijo de Hispano LO y Gitana LO, formado en alta escuela. Campeón de su sección en el concurso morfológico de 2025.",
    photos: ["pre-grey"],
    listing: "semental-pre-tordo-alta-escuela",
    results: [
      {
        date: "2026-10-11",
        event: "Concurso de doma clásica, Écija",
        country: "ES",
        discipline: "dressage",
        className: "San Jorge",
        placing: 2,
        score: "68,4 %",
      },
      {
        date: "2025-11-15",
        event: "Concurso morfológico regional, Sevilla",
        country: "ES",
        discipline: "breeding",
        className: "Sementales 9–10 años",
        placing: 1,
        score: "79,6",
      },
      {
        date: "2025-05-03",
        event: "Concurso de doma clásica, Córdoba",
        country: "ES",
        discipline: "dressage",
        className: "San Jorge",
        placing: 4,
        score: "66,1 %",
      },
    ],
  },
  {
    seller: "demo-los-olivos",
    slug: "gitana-lo",
    name: "Gitana LO",
    role: "broodmare",
    breed: "pura-raza-espanola",
    studbook: "ANCCE",
    sex: "mare",
    birthYear: 2007,
    heightCm: 158,
    color: "grey",
    disciplines: ["breeding"],
    language: "es",
    description:
      "Una de nuestras yeguas fundadoras, madre de Olivo LO. Tranquila, muy maternal y con unos aires excepcionales.",
    photos: ["andalusian-grey"],
  },
  {
    seller: "demo-los-olivos",
    slug: "oro-lo",
    name: "Oro LO",
    role: "youngster",
    breed: "pura-raza-espanola",
    studbook: "ANCCE",
    sex: "stallion",
    birthYear: 2020,
    heightCm: 160,
    color: "palomino",
    sire: "Hispano LO",
    dam: "Olivia LO",
    disciplines: ["dressage", "baroque"],
    language: "es",
    description: "Potro palomino iniciado en doma clásica, con un carácter excelente.",
    photos: ["pre-palomino"],
    listing: "potro-pre-palomino-doma",
  },
  // Coudelaria Vale do Sorraia
  {
    seller: "demo-sorraia",
    slug: "fado-do-sorraia",
    name: "Fado do Sorraia",
    role: "stallion",
    breed: "lusitano",
    studbook: "APSL",
    sex: "stallion",
    birthYear: 2016,
    heightCm: 162,
    color: "cremello",
    sire: "Ourives do Sorraia",
    dam: "Bonita do Sorraia",
    damSire: "Zimbro do Sorraia",
    disciplines: ["dressage", "baroque", "working-equitation"],
    language: "pt",
    description:
      "Garanhão aprovado com piaffe, passage e mudanças de pé a tempo, apresentado em provas de equitação de trabalho e de ensino.",
    photos: ["lusitano", "lusitano-2", "lusitano-3"],
    listing: "garanhao-lusitano-ensino",
    results: [
      {
        date: "2026-09-27",
        event: "Concurso de Equitação de Trabalho, Benavente",
        country: "PT",
        discipline: "working-equitation",
        className: "Prova de Ensino",
        placing: 2,
        score: "71,3 %",
      },
      {
        date: "2026-06-21",
        event: "Concurso de Dressage, Coruche",
        country: "PT",
        discipline: "dressage",
        className: "Prix St. Georges",
        placing: 1,
        score: "69,2 %",
      },
      {
        date: "2026-04-12",
        event: "Concurso de Dressage, Santarém",
        country: "PT",
        discipline: "dressage",
        className: "Prix St. Georges",
        placing: 3,
        score: "67,9 %",
      },
    ],
  },
  {
    seller: "demo-sorraia",
    slug: "bonita-do-sorraia",
    name: "Bonita do Sorraia",
    role: "broodmare",
    breed: "lusitano",
    studbook: "APSL",
    sex: "mare",
    birthYear: 2006,
    heightCm: 157,
    color: "grey",
    damSire: "Zimbro do Sorraia",
    disciplines: ["breeding"],
    language: "pt",
    description: "Égua de linhas tradicionais, mãe de Fado do Sorraia. Teve uma poldra em 2026.",
    photos: ["mare-foal-azores"],
  },
  {
    seller: "demo-sorraia",
    slug: "xadrez-do-sorraia",
    name: "Xadrez do Sorraia",
    role: "youngster",
    breed: "lusitano",
    studbook: "APSL",
    sex: "gelding",
    birthYear: 2021,
    heightCm: 160,
    color: "grey",
    sire: "Fado do Sorraia",
    disciplines: ["dressage", "working-equitation"],
    language: "pt",
    description:
      "Cavalo jovem em início de ensino, com muito boa cabeça. Fica connosco para continuar a formação.",
    photos: ["lusitano-dapple"],
  },
  {
    seller: "demo-sorraia",
    slug: "ourives-do-sorraia",
    name: "Ourives do Sorraia",
    role: "retired",
    breed: "lusitano",
    studbook: "APSL",
    sex: "stallion",
    birthYear: 2002,
    color: "chestnut",
    disciplines: ["working-equitation", "breeding"],
    language: "pt",
    description:
      "O garanhão que fundou a nossa linha de ensino, pai de Fado do Sorraia. Hoje descansa na coudelaria.",
    photos: ["lusitano-chestnut"],
    results: [
      {
        date: "2012-09-30",
        event: "Concurso de Equitação de Trabalho, Benavente",
        country: "PT",
        discipline: "working-equitation",
        className: "Prova Completa",
        placing: 1,
        score: "254 pts",
      },
    ],
  },
  // Stajnia Pod Lipami
  {
    seller: "demo-pod-lipami",
    slug: "lipiec",
    name: "Lipiec",
    role: "stallion",
    breed: "trakehner",
    studbook: "PZHK",
    sex: "stallion",
    birthYear: 2012,
    heightCm: 168,
    color: "chestnut",
    disciplines: ["dressage", "breeding"],
    language: "pl",
    description:
      "Ogier kryjący po sukcesach w ujeżdżeniu na poziomie Grand Prix. Przekazuje potomstwu elastyczny ruch i świetną psychikę.",
    results: [
      {
        date: "2022-08-20",
        event: "Zawody w ujeżdżeniu, Poznań",
        country: "PL",
        discipline: "dressage",
        className: "Grand Prix",
        placing: 3,
        score: "68,9 %",
      },
      {
        date: "2022-05-14",
        event: "Zawody w ujeżdżeniu, Leszno",
        country: "PL",
        discipline: "dressage",
        className: "Intermédiaire II",
        placing: 1,
        score: "70,4 %",
      },
    ],
  },
  {
    seller: "demo-pod-lipami",
    slug: "lipa",
    name: "Lipa",
    role: "broodmare",
    breed: "trakehner",
    studbook: "PZHK",
    sex: "mare",
    birthYear: 2011,
    heightCm: 164,
    color: "black",
    damSire: "Kasztan",
    disciplines: ["breeding"],
    language: "pl",
    description: "Klacz matka po Kasztanie, w 2026 urodziła ogierka po Lipcu.",
    photos: ["mare-foal-black"],
  },
  {
    seller: "demo-pod-lipami",
    slug: "lazur",
    name: "Lazur",
    role: "youngster",
    breed: "trakehner",
    studbook: "PZHK",
    sex: "stallion",
    birthYear: 2026,
    color: "chestnut",
    sire: "Lipiec",
    dam: "Lipa",
    damSire: "Kasztan",
    disciplines: ["dressage", "breeding"],
    language: "pl",
    description: "Tegoroczny ogierek po Lipcu i Lipie.",
    photos: ["trakehner-foal"],
    listing: "zrebak-trakenski-hodowla",
  },
  // Al Nakheel Stud
  {
    seller: "demo-al-nakheel",
    slug: "nakheel-zahir",
    name: "Nakheel Zahir",
    role: "stallion",
    breed: "arabian",
    studbook: "UAE Arabian Horse Stud Book",
    sex: "stallion",
    birthYear: 2011,
    heightCm: 153,
    color: "bay",
    disciplines: ["endurance", "breeding"],
    language: "en",
    description:
      "Our senior stallion: a classic head, a big trot and the heart of an endurance horse. His offspring have completed rides up to 160 km.",
    photos: ["arabian-head"],
  },
  {
    seller: "demo-al-nakheel",
    slug: "nakheel-sahra",
    name: "Nakheel Sahra",
    role: "broodmare",
    breed: "arabian",
    studbook: "UAE Arabian Horse Stud Book",
    sex: "mare",
    birthYear: 2009,
    color: "grey",
    disciplines: ["breeding"],
    language: "en",
    description: "Straight Egyptian broodmare, dam of Nakheel Reem.",
    photos: ["arabian-mare-foal"],
  },
  {
    seller: "demo-al-nakheel",
    slug: "nakheel-noor",
    name: "Nakheel Noor",
    role: "broodmare",
    breed: "arabian",
    studbook: "UAE Arabian Horse Stud Book",
    sex: "mare",
    birthYear: 2014,
    color: "grey",
    disciplines: ["breeding"],
    language: "en",
    description: "A refined grey mare from our show lines, in foal to Nakheel Zahir for 2027.",
    photos: ["arabian-grey-mare"],
  },
  {
    seller: "demo-al-nakheel",
    slug: "nakheel-reem",
    name: "Nakheel Reem",
    role: "sport",
    breed: "arabian",
    studbook: "UAE Arabian Horse Stud Book",
    sex: "mare",
    birthYear: 2018,
    heightCm: 152,
    color: "bay",
    sire: "Nakheel Zahir",
    dam: "Nakheel Sahra",
    damSire: "Nakheel Bayan",
    disciplines: ["endurance", "breeding"],
    language: "en",
    description: "Endurance mare qualified to 120 km, with excellent recoveries.",
    photos: ["arabian"],
    listing: "arabian-endurance-mare-al-ain",
    results: [
      {
        date: "2026-02-14",
        event: "National endurance ride, Al Ain",
        country: "AE",
        discipline: "endurance",
        className: "120 km",
        placing: 4,
        score: "18,4 km/h",
      },
      {
        date: "2025-12-06",
        event: "National endurance ride, Abu Dhabi",
        country: "AE",
        discipline: "endurance",
        className: "120 km",
        placing: 7,
        score: "17,9 km/h",
      },
      {
        date: "2025-11-08",
        event: "Novice endurance ride, Al Ain",
        country: "AE",
        discipline: "endurance",
        className: "80 km",
        placing: 1,
        score: "19,2 km/h",
      },
    ],
  },
  // Fjallahestar
  {
    seller: "demo-fjalla",
    slug: "gloi-fra-fjalli",
    name: "Glói frá Fjalli",
    role: "sport",
    breed: "icelandic",
    studbook: "WorldFengur",
    sex: "gelding",
    birthYear: 2015,
    heightCm: 140,
    color: "chestnut",
    disciplines: ["gaited", "leisure"],
    language: "en",
    description: "A willing five-gaited gelding with a clear tölt, safe for the whole family.",
    photos: ["icelandic-winter", "icelandic-herd-1"],
    listing: "icelandic-gelding-five-gaited",
    results: [
      {
        date: "2026-06-20",
        event: "Sports competition, Sauðárkrókur",
        country: "IS",
        discipline: "gaited",
        className: "T3 tölt",
        placing: 2,
        score: "6.33",
      },
      {
        date: "2025-07-12",
        event: "Gæðingakeppni, Varmahlíð",
        country: "IS",
        discipline: "gaited",
        className: "B-flokkur",
        placing: 5,
        score: "8.41",
      },
    ],
  },
  {
    seller: "demo-fjalla",
    slug: "perla-fra-fjalli",
    name: "Perla frá Fjalli",
    role: "broodmare",
    breed: "icelandic",
    studbook: "WorldFengur",
    sex: "mare",
    birthYear: 2010,
    color: "dun",
    disciplines: ["breeding", "gaited"],
    language: "en",
    description:
      "First-prize breeding mare and the dam of three of our riding horses. Her 2026 foal is a colt.",
    photos: ["icelandic-mare-foal"],
  },
  // Haras du Bois Joli
  {
    seller: "demo-bois-joli",
    slug: "ondine-du-bois",
    name: "Ondine du Bois",
    role: "sport",
    breed: "selle-francais",
    studbook: "SF",
    sex: "mare",
    birthYear: 2017,
    heightCm: 166,
    color: "bay",
    sire: "Éclat du Bois",
    dam: "Perle du Bois",
    damSire: "Quartz du Bois",
    disciplines: ["show-jumping", "eventing"],
    language: "fr",
    description: "Jument respectueuse et dans le sang, classée en Cycles Classiques.",
    photos: ["selle-francais"],
    listing: "jument-selle-francais-cso",
    results: [
      {
        date: "2026-09-06",
        event: "Concours de saut d'obstacles, Falaise",
        country: "FR",
        discipline: "show-jumping",
        className: "Pro 2, 1,25 m",
        placing: 3,
        score: "0 pts / 64,7 s",
      },
      {
        date: "2026-07-19",
        event: "Concours de saut d'obstacles, Bayeux",
        country: "FR",
        discipline: "show-jumping",
        className: "Pro 2, 1,20 m",
        placing: 1,
        score: "0 pts / 31,2 s",
      },
      {
        date: "2026-05-10",
        event: "Concours complet, Lisieux",
        country: "FR",
        discipline: "eventing",
        className: "Amateur 1",
        placing: 6,
        score: "34,8",
      },
    ],
  },
  {
    seller: "demo-bois-joli",
    slug: "perle-du-bois",
    name: "Perle du Bois",
    role: "broodmare",
    breed: "selle-francais",
    studbook: "SF",
    sex: "mare",
    birthYear: 2009,
    color: "bay",
    sire: "Quartz du Bois",
    disciplines: ["breeding"],
    language: "fr",
    description: "Notre poulinière de tête, mère d'Ondine du Bois.",
    photos: ["mare-foal-river"],
  },
  // Glenmore Equestrian
  {
    seller: "demo-glenmore",
    slug: "kildare-flight",
    name: "Kildare Flight",
    role: "sport",
    breed: "thoroughbred",
    sex: "gelding",
    birthYear: 2020,
    heightCm: 163,
    color: "bay",
    disciplines: ["eventing", "racing"],
    language: "en",
    description: "Retrained from racing and now jumping round unaffiliated hunter trials.",
    photos: ["thoroughbred-bay"],
    listing: "thoroughbred-gelding-kildare-event-horse",
    results: [
      {
        date: "2026-10-18",
        event: "Hunter trial, County Kildare",
        country: "IE",
        discipline: "eventing",
        className: "1.00 m",
        placing: 1,
        score: "Clear, inside the time",
      },
      {
        date: "2026-09-20",
        event: "Hunter trial, County Meath",
        country: "IE",
        discipline: "eventing",
        className: "90 cm",
        placing: 2,
        score: "Clear, 3 time faults",
      },
    ],
  },
];

const POSTS: ReadonlyArray<DemoPost> = [
  {
    seller: "demo-heidetal",
    slug: "carla-h-gewinnt-in-lueneburg",
    language: "de",
    title: "Carla H gewinnt in Lüneburg",
    body: "Unsere siebenjährige Carla H hat am Wochenende die Stilspringprüfung der Klasse L in Lüneburg mit der Wertnote 8,5 gewonnen.\n\nWir freuen uns sehr über diese Entwicklung, die zeigt, wie viel in Corvins Nachkommen steckt.",
    photo: "holsteiner-grey",
    horse: "carla-h",
    date: "2026-09-15",
  },
  {
    seller: "demo-heidetal",
    slug: "fohlen-von-ramira",
    language: "de",
    title: "Ramira hat gefohlt",
    body: "Ramira hat in der Nacht zum 2. Mai ein kräftiges Hengstfohlen von Corvin H zur Welt gebracht. Mutter und Fohlen sind wohlauf und genießen schon die Weide.",
    photo: "mare-foal-chestnut",
    horse: "ramira",
    date: "2026-05-04",
  },
  {
    seller: "demo-los-olivos",
    slug: "cubriciones-2027-hispano-lo",
    language: "es",
    title: "Hispano LO, disponible para cubriciones en 2027",
    body: "Abrimos la temporada de cubriciones de 2027 con Hispano LO. Ofrecemos monta natural en la yeguada y semen refrigerado para toda Europa.\n\nEscríbenos para conocer las condiciones.",
    photo: "pre-head-1",
    horse: "hispano-lo",
    date: "2026-11-30",
  },
  {
    seller: "demo-los-olivos",
    slug: "olivo-lo-en-ecija",
    language: "es",
    title: "Olivo LO, segundo en Écija",
    body: "Olivo LO se clasificó segundo en el San Jorge del concurso de doma clásica de Écija, con un 68,4 %. Un gran resultado en su primera temporada a este nivel.",
    photo: "pre-grey",
    horse: "olivo-lo",
    date: "2026-10-13",
  },
  {
    seller: "demo-sorraia",
    slug: "fado-vence-em-coruche",
    language: "pt",
    title: "Fado do Sorraia vence em Coruche",
    body: "O Fado venceu o Prix St. Georges do concurso de dressage de Coruche com 69,2 %. É a sua primeira vitória a este nível.",
    photo: "lusitano-2",
    horse: "fado-do-sorraia",
    date: "2026-06-23",
  },
  {
    seller: "demo-sorraia",
    slug: "primavera-na-coudelaria",
    language: "pt",
    title: "Primavera na coudelaria",
    body: "Nasceram este ano seis poldros na coudelaria, entre eles uma poldra da Bonita. As éguas e as crias já estão no campo.",
    photo: "mare-foal-azores",
    horse: "bonita-do-sorraia",
    date: "2026-04-28",
  },
  {
    seller: "demo-pod-lipami",
    slug: "nowy-zrebak-po-lipcu",
    language: "pl",
    title: "Nowy źrebak po Lipcu",
    body: "Lipa urodziła ogierka po naszym ogierze Lipcu. Lazur jest zdrowy, ciekawski i już biega po pastwisku.",
    photo: "trakehner-foal",
    horse: "lazur",
    date: "2026-05-18",
  },
  {
    seller: "demo-al-nakheel",
    slug: "breeding-season-2027",
    language: "en",
    title: "Nakheel Zahir: the 2027 breeding season",
    body: "Nakheel Zahir is available to approved mares for the 2027 season, by fresh and frozen semen. His daughters have now completed endurance rides up to 120 km.",
    photo: "arabian-head",
    horse: "nakheel-zahir",
    date: "2026-11-20",
  },
  {
    seller: "demo-fjalla",
    slug: "foals-of-2026",
    language: "en",
    title: "The foals of 2026",
    body: "Seven foals were born on the farm this summer, among them Perla's colt. They will spend their first winters out with the herd.",
    photo: "icelandic-mare-foal",
    horse: "perla-fra-fjalli",
    date: "2026-08-02",
  },
  {
    seller: "demo-bois-joli",
    slug: "ondine-sur-le-podium",
    language: "fr",
    title: "Ondine du Bois sur le podium à Falaise",
    body: "Ondine du Bois prend la troisième place de la Pro 2 à 1,25 m de Falaise, avec un parcours sans faute. Elle est à vendre pour poursuivre sa carrière.",
    photo: "selle-francais",
    horse: "ondine-du-bois",
    date: "2026-09-08",
  },
];

/** More for sale from the shops, so their stores aren't empty. */
const LISTINGS: ReadonlyArray<DemoListing> = [
  {
    slug: "filet-de-dressage-cuir",
    seller: "demo-sellerie-martin",
    category: "tack",
    language: "fr",
    title: "Filet de dressage en cuir avec mors",
    description:
      "Filet complet taille cheval, cuir souple entretenu, avec un mors en acier inoxydable. Rênes fournies.",
    price: 180,
    currency: "EUR",
    country: "FR",
    region: "Île-de-France",
    photo: "bit-closeup",
    date: "2026-12-10",
  },
  {
    slug: "selle-a-piquer-ancienne",
    seller: "demo-sellerie-martin",
    category: "tack",
    language: "fr",
    title: "Selle à piquer ancienne, pièce de collection",
    description:
      "Selle à piquer de manège classique, restaurée par notre atelier. Pour collectionneur ou décoration de sellerie.",
    price: 2_400,
    currency: "EUR",
    country: "FR",
    region: "Île-de-France",
    photo: "school-saddle",
    date: "2026-11-28",
  },
  {
    slug: "two-horse-trailer-serviced",
    seller: "demo-horsebox-hub",
    category: "transport",
    language: "en",
    title: "Two-horse trailer, serviced, new floor",
    description:
      "Rear-unload two-horse trailer with a front tack locker. New floor and tyres, brakes serviced, three-month warranty.",
    price: 6_450,
    currency: "GBP",
    country: "GB",
    region: "Gloucestershire",
    photo: "trailer",
    date: "2026-12-05",
  },
];

const q = (value: string | number | boolean | null | undefined): string => {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "boolean") return value ? "1" : "0";
  if (typeof value === "number") return String(value);
  return `'${value.replace(/'/g, "''")}'`;
};
const json = (value: unknown) => q(JSON.stringify(value));
const timestamp = (date: string) => q(`${date}T09:00:00.000Z`);

const lines: string[] = [
  "-- Demo stores: the demo sellers' store pages, horses, results and news.",
  "-- Generated by scripts/demo-stores.ts; do not edit by hand.",
  "",
];

for (const s of STORES) {
  const cover = s.cover ? photo(s.cover) : undefined;
  const set: Record<string, string> = {
    bio_language: q(s.language),
    tagline: q(s.tagline),
    cover: q(cover && clean(cover.full)),
    cover_credit: cover ? json(credit(cover)) : "NULL",
    region: q(s.region),
    city: q(s.city),
    founded: q(s.founded),
  };
  if (s.bio) set["bio"] = q(s.bio);
  lines.push(
    `UPDATE users SET ${Object.entries(set)
      .map(([k, v]) => `${k} = ${v}`)
      .join(", ")} WHERE id = ${q(s.seller)};`,
  );
}
lines.push("");

HORSES.forEach((h, position) => {
  const photos = (h.photos ?? []).map(photo);
  const columns: Record<string, string> = {
    user_id: q(h.seller),
    slug: q(h.slug),
    name: q(h.name),
    role: q(h.role),
    breed: q(h.breed),
    studbook: q(h.studbook),
    sex: q(h.sex),
    birth_year: q(h.birthYear),
    height_cm: q(h.heightCm),
    color: q(h.color),
    sire: q(h.sire),
    dam: q(h.dam),
    dam_sire: q(h.damSire),
    disciplines: json(h.disciplines ?? []),
    description: q(h.description),
    language: q(h.language),
    images: json(photos.map((p) => clean(p.full))),
    photo_credits: json(photos.map(credit)),
    position: q(position),
  };
  lines.push(
    `INSERT INTO horses (${Object.keys(columns).join(", ")}) VALUES (${Object.values(columns).join(", ")});`,
  );
  const horseId = `(SELECT id FROM horses WHERE user_id = ${q(h.seller)} AND slug = ${q(h.slug)})`;
  for (const r of h.results ?? []) {
    lines.push(
      `INSERT INTO horse_results (horse_id, date, event, country, discipline, class, placing, score) VALUES (${[
        horseId,
        q(r.date),
        q(r.event),
        q(r.country),
        q(r.discipline),
        q(r.className),
        q(r.placing),
        q(r.score),
      ].join(", ")});`,
    );
  }
  if (h.listing) {
    lines.push(
      `UPDATE listings SET horse_id = ${horseId}, horse_name = ${q(h.name)} WHERE slug = ${q(h.listing)};`,
    );
  }
});
lines.push("");

for (const p of POSTS) {
  const image = p.photo ? photo(p.photo) : undefined;
  const horseId = p.horse
    ? `(SELECT id FROM horses WHERE user_id = ${q(p.seller)} AND slug = ${q(p.horse)})`
    : "NULL";
  lines.push(
    `INSERT INTO posts (user_id, slug, title, body, language, image, photo_credits, horse_id, published_at) VALUES (${[
      q(p.seller),
      q(p.slug),
      q(p.title),
      q(p.body),
      q(p.language),
      q(image && clean(image.full)),
      json(image ? [credit(image)] : []),
      horseId,
      timestamp(p.date),
    ].join(", ")});`,
  );
}
lines.push("");

for (const l of LISTINGS) {
  const image = l.photo ? photo(l.photo) : undefined;
  const columns: Record<string, string> = {
    slug: q(l.slug),
    user_id: q(l.seller),
    category: q(l.category),
    title: q(l.title),
    description: q(l.description),
    language: q(l.language),
    price: q(l.price),
    currency: q(l.currency),
    price_eur: q(Math.round(toEur(l.price, l.currency))),
    country: q(l.country),
    region: q(l.region),
    condition: q("used"),
    images: json(image ? [clean(image.full)] : []),
    thumbnail: q(image && clean(image.card)),
    photo_credits: json(image ? [credit(image)] : []),
    demo: "1",
    created_at: timestamp(l.date),
    updated_at: timestamp(l.date),
  };
  lines.push(
    `INSERT INTO listings (${Object.keys(columns).join(", ")}) VALUES (${Object.values(columns).join(", ")});`,
  );
}

const out = join(import.meta.dirname, "../migrations/0004_demo_stores.sql");
writeFileSync(out, `${lines.join("\n")}\n`);
console.log(
  `Wrote ${STORES.length} stores, ${HORSES.length} horses, ${POSTS.length} posts and ${LISTINGS.length} listings to ${out}`,
);
