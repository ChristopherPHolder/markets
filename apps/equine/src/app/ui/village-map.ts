import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  inject,
  input,
  viewChild,
} from "@angular/core";
import { DomSanitizer, type SafeHtml } from "@angular/platform-browser";
import { RouterLink } from "@angular/router";
import type { ShopCard } from "../../../shared/domain";
import { livery } from "../../../shared/livery";
import { I18n } from "../i18n/i18n";

/** The four lanes of tents around the arena, clockwise from the top. */
const LANES = ["A", "B", "C", "D"] as const;
type Lane = (typeof LANES)[number];

/** Where along its lane a stand number sits: numbers run 1–16 along each lane. */
const STEPS = 16;

interface Tent {
  readonly shop: ShopCard;
  /** Centre of the tent, in percent of the ground's width and height. */
  readonly x: number;
  readonly y: number;
  readonly svg: SafeHtml;
}

/**
 * A marquee in a stand's colours: a striped roof fanning out from the king pole, a scalloped
 * valance, the canvas walls with the door tied back, and a pennant on top.
 */
function tentSvg(name: string): string {
  const { ground, accent } = livery(name);
  const canvas = "#f6f1e7";
  const apex = { x: 40, y: 9 };
  const roof = Array.from({ length: 6 }, (_, i) => {
    const x0 = 4 + i * 12;
    return `<path d="M${apex.x} ${apex.y} L${x0} 30 L${x0 + 12} 30 Z" fill="${i % 2 ? accent : ground}"/>`;
  }).join("");
  const valance = Array.from({ length: 6 }, (_, i) => {
    const x0 = 4 + i * 12;
    return `<path d="M${x0} 30 a6 6 0 0 0 12 0 Z" fill="${i % 2 ? ground : accent}"/>`;
  }).join("");
  return `<svg viewBox="0 0 80 66" width="80" height="66" aria-hidden="true">
    <ellipse cx="40" cy="61" rx="34" ry="4" fill="rgb(0 0 0 / 22%)"/>
    <path d="M40 9 V1" stroke="#3a3a32" stroke-width="1.5"/>
    <path d="M40 1 L50 4 L40 7 Z" fill="${accent}"/>
    <rect x="8" y="30" width="64" height="28" fill="${canvas}"/>
    <path d="M33 58 V37 Q40 33 47 37 V58 Z" fill="${ground}" opacity="0.9"/>
    <path d="M33 37 Q30 46 33 58 M47 37 Q50 46 47 58" stroke="${canvas}" stroke-width="2" fill="none"/>
    <path d="M8 30 V58 M72 30 V58" stroke="rgb(0 0 0 / 18%)" stroke-width="1"/>
    ${roof}
    ${valance}
  </svg>`;
}

/** "A 3" → lane A, number 3; anything else is put on a lane by its letter. */
function place(stand: string, index: number): { lane: Lane; n: number; inner: boolean } {
  const match = /^([A-Z])\s*(\d+)/i.exec(stand.trim());
  const letter = (match?.[1] ?? "A").toUpperCase();
  const n = Math.min(Math.max(Number(match?.[2] ?? index + 1), 1), STEPS);
  const known = (LANES as ReadonlyArray<string>).indexOf(letter);
  const lane = LANES[known >= 0 ? known : (letter.charCodeAt(0) - 65) % 4] ?? "A";
  // Stands in lanes beyond D (new sellers' stands) pitch on the inner side of a lane.
  return { lane, n, inner: known < 0 };
}

