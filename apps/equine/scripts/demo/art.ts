/**
 * Studio product shots for the village's demo products, drawn as SVG: a seamless backdrop, a
 * soft floor shadow and the product, shaded with gradients like a catalogue photograph. One
 * drawing per department (some departments pick a variant from the product's name), tinted
 * with the product's colour; `seed` varies the backdrop and small details.
 */
import type { Department } from "../../shared/village.ts";

export interface ProductArtInput {
  readonly department: Department;
  readonly name: string;
  /** Free text, in any of the village's languages: "Navy", "Donkergroen", "Havane". */
  readonly colour?: string;
  readonly seed: number;
}

/** A product shot as a standalone SVG document, 800 × 1000 (4:5). */
export function productArt(input: ProductArtInput): string {
  const key = hash(`${input.department}|${input.name}|${input.seed}`);
  const rnd = mulberry32(key ^ Math.imul(input.seed + 1, 0x9e3779b1));
  const c = canvas(`a${key.toString(36)}`, rnd);
  const name = fold(input.name);
  const named = input.colour ? colourHex(input.colour) : undefined;
  const colour = named ?? pick(rnd, FALLBACK[input.department]);
  const matte = /\b(mat|matt|matte|opaco)\b/.test(fold(input.colour ?? ""));
  const object = DRAW[input.department]({ c, name, colour, matte });
  const backdrop = studio(c, colour);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">`,
    `<defs>${c.defs.join("")}</defs>`,
    backdrop,
    object,
    `</svg>`,
  ].join("");
}

// ---------------------------------------------------------------------------------------------
// Colour words

const COLOUR_WORDS: ReadonlyArray<readonly [string, ReadonlyArray<string>]> = [
  [
    "#1f2b45",
    [
      "navy",
      "navy blue",
      "marine",
      "marin",
      "bleu marine",
      "blu navy",
      "blu marino",
      "azul marino",
      "marinbla",
      "marineblauw",
      "marineblau",
      "dunkelblau",
      "donkerblauw",
      "bleu nuit",
      "blu scuro",
      "azul oscuro",
      "morkbla",
      "dark blue",
      "midnight",
    ],
  ],
  [
    "#1d1c1d",
    [
      "black",
      "schwarz",
      "zwart",
      "noir",
      "noire",
      "nero",
      "nera",
      "negro",
      "negra",
      "svart",
      "jet",
    ],
  ],
  [
    "#f2efe8",
    [
      "white",
      "weiss",
      "wit",
      "witte",
      "blanc",
      "blanche",
      "bianco",
      "bianca",
      "blanco",
      "blanca",
      "vit",
      "vitt",
    ],
  ],
  [
    "#ebe2cd",
    [
      "ivory",
      "off white",
      "gebroken wit",
      "ecru",
      "creme",
      "cream",
      "avorio",
      "marfil",
      "elfenben",
      "naturweiss",
      "wollweiss",
      "champagne",
      "natural",
    ],
  ],
  [
    "#54321f",
    [
      "havana",
      "havanna",
      "havane",
      "habana",
      "avana",
      "dark brown",
      "dunkelbraun",
      "donkerbruin",
      "marron fonce",
      "testa di moro",
      "chocolate",
      "schokolade",
      "mahogany",
      "mork brun",
    ],
  ],
  ["#9a5a2c", ["cognac", "tan", "conac", "whisky", "hazel", "chestnut", "fuchs"]],
  ["#6d4529", ["brown", "braun", "bruin", "brun", "brunt", "marron", "marrone", "mocha"]],
  [
    "#22392c",
    [
      "dark green",
      "bottle green",
      "hunter green",
      "forest green",
      "racing green",
      "dunkelgrun",
      "donkergroen",
      "flaschengrun",
      "tannengrun",
      "vert fonce",
      "vert bouteille",
      "verde scuro",
      "verde bottiglia",
      "verde oscuro",
      "verde botella",
      "morkgron",
      "flaskgron",
    ],
  ],
  [
    "#45634a",
    ["green", "grun", "groen", "vert", "verte", "verde", "gron", "olive", "oliv", "khaki"],
  ],
  [
    "#5b1f2b",
    [
      "bordeaux",
      "burgundy",
      "wine",
      "weinrot",
      "bordeauxrot",
      "wijnrood",
      "bordo",
      "burdeos",
      "granate",
      "vinrod",
      "claret",
      "maroon",
      "cherry",
    ],
  ],
  ["#9b2d2d", ["red", "rot", "rood", "rouge", "rosso", "rossa", "rojo", "roja", "rod"]],
  [
    "#3b3e43",
    [
      "anthracite",
      "anthrazit",
      "antraciet",
      "antracite",
      "antracita",
      "charcoal",
      "dark grey",
      "dark gray",
      "dunkelgrau",
      "donkergrijs",
      "graphite",
      "slate",
    ],
  ],
  ["#8b8d8f", ["grey", "gray", "grau", "grijs", "gris", "grigio", "grigia", "gra", "melange"]],
  [
    "#a8c1d9",
    [
      "light blue",
      "pale blue",
      "sky blue",
      "baby blue",
      "hellblau",
      "lichtblauw",
      "bleu clair",
      "bleu ciel",
      "azzurro",
      "celeste",
      "ljusbla",
    ],
  ],
  ["#2f4e7c", ["blue", "blau", "blauw", "bleu", "blu", "azul", "bla", "royal", "cobalt"]],
  ["#1f4d57", ["petrol", "petrolio", "petroleo", "petrole", "teal", "turquoise", "turkis"]],
  ["#d8c6a3", ["beige", "sand", "stone", "taupe", "nude", "camel", "sable", "sabbia", "arena"]],
  ["#c9a56b", ["blonde", "blond", "rubio", "biondo", "gold", "oro", "goud", "dore"]],
  ["#d6a3ac", ["pink", "rosa", "roze", "rose", "blush"]],
  [
    "#5b4170",
    ["purple", "lila", "paars", "violet", "viola", "morado", "lilla", "plum", "aubergine"],
  ],
  ["#bfc2c6", ["silver", "silber", "zilver", "argent", "argento", "plata"]],
  ["#c3d1bf", ["mint", "sage", "salbei"]],
  ["#d27f3a", ["orange", "arancione", "naranja"]],
  ["#e0bf4a", ["yellow", "gelb", "geel", "jaune", "giallo", "amarillo", "gul"]],
];

const COLOUR_INDEX: ReadonlyArray<readonly [string, string]> = COLOUR_WORDS.flatMap(
  ([hex, words]) => words.map((word) => [fold(word), hex] as const),
).sort((a, b) => b[0].length - a[0].length);

/** A colour word, in any of the village's languages, as a hex value; undefined when unknown. */
export function colourHex(text: string): string | undefined {
  const words = ` ${fold(text)} `;
  for (const [word, hex] of COLOUR_INDEX) if (words.includes(` ${word} `)) return hex;
  // Compounds such as "dunkelblaumeliert" or "nachtblau".
  for (const [word, hex] of COLOUR_INDEX) if (word.length >= 4 && words.includes(word)) return hex;
  return undefined;
}

