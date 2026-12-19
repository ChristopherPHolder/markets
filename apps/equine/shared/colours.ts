/**
 * Colour words as the stands write them, in any of the village's languages ("Navy",
 * "Marineblau", "bleu marine", "Zwart"…), mapped to a colour: product swatches on the site
 * and the demo data's drawn product shots both use it.
 */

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
export function fold(text: string): string {
  return text
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
