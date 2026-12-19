import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { RATES_DATE } from "../../../shared/currency";
import { LOCALE_NAMES, LOCALES } from "../../../shared/locales";
import { CATEGORIES } from "../../../shared/vocabulary";
import { I18n } from "../i18n/i18n";

@Component({
  selector: "app-footer",
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer>
      <div class="container cols">
        <div>
          <p class="name">{{ m.site.name }}</p>
          <p>{{ m.footer.about }}</p>
        </div>
        <div>
          <h2>{{ m.footer.browse }}</h2>
          <ul>
            @for (c of categories; track c) {
              <li>
                <a [routerLink]="i18n.path(c)">{{ m.categories[c] }}</a>
              </li>
            }
            <li>
              <a [routerLink]="i18n.path('sellers')">{{ m.nav.sellers }}</a>
            </li>
          </ul>
        </div>
        <div>
          <h2>{{ m.footer.languages }}</h2>
          <ul class="languages">
            @for (l of locales; track l) {
              <li>
                <a [href]="'/' + l" [attr.hreflang]="l" [attr.lang]="l">{{ names[l] }}</a>
              </li>
            }
          </ul>
        </div>
      </div>
      <div class="container small">
        <p>{{ m.footer.rates(i18n.date(ratesDate)) }}</p>
        <p>{{ m.footer.photos }}</p>
      </div>
    </footer>
  `,
  styles: `
    footer {
      margin-top: 64px;
      background: var(--forest-700);
      color: rgb(255 255 255 / 80%);
      padding-block: 48px 28px;
      font-size: 0.92rem;
    }
    .cols {
      display: grid;
      gap: 32px;
      grid-template-columns: 2fr 1fr 1fr;
    }
    @media (max-width: 760px) {
      .cols {
        grid-template-columns: 1fr;
      }
    }
    .name {
      margin: 0 0 8px;
      font-family: var(--font-display);
      font-size: 1.4rem;
      font-weight: 700;
      color: #fff;
    }
    h2 {
      margin-bottom: 10px;
      font-family: var(--font);
      font-size: 0.8rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--brass-200);
    }
    ul {
      display: grid;
      gap: 6px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .languages {
      grid-template-columns: repeat(2, max-content);
      column-gap: 20px;
    }
    a:hover {
      color: #fff;
      text-decoration: underline;
    }
    .small {
      margin-top: 32px;
      padding-top: 20px;
      border-top: 1px solid rgb(255 255 255 / 12%);
      font-size: 0.8rem;
      color: rgb(255 255 255 / 55%);
    }
    .small p {
      margin: 4px 0;
    }
  `,
})
export class Footer {
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly categories = CATEGORIES;
  protected readonly locales = LOCALES;
  protected readonly names = LOCALE_NAMES;
  protected readonly ratesDate = RATES_DATE;
}