/** Lower case, accents and punctuation removed: "Weiß" becomes "weiss". */
function fold(text: string): string {
  return text
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const LEATHER = ["#54321f", "#6d4529", "#2a1f1a", "#7b4a2a"];

const FALLBACK: Readonly<Record<Department, ReadonlyArray<string>>> = {
  saddles: LEATHER,
  "bridles-bits": LEATHER,
  "girths-pads": ["#1f2b45", "#1d1c1d", "#f2efe8", "#5b1f2b", "#22392c"],
  "boots-bandages": ["#1d1c1d", "#1f2b45", "#6d4529", "#3b3e43"],
  rugs: ["#1f2b45", "#22392c", "#5b1f2b", "#3b3e43"],
  "fly-protection": ["#8b8d8f", "#3b3e43", "#c9c1b2"],
  grooming: ["#9a6a3e", "#7b4f2c", "#b0804e"],
  helmets: ["#1f2b45", "#1d1c1d", "#3b3e43"],
  "show-wear": ["#1f2b45", "#1d1c1d", "#22392c"],
  breeches: ["#f2efe8", "#ebe2cd", "#d8c6a3"],
  "riding-boots": ["#1d1c1d", "#54321f"],
  "gloves-accessories": ["#1d1c1d", "#54321f", "#9a5a2c"],
  "feed-supplements": ["#45634a", "#1f2b45", "#5b1f2b", "#9a5a2c"],
  "first-aid": ["#2f6b4f", "#9b2d2d"],
  "stable-yard": ["#1f2b45", "#5b1f2b", "#22392c", "#1d1c1d"],
  "gifts-art": ["#9a5a2c", "#54321f", "#1f2b45"],
};

// ---------------------------------------------------------------------------------------------
// Colour arithmetic

type Rgb = readonly [number, number, number];

const rgb = (hex: string): Rgb => {
  let v = hex.replace("#", "");
  if (v.length === 3) v = v.replace(/./g, "$&$&");
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)) as unknown as Rgb;
};
const hexOf = ([r, g, b]: Rgb) =>
  `#${[r, g, b]
    .map((v) =>
      Math.round(Math.max(0, Math.min(255, v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
/** `a` moved toward `b` by `t` (0–1). */
const mix = (a: string, b: string, t: number): string => {
  const x = rgb(a);
  const y = rgb(b);
  return hexOf([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
};
const lum = (hex: string) => {
  const [r, g, b] = rgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};

const INK = "#120d0a";
const WHITE = "#ffffff";

/** A material's tones: base, two lights and two shadows, plus thread for its stitching. */
interface Tone {
  readonly base: string;
  readonly hi: string;
  readonly hi2: string;
  readonly lo: string;
  readonly lo2: string;
  readonly thread: string;
  readonly light: boolean;
}

function tone(base: string): Tone {
  const l = lum(base);
  const light = l > 0.72;
  const lift = l < 0.12 ? 0.2 : l < 0.3 ? 0.16 : 0.12;
  return {
    base,
    hi: light ? mix(base, WHITE, 0.6) : mix(base, WHITE, lift),
    hi2: light ? WHITE : mix(base, WHITE, lift * 2.2),
    lo: light ? mix(base, "#7d7266", 0.22) : mix(base, INK, 0.32),
    lo2: light ? mix(base, "#5d544a", 0.45) : mix(base, INK, 0.6),
    thread: light ? mix(base, "#6d6358", 0.45) : mix(base, "#efe4cf", l < 0.2 ? 0.42 : 0.55),
    light,
  };
}

/** A colour that sets off `base`: piping, binding, a contrast collar. */
function contrast(base: string, rnd: () => number): string {
  const l = lum(base);
  if (l > 0.72) return pick(rnd, ["#1f2b45", "#5b1f2b", "#22392c"]);
  return pick(rnd, ["#efe6d2", "#c9a56b", "#e9e4da"]);
}

// ---------------------------------------------------------------------------------------------
// Canvas: ids, gradients, filters

type Stop = readonly [number, string, number?];

interface Canvas {
  readonly defs: Array<string>;
  readonly rnd: () => number;
  id(): string;
  /** A linear gradient; coordinates are fractions of the shape's box unless `user`. */
  lin(
    stops: ReadonlyArray<Stop>,
    x1?: number,
    y1?: number,
    x2?: number,
    y2?: number,
    user?: boolean,
  ): string;
  rad(
    stops: ReadonlyArray<Stop>,
    cx?: number,
    cy?: number,
    r?: number,
    fx?: number,
    fy?: number,
    user?: boolean,
  ): string;
  blur(sd: number): string;
  /** A soft drop shadow, for a copy of the drawing placed behind it. */
  shade(sd: number, opacity: number): string;
  pattern(body: string, w: number, h: number, transform?: string): string;
}

function canvas(prefix: string, rnd: () => number): Canvas {
  let n = 0;
  const defs: Array<string> = [];
  const blurs = new Map<number, string>();
  const id = () => `${prefix}${(n++).toString(36)}`;
  const stops = (list: ReadonlyArray<Stop>) =>
    list
      .map(
        ([o, col, op]) =>
          `<stop offset="${o}" stop-color="${col}"${op === undefined ? "" : ` stop-opacity="${op}"`}/>`,
      )
      .join("");
  return {
    defs,
    rnd,
    id,
    lin(list, x1 = 0, y1 = 0, x2 = 0, y2 = 1, user = false) {
      const g = id();
      defs.push(
        `<linearGradient id="${g}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${user ? ` gradientUnits="userSpaceOnUse"` : ""}>${stops(list)}</linearGradient>`,
      );
      return `url(#${g})`;
    },
    rad(list, cx = 0.5, cy = 0.5, r = 0.5, fx = cx, fy = cy, user = false) {
      const g = id();
      defs.push(
        `<radialGradient id="${g}" cx="${cx}" cy="${cy}" r="${r}" fx="${fx}" fy="${fy}"${user ? ` gradientUnits="userSpaceOnUse"` : ""}>${stops(list)}</radialGradient>`,
      );
      return `url(#${g})`;
    },
    blur(sd) {
      let f = blurs.get(sd);
      if (!f) {
        f = id();
        blurs.set(sd, f);
        defs.push(
          `<filter id="${f}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${sd}"/></filter>`,
        );
      }
      return `url(#${f})`;
    },
    shade(sd, opacity) {
      const f = id();
      defs.push(
        `<filter id="${f}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="${sd}"/><feColorMatrix values="0 0 0 0 0.18 0 0 0 0 0.14 0 0 0 0 0.1 0 0 0 ${opacity} 0"/></filter>`,
      );
      return `url(#${f})`;
    },
    pattern(body, w, h, transform) {
      const p = id();
      defs.push(
        `<pattern id="${p}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"${transform ? ` patternTransform="${transform}"` : ""}>${body}</pattern>`,
      );
      return `url(#${p})`;
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Studio: backdrop, shadows, shared materials

const BACKDROPS: ReadonlyArray<readonly [string, string]> = [
  ["#f7f3ec", "#e6ddcf"], // ivory
  ["#f3ebdf", "#ddcdb7"], // sand
  ["#efede9", "#d6d2ca"], // stone
  ["#eef0e9", "#d4d9cc"], // sage
  ["#f5eeea", "#e2d4cc"], // blush
];

function studio(c: Canvas, colour: string): string {
  const r = c.rnd();
  let [top, bottom] = pick(c.rnd, BACKDROPS);
  const l = lum(colour);
  // A pale tint of the product now and then, when the product has a real colour.
  if (r < 0.3 && l > 0.08 && l < 0.7) {
    top = mix(colour, "#f6f3ee", 0.9);
    bottom = mix(colour, "#e4ddd2", 0.8);
  }
  // Light products want a deeper backdrop to stand out against.
  if (l > 0.72) {
    top = mix(top, "#d9d3c9", 0.35);
    bottom = mix(bottom, "#b9b1a5", 0.35);
  }
  const bg = c.lin([
    [0, top],
    [0.62, mix(top, bottom, 0.55)],
    [0.78, bottom],
    [1, mix(bottom, "#8f8576", 0.12)],
  ]);
  const glow = c.rad(
    [
      [0, WHITE, 0.55],
      [0.6, WHITE, 0.12],
      [1, WHITE, 0],
    ],
    0.5,
    0.42,
    0.62,
  );
  const vignette = c.rad(
    [
      [0.55, "#000", 0],
      [1, "#3b2f24", 0.14],
    ],
    0.5,
    0.46,
    0.8,
  );
  return `<g><rect width="800" height="1000" fill="${bg}"/><rect width="800" height="1000" fill="${glow}"/><rect width="800" height="1000" fill="${vignette}"/></g>`;
}

/** A soft shadow on the floor under an object resting at `y`. */
function floor(c: Canvas, cx: number, y: number, rx: number, k = 1): string {
  return (
    `<ellipse cx="${cx}" cy="${y + 6}" rx="${rx * 1.08}" ry="${Math.max(14, rx * 0.11)}" fill="#3a2e22" opacity="${0.2 * k}" filter="${c.blur(18)}"/>` +
    `<ellipse cx="${cx}" cy="${y}" rx="${rx * 0.86}" ry="${Math.max(6, rx * 0.045)}" fill="#24190f" opacity="${0.3 * k}" filter="${c.blur(6)}"/>`
  );
}

/** A shadow cast on the backdrop by something hanging in front of it. */
function wallShadow(c: Canvas, d: string, dx = 14, dy = 22, k = 1): string {
  return `<path d="${d}" fill="#2e241a" opacity="${0.22 * k}" transform="translate(${dx} ${dy})" filter="${c.blur(16)}"/>`;
}

const steel = (c: Canvas, user?: readonly [number, number, number, number]) =>
  c.lin(
    [
      [0, "#f7f8f8"],
      [0.22, "#b9bec3"],
      [0.45, "#eef0f1"],
      [0.62, "#8e959c"],
      [0.82, "#d9dcdf"],
      [1, "#6f767d"],
    ],
    ...((user ? [...user, true] : [0, 0, 1, 1, false]) as [
      number,
      number,
      number,
      number,
      boolean,
    ]),
  );

const brass = (c: Canvas, user?: readonly [number, number, number, number]) =>
  c.lin(
    [
      [0, "#fbefc4"],
      [0.25, "#c99a46"],
      [0.5, "#f3dc9a"],
      [0.72, "#a87a2f"],
      [1, "#e2c27a"],
    ],
    ...((user ? [...user, true] : [0, 0, 1, 1, false]) as [
      number,
      number,
      number,
      number,
      boolean,
    ]),
  );

/** A stitched strap along a path: rim, leather, a seam of thread at each edge, highlight. */
function strap(
  d: string,
  w: number,
  t: Tone,
  opts: { stitch?: boolean; sheen?: number } = {},
): string {
  const { stitch = true, sheen = 0.35 } = opts;
  const line = `fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  const dashed = `fill="none" stroke-linecap="butt" stroke-linejoin="round"`;
  return (
    `<path d="${d}" ${line} stroke="${t.lo2}" stroke-width="${w + 3}"/>` +
    `<path d="${d}" ${line} stroke="${t.base}" stroke-width="${w}"/>` +
    (stitch && w >= 12
      ? `<path d="${d}" ${dashed} stroke="${t.thread}" stroke-width="${w - 6}" stroke-dasharray="5 4" opacity="0.9"/>` +
        `<path d="${d}" ${line} stroke="${t.base}" stroke-width="${w - 8.5}"/>`
      : "") +
    `<path d="${d}" ${line} stroke="${t.hi2}" stroke-width="${Math.max(1.5, w * 0.22)}" opacity="${sheen}" transform="translate(-${w * 0.14} -${w * 0.14})"/>`
  );
}

/** A dashed seam following `d`, shrunk toward (cx, cy) so it runs just inside the edge. */
function seam(
  d: string,
  colour: string,
  cx: number,
  cy: number,
  s: number,
  w = 2,
  dash = "7 5",
): string {
  return `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-dasharray="${dash}" stroke-linecap="round" opacity="0.85" transform="translate(${cx} ${cy}) scale(${s}) translate(${-cx} ${-cy})"/>`;
}

/** A tilt around (cx, cy), up to `max` degrees, from the seed. */
function tilt(c: Canvas, max: number, cx = 400, cy = 520): string {
  const a = (c.rnd() * 2 - 1) * max;
  return `rotate(${a.toFixed(2)} ${cx} ${cy})`;
}

// ---------------------------------------------------------------------------------------------
// Drawings

interface Job {
  readonly c: Canvas;
  /** Folded product name, for picking a variant. */
  readonly name: string;
  readonly colour: string;
  readonly matte: boolean;
}

const has = (name: string, words: ReadonlyArray<string>) =>
  words.some((w) => ` ${name} `.includes(` ${w}`) || name.includes(w));

// --- saddles ---------------------------------------------------------------------------------

function saddle({ c, colour }: Job): string {
  const t = tone(colour);
  const ironT = c.rnd() < 0.5;
  const flapD =
    "M272 470 C238 560 206 650 214 730 C222 782 300 800 362 784 C424 766 462 704 472 640 C480 580 472 520 458 470 Z";
  const panelD =
    "M440 468 C520 470 600 462 628 438 C646 500 626 592 566 640 C522 664 470 654 444 622 Z";
  const seatD =
    "M200 425 C206 396 240 382 272 390 C306 400 334 432 404 442 C482 450 540 420 586 384 C606 368 634 364 644 380 C654 398 642 424 626 442 C590 466 520 480 455 480 L300 480 C258 477 222 462 200 440 Z";
  const skirtD =
    "M252 404 C290 410 324 438 336 474 C338 508 318 528 290 527 C262 522 248 492 248 456 Z";
  const blockD =
    "M286 498 C252 576 236 650 246 722 C254 738 272 738 276 720 C272 652 288 580 310 508 Z";
  const leather = c.lin([
    [0, t.hi],
    [0.35, t.base],
    [1, t.lo],
  ]);
  const flapFill = c.lin(
    [
      [0, t.hi],
      [0.45, t.base],
      [1, t.lo],
    ],
    0,
    0,
    0.4,
    1,
  );
  const seatFill = c.lin([
    [0, t.hi2],
    [0.3, t.hi],
    [0.75, t.base],
    [1, t.lo],
  ]);
  const sheen = c.rad(
    [
      [0, WHITE, 0.32],
      [1, WHITE, 0],
    ],
    0.5,
    0.5,
    0.5,
  );
  const iron = steel(c);
  const x = 301;
  const ironTop = 812;
  return (
    floor(c, 420, 912, 260) +
    `<g>` +
    `<path d="${panelD}" fill="${c.lin([
      [0, t.base],
      [1, t.lo2],
    ])}"/>` +
    seam(panelD, t.thread, 540, 540, 0.93) +
    `<path d="${flapD}" fill="${flapFill}"/>` +
    `<path d="${flapD}" fill="none" stroke="${t.lo2}" stroke-width="2.5" opacity="0.7"/>` +
    seam(flapD, t.thread, 340, 630, 0.94) +
    `<path d="${blockD}" fill="${c.lin(
      [
        [0, t.hi],
        [0.5, t.base],
        [1, t.lo2],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    `<path d="${seatD}" fill="${seatFill}"/>` +
    `<ellipse cx="420" cy="452" rx="120" ry="16" fill="${sheen}"/>` +
    `<path d="M214 446 C260 468 330 478 455 478 C530 476 590 462 628 440" fill="none" stroke="${t.lo2}" stroke-width="3" opacity="0.6"/>` +
    `<path d="M222 432 C268 452 340 462 452 462 C530 460 586 446 620 424" fill="none" stroke="${t.thread}" stroke-width="2" stroke-dasharray="6 5" opacity="0.8"/>` +
    `<path d="M592 386 C610 374 632 372 640 384" fill="none" stroke="${t.hi2}" stroke-width="4" stroke-linecap="round" opacity="0.5"/>` +
    `<path d="${skirtD}" fill="${leather}"/>` +
    seam(skirtD, t.thread, 292, 466, 0.86) +
    // Stirrup leather, run down to the iron.
    `<rect x="${x - 12}" y="505" width="24" height="${ironTop - 497}" rx="3" fill="${c.lin(
      [
        [0, t.lo],
        [0.4, t.hi],
        [1, t.lo],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    `<path d="M${x - 8} 512 V${ironTop - 6} M${x + 8} 512 V${ironTop - 6}" stroke="${t.thread}" stroke-width="1.6" stroke-dasharray="5 4" opacity="0.8"/>` +
    [560, 584, 608, 632]
      .map((y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${t.lo2}"/>`)
      .join("") +
    `<path d="${skirtD}" fill="none" stroke="${t.lo2}" stroke-width="2" opacity="0.5"/>` +
    // Iron.
    `<path fill-rule="evenodd" fill="${iron}" d="M${x - 26} ${ironTop} Q${x} ${ironTop - 10} ${x + 26} ${ironTop} L${x + 29} ${ironTop + 16} C${x + 52} ${ironTop + 32} ${x + 62} ${ironTop + 66} ${x + 60} ${ironTop + 92} L${x - 60} ${ironTop + 92} C${x - 62} ${ironTop + 66} ${x - 52} ${ironTop + 32} ${x - 29} ${ironTop + 16} Z M${x - 19} ${ironTop + 26} C${x - 42} ${ironTop + 40} ${x - 46} ${ironTop + 62} ${x - 46} ${ironTop + 76} L${x + 46} ${ironTop + 76} C${x + 46} ${ironTop + 62} ${x + 42} ${ironTop + 40} ${x + 19} ${ironTop + 26} Z"/>` +
    `<rect x="${x - 14}" y="${ironTop - 6}" width="28" height="9" rx="3" fill="${t.lo}"/>` +
    `<rect x="${x - 58}" y="${ironTop + 76}" width="116" height="${ironT ? 18 : 15}" rx="4" fill="#2b2b2d"/>` +
    `<path d="M${x - 50} ${ironTop + 85} H${x + 50}" stroke="#4a4a4e" stroke-width="2" stroke-dasharray="4 3"/>` +
    `</g>`
  );
}

// --- bridles and bits ------------------------------------------------------------------------

function bridle({ c, colour, name }: Job): string {
  const t = tone(colour);
  const metal = c.rnd() < 0.4 ? brass(c) : steel(c);
  const sparkle = c.rnd() < 0.5;
  const flash = has(name, ["combin", "flash", "anatom", "turia"]);
  const ring = (cx: number, cy: number) =>
    `<circle cx="${cx}" cy="${cy}" r="24" fill="none" stroke="${steel(c, [cx - 24, cy - 24, cx + 24, cy + 24])}" stroke-width="8"/>`;
  const buckle = (x: number, y: number, a = 0) =>
    `<rect x="${x - 13}" y="${y - 9}" width="26" height="18" rx="4" fill="none" stroke="${metal}" stroke-width="4.5" transform="rotate(${a} ${x} ${y})"/>`;
  const art =
    `<g transform="${tilt(c, 1.5, 400, 240)}">` +
    // Peg.
    `<ellipse cx="400" cy="214" rx="22" ry="22" fill="${c.rad(
      [
        [0, "#a8805a"],
        [1, "#5a3c22"],
      ],
      0.4,
      0.35,
      0.7,
    )}"/>` +
    // Throatlash, behind.
    strap("M302 280 C246 380 250 480 312 540", 12, tone(mix(colour, INK, 0.15)), {
      stitch: false,
    }) +
    strap("M498 280 C554 380 550 480 488 540", 12, tone(mix(colour, INK, 0.15)), {
      stitch: false,
    }) +
    // Reins.
    strap("M334 726 C312 820 352 912 400 914 C448 912 488 820 466 726", 18, t) +
    // Headpiece and cheeks.
    strap("M300 298 C304 214 496 214 500 298", 26, t) +
    strap("M300 296 L326 702", 22, t) +
    strap("M500 296 L474 702", 22, t) +
    // Noseband with its own headpiece.
    strap("M312 330 L338 552", 12, tone(mix(colour, INK, 0.1)), { stitch: false }) +
    strap("M488 330 L462 552", 12, tone(mix(colour, INK, 0.1)), { stitch: false }) +
    strap("M318 552 C360 580 440 580 482 552", 30, t) +
    (flash
      ? strap("M400 578 C398 640 400 700 404 760", 10, t, { stitch: false }) +
        strap("M338 742 C370 770 430 770 462 742", 10, t, { stitch: false })
      : "") +
    // Browband.
    strap("M284 322 C330 356 470 356 516 322", 22, t) +
    (sparkle
      ? Array.from({ length: 13 }, (_, i) => {
          const u = (i + 1) / 14;
          const x = 284 + (516 - 284) * u;
          const y = 322 + 4 * 34 * u * (1 - u) * 0.96;
          return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${c.rad(
            [
              [0, WHITE],
              [0.6, "#d9dde2"],
              [1, "#8d949b"],
            ],
            0.35,
            0.35,
            0.7,
          )}"/>`;
        }).join("")
      : `<path d="M300 334 C340 360 460 360 500 334" fill="none" stroke="${metal}" stroke-width="3" opacity="0.9"/>`) +
    buckle(310, 440, -4) +
    buckle(490, 440, 4) +
    buckle(326, 568, -30) +
    // Bit.
    `<path d="M352 712 C376 724 424 724 448 712" fill="none" stroke="${steel(c, [352, 700, 448, 730])}" stroke-width="10" stroke-linecap="round"/>` +
    ring(328, 708) +
    ring(472, 708) +
    `</g>`;
  return (
    floor(c, 400, 935, 130, 0.5) +
    `<g transform="translate(12 24)" filter="${c.shade(9, 0.3)}">${art}</g>` +
    art
  );
}

function bit({ c, name }: Job): string {
  const kind = has(name, ["pelham", "kandare", "curb", "hackamore", "weymouth", "stang", "morso"])
    ? "shank"
    : has(name, [
          "tres anillas",
          "three ring",
          "3 ring",
          "dreiring",
          "drie ring",
          "pessoa",
          "holland",
          "gag",
        ])
      ? "gag"
      : c.rnd() < 0.55
        ? "loose"
        : "eggbutt";
  const rubber = has(name, ["goma", "rubber", "gummi", "rubber", "caoutchouc", "gomma"]);
  const hack = has(name, ["hackamore"]);
  const L = 212;
  const R = 588;
  const cy = 500;
  const ringR = kind === "gag" ? 84 : kind === "shank" ? 34 : 96;
  const st = (x1: number, y1: number, x2: number, y2: number) => steel(c, [x1, y1, x2, y2]);
  const ring = (cx: number, y: number, r: number, w: number) =>
    `<circle cx="${cx}" cy="${y}" r="${r}" fill="none" stroke="#3c3f43" stroke-width="${w + 3}" opacity="0.35"/>` +
    `<circle cx="${cx}" cy="${y}" r="${r}" fill="none" stroke="${st(cx - r, y - r, cx + r, y + r)}" stroke-width="${w}"/>` +
    `<path d="M${cx - r * 0.82} ${y - r * 0.57} A${r} ${r} 0 0 1 ${cx - r * 0.2} ${y - r * 0.98}" fill="none" stroke="#fff" stroke-width="${w * 0.22}" stroke-linecap="round" opacity="0.8"/>`;
  const inner =
    kind === "loose" ? ringR - 2 : kind === "shank" ? 6 : kind === "gag" ? 10 : ringR - 8;
  const a = L + inner;
  const b = R - inner;
  // Mouthpiece: two cannons and a lozenge, or one rubber mullen bar.
  const mouth =
    rubber || hack
      ? hack
        ? `<path d="M${a} ${cy - 40} C${a + 40} ${cy + 70} ${b - 40} ${cy + 70} ${b} ${cy - 40}" fill="none" stroke="#3a2418" stroke-width="34" stroke-linecap="round"/>` +
          `<path d="M${a} ${cy - 40} C${a + 40} ${cy + 70} ${b - 40} ${cy + 70} ${b} ${cy - 40}" fill="none" stroke="#7a4a2a" stroke-width="26" stroke-linecap="round"/>` +
          `<path d="M${a + 6} ${cy - 46} C${a + 46} ${cy + 56} ${b - 46} ${cy + 56} ${b - 6} ${cy - 46}" fill="none" stroke="#e9d2b0" stroke-width="2" stroke-dasharray="6 5"/>`
        : `<path d="M${a} ${cy} C${a + 80} ${cy + 14} ${b - 80} ${cy + 14} ${b} ${cy}" fill="none" stroke="#151515" stroke-width="34" stroke-linecap="round"/>` +
          `<path d="M${a} ${cy} C${a + 80} ${cy + 14} ${b - 80} ${cy + 14} ${b} ${cy}" fill="none" stroke="#333" stroke-width="26" stroke-linecap="round"/>` +
          `<path d="M${a + 6} ${cy - 7} C${a + 80} ${cy + 5} ${b - 80} ${cy + 5} ${b - 6} ${cy - 7}" fill="none" stroke="#777" stroke-width="5" stroke-linecap="round" opacity="0.7"/>`
      : [
          [a, 378],
          [b, 422],
        ]
          .map(
            ([x1, x2]) =>
              `<path d="M${x1} ${cy} L${x2} ${cy + 26}" stroke="#3c3f43" stroke-width="30" stroke-linecap="round" opacity="0.3"/>` +
              `<path d="M${x1} ${cy} L${x2} ${cy + 26}" stroke="${st(0, cy - 14, 0, cy + 40)}" stroke-width="26" stroke-linecap="round"/>` +
              `<path d="M${x1 + (x2 > x1 ? 8 : -8)} ${cy - 6} L${x2 + (x2 > x1 ? -10 : 10)} ${cy + 16}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.7"/>`,
          )
          .join("") +
        `<ellipse cx="400" cy="${cy + 28}" rx="30" ry="18" fill="${st(370, cy + 10, 430, cy + 46)}"/>` +
        `<ellipse cx="394" cy="${cy + 21}" rx="14" ry="5" fill="#fff" opacity="0.7"/>`;
  let sides = "";
  if (kind === "loose" || kind === "eggbutt") {
    sides = ring(L, cy, ringR, 20) + ring(R, cy, ringR, 20);
    if (kind === "eggbutt")
      sides += [a, b]
        .map(
          (x) =>
            `<rect x="${x - 18}" y="${cy - 26}" width="36" height="52" rx="16" fill="${st(x - 18, cy - 26, x + 18, cy + 26)}"/>`,
        )
        .join("");
  } else if (kind === "gag") {
    sides =
      ring(L, cy - 20, ringR, 18) +
      ring(R, cy - 20, ringR, 18) +
      ring(L, cy + ringR + 26, 30, 12) +
      ring(R, cy + ringR + 26, 30, 12) +
      ring(L, cy + ringR + 96, 30, 12) +
      ring(R, cy + ringR + 96, 30, 12);
  } else {
    // Cheeks with a ring at each end and a curb chain between the top rings.
    const shank = (x: number) =>
      `<rect x="${x - 11}" y="${cy - 130}" width="22" height="300" rx="11" fill="${st(x - 11, 0, x + 11, 0)}"/>` +
      ring(x, cy - 150, 26, 10) +
      ring(x, cy + 196, 32, 12);
    sides = shank(L) + shank(R);
    sides += Array.from({ length: 13 }, (_, i) => {
      const u = i / 12;
      const x = L + 24 + (R - L - 48) * u;
      const y = cy - 118 + Math.sin(u * Math.PI) * 70;
      return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="13" ry="7" fill="none" stroke="${st(x - 13, y - 7, x + 13, y + 7)}" stroke-width="4.5"/>`;
    }).join("");
  }
  return (
    floor(c, 400, 770, 270, 0.9) + `<g transform="${tilt(c, 3, 400, 520)}">${sides}${mouth}</g>`
  );
}

// --- girths and pads -------------------------------------------------------------------------

function girth({ c, colour, name }: Job): string {
  const t = tone(colour);
  const bib = has(name, ["stollen", "stud", "bavette", "bib", "belly"]) || c.rnd() < 0.4;
  // A contoured girth lying on the floor: centreline and half-width along x.
  const L = 168;
  const R = 632;
  const mid = (x: number) => 1 - ((x - 400) / 232) ** 2;
  const cy = (x: number) => 470 + 70 * mid(x);
  const hw = (x: number) => 30 + 18 * mid(x);
  const xs = Array.from({ length: 41 }, (_, i) => L + ((R - L) * i) / 40);
  const top = xs.map((x) => `${x.toFixed(1)} ${(cy(x) - hw(x)).toFixed(1)}`);
  const bottom = xs.map((x) => `${x.toFixed(1)} ${(cy(x) + hw(x)).toFixed(1)}`).reverse();
  const d = `M${top.join(" L")} L${bottom.join(" L")} Z`;
  const line = (k: number) =>
    `M${xs.map((x) => `${x.toFixed(1)} ${(cy(x) + hw(x) * k).toFixed(1)}`).join(" L")}`;
  const slope = (Math.atan2(cy(L + 1) - cy(L), 1) * 180) / Math.PI;
  const elastic = c.pattern(
    `<rect width="6" height="6" fill="#2a2a2c"/><rect width="3" height="6" fill="#4a4a4e"/>`,
    6,
    6,
  );
  const end = (x: number, dir: 1 | -1) => {
    const y = cy(x);
    return (
      `<g transform="translate(${x} ${y}) rotate(${(slope * dir).toFixed(1)})">` +
      [-15, 15]
        .map(
          (dy) =>
            `<rect x="${dir === 1 ? -58 : 0}" y="${dy - 11}" width="58" height="22" fill="${elastic}"/>` +
            `<rect x="${dir === 1 ? -58 : 0}" y="${dy - 11}" width="58" height="22" fill="${c.lin([
              [0, "#fff", 0.15],
              [0.5, "#fff", 0],
              [1, "#000", 0.35],
            ])}"/>` +
            `<rect x="${dir === 1 ? -90 : 52}" y="${dy - 15}" width="38" height="30" rx="6" fill="none" stroke="${steel(c)}" stroke-width="5.5"/>` +
            `<path d="M${dir === 1 ? -74 : 68} ${dy - 12} V${dy + 12}" stroke="#c9cdd1" stroke-width="4"/>`,
        )
        .join("") +
      `<rect x="${dir === 1 ? -6 : -8}" y="-34" width="14" height="68" rx="3" fill="${t.lo}"/>` +
      `</g>`
    );
  };
  const bibD = "M330 540 C334 610 466 610 470 540 C440 560 360 560 330 540 Z";
  return (
    floor(c, 400, 640, 300, 0.75) +
    `<g transform="${tilt(c, 3, 400, 520)}">` +
    end(L, 1) +
    end(R, -1) +
    `<path d="${d}" fill="${c.lin([
      [0, t.hi],
      [0.45, t.base],
      [1, t.lo2],
    ])}"/>` +
    (bib
      ? `<path d="${bibD}" fill="${c.lin([
          [0, t.base],
          [1, t.lo2],
        ])}"/>` + seam(bibD, t.thread, 400, 570, 0.86)
      : "") +
    `<path d="${line(-0.15)}" fill="none" stroke="${t.hi2}" stroke-width="14" opacity="0.28" stroke-linecap="round"/>` +
    `<path d="${line(-0.72)}" fill="none" stroke="${t.thread}" stroke-width="2" stroke-dasharray="6 5"/>` +
    `<path d="${line(0.72)}" fill="none" stroke="${t.thread}" stroke-width="2" stroke-dasharray="6 5"/>` +
    `<path d="${line(0.25)}" fill="none" stroke="${t.lo2}" stroke-width="2" opacity="0.35"/>` +
    // Centre D-ring for a martingale.
    `<path d="M384 ${bib ? 596 : 586} h32 a16 16 0 0 1 -32 0 Z" fill="none" stroke="${steel(c)}" stroke-width="5"/>` +
    `</g>`
  );
}

