import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  type OnInit,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import type { ContactInput } from "../../../shared/domain";
import { Api } from "../core/api";
import { Seo } from "../core/seo";
import { SITE } from "../core/site";
import { Breadcrumbs } from "../ui/breadcrumbs";
import { Icon } from "../ui/icon";

type Field = "name" | "email" | "message";
type Status = "idle" | "sending" | "sent" | "error";

const BANNER_SUBJECT = "Banner publicitario";

/** Same rule as the `Email` schema in `shared/domain.ts`. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Component({
  selector: "app-contact",
  imports: [FormsModule, RouterLink, Breadcrumbs, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-band">
      <div class="container">
        <app-breadcrumbs [items]="[{ label: banner() ? 'Banner publicitario' : 'Contacto' }]" />
        <h1>{{ banner() ? "Banner publicitario" : "Contacto" }}</h1>
      </div>
    </section>

    <section class="section">
      <div class="container layout">
        <aside class="info">
          <span class="eyebrow">Contactanos</span>
          @if (banner()) {
            <h2>¿Te gustaría <em>anunciarte</em> en México Marino?</h2>
            <p class="lead">
              Contamos con espacios publicitarios en el banner principal del sitio, ideales para:
            </p>
            <ul class="audience">
              <li>Marinas</li>
              <li>Servicios náuticos</li>
              <li>Brokers</li>
              <li>Marcas y productos relacionados con el mar</li>
            </ul>
            <p class="lead">
              Aumenta tu visibilidad y llega a miles de usuarios interesados en el mundo náutico.
              Escríbenos para conocer tarifas y disponibilidad.
            </p>
          } @else {
            <h2>¡Con gusto <em>respondemos</em> cualquier duda!</h2>
            <p class="lead">
              Todo lo que necesitas saber para tu nueva embarcacion. Escríbenos y te responderemos
              lo antes posible.
            </p>
          }
          <ul class="details">
            <li>
              <span class="ico"><app-icon name="phone" [size]="18" /></span>
              <span>
                <span class="label">Teléfono</span>
                <a [href]="site.phoneHref">{{ site.phone }}</a>
              </span>
            </li>
            <li>
              <span class="ico"><app-icon name="mail" [size]="18" /></span>
              <span>
                <span class="label">Correo electrónico</span>
                <a [href]="'mailto:' + site.email">{{ site.email }}</a>
              </span>
            </li>
            <li>
              <span class="ico"><app-icon name="online" [size]="18" /></span>
              <span>
                <span class="label">Ubicación</span>
                Online
              </span>
            </li>
          </ul>
          <p class="follow">¡Siguenos en nuestras redes!</p>
          <div class="socials">
            <a [href]="site.facebook" target="_blank" rel="noopener" aria-label="Facebook">
              <app-icon name="facebook" [size]="18" />
            </a>
            <a [href]="site.instagram" target="_blank" rel="noopener" aria-label="Instagram">
              <app-icon name="instagram" [size]="18" />
            </a>
          </div>
        </aside>

        <div class="form-card card">
          @if (status() === "sent") {
            <div class="sent" role="status">
              <span class="check"><app-icon name="check" [size]="28" /></span>
              <h2>¡Gracias por escribirnos!</h2>
              <p class="form-success">
                Recibimos tu mensaje. Te responderemos a la brevedad en el correo que nos
                proporcionaste.
              </p>
              <div class="sent-actions">
                <button type="button" class="btn btn-outline" (click)="reset()">
                  Enviar otro mensaje
                </button>
                <a routerLink="/clasificados" class="btn btn-primary">
                  Ver clasificados <app-icon name="arrow-right" [size]="16" />
                </a>
              </div>
            </div>
          } @else {
            <h2>Envíanos un mensaje</h2>
            <form (ngSubmit)="submit()" novalidate>
              <div class="row">
                <div class="field">
                  <label for="contact-name">Nombre *</label>
                  <input
                    id="contact-name"
                    class="input"
                    name="name"
                    autocomplete="name"
                    maxlength="120"
                    [(ngModel)]="name"
                    (blur)="touch('name')"
                    [attr.aria-invalid]="!!shown('name')"
                    [attr.aria-describedby]="shown('name') ? 'contact-name-error' : null"
                  />
                  @if (shown("name"); as error) {
                    <span id="contact-name-error" class="form-error">{{ error }}</span>
                  }
                </div>
                <div class="field">
                  <label for="contact-email">Correo electrónico *</label>
                  <input
                    id="contact-email"
                    class="input"
                    type="email"
                    name="email"
                    autocomplete="email"
                    [(ngModel)]="email"
                    (blur)="touch('email')"
                    [attr.aria-invalid]="!!shown('email')"
                    [attr.aria-describedby]="shown('email') ? 'contact-email-error' : null"
                  />
                  @if (shown("email"); as error) {
                    <span id="contact-email-error" class="form-error">{{ error }}</span>
                  }
                </div>
              </div>
              <div class="row">
                <div class="field">
                  <label for="contact-phone">Teléfono (opcional)</label>
                  <input
                    id="contact-phone"
                    class="input"
                    type="tel"
                    name="phone"
                    autocomplete="tel"
                    [(ngModel)]="phone"
                  />
                </div>
                <div class="field">
                  <label for="contact-subject">Asunto (opcional)</label>
                  <input
                    id="contact-subject"
                    class="input"
                    name="subject"
                    maxlength="200"
                    [(ngModel)]="subject"
                  />
                </div>
              </div>
              <div class="field">
                <label for="contact-message">Mensaje *</label>
                <textarea
                  id="contact-message"
                  class="textarea"
                  name="message"
                  rows="6"
                  maxlength="5000"
                  [(ngModel)]="message"
                  (blur)="touch('message')"
                  [attr.aria-invalid]="!!shown('message')"
                  [attr.aria-describedby]="shown('message') ? 'contact-message-error' : null"
                ></textarea>
                @if (shown("message"); as error) {
                  <span id="contact-message-error" class="form-error">{{ error }}</span>
                }
              </div>
              @if (status() === "error") {
                <p class="form-error" role="alert">
                  No pudimos enviar tu mensaje. Revisa los datos e intenta de nuevo.
                </p>
              }
              <button type="submit" class="btn btn-blue send" [disabled]="status() === 'sending'">
                @if (status() === "sending") {
                  Enviando…
                } @else {
                  Enviar mensaje <app-icon name="arrow-right" [size]="16" />
                }
              </button>
            </form>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    .page-band h1 {
      margin-top: 10px;
    }
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
      gap: 48px;
      align-items: start;
    }
    .info h2 {
      margin: 14px 0 12px;
      color: var(--navy);
      font-size: clamp(1.7rem, 3.5vw, 2.4rem);
      font-weight: 700;
      letter-spacing: -0.04em;
    }
    em {
      font-style: normal;
      color: var(--blue);
    }
    .audience {
      display: grid;
      gap: 6px;
      margin: 0 0 14px;
      padding-left: 20px;
      color: var(--navy);
      font-weight: 500;
    }
    .lead {
      margin: 0 0 28px;
      color: var(--muted);
    }
    .details {
      display: grid;
      gap: 18px;
      margin: 0 0 28px;
      padding: 0;
      list-style: none;
    }
    .details li {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .details a {
      color: var(--navy);
      font-weight: 500;
      overflow-wrap: anywhere;
    }
    .details a:hover {
      color: var(--blue);
    }
    .ico {
      display: grid;
      place-items: center;
      width: 46px;
      height: 46px;
      flex: none;
      border-radius: 50%;
      background: var(--navy);
      color: var(--yellow);
    }
    .label {
      display: block;
      color: var(--muted);
      font-size: 0.8rem;
    }
    .follow {
      margin: 0 0 12px;
      color: var(--navy);
      font-weight: 500;
    }
    .socials {
      display: flex;
      gap: 10px;
    }
    .socials a {
      display: grid;
      place-items: center;
      width: 42px;
      height: 42px;
      border: 1px solid var(--blue);
      border-radius: 50%;
      color: var(--blue);
    }
    .socials a:hover {
      background: var(--blue);
      color: #fff;
    }
    .form-card {
      padding: 32px;
      box-shadow: var(--shadow);
    }
    .form-card h2 {
      margin-bottom: 22px;
      color: var(--navy);
      font-size: 1.4rem;
      font-weight: 700;
    }
    form {
      display: grid;
      gap: 18px;
    }
    .row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 18px;
    }
    .input[aria-invalid="true"],
    .textarea[aria-invalid="true"] {
      border-color: var(--danger);
    }
    .send {
      justify-self: start;
      min-width: 200px;
    }
    .sent {
      display: grid;
      justify-items: center;
      gap: 6px;
      padding-block: 24px;
      text-align: center;
    }
    .check {
      display: grid;
      place-items: center;
      width: 64px;
      height: 64px;
      margin-bottom: 10px;
      border-radius: 50%;
      background: #e8f7ee;
      color: #1b6b3a;
    }
    .sent .form-success {
      margin: 0 0 20px;
    }
    .sent-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
    }
    @media (max-width: 900px) {
      .layout {
        grid-template-columns: 1fr;
        gap: 36px;
      }
    }
    @media (max-width: 560px) {
      .row {
        grid-template-columns: 1fr;
      }
      .form-card {
        padding: 22px 16px;
      }
      .send {
        justify-self: stretch;
      }
    }
  `,
})
export class Contact implements OnInit {
  /** Route data: the "Banner publicitario" variant at `/contacto-banner`. */
  readonly variant = input<"banner">();
  protected readonly banner = computed(() => this.variant() === "banner");

  private readonly api = inject(Api);
  private readonly seo = inject(Seo);
  protected readonly site = SITE;

  protected readonly name = signal("");
  protected readonly email = signal("");
  protected readonly phone = signal("");
  protected readonly subject = signal("");
  protected readonly message = signal("");

  protected readonly status = signal<Status>("idle");
  private readonly touched = signal<ReadonlySet<Field>>(new Set());
  private readonly submitted = signal(false);

  /** Client-side checks mirroring `ContactInput`; the API validates again. */
  protected readonly errors = computed((): Partial<Record<Field, string>> => {
    const name = this.name().trim();
    const email = this.email().trim();
    const message = this.message().trim();
    return {
      name: !name
        ? "Escribe tu nombre."
        : name.length < 2
          ? "El nombre debe tener al menos 2 caracteres."
          : undefined,
      email: !email
        ? "Escribe tu correo electrónico."
        : !EMAIL.test(email)
          ? "Formato de correo electrónico inválido."
          : undefined,
      message: !message
        ? "Escribe tu mensaje."
        : message.length < 5
          ? "El mensaje debe tener al menos 5 caracteres."
          : undefined,
    };
  });

  private readonly valid = computed(() => Object.values(this.errors()).every((e) => !e));

  /** Runs once route-data inputs are set (they aren't yet in the constructor). */
  ngOnInit(): void {
    if (this.banner()) {
      this.subject.set(BANNER_SUBJECT);
      this.seo.set({
        title: "Banner publicitario",
        description:
          "Anúnciate en el banner principal de Mexico Marino: espacios publicitarios para marinas, servicios náuticos, brokers y marcas del mundo náutico.",
        path: "/contacto-banner",
      });
      return;
    }
    this.seo.set({
      title: "Contacto",
      description: `Contáctanos: ${SITE.phone} · ${SITE.email}. Con gusto respondemos cualquier duda sobre comprar o vender tu embarcación en Mexico Marino.`,
      path: "/contacto",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "ContactPage",
        url: "/contacto",
        mainEntity: {
          "@type": "Organization",
          name: SITE.name,
          email: SITE.email,
          telephone: SITE.phone,
          sameAs: [SITE.facebook, SITE.instagram],
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer support",
            email: SITE.email,
            telephone: SITE.phone,
            availableLanguage: "es",
          },
        },
      },
    });
  }

  /** The error to show for a field: after it was left, or after a submit attempt. */
  protected shown(field: Field): string | undefined {
    return this.submitted() || this.touched().has(field) ? this.errors()[field] : undefined;
  }

  protected touch(field: Field): void {
    this.touched.update((set) => new Set(set).add(field));
  }

  protected async submit(): Promise<void> {
    this.submitted.set(true);
    if (!this.valid() || this.status() === "sending") return;
    const optional = (value: string) => value.trim() || null;
    const payload: ContactInput = {
      name: this.name().trim(),
      email: this.email().trim(),
      phone: optional(this.phone()),
      subject: optional(this.subject()),
      message: this.message().trim(),
    };
    this.status.set("sending");
    try {
      await this.api.run((client) => client.contact.send({ payload }));
      this.status.set("sent");
    } catch {
      this.status.set("error");
    }
  }

  protected reset(): void {
    for (const field of [this.name, this.email, this.phone, this.subject, this.message]) {
      field.set("");
    }
    if (this.banner()) this.subject.set(BANNER_SUBJECT);
    this.touched.set(new Set());
    this.submitted.set(false);
    this.status.set("idle");
  }
}
