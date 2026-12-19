import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { I18n } from "../i18n/i18n";

/**
 * Two generations of a horse's pedigree as the trade draws it: sire and dam on the left,
 * their sires and dams to the right, sire's side on top. Unknown ancestors show a dash.
 */
@Component({
  selector: "app-pedigree",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="tree">
      <div class="node parent sire">
        <span class="label">{{ m.listing.sire }}</span>
        <strong>{{ sire() ?? "–" }}</strong>
      </div>
      <div class="node gp">
        <span class="label">{{ m.listing.sireSire }}</span>
        <strong>{{ sireSire() ?? "–" }}</strong>
      </div>
      <div class="node gp">
        <span class="label">{{ m.listing.sireDam }}</span>
        <strong>{{ sireDam() ?? "–" }}</strong>
      </div>
      <div class="node parent dam">
        <span class="label">{{ m.listing.dam }}</span>
        <strong>{{ dam() ?? "–" }}</strong>
      </div>
      <div class="node gp">
        <span class="label">{{ m.listing.damSire }}</span>
        <strong>{{ damSire() ?? "–" }}</strong>
      </div>
      <div class="node gp">
        <span class="label">{{ m.listing.damDam }}</span>
        <strong>{{ damDam() ?? "–" }}</strong>
      </div>
    </div>
    @if (damLine(); as line) {
      <p class="line"><span class="label">{{ m.listing.damLine }}</span> {{ line }}</p>
    }
  `,
  styles: `
    .tree {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      grid-template-rows: repeat(4, auto);
      grid-auto-flow: column;
      column-gap: 28px;
      row-gap: 8px;
    }
    .node {
      position: relative;
      display: grid;
      align-content: center;
      gap: 1px;
      padding: 10px 14px;
      border: 1px solid var(--line);
      border-radius: var(--radius-sm);
      background: var(--bg);
      min-width: 0;
    }
    .parent {
      grid-column: 1;
      grid-row: span 2;
      border-inline-start: 3px solid var(--brand);
    }
    .dam {
      border-inline-start-color: var(--accent);
    }
    .gp {
      grid-column: 2;
      background: var(--surface);
    }
    /* The bracket from each parent out to its two parents. */
    .gp::before {
      content: "";
      position: absolute;
      inset-inline-start: -15px;
      width: 14px;
      border-color: var(--line-strong);
      border-style: solid;
      border-width: 0;
    }
    .gp:nth-of-type(2)::before,
    .gp:nth-of-type(5)::before {
      inset-block: 50% calc(-4px - 1px);
      border-inline-start-width: 1.5px;
      border-block-start-width: 1.5px;
      border-start-start-radius: 8px;
    }
    .gp:nth-of-type(3)::before,
    .gp:nth-of-type(6)::before {
      inset-block: calc(-4px - 1px) 50%;
      border-inline-start-width: 1.5px;
      border-block-end-width: 1.5px;
      border-end-start-radius: 8px;
    }
    .parent::after {
      content: "";
      position: absolute;
      inset-inline-end: -15px;
      inset-block-start: 50%;
      width: 14px;
      border-block-start: 1.5px solid var(--line-strong);
    }
    .label {
      font-size: var(--text-xs);
      color: var(--muted);
    }
    strong {
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .parent strong {
      font-family: var(--font-display);
      font-size: 1.35rem;
      font-weight: 400;
      line-height: 1.1;
    }
    .line {
      margin: 12px 0 0;
      font-size: var(--text-sm);
    }
    @media (max-width: 480px) {
      .tree {
        column-gap: 20px;
      }
      .node {
        padding: 8px 10px;
      }
      .gp::before {
        inset-inline-start: -11px;
        width: 10px;
      }
      .parent::after {
        inset-inline-end: -11px;
        width: 10px;
      }
    }
  `,
})
export class Pedigree {
  readonly sire = input<string | null>(null);
  readonly dam = input<string | null>(null);
  readonly sireSire = input<string | null>(null);
  readonly sireDam = input<string | null>(null);
  readonly damSire = input<string | null>(null);
  readonly damDam = input<string | null>(null);
  /** The dam line (Stamm), when the seller names it. */
  readonly damLine = input<string | null>(null);
  protected readonly m = inject(I18n).m;
}
