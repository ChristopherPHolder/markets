import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { DomSanitizer } from "@angular/platform-browser";
import type { VehicleType } from "../../../shared/vocabulary";

/**
 * Side-on line drawings of each kind of horse transport, facing left, on a 120 × 48 grid
 * with the road at y = 44. Stroke only, so they take the text colour.
 */
const DRAWINGS: Readonly<Record<VehicleType, string>> = {
  // A two-horse bumper-pull trailer: rounded nose, one axle, an A-frame drawbar.
  trailer: `
    <path d="M40 36V18q0-8 9-10h40q7 0 7 7v21z"/>
    <path d="M40 30L14 33M12 33h4"/>
    <path d="M52 16h12M70 16h18"/>
    <path d="M58 36a6 6 0 0 1 12 0M72 36a6 6 0 0 1 12 0"/>
    <circle cx="64" cy="38" r="5"/><circle cx="78" cy="38" r="5"/>
    <path d="M96 22h4v14"/>`,
  // A gooseneck: the front rides over a pickup's bed, two axles at the back.
  gooseneck: `
    <path d="M34 36V20h-6V10h82v26z"/>
    <path d="M28 20H12v6h16"/>
    <path d="M44 16h18M68 16h18M92 16h12"/>
    <circle cx="82" cy="38" r="5"/><circle cx="96" cy="38" r="5"/>`,
  // A gooseneck with living quarters: a door and windows up front.
  "lq-trailer": `
    <path d="M30 36V20h-6V8h92v28z"/>
    <path d="M24 20H8v6h16"/>
    <path d="M36 14h10v6H36zM52 22v14M52 22h8v14"/>
    <path d="M70 14h16M92 14h18"/>
    <circle cx="90" cy="38" r="5"/><circle cx="104" cy="38" r="5"/>`,
  // A 3.5-tonne horsebox on a van chassis.
  "box-35": `
    <path d="M14 36V24l8-12h12v24"/>
    <path d="M18 24l6-9h8v9z"/>
    <path d="M34 8h66v28H34"/>
    <path d="M44 14h16M66 14h16"/>
    <path d="M10 36h94"/>
    <circle cx="28" cy="38" r="5"/><circle cx="86" cy="38" r="5"/>`,
  // A 7.5-tonne lorry: a box with a luton over the cab.
  "box-75": `
    <path d="M10 36V22l6-10h14v24"/>
    <path d="M14 22l4-7h9v7z"/>
    <path d="M22 12V4h84v32H30"/>
    <path d="M40 12h18M64 12h18M88 12h12"/>
    <path d="M8 36h100"/>
    <circle cx="24" cy="38" r="5.5"/><circle cx="90" cy="38" r="5.5"/>`,
  // A rigid horse truck over 7.5 tonnes: cab-over, long body, three axles.
  truck: `
    <path d="M4 36V10q0-4 4-4h12v30"/>
    <path d="M7 10h10v10H7z"/>
    <path d="M22 4h94v32H20"/>
    <path d="M30 10h16M52 10h16M74 10h16M96 10h14"/>
    <path d="M4 36h112"/>
    <circle cx="14" cy="38" r="5"/><circle cx="88" cy="38" r="5"/><circle cx="102" cy="38" r="5"/>`,
};

@Component({
  selector: "app-vehicle-icon",
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Through a wrapper's innerHTML, as in Icon: SSR cannot set innerHTML on an <svg>.
  host: { "aria-hidden": "true" },
  template: `<span [innerHTML]="svg()"></span>`,
  styles: `
    :host {
      display: inline-flex;
    }
    span {
      display: contents;
    }
  `,
})
export class VehicleIcon {
  readonly type = input.required<VehicleType>();
  readonly width = input(120);
  private readonly sanitizer = inject(DomSanitizer);
  // The drawings are constants of this file, never user input.
  protected readonly svg = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(
      `<svg width="${this.width()}" height="${this.width() * 0.4}" viewBox="0 0 120 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${DRAWINGS[this.type()]}</svg>`,
    ),
  );
}
