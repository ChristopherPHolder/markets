import { ChangeDetectionStrategy, Component, inject, input, model, signal } from "@angular/core";
import { MAX_PHOTOS } from "../../../shared/account";
import { Api } from "../core/api";
import { SizedPipe } from "../core/image";
import { resizePhoto } from "../core/photos";
import { I18n } from "../i18n/i18n";
import { Icon } from "./icon";

/**
 * Pick photos for a listing, horse, product or store: they are resized in the browser,
 * uploaded one by one, and kept as URLs. The first photo is the cover.
 */
@Component({
  selector: "app-photo-picker",
  imports: [Icon, SizedPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="photos" [class.single]="max() === 1">
      @for (url of photos(); track url; let i = $index) {
        <li class="photo">
          <img [src]="url | sized: 500" alt="" loading="lazy" />
          @if (i === 0 && max() > 1) {
            <span class="badge cover">{{ m.stable.cover }}</span>
          }
          <div class="tools">
            @if (i > 0) {
              <button type="button" (click)="first(i)" [attr.aria-label]="m.photos.makeFirst">
                <app-icon name="star" [size]="15" />
              </button>
            }
            <button type="button" (click)="remove(i)" [attr.aria-label]="m.photos.remove">
              <app-icon name="x" [size]="15" />
            </button>
          </div>
        </li>
      }
      @for (n of pending(); track $index) {
        <li class="photo skeleton" [attr.aria-label]="m.photos.uploading"></li>
      }
      @if (photos().length + pending().length < max()) {
        <li>
          <label class="add">
            <app-icon name="upload" [size]="20" />
            <span>{{ max() === 1 ? m.photos.addOne : m.photos.add }}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic"
              [multiple]="max() > 1"
              (change)="add($event)"
            />
          </label>
        </li>
      }
    </ul>
    @if (max() > 1) {
      <p class="hint">{{ m.photos.limit(max()) }}</p>
    }
    @if (failed()) {
      <p class="error-text" role="alert">{{ m.photos.failed }}</p>
    }
  `,
  styles: `
    .photos {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 132px), 1fr));
      gap: 10px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .photos.single {
      grid-template-columns: minmax(0, 260px);
    }
    .photo,
    .add {
      position: relative;
      aspect-ratio: 4 / 3;
      border-radius: var(--radius-sm);
      overflow: hidden;
    }
    .photo img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .cover {
      position: absolute;
      inset-block-start: 6px;
      inset-inline-start: 6px;
    }
    .tools {
      position: absolute;
      inset-block-end: 6px;
      inset-inline-end: 6px;
      display: flex;
      gap: 4px;
    }
    .tools button {
      display: grid;
      place-items: center;
      width: 30px;
      height: 30px;
      border: 0;
      border-radius: 50%;
      background: rgb(255 253 248 / 92%);
      color: var(--ink);
      cursor: pointer;
    }
    .tools button:hover {
      background: #fff;
    }
    .add {
      display: grid;
      place-content: center;
      justify-items: center;
      gap: 6px;
      height: 100%;
      padding: 8px;
      border: 1.5px dashed var(--line-strong);
      background: var(--card);
      color: var(--ink-2);
      font-size: var(--text-sm);
      font-weight: 600;
      text-align: center;
      cursor: pointer;
      transition: border-color 0.2s;
    }
    .add:hover,
    .add:focus-within {
      border-color: var(--ink);
    }
    .add input {
      position: absolute;
      width: 1px;
      height: 1px;
      opacity: 0;
    }
    .hint {
      margin: 8px 0 0;
    }
  `,
})
export class PhotoPicker {
  private readonly api = inject(Api);
  protected readonly m = inject(I18n).m.account;

  /** The photos' URLs, the cover first. */
  readonly photos = model.required<ReadonlyArray<string>>();
  readonly max = input(MAX_PHOTOS);

  protected readonly pending = signal<ReadonlyArray<number>>([]);
  protected readonly failed = signal(false);

  protected async add(event: Event): Promise<void> {
    const field = event.target as HTMLInputElement;
    const room = this.max() - this.photos().length - this.pending().length;
    const files = Array.from(field.files ?? []).slice(0, Math.max(0, room));
    field.value = "";
    this.failed.set(false);
    this.pending.update((p) => [...p, ...files.map(() => 0)]);
    for (const file of files) {
      try {
        const bytes = await resizePhoto(file);
        const { url } = await this.api.run((client) => client.account.upload({ payload: bytes }));
        this.photos.update((photos) =>
          this.max() === 1 ? [url] : [...photos, url].slice(0, this.max()),
        );
      } catch {
        this.failed.set(true);
      } finally {
        this.pending.update((p) => p.slice(1));
      }
    }
  }

  protected remove(index: number): void {
    this.photos.update((photos) => photos.filter((_, i) => i !== index));
  }

  protected first(index: number): void {
    this.photos.update((photos) => [photos[index]!, ...photos.filter((_, i) => i !== index)]);
  }
}
