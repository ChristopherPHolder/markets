import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { HorseResult, StoreResult } from "../../../shared/domain";
import { flag, I18n } from "../i18n/i18n";

/** A competition record: one horse's, or a whole store's (with a horse column). */
@Component({
  selector: "app-results-table",
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">{{ m.horse.date }}</th>
            @if (seller()) {
              <th scope="col">{{ m.horse.horse }}</th>
            }
            <th scope="col">{{ m.horse.event }}</th>
            <th scope="col">{{ m.horse.discipline }}</th>
            <th scope="col">{{ m.horse.className }}</th>
            <th scope="col" class="num">{{ m.horse.placing }}</th>
            <th scope="col">{{ m.horse.score }}</th>
          </tr>
        </thead>
        <tbody>
          @for (r of results(); track $index) {
            <tr>
              <td class="date">{{ i18n.date(r.date) }}</td>
              @if (seller(); as seller) {
                <td>
                  @if (horseOf(r); as horse) {
                    <a
                      class="link"
                      [routerLink]="i18n.path('sellers', seller, 'horses', horse.slug)"
                      >{{ horse.name }}</a
                    >
                  }
                </td>
              }
              <td class="event">
                @if (r.country) {
                  <span aria-hidden="true">{{ flagOf(r.country) }}</span>
                }
                {{ r.event }}
              </td>
              <td>{{ m.disciplines[r.discipline] }}</td>
              <td>{{ r.className ?? "" }}</td>
              <td class="num">
                @if (r.placing !== null) {
                  <span
                    class="place"
                    [class.p1]="r.placing === 1"
                    [class.p2]="r.placing === 2"
                    [class.p3]="r.placing === 3"
                    >{{ r.placing }}</span
                  >
                } @else {
                  –
                }
              </td>
              <td>{{ r.score ?? "" }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .scroll {
      overflow-x: auto;
      border: 1px solid var(--line);
      border-radius: var(--radius);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--text-sm);
      font-variant-numeric: tabular-nums;
    }
    th,
    td {
      padding: 13px 16px;
      text-align: start;
      border-block-end: 1px solid var(--line);
      white-space: nowrap;
    }
    /* The show name may wrap, so the table fits narrow columns. */
    .event {
      min-width: 12em;
      white-space: normal;
    }
    tbody tr:last-child td {
      border-block-end: 0;
    }
    tbody tr {
      transition: background-color 0.15s;
    }
    tbody tr:hover {
      background: var(--surface);
    }
    th {
      font-size: var(--text-xs);
      font-weight: 600;
      color: var(--muted);
      background: var(--surface);
    }
    .num {
      text-align: center;
    }
    .date {
      color: var(--muted);
    }
    td .link {
      text-decoration: none;
    }
    td .link:hover {
      text-decoration: underline;
    }
    .place {
      display: inline-grid;
      place-items: center;
      min-width: 28px;
      height: 28px;
      padding-inline: 6px;
      border-radius: 999px;
      font-weight: 600;
      color: var(--ink-2);
    }
    .place.p1 {
      color: #4a3a12;
      background: linear-gradient(145deg, #f3d98f, #d9a93f);
    }
    .place.p2 {
      color: #33363b;
      background: linear-gradient(145deg, #eceef1, #c5c9cf);
    }
    .place.p3 {
      color: #4a2a12;
      background: linear-gradient(145deg, #efc9a5, #c98d5a);
    }
  `,
})
export class ResultsTable {
  readonly results = input.required<ReadonlyArray<HorseResult | StoreResult>>();
  /** The store's slug: set it to show and link each result's horse. */
  readonly seller = input<string | null>(null);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly flagOf = flag;

  protected horseOf(result: HorseResult | StoreResult) {
    return "horseSlug" in result ? { slug: result.horseSlug, name: result.horseName } : null;
  }
}