function pad({ c, colour, name }: Job): string {
  if (
    has(name, [
      "mouton",
      "sheepskin",
      "lammfell",
      "fell",
      "faarskinn",
      "farskinn",
      "agnello",
      "borrego",
      "half pad",
      "amortisseur",
    ])
  )
    return halfPad({ c, colour, name, matte: false });
  const t = tone(colour);
  const edge = contrast(colour, c.rnd);
  const et = tone(edge);
  const d =
    "M262 318 C306 336 420 352 608 345 Q632 345 632 368 L634 648 Q634 702 582 704 L232 707 Q180 707 178 656 L180 392 Q182 330 262 318 Z";
  const quilt = c.pattern(
    `<path d="M0 0 H44 M0 0 V44" stroke="${t.lo2}" stroke-width="2" stroke-dasharray="5 4" opacity="0.55"/>`,
    44,
    44,
    "rotate(45)",
  );
  const monogram = has(name, ["monogram", "brod", "embroider", "bestick", "ricam", "bordad"]);
  return (
    floor(c, 405, 740, 250, 0.8) +
    `<g transform="${tilt(c, 1.5, 400, 520)}">` +
    `<path d="${d}" fill="${c.lin(
      [
        [0, t.hi],
        [0.5, t.base],
        [1, t.lo],
      ],
      0,
      0,
      0.3,
      1,
    )}"/>` +
    `<path d="${d}" fill="${quilt}"/>` +
    `<path d="${d}" fill="${c.rad(
      [
        [0, WHITE, t.light ? 0.5 : 0.18],
        [1, WHITE, 0],
      ],
      0.42,
      0.35,
      0.6,
    )}"/>` +
    `<path d="${d}" fill="none" stroke="${et.lo}" stroke-width="15"/>` +
    `<path d="${d}" fill="none" stroke="${edge}" stroke-width="12"/>` +
    seam(d, t.thread, 406, 512, 0.955, 1.8) +
    // Billet straps and girth loops.
    [330, 520]
      .map(
        (x) =>
          `<rect x="${x - 13}" y="${x === 330 ? 340 : 350}" width="26" height="74" rx="4" fill="${edge}"/>` +
          `<rect x="${x - 13}" y="${x === 330 ? 340 : 350}" width="26" height="74" rx="4" fill="none" stroke="${et.lo}" stroke-width="2"/>` +
          `<rect x="${x - 13}" y="560" width="26" height="70" rx="4" fill="${edge}"/>` +
          `<path d="M${x - 8} 566 V624 M${x + 8} 566 V624" stroke="${et.lo}" stroke-width="1.5" stroke-dasharray="4 3"/>`,
      )
      .join("") +
    (monogram
      ? `<g transform="translate(560 620)"><circle r="34" fill="none" stroke="${edge}" stroke-width="3"/><circle r="27" fill="none" stroke="${edge}" stroke-width="1.5" stroke-dasharray="3 3"/><path d="M-12 12 L0 -16 L12 12 M-7 2 H7" fill="none" stroke="${edge}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`
      : `<path d="M520 640 h70" stroke="${edge}" stroke-width="6" stroke-linecap="round"/>`) +
    `</g>`
  );
}

function halfPad({ c, colour }: Job): string {
  const t = tone(lum(colour) > 0.6 ? "#1f2b45" : colour);
  const wool = tone("#efe5d2");
  const d =
    "M232 360 C290 380 380 392 470 386 C530 382 572 370 596 362 C626 380 640 450 632 540 C626 610 600 650 560 660 L250 664 C210 656 186 620 184 560 C180 470 196 392 232 360 Z";
  const tufts = c.pattern(
    `<circle cx="4" cy="4" r="3.4" fill="${wool.hi2}" opacity="0.8"/><circle cx="11" cy="9" r="3" fill="${wool.lo}" opacity="0.45"/><circle cx="12" cy="2" r="2" fill="${wool.hi2}" opacity="0.6"/>`,
    15,
    13,
  );
  const inner = `<path d="${d}" fill="${c.lin([
    [0, t.hi],
    [0.6, t.base],
    [1, t.lo],
  ])}" transform="translate(408 512) scale(0.78 0.72) translate(-408 -512)"/>`;
  return (
    floor(c, 410, 690, 250, 0.8) +
    `<g transform="${tilt(c, 1.5, 400, 520)}">` +
    `<path d="${d}" fill="${c.lin([
      [0, wool.hi],
      [0.7, wool.base],
      [1, wool.lo2],
    ])}"/>` +
    `<path d="${d}" fill="${tufts}"/>` +
    `<path d="${d}" fill="none" stroke="${wool.lo}" stroke-width="3" opacity="0.5"/>` +
    inner +
    `<path d="${d}" fill="${c.pattern(`<path d="M0 0 H40 M0 0 V40" stroke="${t.lo2}" stroke-width="2" stroke-dasharray="4 4" opacity="0.5"/>`, 40, 40, "rotate(45)")}" transform="translate(408 512) scale(0.78 0.72) translate(-408 -512)"/>` +
    seam(d, t.thread, 408, 512, 0.75) +
    `<path d="${d}" fill="${c.rad(
      [
        [0, WHITE, 0.2],
        [1, WHITE, 0],
      ],
      0.4,
      0.3,
      0.6,
    )}"/>` +
    `</g>`
  );
}

// --- boots and bandages ----------------------------------------------------------------------

function boots({ c, colour, name }: Job): string {
  if (has(name, ["bandage", "bandes", "band ", "wrap", "fasce", "vendas", "lindor", "bandagen"]))
    return bandages({ c, colour, name, matte: false });
  const sheep = has(name, [
    "farskinn",
    "sheepskin",
    "fell",
    "mouton",
    "lammfell",
    "agnello",
    "borrego",
  ]);
  const strapT = tone(mix(colour, INK, 0.25));
  const one = (dx: number, dy: number, s: number, dim: number) => {
    const body =
      "M24 0 L122 0 C138 70 142 200 152 300 C160 352 152 398 112 412 C80 420 40 406 20 380 C8 300 12 110 24 0 Z";
    const shell =
      "M70 22 L116 22 C130 90 134 200 140 292 C144 344 132 376 102 388 C86 360 78 200 70 22 Z";
    const bt = tone(mix(colour, INK, dim));
    return (
      `<g transform="translate(${dx} ${dy}) scale(${s})">` +
      `<path d="${body}" fill="${c.lin(
        [
          [0, bt.hi],
          [0.5, bt.base],
          [1, bt.lo],
        ],
        0,
        0,
        1,
        0.2,
      )}"/>` +
      `<path d="M24 0 C12 110 8 300 20 380" fill="none" stroke="${sheep ? "#efe5d2" : bt.lo2}" stroke-width="${sheep ? 14 : 6}" stroke-linecap="round"/>` +
      `<path d="M24 0 L122 0" stroke="${sheep ? "#efe5d2" : bt.lo2}" stroke-width="${sheep ? 14 : 6}" stroke-linecap="round"/>` +
      `<path d="${shell}" fill="${c.lin(
        [
          [0, bt.hi2],
          [0.35, bt.hi],
          [1, bt.lo],
        ],
        0,
        0,
        1,
        0,
      )}"/>` +
      [80, 140, 200, 260]
        .map(
          (y) =>
            `<rect x="${96 + (y - 80) * 0.05}" y="${y}" width="9" height="34" rx="4.5" fill="${bt.lo2}" opacity="0.8"/>`,
        )
        .join("") +
      seam(body, bt.thread, 86, 206, 0.92, 1.6) +
      [70, 190, 310]
        .map(
          (y) =>
            `<rect x="-38" y="${y}" width="140" height="34" rx="14" fill="${strapT.base}" transform="rotate(-6 30 ${y})"/>` +
            `<rect x="-38" y="${y}" width="140" height="10" rx="5" fill="${strapT.hi}" opacity="0.6" transform="rotate(-6 30 ${y})"/>` +
            `<rect x="-34" y="${y + 6}" width="26" height="22" rx="6" fill="none" stroke="${steel(c)}" stroke-width="4" transform="rotate(-6 30 ${y})"/>`,
        )
        .join("") +
      `</g>`
    );
  };
  return (
    floor(c, 400, 820, 230) +
    `<g transform="${tilt(c, 1.5, 400, 600)}">` +
    one(395, 268, 1.3, 0.18) +
    one(250, 300, 1.3, 0) +
    `</g>`
  );
}

function bandages({ c, colour }: Job): string {
  const t = tone(colour);
  const roll = (cx: number, base: number, h: number, rx: number, k: number) => {
    const rt = tone(mix(colour, INK, k));
    const ry = rx * 0.3;
    const top = base - h;
    return (
      `<path d="M${cx - rx} ${top} V${base} A${rx} ${ry} 0 0 0 ${cx + rx} ${base} V${top} Z" fill="${c.lin(
        [
          [0, rt.lo],
          [0.3, rt.hi],
          [0.55, rt.base],
          [1, rt.lo2],
        ],
        0,
        0,
        1,
        0,
      )}"/>` +
      `<ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="${rt.base}"/>` +
      [0.85, 0.68, 0.5, 0.33]
        .map(
          (f) =>
            `<ellipse cx="${cx}" cy="${top}" rx="${rx * f}" ry="${ry * f}" fill="none" stroke="${rt.lo}" stroke-width="1.8" opacity="0.7"/>`,
        )
        .join("") +
      `<ellipse cx="${cx}" cy="${top}" rx="${rx * 0.16}" ry="${ry * 0.16}" fill="${rt.lo2}"/>` +
      `<path d="M${cx + rx - 2} ${base - h * 0.55} l26 -6 l4 40 l-30 6 Z" fill="${rt.base}"/>` +
      `<path d="M${cx + rx + 4} ${base - h * 0.55 + 4} l18 -4 l3 28 l-20 4 Z" fill="#e8e3da" opacity="0.85"/>` +
      `<path d="M${cx - rx + 8} ${top + 30} V${base - 10}" stroke="${rt.hi2}" stroke-width="5" opacity="0.25" stroke-linecap="round"/>`
    );
  };
  return (
    floor(c, 400, 790, 270, 0.9) +
    roll(312, 690, 230, 78, 0.12) +
    roll(490, 680, 230, 78, 0.18) +
    roll(250, 790, 230, 80, 0) +
    roll(432, 800, 230, 80, 0.05) +
    `<path d="M560 800 C600 806 640 798 660 780" fill="none" stroke="${t.base}" stroke-width="30" stroke-linecap="round"/>`
  );
}

// --- rugs ------------------------------------------------------------------------------------

