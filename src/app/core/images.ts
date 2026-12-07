/**
 * Photos are resized in the browser before upload: phones produce 5–15 MB images, and the
 * listing pages never show them larger than ~1600px.
 */
const encode = (canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? blob.arrayBuffer().then((buffer) => resolve(new Uint8Array(buffer)), reject)
          : reject(new Error("No se pudo procesar la imagen")),
      "image/webp",
      quality,
    ),
  );

/** Scale down to fit `max` pixels on the longest side, as WebP. */
export async function resizeImage(source: Blob, max = 1600, quality = 0.82): Promise<Uint8Array> {
  const bitmap = await createImageBitmap(source);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return encode(canvas, quality);
}

/** A 720×480 center crop for listing cards. */
export async function cardThumbnail(source: Blob, quality = 0.78): Promise<Uint8Array> {
  const bitmap = await createImageBitmap(source);
  const width = 720;
  const height = 480;
  const scale = Math.max(width / bitmap.width, height / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const w = bitmap.width * scale;
  const h = bitmap.height * scale;
  canvas.getContext("2d")!.drawImage(bitmap, (width - w) / 2, (height - h) / 2, w, h);
  bitmap.close();
  return encode(canvas, quality);
}
