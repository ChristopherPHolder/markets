import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { RATES_DATE } from "../../../shared/currency";
import { LOCALE_NAMES, LOCALES } from "../../../shared/locales";
import { I18n } from "../i18n/i18n";

@Component({
  selector: "app-footer",
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="dark">
      <div class="container cols">
        <div class="about">
          <p>{{ m.footer.about }}</p>
        </div>
        <div>
          <h2>{{ m.footer.browse }}</h2>
          <ul>
            <li>
              <a [routerLink]="i18n.path('horses')">{{ m.categories.horses }}</a>
            </li>
            <li>
              <a [routerLink]="i18n.path('stallions')">{{ m.nav.stallions }}</a>
            </li>
            <li>
              <a [routerLink]="i18n.path('transport')">{{ m.categories.transport }}</a>
            </li>
            <li>
              <a [routerLink]="i18n.path('stables')">{{ m.nav.sellers }}</a>
            </li>
            <li>
              <a [routerLink]="i18n.path('village')">{{ m.village.title }}</a>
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
      <p class="container wordmark" aria-hidden="true">{{ m.site.name }}</p>
      <div class="container small">
        <p>{{ m.footer.rates(i18n.date(ratesDate)) }}</p>
        <p>{{ m.footer.photos }}</p>
      </div>
    </footer>
  `,
  styles: `
    footer {
      margin-block-start: clamp(64px, 10vw, 140px);
      padding-block: clamp(56px, 7vw, 96px) 28px;
      font-size: var(--text-sm);
      overflow: hidden;
    }
    .cols {
      display: grid;
      gap: 40px;
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr);
    }
    @media (max-width: 760px) {
      .cols {
        grid-template-columns: 1fr;
      }
    }
    .about p {
      max-width: 30ch;
      margin: 0;
      font-family: var(--font-display);
      font-size: clamp(1.5rem, 2.6vw, 2.1rem);
      line-height: 1.2;
      color: #f3efe6;
    }
    h2 {
      margin-block-end: 16px;
      font-family: var(--font);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--accent-200);
    }
    ul {
      display: grid;
      gap: 10px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .languages {
      grid-template-columns: repeat(2, max-content);
      column-gap: 28px;
    }
    a {
      color: var(--ink-2);
      transition: color 0.2s;
    }
    a:hover {
      color: #fff;
    }
    .wordmark {
      margin-block: clamp(48px, 7vw, 96px) 0;
      font-family: var(--font-display);
      font-size: clamp(5rem, 22vw, 20rem);
      line-height: 0.78;
      letter-spacing: -0.03em;
      color: transparent;
      background: linear-gradient(180deg, rgb(255 255 255 / 16%), rgb(255 255 255 / 3%));
      background-clip: text;
      user-select: none;
    }
    .small {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 4px 24px;
      margin-block-start: 28px;
      padding-block-start: 20px;
      border-block-start: 1px solid var(--line);
      font-size: var(--text-xs);
      color: var(--muted);
    }
    .small p {
      margin: 0;
    }
  `,
})
export class Footer {
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly locales = LOCALES;
  protected readonly names = LOCALE_NAMES;
  protected readonly ratesDate = RATES_DATE;
}