function rug({ c, colour, name }: Job, fly = false): string {
  const t = tone(colour);
  const edge = fly ? mix(colour, "#1f2b45", lum(colour) > 0.6 ? 0.9 : 0) : contrast(colour, c.rnd);
  const et = tone(edge);
  const quilted = has(name, ["quilt", "stable", "stall", "stal", "steppd"]);
  const fleece = has(name, ["fleece", "cooler", "abschwitz", "polaire", "pile"]);
  const wool = has(name, ["wool", "wolle", "wol ", "laine", "lana", "show rug"]);
  const sheet = has(name, ["rain", "regen", "sheet", "pluie"]);
  const d =
    "M248 296 C320 318 420 326 470 322 C540 318 590 306 616 312 C660 330 680 400 676 470 C674 540 668 600 660 646 C560 660 360 662 196 640 C172 600 160 520 166 440 C170 388 190 346 214 318 C226 304 236 294 248 296 Z";
  const tail =
    "M640 336 C676 360 700 420 702 470 C690 482 668 486 650 480 C664 430 660 380 640 336 Z";
  const neck =
    "M214 318 C222 300 236 292 252 296 C262 316 250 350 226 362 C214 352 208 334 214 318 Z";
  let texture = "";
  if (quilted)
    texture = `<path d="${d}" fill="${c.pattern(`<path d="M0 0 H52 M0 0 V52" stroke="${t.lo2}" stroke-width="2" stroke-dasharray="4 4" opacity="0.6"/>`, 52, 52, "rotate(45)")}"/>`;
  else if (fly)
    texture = `<path d="${d}" fill="${c.pattern(`<path d="M0 0 H7 M0 0 V7" stroke="${t.lo2}" stroke-width="1.2" opacity="0.55"/>`, 7, 7)}"/>`;
  else if (fleece || wool)
    texture = `<path d="${d}" fill="${c.pattern(`<circle cx="2" cy="2" r="1.1" fill="${t.hi2}" opacity="0.18"/><circle cx="6" cy="5" r="1" fill="${t.lo2}" opacity="0.25"/>`, 8, 8)}"/>`;
  const strapT = tone(mix(edge, INK, 0.1));
  return (
    floor(c, 420, 790, 270, 0.65) +
    `<g transform="${tilt(c, 1, 420, 500)}">` +
    // Surcingles, crossing under the belly.
    strap("M376 600 C400 720 500 730 520 640", 16, strapT, { stitch: false }) +
    strap("M500 604 C470 726 380 724 356 640", 16, strapT, { stitch: false }) +
    // Leg strap.
    strap("M640 630 C630 700 600 712 590 650", 10, strapT, { stitch: false }) +
    `<path d="${tail}" fill="${c.lin([
      [0, t.base],
      [1, t.lo2],
    ])}"/>` +
    `<path d="${d}" fill="${c.lin(
      [
        [0, t.hi],
        [0.45, t.base],
        [1, t.lo],
      ],
      0,
      0,
      0.2,
      1,
    )}"/>` +
    texture +
    // Body roundness: light along the back, shadow along the belly and quarters.
    `<path d="${d}" fill="${c.rad(
      [
        [0, WHITE, sheet ? 0.32 : 0.18],
        [0.7, WHITE, 0],
      ],
      0.5,
      0.18,
      0.7,
    )}"/>` +
    `<path d="M196 640 C360 662 560 660 660 646 L664 610 C560 628 360 628 190 606 Z" fill="${t.lo2}" opacity="0.35"/>` +
    `<path d="M470 330 C520 380 560 500 548 650" fill="none" stroke="${t.lo2}" stroke-width="22" opacity="0.18" stroke-linecap="round"/>` +
    (sheet
      ? `<path d="M270 330 C340 350 440 356 520 344" fill="none" stroke="#fff" stroke-width="10" opacity="0.35" stroke-linecap="round"/>`
      : "") +
    `<path d="${neck}" fill="${t.lo2}"/>` +
    // Binding.
    `<path d="${d}" fill="none" stroke="${et.lo}" stroke-width="${wool ? 18 : 13}"/>` +
    `<path d="${d}" fill="none" stroke="${edge}" stroke-width="${wool ? 15 : 10}"/>` +
    `<path d="${tail}" fill="none" stroke="${edge}" stroke-width="8"/>` +
    seam(d, t.thread, 420, 480, 0.95, 1.6) +
    (wool
      ? `<path d="M210 600 C330 620 520 622 640 606" fill="none" stroke="${edge}" stroke-width="7" opacity="0.9"/>`
      : "") +
    // Chest straps and buckles.
    [452, 500]
      .map(
        (y) =>
          `<rect x="146" y="${y - 9}" width="58" height="18" rx="5" fill="${strapT.base}"/>` +
          `<rect x="140" y="${y - 12}" width="22" height="24" rx="4" fill="none" stroke="${steel(c)}" stroke-width="4"/>`,
      )
      .join("") +
    // A blank patch for the maker's or owner's mark.
    (fleece || wool
      ? `<rect x="540" y="520" width="80" height="54" rx="6" fill="none" stroke="${edge}" stroke-width="3"/><rect x="548" y="528" width="64" height="38" rx="3" fill="${edge}" opacity="0.18"/>`
      : `<rect x="560" y="380" width="44" height="26" rx="3" fill="${et.base}" opacity="0.85"/>`) +
    `</g>`
  );
}

// --- fly protection --------------------------------------------------------------------------

function flyMask({ c, colour, name }: Job): string {
  if (
    has(name, [
      "rug",
      "decke",
      "deken",
      "couverture",
      "coperta",
      "manta",
      "tacke",
      "sheet",
      "chemise",
    ])
  )
    return rug({ c, colour, name, matte: false }, true);
  const t = tone(colour);
  const edge = contrast(colour, c.rnd);
  const et = tone(edge);
  const face =
    "M246 352 C232 430 250 506 290 566 C312 604 330 656 344 712 L456 712 C470 656 488 604 510 566 C550 506 568 430 554 352 C520 300 280 300 246 352 Z";
  const ear = (x: number, dir: number) =>
    `M${x - 44 * dir} 352 C${x - 50 * dir} 290 ${x - 40 * dir} 224 ${x - 12 * dir} 196 C${x + 16 * dir} 220 ${x + 30 * dir} 290 ${x + 26 * dir} 340 Z`;
  const mesh = c.pattern(
    `<rect width="6" height="6" fill="none"/><path d="M0 0 H6 M0 0 V6" stroke="${t.lo2}" stroke-width="1.1" opacity="0.55"/>`,
    6,
    6,
    "rotate(45)",
  );
  const earL = ear(316, 1);
  const earR = ear(484, -1);
  return (
    floor(c, 400, 800, 170, 0.55) +
    wallShadow(c, face, 14, 24, 0.7) +
    `<g transform="${tilt(c, 2, 400, 450)}">` +
    [earL, earR]
      .map(
        (e) =>
          `<path d="${e}" fill="${c.lin(
            [
              [0, t.hi],
              [1, t.lo],
            ],
            0,
            0,
            1,
            1,
          )}"/>` + `<path d="${e}" fill="none" stroke="${edge}" stroke-width="7"/>`,
      )
      .join("") +
    `<path d="${face}" fill="${c.lin(
      [
        [0, t.hi],
        [0.5, t.base],
        [1, t.lo],
      ],
      0,
      0,
      0.3,
      1,
    )}"/>` +
    `<path d="${face}" fill="${mesh}"/>` +
    // Eye domes.
    [312, 488]
      .map(
        (x) =>
          `<ellipse cx="${x}" cy="452" rx="58" ry="64" fill="${c.rad(
            [
              [0, WHITE, 0.4],
              [0.5, WHITE, 0.08],
              [1, "#000", 0.22],
            ],
            0.38,
            0.32,
            0.7,
          )}"/>` +
          `<ellipse cx="${x}" cy="452" rx="58" ry="64" fill="none" stroke="${t.lo}" stroke-width="3" opacity="0.6"/>`,
      )
      .join("") +
    // Centre seam down the face.
    `<path d="M400 330 C400 450 400 600 400 712" stroke="${edge}" stroke-width="6" opacity="0.9"/>` +
    `<path d="${face}" fill="none" stroke="${et.lo}" stroke-width="15"/>` +
    `<path d="${face}" fill="none" stroke="${edge}" stroke-width="12"/>` +
    seam(face, et.lo, 400, 500, 1, 1.4, "5 4") +
    // Jaw strap.
    strap("M300 590 C280 680 520 680 500 590", 18, tone(edge), { stitch: false }) +
    `<rect x="470" y="618" width="50" height="22" rx="6" fill="${et.lo}" transform="rotate(-24 495 629)"/>` +
    `</g>`
  );
}

// --- grooming --------------------------------------------------------------------------------

function grooming({ c, colour, name }: Job): string {
  if (
    has(name, [
      "svamp",
      "sponge",
      "schwamm",
      "spons",
      "eponge",
      "spugna",
      "esponja",
      "comb",
      "kam ",
      "mankam",
      "peigne",
      "pettine",
      "peine",
    ])
  )
    return sponges({ c, colour, name, matte: false });
  const wood = tone(lum(colour) > 0.5 ? "#a87444" : colour);
  const back = tone(c.rnd() < 0.5 ? "#7b4a2a" : "#a87444");
  const grain = c.pattern(
    `<path d="M0 3 C20 1 40 5 60 2 M0 11 C22 13 38 9 60 12" stroke="${wood.lo}" stroke-width="1" fill="none" opacity="0.5"/>`,
    60,
    16,
  );
  const brush = (x: number, w: number, h: number, bristle: string, a: number) =>
    `<g transform="rotate(${a} ${x} 560)">` +
    `<rect x="${x - w / 2 + 6}" y="${560 - h}" width="${w - 12}" height="${h - 26}" rx="6" fill="${bristle}"/>` +
    `<rect x="${x - w / 2 + 6}" y="${560 - h}" width="${w - 12}" height="${h - 26}" rx="6" fill="${c.pattern(`<path d="M2 0 V12" stroke="#000" stroke-width="1" opacity="0.18"/>`, 4, 12)}"/>` +
    `<rect x="${x - w / 2}" y="${560 - 30}" width="${w}" height="44" rx="12" fill="${c.lin([
      [0, back.hi],
      [1, back.lo],
    ])}"/>` +
    `</g>`;
  return (
    floor(c, 400, 800, 270) +
    // Brushes standing in the box.
    brush(300, 130, 170, "#d8c29a", -6) +
    brush(452, 140, 150, "#2a2420", 5) +
    `<g transform="rotate(14 560 520)"><rect x="548" y="380" width="24" height="170" rx="12" fill="${c.lin(
      [
        [0, "#c33a3a"],
        [1, "#7c1f1f"],
      ],
      0,
      0,
      1,
      0,
    )}"/><path d="M560 380 C560 350 586 340 596 352" fill="none" stroke="${steel(c)}" stroke-width="8" stroke-linecap="round"/></g>` +
    // Box.
    `<path d="M210 556 L590 556 L604 532 L224 532 Z" fill="${wood.lo2}"/>` +
    `<rect x="196" y="556" width="408" height="236" rx="10" fill="${c.lin([
      [0, wood.hi],
      [0.5, wood.base],
      [1, wood.lo],
    ])}"/>` +
    `<rect x="196" y="556" width="408" height="236" rx="10" fill="${grain}"/>` +
    `<rect x="196" y="556" width="408" height="12" rx="6" fill="${wood.hi2}" opacity="0.55"/>` +
    `<path d="M196 680 H604" stroke="${wood.lo}" stroke-width="2" opacity="0.5"/>` +
    // Handle posts and dowel.
    `<rect x="384" y="400" width="32" height="160" rx="6" fill="${c.lin(
      [
        [0, wood.hi],
        [1, wood.lo],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    `<ellipse cx="400" cy="408" rx="34" ry="20" fill="${c.lin([
      [0, wood.hi2],
      [1, wood.base],
    ])}"/>` +
    `<ellipse cx="400" cy="408" rx="18" ry="10" fill="${wood.lo2}" opacity="0.75"/>` +
    // Brass corners.
    [
      [196, 556, 1, 1],
      [604, 556, -1, 1],
      [196, 792, 1, -1],
      [604, 792, -1, -1],
    ]
      .map(
        ([x, y, sx, sy]) =>
          `<path d="M${x} ${y} h${30 * sx!} a6 6 0 0 1 0 ${0} L${x + 30 * sx!} ${y + 10 * sy!} L${x + 10 * sx!} ${y + 10 * sy!} L${x + 10 * sx!} ${y + 30 * sy!} L${x} ${y + 30 * sy!} Z" fill="${brass(c)}"/>`,
      )
      .join("")
  );
}

function sponges({ c, colour }: Job): string {
  const sp = tone("#e0b36a");
  const sponge = (cx: number, cy: number, rx: number, ry: number, k: number) => {
    const st = tone(mix(sp.base, colour === "#9a6a3e" ? sp.base : colour, k));
    return (
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c.rad(
        [
          [0, st.hi],
          [0.7, st.base],
          [1, st.lo],
        ],
        0.4,
        0.35,
        0.7,
      )}"/>` +
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c.pattern(`<circle cx="3" cy="3" r="2" fill="${st.lo2}" opacity="0.35"/><circle cx="9" cy="8" r="1.4" fill="${st.lo2}" opacity="0.3"/><circle cx="8" cy="2" r="1" fill="${st.lo2}" opacity="0.3"/>`, 12, 11)}"/>`
    );
  };
  const comb = steel(c);
  return (
    floor(c, 400, 760, 260) +
    sponge(330, 640, 140, 104, 0) +
    sponge(500, 600, 120, 92, 0.25) +
    `<g transform="rotate(-12 420 720)">` +
    `<rect x="250" y="700" width="330" height="22" rx="4" fill="${comb}"/>` +
    Array.from(
      { length: 26 },
      (_, i) => `<rect x="${256 + i * 12.4}" y="720" width="5" height="54" rx="2" fill="${comb}"/>`,
    ).join("") +
    `</g>`
  );
}

// --- helmets ---------------------------------------------------------------------------------

function helmet({ c, colour, matte }: Job): string {
  const t = tone(colour);
  const gloss = !matte;
  const shell =
    "M226 548 C206 404 310 286 438 284 C566 284 652 382 636 532 C632 570 612 596 582 604 L270 606 C244 598 228 576 226 548 Z";
  const visor =
    "M214 520 C260 566 352 584 430 580 C402 620 306 640 230 622 C188 610 180 560 214 520 Z";
  const insert = c.rnd() < 0.5 ? steel(c) : brass(c);
  return (
    floor(c, 420, 800, 230) +
    `<g transform="${tilt(c, 3, 420, 500)}">` +
    // Harness.
    strap("M330 600 C352 660 380 700 404 724", 12, tone("#1d1c1d"), { stitch: false }) +
    strap("M520 604 C490 650 440 700 404 724", 12, tone("#1d1c1d"), { stitch: false }) +
    strap("M404 724 C380 760 420 800 470 780", 14, tone("#1d1c1d"), { stitch: false }) +
    `<rect x="392" y="712" width="26" height="22" rx="5" fill="none" stroke="${steel(c)}" stroke-width="4"/>` +
    `<ellipse cx="460" cy="790" rx="34" ry="16" fill="${tone("#2a2a2c").base}" transform="rotate(-14 460 790)"/>` +
    // Lining at the rim.
    `<path d="M240 582 C320 616 520 616 620 572 L612 600 C520 634 320 636 248 606 Z" fill="#2a2522"/>` +
    `<path d="${shell}" fill="${c.lin(
      [
        [0, t.hi],
        [0.5, t.base],
        [1, t.lo2],
      ],
      0.2,
      0,
      0.7,
      1,
    )}"/>` +
    `<path d="${shell}" fill="${c.rad(
      [
        [0, WHITE, gloss ? 0.55 : 0.22],
        [0.35, WHITE, gloss ? 0.12 : 0.06],
        [1, WHITE, 0],
      ],
      0.36,
      0.26,
      0.5,
    )}"/>` +
    (gloss
      ? `<path d="M300 340 C340 306 400 296 440 300" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="0.55"/>`
      : "") +
    // Vent channel with a metal insert.
    `<path d="M296 330 C380 280 540 300 620 420" fill="none" stroke="${t.lo2}" stroke-width="34" stroke-linecap="round" opacity="0.65"/>` +
    `<path d="M296 330 C380 280 540 300 620 420" fill="none" stroke="${insert}" stroke-width="14" stroke-linecap="round"/>` +
    [0.2, 0.4, 0.6, 0.8]
      .map((u) => {
        const x =
          296 * (1 - u) ** 3 +
          3 * 380 * u * (1 - u) ** 2 +
          3 * 540 * u * u * (1 - u) +
          620 * u ** 3;
        const y =
          330 * (1 - u) ** 3 +
          3 * 280 * u * (1 - u) ** 2 +
          3 * 300 * u * u * (1 - u) +
          420 * u ** 3;
        return `<ellipse cx="${(x + 6).toFixed(1)}" cy="${(y + 40).toFixed(1)}" rx="16" ry="6" fill="${t.lo2}" opacity="0.7" transform="rotate(${(u * 50 - 10).toFixed(0)} ${(x + 6).toFixed(1)} ${(y + 40).toFixed(1)})"/>`;
      })
      .join("") +
    // Visor.
    `<path d="${visor}" fill="${c.lin([
      [0, t.hi],
      [1, t.lo2],
    ])}"/>` +
    `<path d="M220 530 C262 568 350 586 426 584" fill="none" stroke="${gloss ? "#fff" : t.hi2}" stroke-width="4" opacity="0.45" stroke-linecap="round"/>` +
    // Rim trim.
    `<path d="M226 548 C230 576 246 598 270 606 L582 604 C612 596 632 570 636 532" fill="none" stroke="${t.lo2}" stroke-width="5"/>` +
    `<circle cx="566" cy="560" r="9" fill="${insert}"/>` +
    `</g>`
  );
}

// --- show wear -------------------------------------------------------------------------------

