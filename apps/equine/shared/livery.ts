/**
 * A stable's or stand's colours, chosen from its name so they stay the same everywhere: its
 * crest, its tent on the village map and the awning over its stand. Deep ground colours with
 * a lighter accent, as on rugs, lorries and show marquees.
 */
export interface Livery {
  readonly ground: string;
  readonly accent: string;
  /** Which crest outline it uses: 0 shield, 1 roundel, 2 horseshoe. */
  readonly shape: 0 | 1 | 2;
}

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

/** FNV-1a: small, stable across runs and platforms. */
function hash(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ (ch.codePointAt(0) ?? 0), 16777619);
  return h >>> 0;
}

export function livery(name: string): Livery {
  const h = hash(name);
  const [ground, accent] = LIVERIES[h % LIVERIES.length] ?? LIVERIES[0]!;
  return { ground, accent, shape: ((h >>> 8) % 3) as Livery["shape"] };
}
