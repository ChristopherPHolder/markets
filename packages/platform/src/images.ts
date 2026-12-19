/** The image formats accepted for uploads, recognised by their first bytes. */
const SIGNATURES: ReadonlyArray<{
  type: string;
  ext: string;
  matches: (b: Uint8Array) => boolean;
}> = [
  {
    type: "image/webp",
    ext: "webp",
    matches: (b) =>
      b[0] === 0x52 &&
      b[1] === 0x49 &&
      b[2] === 0x46 &&
      b[3] === 0x46 &&
      b[8] === 0x57 &&
      b[9] === 0x45 &&
      b[10] === 0x42 &&
      b[11] === 0x50,
  },
  {
    type: "image/jpeg",
    ext: "jpg",
    matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    type: "image/png",
    ext: "png",
    matches: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  },
];

/** The image type from the file's first bytes (never trust the declared content type). */
export const sniffImage = (bytes: Uint8Array) => SIGNATURES.find((s) => s.matches(bytes));
