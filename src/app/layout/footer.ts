import { CurrencyPipe } from "@angular/common";
import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterLink } from "@angular/router";
import { apiResource } from "../core/api-resource";
import { FOOTER_CATEGORIES, FOOTER_PAGES, SITE } from "../core/site";
import { Icon } from "../ui/icon";

@Component({
  selector: "app-footer",
  imports: [RouterLink, Icon, CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer>
      <div class="container grid">
        <div class="contact">
          <img src="/images/logo.svg" alt="Mexico Marino" width="150" height="54" loading="lazy" />
          <ul>
            <li>
              <span class="ico"><app-icon name="phone" [size]="14" /></span>
              <a [href]="site.phoneHref">{{ site.phone }}</a>
            </li>
            <li>
              <span class="ico"><app-icon name="online" [size]="14" /></span>
              Online
            </li>
            <li>
              <span class="ico"><app-icon name="mail" [size]="14" /></span>
              <a [href]="'mailto:' + site.email">{{ site.email }}</a>
            </li>
          </ul>
          <p class="follow">¡Siguenos en nuestras redes!</p>
          <div class="socials">
            <a [href]="site.facebook" target="_blank" rel="noopener" aria-label="Facebook">
              <app-icon name="facebook" [size]="16" />
            </a>
            <a [href]="site.instagram" target="_blank" rel="noopener" aria-label="Instagram">
              <app-icon name="instagram" [size]="16" />
            </a>
          </div>
        </div>

        <nav aria-label="Páginas frecuentes">
          <h2>Paginas Frequentes</h2>
          <ul>
            @for (link of pages; track link.path) {
              <li><a [routerLink]="link.path">{{ link.label }}</a></li>
            }
            <li><a routerLink="/contacto">Contacto</a></li>
          </ul>
        </nav>

        <nav aria-label="Categorías">
          <h2>Categorias</h2>
          <ul>
            @for (link of categories; track link.label) {
              <li><a [routerLink]="link.path" [queryParams]="link.query">{{ link.label }}</a></li>
            }
          </ul>
        </nav>

        <div>
          <h2>Newest Listings</h2>
          <ul class="newest">
            @for (item of newest.value()?.items ?? []; track item.id) {
              <li>
                <a [routerLink]="['/clasificado', item.slug]">
                  @if (item.image) {
                    <img [src]="item.image" alt="" width="56" height="42" loading="lazy" />
                  } @else {
                    <span class="thumb"></span>
                  }
                  <span>
                    <strong>{{ item.title }}</strong>
                    @if (item.price !== null) {
                      <small>{{ item.price | currency: "USD" : "symbol-narrow" : "1.0-0" }}</small>
                    } @else {
                      <small>Solicitar Precio</small>
                    }
                  </span>
                </a>
              </li>
            }
          </ul>
        </div>
      </div>
      <div class="legal">
        <div class="container">© {{ year }} Mexico Marino. Todos los derechos reservados.</div>
      </div>
    </footer>
  `,
  styles: `
    footer {
      background: var(--navy);
      color: #fff;
      font-size: 0.92rem;
    }
    .grid {
      display: grid;
      grid-template-columns: 1.3fr 1fr 0.8fr 1.2fr;
      gap: 40px;
      padding-block: 56px 40px;
    }
    h2 {
      margin-bottom: 18px;
      color: #fff;
      font-size: 0.95rem;
      font-weight: 600;
    }
    ul {
      display: grid;
      gap: 12px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    a:hover {
      color: var(--yellow);
    }
    .contact img {
      width: 140px;
      margin-bottom: 20px;
    }
    .contact li {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .ico {
      display: grid;
      place-items: center;
      width: 22px;
      height: 22px;
      border-radius: 4px;
      background: var(--blue);
    }
    .follow {
      margin: 20px 0 12px;
      font-weight: 500;
    }
    .socials {
      display: flex;
      gap: 10px;
    }
    .socials a {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border: 1px solid var(--yellow);
      border-radius: 50%;
    }
    .socials a:hover {
      background: var(--yellow);
      color: var(--navy);
    }
    .newest a {
      display: flex;
      gap: 12px;
      align-items: center;
    }
    .newest img,
    .thumb {
      width: 56px;
      height: 42px;
      flex: none;
      border-radius: 4px;
      object-fit: cover;
      background: rgb(255 255 255 / 10%);
    }
    .newest strong {
      display: -webkit-box;
      -webkit-line-clamp: 1;
      -webkit-box-orient: vertical;
      overflow: hidden;
      font-size: 0.85rem;
      font-weight: 600;
    }
    .newest small {
      font-weight: 600;
    }
    .legal {
      padding-block: 18px;
      background: #0d1c4d;
      color: rgb(255 255 255 / 70%);
      font-size: 0.82rem;
    }
    @media (max-width: 900px) {
      .grid {
        grid-template-columns: 1fr 1fr;
      }
    }
    @media (max-width: 560px) {
      .grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class Footer {
  protected readonly site = SITE;
  protected readonly pages = FOOTER_PAGES;
  protected readonly categories = FOOTER_CATEGORIES;
  protected readonly year = new Date().getFullYear();
  protected readonly newest = apiResource({
    params: () => ({}),
    load: (client) => client.listings.search({ query: { sort: "newest", perPage: 4 } }),
  });
}
