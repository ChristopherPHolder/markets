import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import type { HorseSummary } from "../../../../shared/domain";
import { HORSE_ROLES, type HorseRole } from "../../../../shared/vocabulary";
import { apiResource } from "../../core/api-resource";
import { I18n } from "../../i18n/i18n";
import { HorseCard } from "../../ui/horse-card";
import { StoreContext } from "./context";
import { storeSeo } from "./seo";

/** The seller's horses, by role: stallions at stud, broodmares, sport horses... */
@Component({
  selector: "app-store-horses",
  imports: [HorseCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (horses.data(); as all) {
      @for (group of groups(); track group.role) {
        <section>
          <h2>{{ m.roleGroups[group.role] }}</h2>
          <div class="grid">
            @for (h of group.horses; track h.slug) {
              <app-horse-card [horse]="h" [seller]="context.slug()" />
            }
          </div>
        </section>
      } @empty {
        <p class="empty">{{ m.store.noHorses }}</p>
      }
    } @else {
      <div class="skeleton" style="height: 360px"></div>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 40px;
    }
    h2 {
      margin-bottom: 16px;
      font-size: 1.4rem;
    }
    .empty {
      color: var(--muted);
    }
  `,
})
export class StoreHorses {
  protected readonly context = inject(StoreContext);
  protected readonly m = inject(I18n).m;

  protected readonly horses = apiResource({
    params: () => this.context.slug() || undefined,
    load: (client, slug) => client.sellers.horses({ params: { slug } }),
  });

  protected readonly groups = computed(() => {
    const all = this.horses.data() ?? [];
    return HORSE_ROLES.map((role: HorseRole) => ({
      role,
      horses: all.filter((h: HorseSummary) => h.role === role),
    })).filter((group) => group.horses.length > 0);
  });

  constructor() {
    storeSeo(() => ({ title: this.m.store.tabs.horses }));
  }
}
