import { Pipe, type PipeTransform } from "@angular/core";

/**
 * Wikimedia Commons serves a photo at a few standard widths, named in its thumbnail URL
 * (`…/1280px-Name.jpg`). Cards ask for a small one and let the browser take a larger one on
 * dense screens; images from elsewhere (drawn product shots, uploads) are left as they are.
 */
const WIKIMEDIA_THUMB = /^(https:\/\/[a-z.]*wikimedia\.org\/.+\/)\d+px-([^/]+)$/;
const WIDTHS = [500, 960, 1280] as const;

/** The URL of the same photo at `width` pixels, when its host can resize it. */
export function sized(url: string, width: (typeof WIDTHS)[number]): string {
  const match = WIKIMEDIA_THUMB.exec(url);
  return match ? `${match[1]}${width}px-${match[2]}` : url;
}

/** A `srcset` offering the photo at each standard width, or null when it has only one. */
export function srcset(url: string): string | null {
  return WIKIMEDIA_THUMB.test(url) ? WIDTHS.map((w) => `${sized(url, w)} ${w}w`).join(", ") : null;
}

/** `[src]="url | sized: 500"`: a card-sized copy of a photo. */
@Pipe({ name: "sized" })
export class SizedPipe implements PipeTransform {
  transform(url: string, width?: (typeof WIDTHS)[number]): string;
  transform(url: string | null, width?: (typeof WIDTHS)[number]): string | null;
  transform(url: string | null, width: (typeof WIDTHS)[number] = 500): string | null {
    return url === null ? null : sized(url, width);
  }
}

/** `[attr.srcset]="url | srcset"`, with a `sizes` saying how wide the image is shown. */
@Pipe({ name: "srcset" })
export class SrcsetPipe implements PipeTransform {
  transform(url: string | null): string | null {
    return url === null ? null : srcset(url);
  }
}
