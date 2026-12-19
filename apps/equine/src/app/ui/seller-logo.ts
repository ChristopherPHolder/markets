import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";

/** Colours for sellers without a logo, picked by name so each keeps its own. */
const SWATCHES = ["#1d3b2f", "#2f5a45", "#7a4b2a", "#5b4413", "#334e68", "#6b2737", "#3f4a3c"];

/** A seller's logo, or their initials on a coloured disc. */
@Component({
  selector: "app-seller-logo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[style.--size.px]": "size()" },
  template: `
    @if (src(); as src) {
      <img [src]="src" alt="" [width]="size()" [height]="size()" />
    } @else {
      <span [style.background]="color()" aria-hidden="true">{{ initials() }}</span>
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
      border-radius: 50%;
      object-fit: cover;
    }
    span {
      display: grid;
      place-items: center;
      color: var(--brass-200);
      font-family: var(--font-display);
      font-weight: 700;
      font-size: calc(var(--size) * 0.38);
      box-shadow: 0 0 0 3px var(--paper);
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
    return SWATCHES[Math.abs(hash) % SWATCHES.length];
  });
}
