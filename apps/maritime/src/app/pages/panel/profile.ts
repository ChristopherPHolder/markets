import { ChangeDetectionStrategy, Component, effect, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import type { AccountType, ProfileInput } from "../../../../shared/domain";
import { Api } from "../../core/api";
import { apiResource } from "../../core/api-resource";
import { Auth, errorMessage } from "../../core/auth";
import { avatarImage } from "../../core/images";
import { Seo } from "../../core/seo";
import { Icon } from "../../ui/icon";

const ACCOUNT_TYPES: ReadonlyArray<{ value: AccountType; label: string }> = [
  { value: "particular", label: "Particular" },
  { value: "empresarial", label: "Empresarial" },
  { value: "broker", label: "Broker" },
  { value: "distribuidor", label: "Distribuidor" },
];

interface Draft {
  name: string;
  accountType: AccountType;
  description: string;
  phone: string;
  whatsapp: boolean;
  marketing: boolean;
  facebook: string;
  instagram: string;
  tiktok: string;
  website: string;
}

const blank = (value: string) => value.trim() || null;

/** Account details shown on the seller's public profile, plus password change. */
@Component({
  selector: "app-panel-profile",
  imports: [FormsModule, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!loaded()) {
      <div class="skeleton" style="height: 420px"></div>
    } @else {
      <form class="box" #form="ngForm" (ngSubmit)="save(form.valid)" novalidate>
        <h1>Mi perfil</h1>
        <p class="lead">Esto es lo que ven los compradores en tu perfil público y tus anuncios.</p>

        <div class="avatar-row">
          <div class="avatar">
            @if (avatar()) {
              <img [src]="avatar()" alt="" width="96" height="96" />
            } @else {
              <app-icon name="user" [size]="40" />
            }
          </div>
          <div class="avatar-actions">
            <label class="btn btn-outline">
              <app-icon name="upload" [size]="16" />
              {{ avatar() ? "Cambiar foto" : "Subir foto o logo" }}
              <input type="file" accept="image/*" class="sr-only" (change)="onAvatar($event)" />
            </label>
            @if (avatar()) {
              <button type="button" class="btn btn-ghost" (click)="avatar.set(null)">Quitar</button>
            }
          </div>
        </div>

        <div class="grid">
          <div class="field">
            <label for="pf-name">Nombre o empresa*</label>
            <input
              id="pf-name"
              class="input"
              name="name"
              required
              minlength="2"
              maxlength="120"
              [(ngModel)]="draft.name"
            />
          </div>
          <div class="field">
            <label for="pf-type">Tipo de cuenta</label>
            <select id="pf-type" class="select" name="accountType" [(ngModel)]="draft.accountType">
              @for (t of accountTypes; track t.value) {
                <option [value]="t.value">{{ t.label }}</option>
              }
            </select>
          </div>
          <div class="field">
            <label for="pf-email">Correo electrónico</label>
            <input id="pf-email" class="input" [value]="email()" disabled />
          </div>
          <div class="field">
            <label for="pf-phone">Teléfono</label>
            <input
              id="pf-phone"
              class="input"
              type="tel"
              name="phone"
              maxlength="30"
              placeholder="+52 999 123 4567"
              [(ngModel)]="draft.phone"
            />
          </div>
        </div>
        <label class="check">
          <input type="checkbox" name="whatsapp" [(ngModel)]="draft.whatsapp" />
          Habilitar contacto vía WhatsApp (tu número no se muestra en la página)
        </label>
        <div class="field">
          <label for="pf-description">Descripción</label>
          <textarea
            id="pf-description"
            class="textarea"
            name="description"
            rows="4"
            maxlength="2000"
            [(ngModel)]="draft.description"
          ></textarea>
        </div>

        <h2>Redes sociales</h2>
        <div class="grid">
          <div class="field">
            <label for="pf-facebook">Facebook</label>
            <input
              id="pf-facebook"
              class="input"
              type="url"
              name="facebook"
              placeholder="https://facebook.com/…"
              [(ngModel)]="draft.facebook"
            />
          </div>
          <div class="field">
            <label for="pf-instagram">Instagram</label>
            <input
              id="pf-instagram"
              class="input"
              type="url"
              name="instagram"
              placeholder="https://instagram.com/…"
              [(ngModel)]="draft.instagram"
            />
          </div>
          <div class="field">
            <label for="pf-tiktok">TikTok</label>
            <input
              id="pf-tiktok"
              class="input"
              type="url"
              name="tiktok"
              placeholder="https://tiktok.com/@…"
              [(ngModel)]="draft.tiktok"
            />
          </div>
          <div class="field">
            <label for="pf-website">Sitio web</label>
            <input
              id="pf-website"
              class="input"
              type="url"
              name="website"
              placeholder="https://…"
              [(ngModel)]="draft.website"
            />
          </div>
        </div>
        <label class="check">
          <input type="checkbox" name="marketing" [(ngModel)]="draft.marketing" />
          Recibir información promocional y relevante del sitio por correo.
        </label>

        @if (error()) {
          <p class="form-error" role="alert">{{ error() }}</p>
        }
        @if (saved()) {
          <p class="form-success" role="status">Perfil actualizado.</p>
        }
        <div class="submit">
          <button class="btn btn-primary" [disabled]="busy()">
            {{ busy() ? "Guardando…" : "Guardar cambios" }}
          </button>
        </div>
      </form>

      <form class="box" #pw="ngForm" (ngSubmit)="changePassword(pw.valid)" novalidate>
        <h2>Cambiar contraseña</h2>
        <div class="grid">
          <div class="field">
            <label for="pw-current">Contraseña actual</label>
            <input
              id="pw-current"
              class="input"
              type="password"
              name="current"
              autocomplete="current-password"
              required
              [(ngModel)]="current"
            />
          </div>
          <div class="field">
            <label for="pw-next">Nueva contraseña (mínimo 8 caracteres)</label>
            <input
              id="pw-next"
              class="input"
              type="password"
              name="next"
              autocomplete="new-password"
              required
              minlength="8"
              [(ngModel)]="next"
            />
          </div>
        </div>
        @if (pwError()) {
          <p class="form-error" role="alert">{{ pwError() }}</p>
        }
        @if (pwSaved()) {
          <p class="form-success" role="status">
            Contraseña actualizada. Cerramos tus otras sesiones abiertas.
          </p>
        }
        <div class="submit">
          <button class="btn btn-blue" [disabled]="pwBusy()">Actualizar contraseña</button>
        </div>
      </form>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 20px;
    }
    .box {
      display: grid;
      gap: 4px;
      padding: 24px;
      background: #fff;
      border-radius: var(--radius);
      box-shadow: 0 1px 3px rgb(18 37 98 / 0.06);
    }
    h1 {
      margin: 0;
      font-size: 1.375rem;
    }
    h2 {
      margin: 16px 0 8px;
      font-size: 1.125rem;
    }
    form.box > h2:first-child {
      margin-top: 0;
    }
    .lead {
      margin: 0 0 16px;
      color: var(--muted);
    }
    .avatar-row {
      display: flex;
      align-items: center;
      gap: 20px;
      margin-bottom: 16px;
    }
    .avatar {
      display: grid;
      place-items: center;
      width: 96px;
      height: 96px;
      border-radius: 50%;
      background: var(--mist);
      color: var(--muted);
      overflow: hidden;
      flex: none;
    }
    .avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .avatar-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .avatar-actions label {
      cursor: pointer;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0 16px;
    }
    .check {
      margin: 4px 0 12px;
    }
    .submit {
      margin-top: 8px;
    }
    .form-error,
    .form-success {
      margin: 8px 0 0;
    }
    @media (max-width: 640px) {
      .grid {
        grid-template-columns: minmax(0, 1fr);
      }
      .box {
        padding: 18px;
      }
    }
  `,
})
export class PanelProfile {
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  protected readonly accountTypes = ACCOUNT_TYPES;

  private readonly settings = apiResource({
    params: () => ({}),
    load: (client) => client.panel.profile(),
  });

  protected draft: Draft = {
    name: "",
    accountType: "particular",
    description: "",
    phone: "",
    whatsapp: false,
    marketing: false,
    facebook: "",
    instagram: "",
    tiktok: "",
    website: "",
  };
  protected readonly avatar = signal<string | null>(null);
  protected readonly email = signal("");
  protected readonly loaded = signal(false);
  protected readonly busy = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal<string | null>(null);

  protected current = "";
  protected next = "";
  protected readonly pwBusy = signal(false);
  protected readonly pwSaved = signal(false);
  protected readonly pwError = signal<string | null>(null);

  constructor() {
    inject(Seo).set({ title: "Mi perfil", noindex: true });
    effect(() => {
      const s = this.settings.data();
      if (!s || this.loaded()) return;
      this.draft = {
        name: s.name,
        accountType: s.accountType,
        description: s.description ?? "",
        phone: s.phone ?? "",
        whatsapp: s.whatsapp,
        marketing: s.marketing,
        facebook: s.socials.facebook ?? "",
        instagram: s.socials.instagram ?? "",
        tiktok: s.socials.tiktok ?? "",
        website: s.socials.website ?? "",
      };
      this.avatar.set(s.avatar);
      this.email.set(s.email);
      this.loaded.set(true);
    });
  }

  protected async onAvatar(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    this.error.set(null);
    try {
      const bytes = await avatarImage(file);
      const { url } = await this.api.run((client) => client.panel.upload({ payload: bytes }));
      this.avatar.set(url);
    } catch (error) {
      this.error.set(errorMessage(error, "No pudimos subir la foto."));
    }
  }

  protected async save(valid: boolean | null): Promise<void> {
    if (!valid) return this.error.set("Escribe tu nombre (mínimo 2 caracteres).");
    const d = this.draft;
    const socials = [d.facebook, d.instagram, d.tiktok, d.website];
    if (socials.some((url) => url.trim() && !url.trim().startsWith("https://"))) {
      return this.error.set("Los enlaces de redes sociales deben empezar con https://");
    }
    const payload: ProfileInput = {
      name: d.name.trim(),
      accountType: d.accountType,
      avatar: this.avatar(),
      description: blank(d.description),
      phone: blank(d.phone),
      whatsapp: d.whatsapp,
      marketing: d.marketing,
      socials: {
        facebook: blank(d.facebook),
        instagram: blank(d.instagram),
        tiktok: blank(d.tiktok),
        website: blank(d.website),
      },
    };
    this.busy.set(true);
    this.saved.set(false);
    this.error.set(null);
    try {
      const updated = await this.api.run((client) => client.panel.updateProfile({ payload }));
      this.draft.whatsapp = updated.whatsapp;
      this.saved.set(true);
      this.auth.reload();
    } catch (error) {
      this.error.set(errorMessage(error, "No pudimos guardar tu perfil. Revisa los datos."));
    } finally {
      this.busy.set(false);
    }
  }

  protected async changePassword(valid: boolean | null): Promise<void> {
    if (!valid) return this.pwError.set("La nueva contraseña debe tener al menos 8 caracteres.");
    this.pwBusy.set(true);
    this.pwSaved.set(false);
    this.pwError.set(null);
    try {
      await this.api.run((client) =>
        client.panel.changePassword({ payload: { current: this.current, next: this.next } }),
      );
      this.current = "";
      this.next = "";
      this.pwSaved.set(true);
    } catch (error) {
      this.pwError.set(errorMessage(error));
    } finally {
      this.pwBusy.set(false);
    }
  }
}
