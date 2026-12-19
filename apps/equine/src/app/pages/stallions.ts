import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import type { Stallion } from "../../../shared/domain";
import { apiResource } from "../core/api-resource";
import { Seo } from "../core/seo";
import { I18n } from "../i18n/i18n";
import { Icon } from "../ui/icon";
import { SellerLogo } from "../ui/seller-logo";
import { SizedPipe, SrcsetPipe } from "../core/image";

/** Stallions at stud across every stable: fee, semen, pedigree and level. */
@Component({
  selector: "app-stallions",
  imports: [RouterLink, Icon, SellerLogo, SizedPipe, SrcsetPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-head">
      <div class="container">
        <p class="eyebrow">{{ m.nav.stallions }}</p>
        <h1>{{ m.stallions.title }}</h1>
        <p class="lead">{{ m.stallions.lead }}</p>
        @if (studbooks().length > 1) {
          <div class="pills" role="group" [attr.aria-label]="m.search.studbook">
            <button
              type="button"
              class="pill"
              [class.on]="studbook() === null"
              [attr.aria-pressed]="studbook() === null"
              (click)="studbook.set(null)"
            >
              {{ m.common.any }}
            </button>
            @for (s of studbooks(); track s) {
              <button
                type="button"
                class="pill"
                [class.on]="studbook() === s"
                [attr.aria-pressed]="studbook() === s"
                (click)="studbook.set(s)"
              >
                {{ s }}
              </button>
            }
          </div>
        }
      </div>
    </div>

    <section class="container section list" aria-live="polite">
      @if (stallions.data()) {
        @if (shown().length) {
          <div class="grid">
            @for (s of shown(); track s.stable.slug + s.slug) {
              <article class="stallion">
                <a
                  class="media"
                  [routerLink]="i18n.path('stables', s.stable.slug, 'horses', s.slug)"
                >
                  @if (s.image) {
                    <img
                      [src]="s.image | sized"
                      [attr.srcset]="s.image | srcset"
                      sizes="(max-width: 640px) 92vw, 360px"
                      [alt]="s.name"
                      width="600"
                      height="750"
                      loading="lazy"
                    />
                  }
                  @if (s.studbook) {
                    <span class="badge book">{{ s.studbook }}</span>
                  }
                  @if (s.levelCm) {
                    <span class="level">{{ i18n.jump(s.levelCm) }}</span>
                  }
                </a>
                <div class="body">
                  <h2>
                    <a [routerLink]="i18n.path('stables', s.stable.slug, 'horses', s.slug)">{{
                      s.name
                    }}</a>
                  </h2>
                  @if (s.sire) {
                    <p class="pedigree">
                      {{ s.sire }}
                      @if (s.damSire) {
                        <span class="x">×</span> {{ s.damSire }}
                      }
                    </p>
                  }
                  <dl>
                    <div>
                      <dt>{{ m.stallions.fee }}</dt>
                      <dd>
                        {{
                          s.studFee === null
                            ? m.stallions.feeOnRequest
                            : i18n.price(s.studFee, s.studCurrency ?? "EUR")
                        }}
                      </dd>
                    </div>
                    @if (s.semen.length) {
                      <div>
                        <dt>{{ m.stallions.semen }}</dt>
                        <dd>{{ semen(s) }}</dd>
                      </div>
                    }
                  </dl>
                  <a class="stable" [routerLink]="i18n.path('stables', s.stable.slug)">
                    <app-seller-logo [name]="s.stable.name" [src]="s.stable.avatar" [size]="28" />
                    <span>{{ m.stallions.at(s.stable.name) }}</span>
                    @if (s.stable.country) {
                      <span class="country">{{ i18n.country(s.stable.country) }}</span>
                    }
                    <app-icon name="arrow-right" [size]="14" />
                  </a>
                </div>
              </article>
            }
          </div>
        } @else {
          <p class="empty card">{{ m.stallions.empty }}</p>
        }
      } @else {
        <div class="grid">
          @for (i of [1, 2, 3, 4, 5, 6]; track i) {
            <div class="skeleton" style="aspect-ratio: 4 / 6"></div>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .pills {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-block-start: 24px;
    }
    .list {
      padding-block-start: 32px;
    }
    .grid {
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
      gap: 40px 28px;
    }
    .stallion {
      display: flex;
      flex-direction: column;
    }
    .media {
      position: relative;
      display: block;
      aspect-ratio: 4 / 5;
      overflow: hidden;
      border-radius: var(--radius);
      background: linear-gradient(150deg, var(--brand-600), var(--night));
      isolation: isolate;
    }
    .media::after {
      content: "";
      position: absolute;
      inset: 55% 0 0;
      background: linear-gradient(transparent, rgb(10 20 15 / 60%));
      pointer-events: none;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.5s ease;
    }
    .stallion:hover img {
      transform: scale(1.04);
    }
    .book {
      position: absolute;
      inset-block-start: 12px;
      inset-inline-start: 12px;
    }
    .level {
      position: absolute;
      z-index: 1;
      inset-block-end: 14px;
      inset-inline-start: 16px;
      font-family: var(--font-display);
      font-size: 2rem;
      line-height: 1;
      color: #fff;
    }
    .body {
      display: grid;
      gap: 6px;
      padding-block-start: 14px;
    }
    h2 {
      font-family: var(--font-display);
      font-size: 1.75rem;
      font-weight: 400;
      letter-spacing: -0.01em;
    }
    h2 a:hover {
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 4px;
    }
    .pedigree {
      margin: 0;
      color: var(--ink-2);
      font-weight: 500;
    }
    .x {
      color: var(--accent);
      padding-inline: 2px;
    }
    dl {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 24px;
      margin: 6px 0 0;
      font-size: var(--text-sm);
    }
    dt {
      color: var(--muted);
    }
    dd {
      margin: 0;
      font-weight: 600;
    }
    .stable {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-block-start: 10px;
      padding-block-start: 12px;
      border-block-start: 1px solid var(--line);
      font-size: var(--text-sm);
      font-weight: 500;
    }
    .stable:hover span:first-of-type {
      text-decoration: underline;
    }
    .country {
      color: var(--muted);
      font-weight: 400;
    }
    .stable app-icon {
      margin-inline-start: auto;
      color: var(--muted);
    }
    .empty {
      padding: 28px;
    }
  `,
})
export class Stallions {
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly studbook = signal<string | null>(null);

  protected readonly stallions = apiResource({
    params: () => ({}),
    load: (client) => client.sellers.stallions(),
  });

  protected readonly studbooks = computed(() =>
    [
      ...new Set(
        (this.stallions.data() ?? []).flatMap((s) => (s.studbook === null ? [] : [s.studbook])),
      ),
    ].sort((a, b) => a.localeCompare(b)),
  );

  protected readonly shown = computed(() => {
    const book = this.studbook();
    const all = this.stallions.data() ?? [];
    return book === null ? all : all.filter((s) => s.studbook === book);
  });

  constructor() {
    const seo = inject(Seo);
    effect(() => {
      seo.set({ title: this.m.stallions.title, description: this.m.stallions.lead });
    });
  }

  protected semen(s: Stallion): string {
    return s.semen.map((kind) => this.m.semen[kind]).join(" · ");
  }
}
