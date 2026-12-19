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
              <td>
                @if (r.country) {
                  <span aria-hidden="true">{{ flagOf(r.country) }}</span>
                }
                {{ r.event }}
              </td>
              <td>{{ m.disciplines[r.discipline] }}</td>
              <td>{{ r.className ?? "" }}</td>
              <td class="num">
                @if (r.placing !== null) {
                  <span class="place" [class.podium]="r.placing <= 3">{{ r.placing }}</span>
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
      background: var(--paper);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.9rem;
    }
    th,
    td {
      padding: 10px 12px;
      text-align: left;
      border-bottom: 1px solid var(--line);
      white-space: nowrap;
    }
    tbody tr:last-child td {
      border-bottom: 0;
    }
    th {
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--muted);
      background: var(--cream);
    }
    .num {
      text-align: center;
    }
    .date {
      color: var(--muted);
    }
    .place {
      display: inline-grid;
      place-items: center;
      min-width: 26px;
      height: 26px;
      border-radius: 50%;
      font-weight: 700;
      color: var(--forest);
    }
    .place.podium {
      background: var(--brass-200);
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
