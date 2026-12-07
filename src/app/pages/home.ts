import { httpResource } from "@angular/common/http";
import { ChangeDetectionStrategy, Component } from "@angular/core";
import type { Health } from "../../../shared/api";

@Component({
  selector: "app-home",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main>
      <h1>Markets</h1>
      <p>The yellow pages for boats in Mexico.</p>

      <p class="status">
        API:
        @if (health.isLoading()) {
          <span>checking…</span>
        } @else if (health.error()) {
          <span class="down">unreachable</span>
        } @else {
          <span class="up">{{ health.value()?.status }}</span>
          <small>{{ health.value()?.timestamp }}</small>
        }
      </p>
    </main>
  `,
  styles: `
    main {
      max-width: 40rem;
      margin: 4rem auto;
      padding: 0 1rem;
    }
    .status {
      display: flex;
      gap: 0.5rem;
      align-items: baseline;
    }
    .up {
      color: #15803d;
    }
    .down {
      color: #b91c1c;
    }
  `,
})
export class Home {
  protected readonly health = httpResource<Health>(() => "/api/health");
}
