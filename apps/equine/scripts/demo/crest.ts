/**
 * Crests for the demo stables and stands: a monogram in a shield, roundel or horseshoe, in
 * two colours chosen from the name, like the logos yards put on their rugs and lorries.
 * Standalone SVG documents (square, full bleed, no external references), served from
 * /demo/crests/; the page rounds their corners.
 */

/** Stable colours: deep ground colours with a lighter accent, as on rugs and lorries. */
const LIVERIES: ReadonlyArray<readonly [ground: string, accent: string]> = [
  ["#1f3b2d", "#d9b779"], // racing green and gold
  ["#14213d", "#e5c07b"], // navy and brass
  ["#5b1a24", "#f0e2c8"], // bordeaux and cream
  ["#2b2b2b", "#c9a86a"], // black and old gold
  ["#24414f", "#e9dcc3"], // petrol and sand
  ["#3c2a1e", "#d8b27a"], // havana and tan
  ["#0e3b43", "#f2c14e"], // teal and yellow
  ["#442b48", "#e8d3a9"], // plum and parchment
  ["#7a2e1d", "#f4e9d8"], // rust and ivory
  ["#25324d", "#c8d6e5"], // midnight and ice
];

const hash = (text: string): number => {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return h >>> 0;
};

/** Words that don't make the monogram. */
const SKIP = new Set([
  "de",
  "du",
  "des",
  "la",
  "le",
  "les",
  "van",
  "von",
  "der",
  "den",
  "het",
  "the",
  "and",
  "&",
  "di",
  "del",
  "los",
  "las",
  "el",
  "y",
  "e",
  "och",
]);

/** "Gestüt Lindenkoppel" → "GL"; "Sellerie Duval" → "SD"; one word → its first two letters. */
export function monogram(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w && !SKIP.has(w.toLowerCase()));
  const letters =
    words.length >= 2 ? words[0]![0]! + words[1]![0]! : (words[0] ?? "EQ").slice(0, 2);
  return letters.toUpperCase();
}

const escape = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/** A crest for a stable or a stand, chosen and coloured from its name. */
export function crest(name: string): string {
  const h = hash(name);
  const [ground, accent] = LIVERIES[h % LIVERIES.length]!;
  const shape = (h >>> 8) % 3;
  const letters = escape(monogram(name));
  const text = (y: number, size: number) =>
    `<text x="128" y="${y}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${size}" letter-spacing="2" fill="${accent}">${letters}</text>`;

  let body: string;
  if (shape === 0) {
    // A shield with a chevron of the accent colour behind the letters.
    body = `
  <rect width="256" height="256" fill="#f6f1e7"/>
  <path d="M128 18 L222 44 V122 C222 182 180 218 128 240 C76 218 34 182 34 122 V44 Z" fill="${ground}"/>
  <path d="M128 30 L210 52 V122 C210 174 174 206 128 226 C82 206 46 174 46 122 V52 Z" fill="none" stroke="${accent}" stroke-width="3"/>
  <path d="M60 176 L128 140 L196 176" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round" opacity="0.55"/>
  ${text(136, 72)}`;
  } else if (shape === 1) {
    // A roundel with a ring of dots, like a stud's brand.
    const dots = Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      return `<circle cx="${(128 + Math.cos(a) * 98).toFixed(1)}" cy="${(128 + Math.sin(a) * 98).toFixed(1)}" r="3" fill="${accent}"/>`;
    }).join("");
    body = `
  <rect width="256" height="256" fill="#f6f1e7"/>
  <circle cx="128" cy="128" r="116" fill="${ground}"/>
  <circle cx="128" cy="128" r="108" fill="none" stroke="${accent}" stroke-width="2"/>
  ${dots}
  <circle cx="128" cy="128" r="86" fill="none" stroke="${accent}" stroke-width="1.5" opacity="0.6"/>
  ${text(152, 76)}`;
  } else {
    // A horseshoe, open end up for luck, over a square ground.
    const nails = [-58, -34, -10, 10, 34, 58]
      .map((deg) => {
        const a = ((deg + 90) * Math.PI) / 180;
        return `<rect x="-4" y="-7" width="8" height="14" rx="2" fill="${ground}" transform="translate(${(128 + Math.cos(a) * 78).toFixed(1)} ${(118 + Math.sin(a) * 78).toFixed(1)}) rotate(${-deg})"/>`;
      })
      .join("");
    body = `
  <rect width="256" height="256" fill="${ground}"/>
  <path d="M62 64 C40 110 44 170 82 200 C104 218 152 218 174 200 C212 170 216 110 194 64 L172 72 C188 112 186 160 160 180 C144 192 112 192 96 180 C70 160 68 112 84 72 Z" fill="${accent}"/>
  ${nails}
  ${text(150, 58)}`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">${body}
</svg>
`;
}