/** The show ground from above: the arena, and every stand's tent along its lane. */
@Component({
  selector: "app-village-map",
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="scroller" #scroller>
      <div class="ground" role="list" [attr.aria-label]="m.village.plan">
        <span class="tree" style="left: 3%; top: 8%"></span>
        <span class="tree" style="left: 6%; top: 82%"></span>
        <span class="tree big" style="left: 95%; top: 6%"></span>
        <span class="tree" style="left: 97%; top: 88%"></span>
        <div class="path"></div>
        <div class="arena">
          <span class="fence f1"></span>
          <span class="fence f2"></span>
          <span class="fence f3"></span>
          <span class="fence f4"></span>
          <span class="fence f5"></span>
          <span class="arena-name">{{ m.village.arena }}</span>
        </div>
        @for (t of tents(); track t.shop.slug) {
          <a
            class="tent"
            role="listitem"
            [class.top]="t.y < 30"
            [style.left.%]="t.x"
            [style.top.%]="t.y"
            [routerLink]="i18n.path('village', 'stands', t.shop.slug)"
          >
            <span class="drawing" [innerHTML]="t.svg"></span>
            <span class="code">{{ t.shop.stand }}</span>
            <span class="name">{{ t.shop.name }}</span>
          </a>
        }
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    /* Small screens scroll the map sideways rather than shrinking the tents. */
    .scroller {
      overflow-x: auto;
      border-radius: var(--radius-lg);
      scrollbar-width: thin;
    }
    .ground {
      position: relative;
      min-width: 760px;
      aspect-ratio: 16 / 8.6;
      overflow: hidden;
      border-radius: var(--radius-lg);
      background:
        radial-gradient(120% 90% at 50% 50%, transparent 55%, rgb(0 0 0 / 28%)),
        repeating-linear-gradient(90deg, #6d8c4b 0 56px, #75944f 56px 112px);
      box-shadow: inset 0 0 0 1px rgb(255 255 255 / 8%);
    }
    .tree {
      position: absolute;
      width: 46px;
      height: 46px;
      border-radius: 50%;
      translate: -50% -50%;
      background: radial-gradient(circle at 35% 35%, #4f7a3b, #2c4a24 70%);
      box-shadow: 4px 6px 0 rgb(0 0 0 / 18%);
    }
    .tree.big {
      width: 70px;
      height: 70px;
    }
    /* The gravel walk around the arena, past every tent. */
    .path {
      position: absolute;
      inset: 19% 15%;
      border-radius: 28px;
      background: #d8cbad;
      box-shadow: inset 0 0 0 1px rgb(0 0 0 / 6%);
    }
    .arena {
      position: absolute;
      inset: 27% 23%;
      border-radius: 14px;
      background:
        radial-gradient(circle at 30% 40%, rgb(255 255 255 / 18%), transparent 60%),
        linear-gradient(160deg, #e2c896, #cfae78);
      box-shadow:
        0 0 0 4px #fbf8f1,
        0 0 0 6px rgb(0 0 0 / 12%);
    }
    .fence {
      position: absolute;
      width: 13%;
      height: 6px;
      border-radius: 3px;
      background: repeating-linear-gradient(90deg, #fbf8f1 0 8px, #b5532f 8px 16px);
      box-shadow: 0 2px 0 rgb(0 0 0 / 15%);
    }
    .f1 {
      left: 14%;
      top: 26%;
      rotate: -18deg;
    }
    .f2 {
      left: 44%;
      top: 18%;
      background: repeating-linear-gradient(90deg, #fbf8f1 0 8px, #1f4b7a 8px 16px);
    }
    .f3 {
      left: 72%;
      top: 34%;
      rotate: 24deg;
    }
    .f4 {
      left: 58%;
      top: 66%;
      rotate: -8deg;
      background: repeating-linear-gradient(90deg, #fbf8f1 0 8px, #2f6b3f 8px 16px);
    }
    .f5 {
      left: 22%;
      top: 62%;
      rotate: 12deg;
    }
    .arena-name {
      position: absolute;
      inset: auto 0 10% 0;
      text-align: center;
      font-family: var(--font-display);
      font-size: 1.35rem;
      color: rgb(60 42 20 / 55%);
      letter-spacing: 0.02em;
    }
    .tent {
      position: absolute;
      translate: -50% -60%;
      display: grid;
      justify-items: center;
      width: 92px;
      color: #fff;
      text-decoration: none;
      transition: translate 0.2s var(--ease, ease);
      z-index: 1;
    }
    .drawing {
      display: block;
      width: 86px;
      line-height: 0;
      filter: drop-shadow(0 3px 2px rgb(0 0 0 / 20%));
    }
    .code {
      margin-top: -2px;
      padding: 2px 7px;
      border-radius: 999px;
      background: rgb(20 26 20 / 78%);
      font: 600 0.7rem/1.3 var(--font-sans, inherit);
      white-space: nowrap;
    }
    .name {
      position: absolute;
      bottom: calc(100% + 2px);
      padding: 6px 10px;
      border-radius: 10px;
      background: #fbf8f1;
      color: #1d2a20;
      font-size: 0.8rem;
      font-weight: 600;
      white-space: nowrap;
      box-shadow: 0 6px 18px rgb(0 0 0 / 25%);
      opacity: 0;
      translate: 0 4px;
      pointer-events: none;
      transition:
        opacity 0.15s,
        translate 0.15s;
    }
    /* Tents along the top lane show their name below, inside the map. */
    .tent.top .name {
      bottom: auto;
      top: calc(100% + 4px);
      translate: 0 -4px;
    }
    .tent:hover,
    .tent:focus-visible {
      translate: -50% -66%;
      z-index: 2;
      outline: none;
    }
    .tent:hover .name,
    .tent:focus-visible .name {
      opacity: 1;
      translate: 0 0;
    }
    .tent:focus-visible .code {
      outline: 2px solid #fbf8f1;
      outline-offset: 2px;
    }
    @media (prefers-reduced-motion: reduce) {
      .tent,
      .name {
        transition: none;
      }
    }
  `,
})
export class VillageMap {
  readonly shops = input.required<ReadonlyArray<ShopCard>>();

  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  private readonly sanitizer = inject(DomSanitizer);
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>("scroller");

  constructor() {
    // On narrow screens the map scrolls sideways: start with the arena in the middle.
    afterNextRender(() => {
      const el = this.scroller().nativeElement;
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    });
  }

  protected readonly tents = computed<ReadonlyArray<Tent>>(() =>
    this.shops().map((shop, i) => {
      const { lane, n, inner } = place(shop.stand, i);
      const t = (n - 1) / (STEPS - 1);
      const along = (from: number, to: number) => from + (to - from) * t;
      const [x, y] =
        lane === "A"
          ? [along(17, 83), inner ? 25 : 16]
          : lane === "B"
            ? [inner ? 80 : 90, along(26, 76)]
            : lane === "C"
              ? [along(83, 17), inner ? 82 : 92]
              : [inner ? 20 : 10, along(76, 26)];
      return {
        shop,
        x,
        y,
        svg: this.sanitizer.bypassSecurityTrustHtml(tentSvg(shop.name)),
      };
    }),
  );
}
