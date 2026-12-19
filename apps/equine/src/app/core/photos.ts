/**
 * Photos are resized in the browser before upload: phones take 5–15 MB pictures, and the
 * site never shows them wider than 1600 px. Each one is sent as a JPEG of at most ~400 KB,
 * which the Worker keeps in D1.
 */
const MAX_SIDE = 1600;
const TARGET_BYTES = 400 * 1024;

const encode = (canvas: HTMLCanvasElement, quality: number): Promise<Blob> =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the photo"))),
      "image/jpeg",
      quality,
    ),
  );

/** Scale to fit 1600 px, as JPEG at quality 0.82, then smaller until it fits ~400 KB. */
export async function resizePhoto(file: Blob): Promise<Uint8Array> {
  const bitmap = await createImageBitmap(file);
  let side = Math.min(MAX_SIDE, Math.max(bitmap.width, bitmap.height));
  let quality = 0.82;
  try {
    for (;;) {
      const scale = side / Math.max(bitmap.width, bitmap.height);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d")!;
      // JPEG has no transparency: put PNGs on white rather than black.
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await encode(canvas, quality);
      if (blob.size <= TARGET_BYTES || side <= 640) {
        return new Uint8Array(await blob.arrayBuffer());
      }
      if (quality > 0.66) quality -= 0.08;
      else side = Math.round(side * 0.85);
    }
  } finally {
    bitmap.close();
  }
}