function jacket({ c, colour, name }: Job): string {
  if (
    has(name, [
      "shirt",
      "blouse",
      "bluse",
      "chemise",
      "camicia",
      "camisa",
      "skjorta",
      "overhemd",
      "polo",
    ])
  )
    return shirt({ c, colour, name, matte: false });
  const t = tone(colour);
  const collar = contrast(colour, c.rnd);
  const ct = tone(collar);
  const metal = c.rnd() < 0.5 ? steel(c) : brass(c);
  const body =
    "M352 226 C320 236 262 248 236 262 C226 300 236 330 250 352 C262 430 286 500 292 556 C282 640 262 720 254 786 C300 806 360 800 398 784 L402 784 C440 800 500 806 546 786 C538 720 518 640 508 556 C514 500 538 430 550 352 C564 330 574 300 564 262 C538 248 480 236 448 226 Z";
  const sleeveL =
    "M238 262 C206 290 196 420 198 560 C198 620 202 670 206 712 L262 714 C264 640 262 520 270 420 C276 360 270 300 250 270 Z";
  const sleeveR =
    "M562 262 C594 290 604 420 602 560 C602 620 598 670 594 712 L538 714 C536 640 538 520 530 420 C524 360 530 300 550 270 Z";
  const lapelL = "M356 230 L328 262 L342 300 L322 330 L398 490 L400 470 Z";
  const lapelR = "M444 230 L472 262 L458 300 L478 330 L402 490 L400 470 Z";
  return (
    floor(c, 400, 820, 190, 0.45) +
    `<g>` +
    // Inside of the back of the neck: the form is invisible.
    `<path d="M346 228 C360 250 440 250 454 228 C444 214 356 214 346 228 Z" fill="${t.lo2}"/>` +
    `<path d="M346 228 C360 250 440 250 454 228 C440 238 360 238 346 228 Z" fill="${collar}"/>` +
    [sleeveL, sleeveR]
      .map(
        (d) =>
          `<path d="${d}" fill="${c.lin(
            [
              [0, t.lo],
              [0.5, t.base],
              [1, t.lo2],
            ],
            0,
            0,
            1,
            0,
          )}"/>`,
      )
      .join("") +
    `<path d="${body}" fill="${c.lin(
      [
        [0, t.lo2],
        [0.22, t.base],
        [0.4, t.hi],
        [0.62, t.base],
        [1, t.lo2],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    // Shirt and stock in the V.
    `<path d="M356 232 L400 470 L444 232 C430 246 370 246 356 232 Z" fill="#f4f1ea"/>` +
    `<path d="M378 250 C390 300 410 300 422 250 L400 236 Z" fill="#e4dfd4"/>` +
    `<circle cx="400" cy="300" r="7" fill="${metal}"/>` +
    // Lapels with a contrast collar.
    `<path d="${lapelL}" fill="${c.lin(
      [
        [0, t.hi],
        [1, t.base],
      ],
      0,
      0,
      1,
      1,
    )}"/>` +
    `<path d="${lapelR}" fill="${c.lin(
      [
        [0, t.base],
        [1, t.lo],
      ],
      0,
      0,
      1,
      1,
    )}"/>` +
    `<path d="M356 230 L328 262 L342 300 L360 280 Z" fill="${collar}"/>` +
    `<path d="M444 230 L472 262 L458 300 L440 280 Z" fill="${ct.lo}"/>` +
    `<path d="M342 300 L398 490 M458 300 L402 490" stroke="${t.lo2}" stroke-width="2" opacity="0.6"/>` +
    // Darts, pockets, hem cutaway.
    `<path d="M330 380 C336 470 336 560 318 700 M470 380 C464 470 464 560 482 700" fill="none" stroke="${t.lo2}" stroke-width="2.4" opacity="0.5"/>` +
    `<path d="M298 640 L360 632 M502 640 L440 632" stroke="${t.lo2}" stroke-width="4" stroke-linecap="round" opacity="0.7"/>` +
    `<path d="M300 636 L360 628 L362 640 L302 648 Z M500 636 L440 628 L438 640 L498 648 Z" fill="${t.hi}" opacity="0.35"/>` +
    `<path d="M398 600 C396 680 380 740 356 790 M402 600 C404 680 420 740 444 790" fill="none" stroke="${t.lo2}" stroke-width="3" opacity="0.8"/>` +
    // Buttons.
    [512, 556, 600]
      .map(
        (y) =>
          `<circle cx="408" cy="${y}" r="10" fill="${metal}"/><circle cx="405" cy="${y - 3}" r="3" fill="#fff" opacity="0.7"/>`,
      )
      .join("") +
    // Cuffs.
    `<path d="M206 694 L262 696 M538 696 L594 694" stroke="${collar}" stroke-width="4" opacity="0.8"/>` +
    `</g>`
  );
}

function shirt({ c, colour, name }: Job): string {
  const base = lum(colour) < 0.35 ? "#f2efe8" : colour;
  const t = tone(base);
  const short = has(name, ["short", "korte", "kurz", "courte", "corta", "corte", "kortarm"]);
  const piping = c.rnd() < 0.5 ? "#1f2b45" : t.lo;
  const body =
    "M356 224 C322 236 268 250 244 264 C234 300 242 330 254 352 C266 430 290 500 296 556 C288 640 272 720 268 780 C330 796 470 796 532 780 C528 720 512 640 504 556 C510 500 534 430 546 352 C558 330 566 300 556 264 C532 250 478 236 444 224 Z";
  const sleeve = short
    ? [
        "M246 264 C214 290 200 350 198 420 L262 432 C266 380 266 320 256 280 Z",
        "M554 264 C586 290 600 350 602 420 L538 432 C534 380 534 320 544 280 Z",
      ]
    : [
        "M246 264 C214 290 202 420 204 560 C204 620 208 670 212 712 L266 714 C268 640 266 520 272 420 C276 360 272 300 256 270 Z",
        "M554 264 C586 290 598 420 596 560 C596 620 592 670 588 712 L534 714 C532 640 534 520 528 420 C524 360 528 300 544 270 Z",
      ];
  return (
    floor(c, 400, 812, 180, 0.4) +
    `<path d="M352 226 C366 248 434 248 448 226 C436 212 364 212 352 226 Z" fill="${t.lo2}"/>` +
    sleeve
      .map(
        (d) =>
          `<path d="${d}" fill="${c.lin(
            [
              [0, t.lo],
              [0.5, t.base],
              [1, t.lo],
            ],
            0,
            0,
            1,
            0,
          )}"/>`,
      )
      .join("") +
    `<path d="${body}" fill="${c.lin(
      [
        [0, t.lo],
        [0.3, t.base],
        [0.45, t.hi],
        [0.7, t.base],
        [1, t.lo],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    // Soft folds.
    `<path d="M320 420 C330 520 320 640 300 760 M480 420 C470 520 480 640 500 760 M370 600 C380 680 372 740 360 790" fill="none" stroke="${t.lo2}" stroke-width="10" opacity="0.12" stroke-linecap="round"/>` +
    // Stand collar with piping.
    `<path d="M348 226 C350 196 450 196 452 226 L448 254 C430 266 370 266 352 254 Z" fill="${c.lin([
      [0, t.hi2],
      [1, t.lo],
    ])}"/>` +
    `<path d="M352 254 C370 266 430 266 448 254" fill="none" stroke="${piping}" stroke-width="3"/>` +
    `<path d="M400 202 V262" stroke="${t.lo}" stroke-width="2"/>` +
    `<circle cx="400" cy="232" r="6" fill="${c.rad([
      [0, WHITE],
      [1, "#c9ccd0"],
    ])}"/>` +
    // Placket.
    `<rect x="392" y="262" width="18" height="520" fill="${t.hi}" opacity="0.6"/>` +
    `<path d="M392 262 V782 M410 262 V782" stroke="${t.lo}" stroke-width="1.5" opacity="0.7"/>` +
    [320, 400, 480, 560, 640, 720]
      .map((y) => `<circle cx="401" cy="${y}" r="4.5" fill="${t.lo}"/>`)
      .join("") +
    (short
      ? `<path d="M198 420 L262 432 M602 420 L538 432" stroke="${piping}" stroke-width="3" opacity="0.8"/>`
      : `<path d="M212 690 L266 692 M588 690 L534 692" stroke="${t.lo}" stroke-width="3"/>`)
  );
}

// --- breeches --------------------------------------------------------------------------------

function breeches({ c, colour }: Job): string {
  const t = tone(colour);
  const grip = tone(mix(colour, "#8f8578", t.light ? 0.35 : 0.2));
  const full = c.rnd() < 0.5;
  const leg = (s: 1 | -1) => {
    const x = (v: number) => 400 + (v - 400) * s;
    return `M${x(262)} 262 L${x(400)} 262 L${x(400)} 372 C${x(386)} 420 ${x(372)} 470 ${x(368)} 520 C${x(360)} 620 ${x(356)} 720 ${x(356)} 828 L${x(290)} 828 C${x(284)} 720 ${x(268)} 600 ${x(254)} 470 C${x(246)} 400 ${x(250)} 320 ${x(262)} 262 Z`;
  };
  const dots = c.pattern(
    `<circle cx="5" cy="5" r="2.3" fill="${grip.lo}" opacity="0.8"/>`,
    12,
    12,
    "rotate(30)",
  );
  const patch = (s: 1 | -1) => {
    const x = (v: number) => 400 + (v - 400) * s;
    return full
      ? `M${x(400)} 380 C${x(384)} 430 ${x(372)} 480 ${x(368)} 530 C${x(364)} 600 ${x(360)} 660 ${x(360)} 708 C${x(340)} 716 ${x(326)} 712 ${x(318)} 700 C${x(320)} 620 ${x(330)} 520 ${x(350)} 440 Z`
      : `M${x(366)} 560 C${x(364)} 610 ${x(360)} 660 ${x(360)} 708 C${x(342)} 716 ${x(326)} 712 ${x(318)} 700 C${x(318)} 650 ${x(320)} 600 ${x(326)} 556 C${x(340)} 546 ${x(356)} 548 ${x(366)} 560 Z`;
  };
  return (
    floor(c, 400, 850, 170, 0.5) +
    `<g transform="${tilt(c, 1.5, 400, 540)}">` +
    ([1, -1] as const)
      .map(
        (s) =>
          `<path d="${leg(s)}" fill="${c.lin(
            [
              [0, s === 1 ? t.lo : t.hi],
              [0.5, t.base],
              [1, s === 1 ? t.hi : t.lo],
            ],
            0,
            0,
            1,
            0,
          )}"/>` +
          `<path d="${patch(s)}" fill="${grip.base}"/>` +
          `<path d="${patch(s)}" fill="${dots}"/>` +
          `<path d="${patch(s)}" fill="none" stroke="${grip.lo}" stroke-width="1.6" stroke-dasharray="4 3"/>` +
          // Sock cuff.
          `<path d="M${400 + (290 - 400) * s} 790 L${400 + (356 - 400) * s} 790 L${400 + (356 - 400) * s} 828 L${400 + (290 - 400) * s} 828 Z" fill="${grip.lo}" opacity="0.55"/>` +
          `<path d="M${400 + (296 - 400) * s} 796 V824 M${400 + (306 - 400) * s} 796 V824 M${400 + (316 - 400) * s} 796 V824 M${400 + (326 - 400) * s} 796 V824 M${400 + (336 - 400) * s} 796 V824 M${400 + (346 - 400) * s} 796 V824" stroke="${grip.lo2}" stroke-width="1.5" opacity="0.6"/>` +
          // Pocket opening.
          `<path d="M${400 + (276 - 400) * s} 286 C${400 + (300 - 400) * s} 320 ${400 + (330 - 400) * s} 340 ${400 + (350 - 400) * s} 344" fill="none" stroke="${t.lo2}" stroke-width="2.5"/>` +
          `<path d="M${400 + (306 - 400) * s} 470 C${400 + (310 - 400) * s} 600 ${400 + (318 - 400) * s} 700 ${400 + (322 - 400) * s} 788" fill="none" stroke="${t.lo}" stroke-width="2" stroke-dasharray="5 4" opacity="0.7"/>`,
      )
      .join("") +
    // Waistband with belt loops and button; fly seam.
    `<rect x="256" y="230" width="288" height="40" rx="6" fill="${c.lin([
      [0, t.hi],
      [1, t.lo],
    ])}"/>` +
    `<path d="M262 236 H538 M262 264 H538" stroke="${t.thread}" stroke-width="1.5" stroke-dasharray="5 4"/>` +
    [282, 336, 464, 518]
      .map(
        (x) =>
          `<rect x="${x - 6}" y="224" width="12" height="52" rx="3" fill="${t.base}" stroke="${t.lo}" stroke-width="1.5"/>`,
      )
      .join("") +
    `<circle cx="400" cy="250" r="9" fill="${steel(c)}"/>` +
    `<path d="M400 270 V360 C400 372 392 378 384 380" fill="none" stroke="${t.lo2}" stroke-width="2.5"/>` +
    `<path d="M412 272 V356" stroke="${t.thread}" stroke-width="1.5" stroke-dasharray="5 4"/>` +
    `</g>`
  );
}

// --- riding boots ----------------------------------------------------------------------------

function ridingBoots({ c, colour }: Job): string {
  const laces = c.rnd() < 0.75;
  const one = (dx: number, dy: number, k: number) => {
    const t = tone(mix(colour, INK, k));
    const boot =
      "M38 -26 C70 -18 112 -8 152 0 C162 150 156 300 146 440 C142 480 150 520 160 545 L160 590 L-46 590 C-90 590 -112 572 -110 548 C-108 520 -76 504 -30 490 C10 478 28 440 34 380 C40 250 36 100 38 -26 Z";
    return (
      `<g transform="translate(${dx} ${dy})">` +
      `<path d="${boot}" fill="${c.lin(
        [
          [0, t.lo2],
          [0.2, t.base],
          [0.38, t.hi2],
          [0.52, t.hi],
          [0.8, t.base],
          [1, t.lo2],
        ],
        0,
        0,
        1,
        0,
      )}"/>` +
      `<path d="M58 -14 C54 120 60 300 64 430" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="${t.light ? 0.4 : 0.22}"/>` +
      `<ellipse cx="-62" cy="530" rx="34" ry="14" fill="#fff" opacity="0.2"/>` +
      // Top band and back zip.
      `<path d="M38 -26 C70 -18 112 -8 152 0 L151 18 C112 10 70 0 38 -8 Z" fill="${t.lo2}" opacity="0.7"/>` +
      `<path d="M150 20 C158 170 152 310 142 444" fill="none" stroke="${steel(c, [140, 0, 160, 440])}" stroke-width="5"/>` +
      `<rect x="144" y="20" width="10" height="22" rx="3" fill="${steel(c)}"/>` +
      // Laces at the front of the ankle.
      (laces
        ? `<path d="M30 300 C30 380 22 440 6 482 L36 488 C52 440 60 380 62 300 Z" fill="${t.lo2}"/>` +
          Array.from({ length: 6 }, (_, i) => {
            const y = 312 + i * 28;
            const xa = 34 - i * 3.6;
            return `<path d="M${xa} ${y} L${xa + 26} ${y + 14} M${xa + 26} ${y} L${xa} ${y + 14}" stroke="${t.thread}" stroke-width="3" stroke-linecap="round"/>`;
          }).join("")
        : "") +
      // Sole, heel and welt.
      `<path d="M-46 590 C-90 590 -112 572 -110 548 L-108 556 C-100 576 -80 578 -46 578 L104 578 L104 590 Z" fill="#1a1614"/>` +
      `<rect x="104" y="560" width="58" height="34" rx="3" fill="#1a1614"/>` +
      `<path d="M-100 566 C-90 575 -70 578 -46 578 L104 578" fill="none" stroke="${t.thread}" stroke-width="1.6" stroke-dasharray="4 3"/>` +
      `</g>`
    );
  };
  return floor(c, 420, 838, 250) + one(470, 236, 0.18) + one(338, 248, 0);
}

// --- gloves and accessories ------------------------------------------------------------------

function glovesOrAccessory(job: Job): string {
  const { name } = job;
  if (has(name, ["spur", "sporen", "sporn", "eperon", "sperone", "espuela", "sporre"]))
    return spurs(job);
  if (has(name, ["belt", "gurtel", "riem", "ceinture", "cintura", "cinturon", "balte", "skarp"]))
    return belt(job);
  if (has(name, ["hairnet", "haarnetz", "haarnet", "resille", "retina", "redecilla", "harnat"]))
    return hairnets(job);
  return gloves(job);
}

