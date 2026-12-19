import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { I18n } from "../i18n/i18n";

/** Two generations of a horse's pedigree: sire, dam, and the dam's sire under the dam. */
@Component({
  selector: "app-pedigree",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="tree">
      <li class="node">
        <span class="label">{{ m.listing.sire }}</span>
        <strong>{{ sire() ?? "–" }}</strong>
      </li>
      <li class="node">
        <span class="label">{{ m.listing.dam }}</span>
        <strong>{{ dam() ?? "–" }}</strong>
        @if (damSire(); as damSire) {
          <ol>
            <li class="node child">
              <span class="label">{{ m.listing.damSire }}</span>
              <strong>{{ damSire }}</strong>
            </li>
          </ol>
        }
      </li>
    </ol>
  `,
  styles: `
    ol {
      display: grid;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .node {
      display: grid;
      gap: 1px;
      padding: 10px 14px;
      border: 1px solid var(--line);
      border-radius: var(--radius-sm);
      background: var(--bg);
    }
    .node ol {
      margin-block-start: 10px;
    }
    .child {
      position: relative;
      margin-inline-start: 20px;
      background: var(--surface);
      border-color: transparent;
    }
    /* The elbow from the dam down to her sire. */
    .child::before {
      content: "";
      position: absolute;
      inset-inline-start: -21px;
      inset-block-start: -11px;
      width: 14px;
      height: 32px;
      border-inline-start: 1.5px solid var(--line-strong);
      border-block-end: 1.5px solid var(--line-strong);
      border-end-start-radius: 8px;
    }
    .label {
      font-size: var(--text-xs);
      color: var(--muted);
    }
    strong {
      font-weight: 600;
    }
  `,
})
export class Pedigree {
  readonly sire = input<string | null>(null);
  readonly dam = input<string | null>(null);
  readonly damSire = input<string | null>(null);
  protected readonly m = inject(I18n).m;
}
