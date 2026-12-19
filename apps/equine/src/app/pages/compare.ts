import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import type { CompareItem } from "../../../shared/buyers";
import { MAX_COMPARE } from "../../../shared/limits";
import { convert } from "../../../shared/currency";
import { breedName } from "../../../shared/vocabulary";
import { apiResource } from "../core/api-resource";
import { Compare } from "../core/compare";
import { SizedPipe } from "../core/image";
import { age, place, sireLine } from "../core/listing-text";
import { Seo } from "../core/seo";
import { I18n } from "../i18n/i18n";
import { Icon } from "../ui/icon";

interface Row {
  readonly label: string;
  readonly values: ReadonlyArray<string | null>;
  /** The horses differ on it. */
  readonly differs: boolean;
}

/** `?ids=12,7,31` → [12, 7, 31]: unique, positive, at most four. */
export const parseIds = (raw: string | null): ReadonlyArray<number> => {
  const ids: number[] = [];
  for (const part of (raw ?? "").split(",")) {
    const id = Number(part);
    if (Number.isInteger(id) && id > 0 && !ids.includes(id)) ids.push(id);
  }
  return ids.slice(0, MAX_COMPARE);
};

/** Up to four horses for sale side by side, with the rows where they differ highlighted. */
@Component({
  selector: "app-compare",
  imports: [RouterLink, SizedPipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container page">
      <header class="page-head">
        <h1>{{ c.title }}</h1>
        <p class="lead">{{ c.lead }}</p>
      </header>

      @if (!ids().length) {
        <div class="empty">
          <p>{{ c.empty }}</p>
          <a class="btn btn-primary" [routerLink]="i18n.path('horses')">{{ c.browse }}</a>
        </div>
      } @else if (horses(); as list) {
        @if (list.length > 1) {
          <label class="check only">
            <input
              type="checkbox"
              [checked]="onlyDiff()"
              (change)="onlyDiff.set($any($event.target).checked)"
            />
            {{ c.differences }}
          </label>
        }
        <div class="scroller" tabindex="0" role="region" [attr.aria-label]="c.title">
          <table [style.--cols]="list.length">
            <thead>
              <tr>
                <th scope="col" class="corner"><span class="sr-only">{{ c.horse }}</span></th>
                @for (h of list; track h.id) {
                  <th scope="col" class="horse">
                    <a class="photo" [routerLink]="i18n.path('listing', h.slug)">
                      @if (h.image) {
                        <img [src]="h.image | sized" alt="" />
                      }
                    </a>
                    <a class="name" [routerLink]="i18n.path('listing', h.slug)">{{ h.title }}</a>
                    <button
                      class="remove"
                      type="button"
                      [attr.aria-label]="c.remove + ': ' + h.title"
                      (click)="remove(h.id)"
                    >
                      <app-icon name="x" [size]="14" />
                    </button>
                  </th>
                }
              </tr>
            </thead>
            <tbody>
              @for (row of rows(); track row.label) {
                @if (!onlyDiff() || row.differs) {
                  <tr [class.differs]="row.differs">
                    <th scope="row">
                      {{ row.label }}
                      @if (row.differs) {
                        <span class="sr-only">({{ c.differs }})</span>
                      }
                    </th>
                    @for (v of row.values; track $index) {
                      <td [class.none]="v === null">{{ v ?? c.notStated }}</td>
                    }
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      } @else {
        <div class="skeleton" style="height: 420px"></div>
      }
    </div>
  `,
  styles: `
    .page {
      padding-block: 8px 48px;
    }
    .only {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin-block-end: 14px;
      font-weight: 500;
    }
    .scroller {
      overflow-x: auto;
      border: 1px solid var(--line);
      border-radius: var(--radius-lg, 16px);
      background: var(--surface);
      overscroll-behavior-x: contain;
    }
    table {
      width: 100%;
      min-width: calc(150px + var(--cols) * 190px);
      border-collapse: separate;
      border-spacing: 0;
      table-layout: fixed;
    }
    th,
    td {
      padding: 12px 14px;
      border-block-end: 1px solid var(--line);
      text-align: start;
      vertical-align: top;
      font-size: var(--text-sm);
      overflow-wrap: anywhere;
    }
    tbody tr:last-child > * {
      border-block-end: 0;
    }
    th[scope="row"],
    .corner {
      position: sticky;
      inset-inline-start: 0;
      z-index: 1;
      width: 150px;
      background: var(--surface);
      font-weight: 600;
      color: var(--ink-2);
      box-shadow: inset -1px 0 0 var(--line);
    }
    .horse {
      position: relative;
      font-weight: 600;
    }
    .photo {
      display: block;
      aspect-ratio: 4 / 3;
      overflow: hidden;
      margin-block-end: 8px;
      border-radius: 10px;
      background: var(--surface-2);
    }
    .photo img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .name {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      font-size: var(--text-base, 1rem);
    }
    .remove {
      position: absolute;
      inset-block-start: 18px;
      inset-inline-end: 20px;
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      border: 0;
      border-radius: 999px;
      background: rgb(255 255 255 / 92%);
      color: var(--ink);
      box-shadow: 0 1px 4px rgb(0 0 0 / 18%);
      cursor: pointer;
    }
    tr.differs > td,
    tr.differs > th[scope="row"] {
      background: color-mix(in srgb, var(--accent) 7%, var(--surface));
    }
    tr.differs > th[scope="row"] {
      color: var(--ink);
    }
    td.none {
      color: var(--muted);
    }
    .empty {
      padding: 40px 24px;
      border: 1px dashed var(--line-strong);
      border-radius: var(--radius-lg, 16px);
      text-align: center;
      color: var(--muted);
    }
    .empty p {
      margin: 0 0 14px;
    }
    @media (max-width: 640px) {
      table {
        min-width: calc(108px + var(--cols) * 150px);
      }
      th[scope="row"],
      .corner {
        width: 108px;
      }
      th,
      td {
        padding: 10px;
      }
    }
  `,
})
export class ComparePage {
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly c = this.m.buyer.compare;
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly picks = inject(Compare);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

  protected readonly ids = computed(() => parseIds(this.params().get("ids")));
  protected readonly onlyDiff = signal(false);
  private readonly loaded = apiResource({
    params: () => (this.ids().length ? this.ids().join(",") : undefined),
    load: (client, ids) => client.listings.compare({ query: { ids } }),
  });
  protected readonly horses = computed(() => this.loaded.data());

  protected readonly rows = computed<ReadonlyArray<Row>>(() => {
    const list = this.horses() ?? [];
    const { m, i18n } = this;
    const yesNo = (v: boolean | null) => (v === null ? null : v ? m.common.yes : m.common.no);
    const fields: ReadonlyArray<[string, (h: CompareItem) => string | null]> = [
      [this.c.price, (h) => this.price(h)],
      [m.listing.age, (h) => (h.birthYear ? age(i18n, h.birthYear) : null)],
      [m.listing.height, (h) => (h.heightCm ? i18n.height(h.heightCm) : null)],
      [m.listing.sex, (h) => (h.sex ? m.sexes[h.sex] : null)],
      [m.listing.studbook, (h) => h.studbook ?? (h.breed ? breedName(h.breed) : null)],
      [this.c.pedigree, (h) => sireLine(h)],
      [m.listing.competed, (h) => (h.levelCompetedCm ? i18n.jump(h.levelCompetedCm) : null)],
      [m.listing.schooled, (h) => (h.levelSchooledCm ? i18n.jump(h.levelSchooledCm) : null)],
      [this.c.results, (h) => this.c.resultCount(h.resultCount)],
      [this.c.best, (h) => this.best(h)],
      [m.listing.character, (h) => h.traits.map((t) => m.traits[t]).join(", ") || null],
      [
        m.listing.suitability,
        (h) => h.suitability.map((s) => m.suitabilities[s]).join(", ") || null,
      ],
      [
        this.c.vet,
        (h) => {
          const parts = (
            [
              [m.listing.xrays, h.xrays],
              [m.listing.vetCheck, h.vetCheck],
              [m.listing.trial, h.trial],
            ] as const
          )
            .filter(([, v]) => v !== null)
            .map(([label, v]) => `${label}: ${yesNo(v)}`);
          return parts.join(" · ") || null;
        },
      ],
      [this.c.location, (h) => [h.city, place(i18n, h)].filter(Boolean).join(", ")],
      [this.c.seller, (h) => h.seller.name],
    ];
    return fields.map(([label, read]) => {
      const values = list.map(read);
      return { label, values, differs: list.length > 1 && new Set(values).size > 1 };
    });
  });

  constructor() {
    inject(Seo).set({ title: this.c.title, noindex: true });
  }

  /** The price in the visitor's currency, with the seller's when it differs. */
  private price(h: CompareItem): string {
    if (h.price === null) return this.m.common.priceOnRequest;
    const target = this.i18n.preferences().currency;
    if (target === h.currency) return this.i18n.price(h.price, h.currency);
    const converted = this.i18n.price(Math.round(convert(h.price, h.currency, target)), target);
    return `≈ ${converted} (${this.i18n.price(h.price, h.currency)})`;
  }

  private best(h: CompareItem): string | null {
    const r = h.bestResult;
    if (!r) return null;
    return [
      r.className,
      r.placing === null ? null : `${this.m.horse.placing} ${r.placing}`,
      `${r.event} ${r.date.slice(0, 4)}`,
    ]
      .filter(Boolean)
      .join(" · ");
  }

  protected remove(id: number): void {
    this.picks.remove(id);
    const ids = this.ids().filter((i) => i !== id);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ids: ids.length ? ids.join(",") : null },
    });
  }
}