function gloves({ c, colour }: Job): string {
  const glove = (x: number, y: number, a: number, k: number, flip: boolean) => {
    const t = tone(mix(colour, t0.light ? "#6d6358" : INK, k));
    const finger = (fx: number, fy: number, w: number, h: number, r: number) =>
      `<rect x="${fx - w / 2}" y="${fy - h}" width="${w}" height="${h + 20}" rx="${w / 2}" fill="${c.lin(
        [
          [0, t.hi],
          [0.5, t.base],
          [1, t.lo],
        ],
        0,
        0,
        1,
        0,
      )}" transform="rotate(${r} ${fx} ${fy})"/>`;
    return (
      `<g transform="translate(${x} ${y}) rotate(${a}) scale(${flip ? -1 : 1} 1)">` +
      finger(-50, -150, 36, 118, -8) +
      finger(-14, -164, 38, 150, -2) +
      finger(24, -160, 38, 142, 3) +
      finger(58, -146, 34, 112, 9) +
      `<rect x="-84" y="-150" width="40" height="104" rx="20" fill="${c.lin(
        [
          [0, t.hi],
          [1, t.lo],
        ],
        0,
        0,
        1,
        0,
      )}" transform="rotate(-30 -64 -50)"/>` +
      `<path d="M-74 -150 C-78 -80 -76 -30 -66 0 L70 0 C80 -40 82 -110 76 -150 Z" fill="${c.lin(
        [
          [0, t.hi],
          [0.6, t.base],
          [1, t.lo],
        ],
        0,
        0,
        1,
        0.3,
      )}"/>` +
      `<path d="M-30 -150 V-196 M6 -150 V-206 M42 -148 V-196" stroke="${t.lo2}" stroke-width="2" opacity="0.6"/>` +
      `<path d="M-50 -166 V-250 M-14 -180 V-296 M24 -176 V-286 M58 -158 V-238" stroke="${t.thread}" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.7"/>` +
      // Cuff with a closure tab.
      `<rect x="-70" y="-4" width="140" height="70" rx="10" fill="${t.lo}"/>` +
      `<rect x="-70" y="-4" width="140" height="70" rx="10" fill="${c.pattern(`<path d="M0 3 H8" stroke="#000" stroke-width="1.4" opacity="0.25"/>`, 8, 6)}"/>` +
      `<path d="M-60 6 L64 6 L74 20 C70 40 60 46 50 46 L-60 46 Z" fill="${c.lin([
        [0, t.hi],
        [1, t.base],
      ])}"/>` +
      `<path d="M-54 12 H58 M-54 40 H50" stroke="${t.thread}" stroke-width="1.5" stroke-dasharray="4 3"/>` +
      `</g>`
    );
  };
  const t0 = tone(colour);
  return (
    floor(c, 400, 800, 240, 0.7) + glove(470, 720, 12, 0.15, true) + glove(340, 740, -10, 0, false)
  );
}

function spurs({ c, colour }: Job): string {
  const one = (dx: number, dy: number, s: number, k: number) => {
    const st = steel(c);
    const lt = tone(mix(colour, "#000", k));
    return (
      `<g transform="translate(${dx} ${dy}) scale(${s})">` +
      strap("M-150 4 C-150 -70 150 -70 150 4", 14, lt, { stitch: false }) +
      `<path d="M-150 0 C-160 80 -60 130 0 130 C60 130 160 80 150 0" fill="none" stroke="#3c3f43" stroke-width="20" stroke-linecap="round" opacity="0.4"/>` +
      `<path d="M-150 0 C-160 80 -60 130 0 130 C60 130 160 80 150 0" fill="none" stroke="${st}" stroke-width="16" stroke-linecap="round"/>` +
      `<path d="M-140 30 C-130 90 -60 120 -10 124" fill="none" stroke="#fff" stroke-width="3" opacity="0.7"/>` +
      `<path d="M0 128 L0 168" stroke="${steel(c, [-7, 0, 7, 0])}" stroke-width="14" stroke-linecap="round"/>` +
      `<ellipse cx="0" cy="176" rx="12" ry="9" fill="${st}"/>` +
      `<rect x="-166" y="-12" width="30" height="26" rx="6" fill="${st}"/><rect x="136" y="-12" width="30" height="26" rx="6" fill="${st}"/>` +
      `<rect x="-20" y="-58" width="34" height="24" rx="5" fill="none" stroke="${st}" stroke-width="4"/>` +
      `</g>`
    );
  };
  return floor(c, 400, 790, 250, 0.8) + one(490, 430, 0.92, 0.15) + one(330, 580, 1, 0);
}

function belt({ c, colour }: Job): string {
  const t = tone(colour);
  return (
    floor(c, 400, 760, 230) +
    [190, 150, 110]
      .map(
        (r, i) =>
          `<ellipse cx="400" cy="${600 - i * 6}" rx="${r + 40}" ry="${r * 0.55}" fill="none" stroke="${t.lo2}" stroke-width="40"/><ellipse cx="400" cy="${600 - i * 6}" rx="${r + 40}" ry="${r * 0.55}" fill="none" stroke="${c.lin(
            [
              [0, t.hi],
              [1, t.lo],
            ],
          )}" stroke-width="34"/><ellipse cx="400" cy="${600 - i * 6}" rx="${r + 40}" ry="${r * 0.55}" fill="none" stroke="${t.thread}" stroke-width="26" stroke-dasharray="6 5" opacity="0.6"/><ellipse cx="400" cy="${600 - i * 6}" rx="${r + 40}" ry="${r * 0.55}" fill="none" stroke="${t.base}" stroke-width="23"/>`,
      )
      .join("") +
    `<rect x="356" y="676" width="88" height="62" rx="12" fill="none" stroke="${steel(c)}" stroke-width="10"/>` +
    `<path d="M400 682 V732" stroke="${steel(c)}" stroke-width="6"/>`
  );
}

function hairnets({ c, colour }: Job): string {
  const t = tone(colour);
  const mesh = c.pattern(
    `<path d="M0 0 H8 M0 0 V8" stroke="${t.base}" stroke-width="1.3"/>`,
    8,
    8,
    "rotate(45)",
  );
  const net = (cx: number, cy: number, r: number) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.82}" fill="${t.base}" opacity="0.18"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.82}" fill="${mesh}"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.82}" fill="none" stroke="${t.lo}" stroke-width="7"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.82}" fill="none" stroke="${t.hi}" stroke-width="2" stroke-dasharray="3 4"/>`;
  return floor(c, 400, 740, 250, 0.4) + net(320, 560, 150) + net(500, 500, 130);
}

// --- feed and supplements --------------------------------------------------------------------

function feed({ c, colour, name }: Job): string {
  const sack =
    has(name, [
      "muesli",
      "musli",
      "mash",
      "pellet",
      "cubes",
      "korrels",
      "brok",
      "fieno",
      "hay",
      "sack",
      "sacco",
      "saco",
      "chaff",
      "hacksel",
      "kg",
    ]) ||
    (!has(name, [
      "powder",
      "pulver",
      "polvere",
      "poudre",
      "polvo",
      "integratore",
      "supplement",
      "biotin",
      "biscott",
      "treat",
      "leckerli",
      "snoepjes",
      "friandise",
    ]) &&
      c.rnd() < 0.5);
  return sack
    ? feedSack({ c, colour, name, matte: false })
    : tub({ c, colour, name, matte: false });
}

function feedSack({ c, colour }: Job): string {
  const paper = tone(c.rnd() < 0.55 ? "#d9c19a" : "#efeae1");
  const t = tone(colour);
  const d =
    "M246 312 L554 312 L560 336 C588 460 594 650 578 784 C520 806 280 806 222 784 C206 650 212 460 240 336 Z";
  return (
    floor(c, 400, 800, 230) +
    `<path d="${d}" fill="${c.lin(
      [
        [0, paper.lo],
        [0.18, paper.base],
        [0.42, paper.hi],
        [0.7, paper.base],
        [1, paper.lo2],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    `<path d="${d}" fill="${c.lin([
      [0, "#000", 0],
      [0.8, "#000", 0],
      [1, "#000", 0.16],
    ])}"/>` +
    // Creases.
    `<path d="M262 380 C300 420 300 500 270 560 M540 400 C510 450 520 540 548 600 M300 740 C360 720 440 720 500 744" fill="none" stroke="${paper.lo2}" stroke-width="6" opacity="0.18" stroke-linecap="round"/>` +
    `<path d="M268 386 C304 426 304 504 276 562" fill="none" stroke="#fff" stroke-width="3" opacity="0.4"/>` +
    // Folded, stitched top.
    `<path d="M236 290 L564 290 L560 340 L240 340 Z" fill="${c.lin([
      [0, paper.hi],
      [1, paper.lo],
    ])}"/>` +
    `<path d="M236 290 l18 -14 l18 14 l18 -14 l18 14 l18 -14 l18 14 l18 -14 l18 14 l18 -14 l18 14 l18 -14 l18 14 l18 -14 l18 14 l18 -14 l18 14 l18 -14 l18 14" fill="${paper.base}"/>` +
    `<path d="M240 318 H560" stroke="${paper.lo2}" stroke-width="2" stroke-dasharray="3 3"/>` +
    // Label band.
    `<path d="M216 470 C340 482 460 482 586 470 L590 650 C460 664 340 664 214 650 Z" fill="${c.lin(
      [
        [0, t.lo],
        [0.4, t.base],
        [1, t.lo2],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    `<path d="M300 512 C360 518 440 518 500 512 L502 612 C440 618 360 618 298 612 Z" fill="${paper.hi2}" opacity="0.92"/>` +
    `<path d="M216 482 C340 494 460 494 586 482" fill="none" stroke="${t.hi}" stroke-width="2" opacity="0.7"/>` +
    horseshoe(400, 562, 0.42, c.rnd() < 0.5 ? brass(c) : t.base)
  );
}

function tub({ c, colour }: Job, lidColour?: string): string {
  const white = tone("#f1eee7");
  const t = tone(colour);
  const lid = tone(lidColour ?? colour);
  const cx = 400;
  const top = 430;
  const bottom = 780;
  const rx = 150;
  const ry = 36;
  return (
    floor(c, 400, bottom + 6, 170) +
    `<path d="M${cx - rx} ${top} L${cx - rx + 14} ${bottom} A${rx - 14} ${ry - 6} 0 0 0 ${cx + rx - 14} ${bottom} L${cx + rx} ${top} Z" fill="${c.lin(
      [
        [0, white.lo],
        [0.25, white.hi2],
        [0.5, white.base],
        [1, white.lo2],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    // Label band.
    `<path d="M${cx - rx + 5} ${top + 110} A${rx - 5} ${ry - 2} 0 0 0 ${cx + rx - 5} ${top + 110} L${cx + rx - 10} ${top + 280} A${rx - 10} ${ry - 4} 0 0 1 ${cx - rx + 10} ${top + 280} Z" fill="${c.lin(
      [
        [0, t.lo2],
        [0.25, t.hi],
        [0.5, t.base],
        [1, t.lo2],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    `<path d="M${cx - 80} ${top + 160} A90 22 0 0 0 ${cx + 80} ${top + 160} L${cx + 80} ${top + 240} A90 22 0 0 1 ${cx - 80} ${top + 240} Z" fill="#fbf9f5" opacity="0.92"/>` +
    horseshoe(cx, top + 210, 0.3, t.base) +
    // Lid.
    `<path d="M${cx - rx - 8} ${top - 40} L${cx - rx - 8} ${top} A${rx + 8} ${ry + 2} 0 0 0 ${cx + rx + 8} ${top} L${cx + rx + 8} ${top - 40} Z" fill="${c.lin(
      [
        [0, lid.lo2],
        [0.3, lid.hi],
        [0.6, lid.base],
        [1, lid.lo2],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    `<ellipse cx="${cx}" cy="${top - 40}" rx="${rx + 8}" ry="${ry + 2}" fill="${c.lin([
      [0, lid.hi],
      [1, lid.base],
    ])}"/>` +
    `<ellipse cx="${cx}" cy="${top - 40}" rx="${rx - 20}" ry="${ry - 8}" fill="none" stroke="${lid.lo}" stroke-width="3" opacity="0.6"/>` +
    Array.from({ length: 22 }, (_, i) => {
      const x = cx - rx - 2 + i * ((2 * rx + 4) / 21);
      return `<path d="M${x.toFixed(1)} ${top - 32} V${top - 4}" stroke="${lid.lo2}" stroke-width="2" opacity="0.35"/>`;
    }).join("")
  );
}

/** A horseshoe badge, for blank labels. */
function horseshoe(cx: number, cy: number, s: number, fill: string): string {
  return (
    `<g transform="translate(${cx} ${cy}) scale(${s})">` +
    `<path fill-rule="evenodd" fill="${fill}" d="M-70 90 C-110 20 -100 -90 0 -96 C100 -90 110 20 70 90 L36 90 C62 30 64 -54 0 -58 C-64 -54 -62 30 -36 90 Z"/>` +
    [-1, 1]
      .map((k) =>
        [-40, 0, 40]
          .map((y) => `<circle cx="${k * (y === -40 ? 64 : 76)}" cy="${y}" r="6" fill="#fbf9f5"/>`)
          .join(""),
      )
      .join("") +
    `</g>`
  );
}

// --- first aid -------------------------------------------------------------------------------

function firstAid({ c, colour, name }: Job): string {
  const band = lum(colour) > 0.6 ? (c.rnd() < 0.5 ? "#2f6b4f" : "#9b2d2d") : colour;
  if (has(name, ["vaska", "bag", "tasche", "tas ", "sac ", "borsa", "bolsa", "kit", "pouch"]))
    return aidBag(c, band);
  if (
    has(name, [
      "argilla",
      "clay",
      "lehm",
      "klei",
      "argile",
      "arcilla",
      "salbe",
      "balm",
      "baume",
      "balsamo",
      "cream",
      "crema",
      "creme",
      "ointment",
      "zalf",
    ])
  )
    return tub({
      c,
      colour: has(name, ["verde", "green", "grun", "vert"]) ? "#5c7a4e" : band,
      name,
      matte: false,
    });
  if (
    has(name, [
      "spray",
      "lotion",
      "liquid",
      "flussig",
      "olie",
      "olio",
      "huile",
      "aceite",
      "shampoo",
      "gel",
      "tinktur",
      "tintura",
    ])
  )
    return aidBottle(c, band);
  return aidTin(c, band);
}

function cross(cx: number, cy: number, s: number, fill: string): string {
  return `<path d="M${cx - 12 * s} ${cy - 36 * s} h${24 * s} v${24 * s} h${24 * s} v${24 * s} h${-24 * s} v${24 * s} h${-24 * s} v${-24 * s} h${-24 * s} v${-24 * s} h${24 * s} Z" fill="${fill}"/>`;
}

function aidTin(c: Canvas, band: string): string {
  const w = tone("#f3f1ec");
  const t = tone(band);
  return (
    floor(c, 420, 770, 250) +
    // Top and side faces.
    `<path d="M228 450 L292 392 L626 392 L572 450 Z" fill="${c.lin([
      [0, w.hi2],
      [1, w.base],
    ])}"/>` +
    `<path d="M572 450 L626 392 L626 704 L572 768 Z" fill="${c.lin(
      [
        [0, w.lo],
        [1, w.lo2],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    `<rect x="228" y="450" width="344" height="318" rx="10" fill="${c.lin(
      [
        [0, w.base],
        [0.5, w.hi2],
        [1, w.lo],
      ],
      0,
      0,
      1,
      0.4,
    )}"/>` +
    // Lid seam.
    `<path d="M228 506 H572 L626 444" fill="none" stroke="${w.lo2}" stroke-width="3" opacity="0.6"/>` +
    // Band with a white cross.
    `<path d="M228 560 H572 V668 H228 Z" fill="${c.lin(
      [
        [0, t.hi],
        [1, t.lo],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    `<path d="M572 560 L626 498 L626 606 L572 668 Z" fill="${t.lo2}"/>` +
    cross(400, 614, 1.15, "#fbfaf7") +
    // Clasp and handle.
    `<rect x="384" y="494" width="32" height="26" rx="4" fill="${steel(c)}"/>` +
    `<path d="M380 420 C380 380 470 380 470 420" fill="none" stroke="#3a3a3c" stroke-width="12" stroke-linecap="round"/>` +
    `<path d="M228 454 H572" stroke="#fff" stroke-width="4" opacity="0.8"/>`
  );
}

function aidBag(c: Canvas, band: string): string {
  const t = tone(band);
  const d =
    "M206 470 C206 420 240 396 290 396 L510 396 C560 396 594 420 594 470 L600 740 C600 770 580 786 550 786 L250 786 C220 786 200 770 200 740 Z";
  return (
    floor(c, 400, 792, 240) +
    strap("M300 398 C300 300 500 300 500 398", 22, tone("#2a2a2c"), { stitch: true }) +
    `<path d="${d}" fill="${c.lin(
      [
        [0, t.hi],
        [0.4, t.base],
        [1, t.lo],
      ],
      0,
      0,
      0.6,
      1,
    )}"/>` +
    `<path d="${d}" fill="${c.rad(
      [
        [0, WHITE, 0.25],
        [1, WHITE, 0],
      ],
      0.35,
      0.3,
      0.6,
    )}"/>` +
    seam(d, t.hi2, 400, 590, 0.95, 1.8) +
    // Zip.
    `<path d="M214 450 C300 436 500 436 586 450" fill="none" stroke="#222" stroke-width="10"/>` +
    `<path d="M214 450 C300 436 500 436 586 450" fill="none" stroke="#777" stroke-width="5" stroke-dasharray="2 2"/>` +
    `<rect x="540" y="440" width="18" height="40" rx="5" fill="${steel(c)}"/>` +
    // Cross patch.
    `<rect x="320" y="520" width="160" height="160" rx="20" fill="#fbfaf7"/>` +
    `<rect x="320" y="520" width="160" height="160" rx="20" fill="none" stroke="${t.lo}" stroke-width="2" stroke-dasharray="5 4" transform="translate(400 600) scale(0.92) translate(-400 -600)"/>` +
    cross(400, 600, 1.55, band)
  );
}

