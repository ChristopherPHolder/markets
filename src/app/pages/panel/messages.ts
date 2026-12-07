import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { InboxMessage } from "../../../../shared/domain";
import { Api } from "../../core/api";
import { apiResource } from "../../core/api-resource";
import { errorMessage } from "../../core/auth";
import { TimeAgoPipe } from "../../core/format";
import { Seo } from "../../core/seo";
import { Icon } from "../../ui/icon";

/** Messages buyers sent from the listing pages' "Contactar" form. */
@Component({
  selector: "app-panel-messages",
  imports: [RouterLink, Icon, TimeAgoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="box">
      <header>
        <h1>Mensajes</h1>
        <p>
          Lo que te escriben los compradores desde tus anuncios. Responde por correo o teléfono.
        </p>
      </header>
      @if (error()) {
        <p class="form-error" role="alert">{{ error() }}</p>
      }
      @if (messages.isLoading() && !items().length) {
        <div class="skeleton" style="height: 200px; margin: 20px"></div>
      } @else if (!items().length) {
        <div class="empty">
          <app-icon name="message" [size]="32" />
          <p>Todavía no tienes mensajes.</p>
        </div>
      } @else {
        <ul class="list">
          @for (m of items(); track m.id) {
            <li>
              <article>
                <header class="head">
                  <div>
                    <h2>{{ m.name }}</h2>
                    <p class="about">
                      Sobre
                      <a [routerLink]="['/clasificado', m.listingSlug]">{{ m.listingTitle }}</a> ·
                      {{ m.createdAt | timeAgo }}
                    </p>
                  </div>
                  <button
                    type="button"
                    class="icon-btn"
                    [attr.aria-label]="'Eliminar mensaje de ' + m.name"
                    [disabled]="busy() === m.id"
                    (click)="remove(m)"
                  >
                    <app-icon name="trash" [size]="16" />
                  </button>
                </header>
                <p class="body">{{ m.message }}</p>
                <div class="reply">
                  <a class="btn btn-primary" [href]="mailto(m)">
                    <app-icon name="mail" [size]="16" /> Responder a {{ m.email }}
                  </a>
                  @if (m.phone) {
                    <a class="btn btn-outline" [href]="'tel:' + m.phone">
                      <app-icon name="phone" [size]="16" /> {{ m.phone }}
                    </a>
                  }
                </div>
              </article>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    .box {
      background: #fff;
      border-radius: var(--radius);
      box-shadow: 0 1px 3px rgb(18 37 98 / 0.06);
    }
    .box > header {
      padding: 20px 24px;
      border-bottom: 1px solid var(--line);
    }
    h1 {
      margin: 0 0 4px;
      font-size: 1.375rem;
    }
    .box > header p {
      margin: 0;
      color: var(--muted);
      font-size: 0.9375rem;
    }
    .form-error {
      margin: 16px 24px 0;
    }
    .empty {
      display: grid;
      justify-items: center;
      gap: 8px;
      padding: 48px 20px;
      color: var(--muted);
    }
    .list {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .list > li {
      padding: 20px 24px;
      border-top: 1px solid var(--line);
    }
    .list > li:first-child {
      border-top: 0;
    }
    .head {
      display: flex;
      justify-content: space-between;
      gap: 16px;
    }
    h2 {
      margin: 0;
      font-size: 1.0625rem;
    }
    .about {
      margin: 2px 0 0;
      font-size: 0.875rem;
      color: var(--muted);
    }
    .about a {
      color: var(--blue);
      font-weight: 500;
    }
    .body {
      margin: 12px 0 16px;
      white-space: pre-line;
      overflow-wrap: anywhere;
      line-height: 1.6;
    }
    .reply {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .reply .btn {
      min-height: 40px;
      font-size: 0.875rem;
      overflow-wrap: anywhere;
    }
    .icon-btn {
      flex: none;
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border: 1px solid var(--line);
      border-radius: 50%;
      background: #fff;
      color: var(--navy);
      cursor: pointer;
    }
    .icon-btn:hover {
      border-color: #b42318;
      color: #b42318;
    }
    @media (max-width: 560px) {
      .box > header,
      .list > li {
        padding-inline: 16px;
      }
    }
  `,
})
export class PanelMessages {
  private readonly api = inject(Api);
  protected readonly messages = apiResource({
    params: () => ({}),
    load: (client) => client.panel.messages(),
  });
  protected readonly items = computed(() => this.messages.data() ?? []);
  protected readonly busy = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(Seo).set({ title: "Mensajes", noindex: true });
  }

  protected mailto(m: InboxMessage): string {
    const subject = encodeURIComponent(`Re: ${m.listingTitle} (Mexico Marino)`);
    return `mailto:${m.email}?subject=${subject}`;
  }

  protected async remove(m: InboxMessage): Promise<void> {
    if (!confirm(`¿Eliminar el mensaje de ${m.name}?`)) return;
    this.busy.set(m.id);
    this.error.set(null);
    try {
      await this.api.run((client) => client.panel.deleteMessage({ params: { id: m.id } }));
      this.messages.reload();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(null);
    }
  }
}
