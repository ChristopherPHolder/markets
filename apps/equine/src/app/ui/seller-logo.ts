import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";

/** Colours for sellers without a logo, picked by name so each keeps its own. */
const SWATCHES = [
  ["#1e4535", "#ead1a1"],
  ["#2b5c47", "#f3ead8"],
  ["#6e4426", "#f4dcc0"],
  ["#24435f", "#d6e4f0"],
  ["#6b2737", "#f3d3d6"],
  ["#3f4a3c", "#e3e8d7"],
  ["#4a3d63", "#e4dcf2"],
] as const;

/** A seller's logo, or their initials on a coloured tile. */
@Component({
  selector: "app-seller-logo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[style.--size.px]": "size()" },
  template: `
    @if (src(); as src) {
      <img [src]="src" alt="" [width]="size()" [height]="size()" />
    } @else {
      <span [style.background]="color()[0]" [style.color]="color()[1]" aria-hidden="true">{{
        initials()
      }}</span>
    }
  `,
  styles: `
    :host {
      display: inline-grid;
      flex: none;
      width: var(--size);
      height: var(--size);
    }
    img,
    span {
      width: 100%;
      height: 100%;
      border-radius: 24%;
      object-fit: cover;
      box-shadow:
        0 0 0 calc(var(--size) * 0.04 + 1px) var(--bg),
        var(--shadow);
    }
    span {
      display: grid;
      place-items: center;
      font-family: var(--font-display);
      font-weight: 400;
      font-size: calc(var(--size) * 0.44);
      letter-spacing: 0.01em;
      line-height: 1;
    }
  `,
})
export class SellerLogo {
  readonly name = input.required<string>();
  readonly src = input<string | null>(null);
  readonly size = input(56);

  protected readonly initials = computed(
    () =>
      this.name()
        .split(/\s+/)
        .filter((word) => /^\p{Lu}/u.test(word))
        .slice(0, 2)
        .map((word) => word[0])
        .join("") || this.name().slice(0, 1).toUpperCase(),
  );
  protected readonly color = computed(() => {
    let hash = 0;
    for (const ch of this.name()) hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) | 0;
    return SWATCHES[Math.abs(hash) % SWATCHES.length] ?? SWATCHES[0];
  });
}
