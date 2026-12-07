import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterLink } from "@angular/router";

@Component({
  selector: "app-contact-banner",
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="banner">
      <div class="container">
        <span class="eyebrow tag">Contactanos</span>
        <h2>Contactanos! <em>Con gusto</em> respondemos cualquier duda</h2>
        <p>Todo lo que necesitas saber para<br />tu nueva embarcacion!</p>
        <a routerLink="/contacto" class="btn btn-primary">Escríbenos</a>
      </div>
    </section>
  `,
  styles: `
    .banner {
      padding-block: 72px;
      background:
        linear-gradient(rgb(18 37 98 / 72%), rgb(18 37 98 / 72%)),
        url("/images/contacto-velero.webp") center / cover;
      color: #fff;
      text-align: center;
    }
    .tag {
      background: var(--blue);
      color: #fff;
    }
    h2 {
      max-width: 940px;
      margin: 18px auto 20px;
      color: #fff;
      font-size: clamp(2rem, 5vw, 3.6rem);
      font-weight: 700;
      letter-spacing: -0.04em;
    }
    em {
      font-style: normal;
      color: var(--yellow);
    }
    p {
      margin: 0 0 28px;
    }
  `,
})
export class ContactBanner {}