function aidBottle(c: Canvas, band: string): string {
  const w = tone("#f3f1ec");
  const t = tone(band);
  const d =
    "M310 420 C310 384 340 370 370 366 L430 366 C460 370 490 384 490 420 L494 770 C494 790 480 800 460 800 L340 800 C320 800 306 790 306 770 Z";
  return (
    floor(c, 400, 802, 130) +
    `<rect x="352" y="280" width="96" height="90" rx="10" fill="${c.lin(
      [
        [0, "#3a3a3c"],
        [0.4, "#77777b"],
        [1, "#2a2a2c"],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    `<path d="M380 200 L430 200 L436 232 L420 234 L420 282 L380 282 Z" fill="${c.lin(
      [
        [0, "#555"],
        [0.5, "#999"],
        [1, "#333"],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    `<rect x="430" y="214" width="40" height="14" rx="4" fill="#4a4a4e"/>` +
    `<path d="${d}" fill="${c.lin(
      [
        [0, w.lo],
        [0.25, w.hi2],
        [0.5, w.base],
        [1, w.lo2],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    `<path d="M306 520 H494 V680 H306 Z" fill="${c.lin(
      [
        [0, t.lo],
        [0.3, t.hi],
        [1, t.lo2],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    cross(400, 600, 1.05, "#fbfaf7") +
    `<path d="M330 420 V760" stroke="#fff" stroke-width="8" opacity="0.5" stroke-linecap="round"/>`
  );
}

// --- stable yard -----------------------------------------------------------------------------

function stableYard(job: Job): string {
  const { name } = job;
  if (has(name, ["emmer", "bucket", "eimer", "seau", "secchio", "cubo", "hink"]))
    return bucket(job);
  if (
    has(name, [
      "hooinet",
      "hay net",
      "haynet",
      "heunetz",
      "filet a foin",
      "rete",
      "red de heno",
      "hoinat",
    ])
  )
    return hayNet(job);
  if (has(name, ["gordijn", "curtain", "vorhang", "rideau", "tenda", "cortina", "gardin"]))
    return curtain(job);
  if (
    has(name, [
      "zadelbok",
      "saddle rack",
      "saddle stand",
      "sattelbock",
      "porte selle",
      "portasella",
      "sadelbock",
    ])
  )
    return saddleRack(job);
  if (has(name, ["haak", "hook", "haken", "crochet", "gancio", "gancho", "krok"]))
    return bridleHook(job);
  return trunk(job);
}

function trunk({ c, colour }: Job): string {
  const t = tone(colour);
  const br = brass(c);
  const x0 = 186;
  const x1 = 562;
  const y0 = 470;
  const y1 = 792;
  const dx = 82;
  const dy = -60;
  const corner = (x: number, y: number, sx: number, sy: number) =>
    `<path d="M${x} ${y} h${34 * sx} q${4 * sx} 0 ${4 * sx} ${4 * sy} v${8 * sy} h${-26 * sx} v${26 * sy} h${-8 * sx} q${-4 * sx} 0 ${-4 * sx} ${-4 * sy} Z" fill="${br}"/>` +
    `<circle cx="${x + 8 * sx}" cy="${y + 8 * sy}" r="2.5" fill="#6b4f1f"/>`;
  return (
    floor(c, 420, y1 + 4, 270) +
    // Lid top and side.
    `<path d="M${x0} ${y0} L${x0 + dx} ${y0 + dy} L${x1 + dx} ${y0 + dy} L${x1} ${y0} Z" fill="${c.lin(
      [
        [0, t.hi2],
        [1, t.hi],
      ],
    )}"/>` +
    `<path d="M${x1} ${y0} L${x1 + dx} ${y0 + dy} L${x1 + dx} ${y1 + dy} L${x1} ${y1} Z" fill="${c.lin(
      [
        [0, t.lo],
        [1, t.lo2],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${c.lin(
      [
        [0, t.base],
        [0.55, t.hi],
        [1, t.lo],
      ],
      0,
      0,
      1,
      0.3,
    )}"/>` +
    // Edge trims.
    `<path d="M${x0} ${y0} L${x0 + dx} ${y0 + dy} L${x1 + dx} ${y0 + dy} L${x1 + dx} ${y1 + dy} L${x1} ${y1} L${x0} ${y1} Z M${x0} ${y0} H${x1} L${x1 + dx} ${y0 + dy} M${x1} ${y0} V${y1}" fill="none" stroke="#c9cdd1" stroke-width="7" stroke-linejoin="round"/>` +
    `<path d="M${x0} ${y0 + 70} H${x1} L${x1 + dx} ${y0 + 70 + dy}" fill="none" stroke="#c9cdd1" stroke-width="6"/>` +
    `<path d="M${x0} ${y0 + 76} H${x1}" stroke="#000" stroke-width="2" opacity="0.25"/>` +
    // Brass corners.
    corner(x0, y0, 1, 1) +
    corner(x1, y0, -1, 1) +
    corner(x0, y1, 1, -1) +
    corner(x1, y1, -1, -1) +
    // Hasp, name plate, side handle.
    `<rect x="${(x0 + x1) / 2 - 22}" y="${y0 + 50}" width="44" height="56" rx="8" fill="${br}"/>` +
    `<rect x="${(x0 + x1) / 2 - 8}" y="${y0 + 80}" width="16" height="18" rx="3" fill="#6b4f1f"/>` +
    `<rect x="${(x0 + x1) / 2 - 70}" y="${y0 + 160}" width="140" height="44" rx="6" fill="${br}"/>` +
    `<rect x="${(x0 + x1) / 2 - 62}" y="${y0 + 167}" width="124" height="30" rx="3" fill="none" stroke="#8a6a2a" stroke-width="1.5"/>` +
    `<path d="M${x1 + 22} ${y0 + 120} C${x1 + 30} ${y0 + 170} ${x1 + 52} ${y0 + 160} ${x1 + 60} ${y0 + 92}" fill="none" stroke="#2a2522" stroke-width="10" stroke-linecap="round"/>` +
    `<path d="M${x1 + 16} ${y0 + 108} l12 -6 v22 l-12 6 Z M${x1 + 56} ${y0 + 80} l12 -6 v22 l-12 6 Z" fill="${br}"/>`
  );
}

function bucket({ c, colour }: Job): string {
  const t = tone(colour);
  const cx = 400;
  const top = 420;
  const bottom = 780;
  return (
    floor(c, 400, bottom + 4, 170) +
    // Handle.
    `<path d="M${cx - 176} ${top + 20} C${cx - 170} ${top - 220} ${cx + 170} ${top - 220} ${cx + 176} ${top + 20}" fill="none" stroke="${steel(c, [cx - 176, top - 200, cx + 176, top])}" stroke-width="6"/>` +
    `<rect x="${cx - 50}" y="${top - 172}" width="100" height="26" rx="13" fill="${c.lin([
      [0, "#3a3a3c"],
      [1, "#111"],
    ])}"/>` +
    // Inside.
    `<ellipse cx="${cx}" cy="${top}" rx="178" ry="46" fill="${t.lo2}"/>` +
    `<path d="M${cx - 178} ${top} L${cx - 132} ${bottom} A132 34 0 0 0 ${cx + 132} ${bottom} L${cx + 178} ${top} A178 46 0 0 1 ${cx - 178} ${top} Z" fill="${c.lin(
      [
        [0, t.lo],
        [0.22, t.hi2],
        [0.45, t.base],
        [1, t.lo2],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    [0.33, 0.66]
      .map((u) => {
        const y = top + (bottom - top) * u;
        const rx = 178 - 46 * u;
        return `<path d="M${cx - rx} ${y} A${rx} ${46 - 12 * u} 0 0 0 ${cx + rx} ${y}" fill="none" stroke="${t.lo2}" stroke-width="4" opacity="0.4"/>`;
      })
      .join("") +
    `<ellipse cx="${cx}" cy="${top}" rx="178" ry="46" fill="none" stroke="${t.hi}" stroke-width="10"/>` +
    `<ellipse cx="${cx}" cy="${top + 3}" rx="170" ry="42" fill="none" stroke="${t.lo}" stroke-width="2" opacity="0.6"/>` +
    [-1, 1]
      .map(
        (k) =>
          `<rect x="${cx + k * 172 - 10}" y="${top + 6}" width="20" height="30" rx="6" fill="${t.lo}"/>`,
      )
      .join("") +
    `<path d="M${cx - 120} ${top + 70} L${cx - 96} ${bottom - 40}" stroke="#fff" stroke-width="12" opacity="0.25" stroke-linecap="round"/>`
  );
}

function hayNet({ c, colour }: Job): string {
  const t = tone(
    lum(colour) > 0.7
      ? "#1f2b45"
      : colour === "#1f2b45" || colour === "#5b1f2b"
        ? colour
        : "#2a2a2c",
  );
  const hay = tone("#d2b56c");
  const d = "M376 300 C250 380 214 560 276 720 C318 806 482 806 524 720 C586 560 550 380 424 300 Z";
  const net = c.pattern(
    `<path d="M0 0 L22 22 M22 0 L0 22" stroke="${t.base}" stroke-width="3.5"/><path d="M0 0 L22 22 M22 0 L0 22" stroke="${t.hi}" stroke-width="1" opacity="0.6"/>`,
    22,
    22,
  );
  const strands = Array.from({ length: 90 }, () => {
    const x = 270 + c.rnd() * 260;
    const y = 330 + c.rnd() * 450;
    const a = (c.rnd() - 0.5) * 140;
    const l = 20 + c.rnd() * 40;
    return `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l${l.toFixed(0)} 0" stroke="${c.rnd() < 0.5 ? hay.hi : hay.lo}" stroke-width="2" transform="rotate(${a.toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
  }).join("");
  return (
    wallShadow(c, d, 16, 26, 0.8) +
    floor(c, 400, 880, 120, 0.3) +
    `<ellipse cx="400" cy="214" rx="26" ry="26" fill="none" stroke="${steel(c)}" stroke-width="8"/>` +
    `<path d="M400 238 L380 300 M400 238 L420 300" stroke="${t.base}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="${d}" fill="${c.rad(
      [
        [0, hay.hi],
        [0.7, hay.base],
        [1, hay.lo2],
      ],
      0.42,
      0.4,
      0.65,
    )}"/>` +
    `<g clip-path="url(#${clip(c, d)})">${strands}</g>` +
    `<path d="${d}" fill="${net}"/>` +
    `<path d="${d}" fill="${c.rad(
      [
        [0.6, "#000", 0],
        [1, "#000", 0.3],
      ],
      0.45,
      0.45,
      0.6,
    )}"/>` +
    `<ellipse cx="400" cy="300" rx="34" ry="12" fill="${t.base}"/>` +
    // Hay poking through.
    `<path d="M300 520 l-30 -6 M296 600 l-28 6 M512 560 l30 -4 M330 760 l-14 22 M470 770 l18 20" stroke="${hay.hi}" stroke-width="2.5" stroke-linecap="round"/>`
  );
}

function clip(c: Canvas, d: string): string {
  const id = c.id();
  c.defs.push(`<clipPath id="${id}"><path d="${d}"/></clipPath>`);
  return id;
}

function curtain({ c, colour }: Job): string {
  const t = tone(colour);
  const edge = contrast(colour, c.rnd);
  const folds = 7;
  const x0 = 190;
  const x1 = 610;
  const w = (x1 - x0) / folds;
  const panel = `M${x0} 300 H${x1} V700 ${Array.from({ length: folds }, (_, i) => `Q${x1 - w * (i + 0.5)} 780 ${x1 - w * (i + 1)} 700`).join(" ")} Z`;
  const pleats = c.lin(
    Array.from(
      { length: folds * 2 + 1 },
      (_, i) => [i / (folds * 2), i % 2 ? t.hi : t.lo] as const,
    ),
    x0,
    0,
    x1,
    0,
    true,
  );
  return (
    wallShadow(c, panel, 12, 20, 0.8) +
    `<path d="${panel}" fill="${pleats}"/>` +
    `<path d="${panel}" fill="${c.lin([
      [0, "#fff", 0.1],
      [1, "#000", 0.15],
    ])}"/>` +
    `<path d="${panel.replace(/^M\S+ 300 H\S+ V700 /, `M${x1} 700 `).replace(/ Z$/, "")}" fill="none" stroke="${edge}" stroke-width="12"/>` +
    // Valance with scallops.
    `<path d="M${x0 - 6} 290 H${x1 + 6} V370 ${Array.from({ length: 6 }, (_, i) => `Q${x1 + 6 - ((x1 - x0 + 12) / 6) * (i + 0.5)} 410 ${x1 + 6 - ((x1 - x0 + 12) / 6) * (i + 1)} 370`).join(" ")} Z" fill="${c.lin(
      [
        [0, t.hi],
        [1, t.base],
      ],
    )}"/>` +
    `<path d="M${x1 + 6} 370 ${Array.from({ length: 6 }, (_, i) => `Q${x1 + 6 - ((x1 - x0 + 12) / 6) * (i + 0.5)} 410 ${x1 + 6 - ((x1 - x0 + 12) / 6) * (i + 1)} 370`).join(" ")}" fill="none" stroke="${edge}" stroke-width="9"/>` +
    // Rod.
    `<rect x="${x0 - 40}" y="276" width="${x1 - x0 + 80}" height="16" rx="8" fill="${brass(c, [0, 276, 0, 292])}"/>` +
    `<circle cx="${x0 - 44}" cy="284" r="16" fill="${brass(c)}"/><circle cx="${x1 + 44}" cy="284" r="16" fill="${brass(c)}"/>`
  );
}

function saddleRack({ c, colour }: Job): string {
  const wood = tone(lum(colour) > 0.35 ? "#a87444" : "#8a5a32");
  const pad = tone(colour === "#1f2b45" || lum(colour) < 0.35 ? colour : "#1f2b45");
  const leg = (x1: number, y1: number, x2: number, y2: number, k: number) =>
    `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${mix(wood.lo2, wood.base, k)}" stroke-width="24" stroke-linecap="round"/>` +
    `<path d="M${x1 - 4} ${y1} L${x2 - 4} ${y2}" stroke="${wood.hi}" stroke-width="5" stroke-linecap="round" opacity="${0.4 * k}"/>`;
  return (
    floor(c, 420, 800, 260) +
    leg(310, 410, 560, 780, 0.4) +
    leg(530, 410, 300, 780, 0.4) +
    `<path d="M310 410 L380 380 M530 410 L600 380" stroke="${wood.lo}" stroke-width="16" stroke-linecap="round"/>` +
    leg(240, 440, 490, 800, 1) +
    leg(460, 440, 210, 800, 1) +
    `<circle cx="350" cy="620" r="9" fill="${steel(c)}"/>` +
    `<path d="M220 800 L280 800 M460 800 L520 800" stroke="#2a2522" stroke-width="10" stroke-linecap="round"/>` +
    // Padded top rail.
    `<path d="M200 440 C200 400 280 380 400 368 C520 356 600 360 620 380 C630 400 600 430 480 446 C360 460 240 470 210 460 Z" fill="${c.lin(
      [
        [0, pad.hi],
        [1, pad.lo2],
      ],
    )}"/>` +
    seam(
      "M200 440 C200 400 280 380 400 368 C520 356 600 360 620 380 C630 400 600 430 480 446 C360 460 240 470 210 460 Z",
      pad.thread,
      410,
      414,
      0.9,
    )
  );
}

function bridleHook({ c }: Job): string {
  const br = brass(c);
  return (
    wallShadow(
      c,
      "M330 300 H470 V420 H330 Z M400 360 C300 400 280 600 400 640 C520 600 500 400 400 360 Z",
      12,
      20,
      0.9,
    ) +
    `<rect x="340" y="300" width="120" height="150" rx="16" fill="${c.lin(
      [
        [0, "#5c3a22"],
        [1, "#3a2416"],
      ],
      0,
      0,
      1,
      1,
    )}"/>` +
    `<rect x="340" y="300" width="120" height="150" rx="16" fill="none" stroke="${br}" stroke-width="5"/>` +
    // Saddle-shaped centre arm and two side hooks.
    `<path d="M400 400 C330 420 316 560 400 610 C484 560 470 420 400 400 Z" fill="${br}"/>` +
    `<path d="M400 420 C350 440 342 548 400 584 C458 548 450 440 400 420 Z" fill="${c.lin([
      [0, "#000", 0.15],
      [1, "#000", 0.35],
    ])}"/>` +
    `<path d="M360 430 C260 470 220 560 236 600 C246 620 270 610 262 590" fill="none" stroke="${br}" stroke-width="16" stroke-linecap="round"/>` +
    `<path d="M440 430 C540 470 580 560 564 600 C554 620 530 610 538 590" fill="none" stroke="${br}" stroke-width="16" stroke-linecap="round"/>` +
    `<path d="M352 424 C270 460 236 540 240 590" fill="none" stroke="#fff" stroke-width="3" opacity="0.6"/>` +
    [320, 430]
      .map(
        (y) =>
          `<circle cx="400" cy="${y}" r="7" fill="${br}" stroke="#6b4f1f" stroke-width="1.5"/>`,
      )
      .join("")
  );
}

// --- gifts and art ---------------------------------------------------------------------------

function gift(job: Job): string {
  const { name } = job;
  if (has(name, ["mug", "tasse", "beker", "tazza", "taza", "mugg", "kop"])) return mug(job);
  if (has(name, ["livre", "book", "buch", "boek", "libro", "bok"])) return book(job);
  if (
    has(name, [
      "porte cles",
      "keyring",
      "key ring",
      "schlussel",
      "sleutel",
      "portachiavi",
      "llavero",
      "nyckel",
    ])
  )
    return keyring(job);
  if (
    has(name, [
      "pochette",
      "pouch",
      "etui",
      "wallet",
      "passport",
      "passeport",
      "pass",
      "hoes",
      "custodia",
      "funda",
      "fodral",
    ])
  )
    return pouch(job);
  return painting(job);
}

/** A show jumper in flight over an oxer, as a painterly silhouette. Origin at the horse's girth. */
function jumper(fill: string, rider: string): string {
  return (
    `<g fill="${fill}">` +
    // Tail.
    `<path d="M-58 -14 C-80 -20 -104 -12 -124 6 C-104 2 -86 4 -66 6 Z"/>` +
    // Body and quarters.
    `<path d="M-62 -6 C-64 -30 -40 -36 -10 -30 C14 -26 34 -30 48 -38 L60 -18 C52 2 30 14 0 16 C-24 18 -54 18 -62 -6 Z"/>` +
    // Neck and head.
    `<path d="M40 -36 C54 -56 66 -74 80 -84 L88 -92 L92 -82 C100 -72 110 -58 116 -48 C118 -42 112 -38 106 -42 C98 -48 90 -56 84 -58 C78 -44 68 -26 58 -14 Z"/>` +
    // Forelegs tucked.
    `<path d="M44 0 L66 10 L56 30 L50 28 L58 14 L40 8 Z"/>` +
    `<path d="M34 6 L56 20 L44 40 L38 37 L46 24 L30 14 Z"/>` +
    // Hind legs trailing.
    `<path d="M-50 6 L-78 18 L-106 12 L-108 18 L-76 28 L-44 16 Z"/>` +
    `<path d="M-40 10 L-66 28 L-96 26 L-96 32 L-62 36 L-32 18 Z"/>` +
    `</g>` +
    // Rider.
    `<g fill="${rider}">` +
    `<path d="M-6 -34 C2 -52 18 -66 34 -70 L40 -62 C28 -56 16 -44 8 -30 Z"/>` +
    `<circle cx="42" cy="-74" r="7"/>` +
    `<path d="M-6 -34 L8 -30 L14 -14 L6 -2 L0 -4 L4 -14 Z"/>` +
    `<path d="M30 -64 L58 -54" stroke="${rider}" stroke-width="3"/>` +
    `</g>`
  );
}

function painting({ c, name }: Job): string {
  const print = has(name, ["tirage", "print", "druck", "poster", "stampa", "lamina", "affiche"]);
  const dusk =
    has(name, ["crepuscule", "dusk", "sunset", "abend", "tramonto", "atardecer"]) || c.rnd() < 0.3;
  const W = print ? 420 : 500;
  const H = print ? 540 : 390;
  const x = 400 - W / 2;
  const y = 470 - H / 2;
  const f = print ? 14 : 40;
  const mat = print ? 56 : 0;
  const ix = x + f + mat;
  const iy = y + f + mat;
  const iw = W - 2 * (f + mat);
  const ih = H - 2 * (f + mat);
  const sky = dusk
    ? c.lin([
        [0, "#3c3f5c"],
        [0.55, "#c97b5a"],
        [1, "#e9c08a"],
      ])
    : c.lin([
        [0, "#8fa6b8"],
        [0.6, "#d9d6c8"],
        [1, "#e8e0cc"],
      ]);
  const ground = c.lin([
    [0, dusk ? "#5a5a3e" : "#7d8a55"],
    [1, dusk ? "#2e2c20" : "#4f5a34"],
  ]);
  const frameFill = print
    ? c.lin(
        [
          [0, "#2a2522"],
          [1, "#0f0c0a"],
        ],
        0,
        0,
        1,
        1,
      )
    : c.lin(
        [
          [0, "#f3dc9a"],
          [0.25, "#b98a3a"],
          [0.5, "#e8c97a"],
          [0.75, "#8c6224"],
          [1, "#d8b46a"],
        ],
        0,
        0,
        1,
        1,
      );
  const s = Math.min(iw, ih) / 300;
  const brush = c.pattern(
    `<path d="M0 4 C10 2 20 6 30 3" stroke="#fff" stroke-width="2" opacity="0.08" fill="none"/><path d="M4 11 C14 13 22 9 32 12" stroke="#000" stroke-width="2" opacity="0.06" fill="none"/>`,
    32,
    16,
    "rotate(-8)",
  );
  const gx = ix + iw * 0.52;
  const gy = iy + ih * 0.62;
  return (
    wallShadow(c, `M${x} ${y} h${W} v${H} h${-W} Z`, 16, 26) +
    `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="${frameFill}"/>` +
    (print
      ? ""
      : `<rect x="${x + 12}" y="${y + 12}" width="${W - 24}" height="${H - 24}" fill="none" stroke="#7a5420" stroke-width="3" opacity="0.6"/>` +
        `<rect x="${x + 22}" y="${y + 22}" width="${W - 44}" height="${H - 44}" fill="none" stroke="#fbefc4" stroke-width="2" opacity="0.6"/>`) +
    `<path d="M${x} ${y} L${x + f} ${y + f} H${x + W - f} L${x + W} ${y} Z" fill="#fff" opacity="0.18"/>` +
    `<path d="M${x} ${y + H} L${x + f} ${y + H - f} H${x + W - f} L${x + W} ${y + H} Z" fill="#000" opacity="0.2"/>` +
    (print
      ? `<rect x="${x + f}" y="${y + f}" width="${W - 2 * f}" height="${H - 2 * f}" fill="#f6f2ea"/>`
      : "") +
    `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="${sky}"/>` +
    `<path d="M${ix} ${iy + ih * 0.72} C${ix + iw * 0.3} ${iy + ih * 0.66} ${ix + iw * 0.7} ${iy + ih * 0.7} ${ix + iw} ${iy + ih * 0.66} V${iy + ih} H${ix} Z" fill="${ground}"/>` +
    `<path d="M${ix} ${iy + ih * 0.64} C${ix + iw * 0.2} ${iy + ih * 0.56} ${ix + iw * 0.4} ${iy + ih * 0.62} ${ix + iw * 0.55} ${iy + ih * 0.6} C${ix + iw * 0.75} ${iy + ih * 0.58} ${ix + iw * 0.9} ${iy + ih * 0.6} ${ix + iw} ${iy + ih * 0.58} V${iy + ih * 0.7} H${ix} Z" fill="${dusk ? "#4b4a3a" : "#8c9a70"}" opacity="0.7"/>` +
    // Oxer.
    `<g transform="translate(${gx} ${gy + ih * 0.04}) scale(${s})">` +
    `<rect x="-84" y="-56" width="8" height="70" fill="#f3efe6"/><rect x="76" y="-56" width="8" height="70" fill="#f3efe6"/>` +
    `<rect x="-90" y="-50" width="180" height="7" fill="#f3efe6"/><rect x="-90" y="-28" width="180" height="7" fill="#b8423a"/>` +
    `<rect x="-90" y="-8" width="180" height="7" fill="#f3efe6"/>` +
    `</g>` +
    `<g transform="translate(${gx - 6 * s} ${gy - 86 * s}) scale(${s * 1.2})">${jumper(dusk ? "#2a1e18" : "#4a2e1e", "#1c2030")}</g>` +
    `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="${brush}"/>` +
    `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="${c.rad(
      [
        [0.6, "#000", 0],
        [1, "#000", 0.25],
      ],
      0.5,
      0.5,
      0.75,
    )}"/>` +
    (print
      ? `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="none" stroke="#000" stroke-width="2" opacity="0.15"/>`
      : "")
  );
}

function mug({ c, colour }: Job): string {
  const glaze = tone(
    lum(colour) > 0.15 && colour !== "#9a5a2c"
      ? colour
      : pick(c.rnd, ["#e9e2d4", "#9aa79a", "#3e4a5a"]),
  );
  const cx = 380;
  const top = 450;
  const bottom = 770;
  const rx = 140;
  const speck = c.pattern(
    `<circle cx="3" cy="3" r="1" fill="#3a2e22" opacity="0.35"/><circle cx="9" cy="10" r="0.8" fill="#3a2e22" opacity="0.3"/>`,
    13,
    13,
  );
  return (
    floor(c, 400, bottom + 4, 190) +
    `<path d="M${cx + rx - 6} ${top + 70} C${cx + rx + 100} ${top + 60} ${cx + rx + 100} ${top + 220} ${cx + rx - 10} ${top + 220}" fill="none" stroke="${glaze.lo}" stroke-width="34" stroke-linecap="round"/>` +
    `<path d="M${cx + rx - 6} ${top + 70} C${cx + rx + 90} ${top + 64} ${cx + rx + 90} ${top + 214} ${cx + rx - 10} ${top + 214}" fill="none" stroke="${glaze.base}" stroke-width="22" stroke-linecap="round"/>` +
    `<path d="M${cx - rx} ${top} V${bottom - 10} A${rx} 30 0 0 0 ${cx + rx} ${bottom - 10} V${top} Z" fill="${c.lin(
      [
        [0, glaze.lo],
        [0.28, glaze.hi2],
        [0.5, glaze.base],
        [1, glaze.lo2],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    `<path d="M${cx - rx} ${top} V${bottom - 10} A${rx} 30 0 0 0 ${cx + rx} ${bottom - 10} V${top} Z" fill="${speck}"/>` +
    // Raw clay foot.
    `<path d="M${cx - rx + 2} ${bottom - 36} A${rx} 30 0 0 0 ${cx + rx - 2} ${bottom - 36} V${bottom - 10} A${rx} 30 0 0 1 ${cx - rx + 2} ${bottom - 10} Z" fill="${c.lin(
      [
        [0, "#a58466"],
        [0.3, "#d4b896"],
        [1, "#7d6048"],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    `<ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="34" fill="${glaze.hi}"/>` +
    `<ellipse cx="${cx}" cy="${top + 3}" rx="${rx - 12}" ry="27" fill="${c.lin([
      [0, glaze.lo2],
      [1, glaze.lo],
    ])}"/>` +
    `<g transform="translate(${cx - 10} ${top + 170}) scale(0.75)">${jumper(glaze.light ? "#3a2e26" : "#f2ede3", glaze.light ? "#3a2e26" : "#f2ede3")}</g>`
  );
}

function book({ c, colour }: Job): string {
  const cover = tone(lum(colour) > 0.6 ? "#1f2b45" : colour);
  const x0 = 250;
  const y0 = 230;
  const w = 330;
  const h = 450;
  return (
    floor(c, 420, y0 + h + 92, 240) +
    `<g transform="translate(0 92)">` +
    // Pages and spine side.
    `<path d="M${x0 + w} ${y0 + 8} L${x0 + w + 34} ${y0 - 16} L${x0 + w + 34} ${y0 + h - 22} L${x0 + w} ${y0 + h} Z" fill="${c.pattern(`<rect width="3" height="3" fill="#f3ede0"/><rect width="3" height="1" fill="#d9d0bd"/>`, 3, 3)}"/>` +
    `<path d="M${x0} ${y0} L${x0 + 34} ${y0 - 24} L${x0 + w + 34} ${y0 - 24} L${x0 + w} ${y0} Z" fill="${cover.lo}"/>` +
    `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="4" fill="${c.lin(
      [
        [0, cover.lo2],
        [0.08, cover.hi],
        [0.14, cover.base],
        [1, cover.lo],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    // Jacket picture.
    `<rect x="${x0 + 44}" y="${y0 + 50}" width="${w - 88}" height="${w - 88}" fill="${c.lin([
      [0, "#d9d2c0"],
      [1, "#b9ab8a"],
    ])}"/>` +
    `<g transform="translate(${x0 + w / 2 + 6} ${y0 + 50 + (w - 88) * 0.62}) scale(1.2)">${jumper(cover.base, cover.lo2)}</g>` +
    `<path d="M${x0 + 64} ${y0 + 340} H${x0 + w - 64}" stroke="${cover.hi2}" stroke-width="10" stroke-linecap="round" opacity="0.7"/>` +
    `<path d="M${x0 + 100} ${y0 + 372} H${x0 + w - 100}" stroke="${cover.hi2}" stroke-width="6" stroke-linecap="round" opacity="0.5"/>` +
    `<path d="M${x0 + 26} ${y0} V${y0 + h}" stroke="${cover.lo2}" stroke-width="3" opacity="0.6"/>` +
    `</g>`
  );
}

function pouch({ c, colour }: Job): string {
  const t = tone(colour);
  const body =
    "M220 380 H580 C596 380 606 390 606 406 V760 C606 776 596 786 580 786 H220 C204 786 194 776 194 760 V406 C194 390 204 380 220 380 Z";
  const flap =
    "M194 396 C194 386 204 380 216 380 H584 C596 380 606 386 606 396 V520 C606 560 520 600 400 600 C280 600 194 560 194 520 Z";
  return (
    floor(c, 400, 794, 230) +
    `<g transform="${tilt(c, 3, 400, 580)}">` +
    `<path d="${body}" fill="${c.lin(
      [
        [0, t.base],
        [1, t.lo],
      ],
      0,
      0,
      0.4,
      1,
    )}"/>` +
    seam(body, t.thread, 400, 583, 0.95) +
    `<path d="${flap}" transform="translate(0 6)" fill="#000" opacity="0.25" filter="${c.blur(6)}"/>` +
    `<path d="${flap}" fill="${c.lin([
      [0, t.hi],
      [0.6, t.base],
      [1, t.lo],
    ])}"/>` +
    seam(flap, t.thread, 400, 490, 0.94) +
    `<circle cx="400" cy="560" r="18" fill="${brass(c)}"/><circle cx="400" cy="560" r="10" fill="none" stroke="#8a6a2a" stroke-width="2"/>` +
    // Embossed horseshoe.
    `<g opacity="0.55">${horseshoe(400, 470, 0.5, t.lo)}</g>` +
    `</g>`
  );
}

function keyring({ c, colour }: Job): string {
  const t = tone(colour);
  return (
    floor(c, 400, 790, 210) +
    `<g transform="${tilt(c, 6, 400, 520)}">` +
    `<circle cx="400" cy="300" r="52" fill="none" stroke="${steel(c, [348, 248, 452, 352])}" stroke-width="9"/>` +
    `<circle cx="400" cy="300" r="44" fill="none" stroke="${steel(c, [356, 256, 444, 344])}" stroke-width="5"/>` +
    // Leather tab folded through the ring.
    `<path d="M366 346 H434 V600 C434 624 418 636 400 636 C382 636 366 624 366 600 Z" fill="${c.lin(
      [
        [0, t.lo],
        [0.4, t.hi],
        [1, t.lo2],
      ],
      0,
      0,
      1,
      0,
    )}"/>` +
    seam(
      "M366 346 H434 V600 C434 624 418 636 400 636 C382 636 366 624 366 600 Z",
      t.thread,
      400,
      490,
      0.88,
    ) +
    `<circle cx="400" cy="398" r="9" fill="${brass(c)}"/>` +
    // Horseshoe charm on its own little ring.
    `<circle cx="452" cy="372" r="16" fill="none" stroke="${steel(c)}" stroke-width="5"/>` +
    `<g transform="rotate(-10 470 520)">${horseshoe(470, 520, 0.95, steel(c))}</g>` +
    `</g>`
  );
}

// ---------------------------------------------------------------------------------------------

const DRAW: Readonly<Record<Department, (job: Job) => string>> = {
  saddles: saddle,
  "bridles-bits": (job) =>
    has(job.name, [
      "bit",
      "gebiss",
      "mors",
      "filetto",
      "filete",
      "bocado",
      "pelham",
      "hackamore",
      "kandare",
      "trens",
      "snaffle",
      "embocadura",
      "bett",
    ]) &&
    !has(job.name, ["cabezada", "trense", "bridle", "bridon", "hoofdstel", "testiera", "huvudlag"])
      ? bit(job)
      : bridle(job),
  "girths-pads": (job) =>
    has(job.name, [
      "pad",
      "schabracke",
      "tapis",
      "sottosella",
      "sudadero",
      "schabrak",
      "dekje",
      "numnah",
      "amortisseur",
      "mouton",
      "lammfell",
    ])
      ? pad(job)
      : girth(job),
  "boots-bandages": boots,
  rugs: (job) => rug(job),
  "fly-protection": flyMask,
  grooming,
  helmets: helmet,
  "show-wear": jacket,
  breeches,
  "riding-boots": ridingBoots,
  "gloves-accessories": glovesOrAccessory,
  "feed-supplements": feed,
  "first-aid": firstAid,
  "stable-yard": stableYard,
  "gifts-art": gift,
};

// ---------------------------------------------------------------------------------------------
// Determinism

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rnd: () => number, list: ReadonlyArray<T>): T {
  return list[Math.floor(rnd() * list.length) % list.length]!;
}
