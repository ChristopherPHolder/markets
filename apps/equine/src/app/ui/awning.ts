import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { livery } from "../../../shared/livery";

/**
 * A stand's striped canvas awning with a scalloped edge, in the stand's colours (from its
 * name, as on its crest and its tent on the village map).
 */
@Component({
  selector: "app-awning",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "aria-hidden": "true",
    "[style.--ground]": "colours().ground",
    "[style.--accent]": "colours().accent",
    "[style.--stripe.px]": "stripe()",
  },
  template: `<span></span>`,
  styles: `
    :host {
      display: block;
      filter: drop-shadow(0 5px 5px rgb(0 0 0 / 16%));
      pointer-events: none;
    }
    span {
      --drop: calc(var(--stripe) * 0.62);
      --edge: calc(var(--stripe) * 0.34);
      display: block;
      height: calc(var(--drop) + var(--edge));
      background:
        linear-gradient(rgb(0 0 0 / 22%), rgb(0 0 0 / 22%)) 0 0 / 100% 4px no-repeat,
        repeating-linear-gradient(
          90deg,
          var(--ground) 0 var(--stripe),
          var(--accent) var(--stripe) calc(var(--stripe) * 2)
        );
      mask:
        radial-gradient(
            calc(var(--stripe) / 2) var(--edge) at calc(var(--stripe) / 2) var(--drop),
            #000 98%,
            transparent
          )
          0 0 / var(--stripe) 100% repeat-x,
        linear-gradient(#000, #000) 0 0 / 100% var(--drop) no-repeat;
    }
  `,
})
export class Awning {
  /** The stand's name, which picks its colours. */
  readonly name = input.required<string>();
  /** Width of one stripe, in pixels. */
  readonly stripe = input(44);

  protected readonly colours = computed(() => livery(this.name()));
}
