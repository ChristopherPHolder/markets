import { DOCUMENT } from "@angular/common";
import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { Seo } from "../core/seo";
import { Breadcrumbs } from "../ui/breadcrumbs";

interface TocEntry {
  readonly id: string;
  readonly label: string;
  readonly children?: ReadonlyArray<TocEntry>;
}

/** Table of contents; ids match the headings below. */
const TOC: ReadonlyArray<TocEntry> = [
  {
    id: "terminos",
    label: "Términos y condiciones",
    children: [
      { id: "cookies", label: "Cookies" },
      { id: "licencia", label: "Licencia" },
      { id: "no-debes", label: "No debes" },
      { id: "garantizas", label: "Garantizas y declaras que" },
      { id: "hipervinculos", label: "Hipervínculos a nuestro contenido" },
      { id: "responsabilidad-contenido", label: "Responsabilidad del contenido" },
      { id: "exencion", label: "Exención de responsabilidad" },
    ],
  },
  {
    id: "aviso-de-privacidad",
    label: "Aviso de Privacidad",
    children: [
      { id: "responsable", label: "Responsabilidad del Tratamiento de Datos Personales" },
      { id: "datos-recopilados", label: "Datos Personales Recopilados" },
      { id: "finalidad", label: "Finalidad del Tratamiento de Datos Personales" },
      { id: "proteccion", label: "Protección de Datos Personales" },
      { id: "consentimiento", label: "Consentimiento del Usuario" },
      { id: "derechos-arco", label: "Derechos ARCO" },
      { id: "cambios", label: "Cambios en el Aviso de Privacidad" },
    ],
  },
];

/** Address given in the original privacy notice for privacy requests. */
const PRIVACY_EMAIL = "mexicomarinooficial@gmail.com";

/**
 * "Términos y Condiciones | Aviso de Privacidad", ported from
 * https://mexicomarino.com/terminos-aviso/ (text unchanged; the original's hard line breaks
 * are joined into paragraphs and its "●" lines rendered as lists).
 */
@Component({
  selector: "app-terms",
  imports: [Breadcrumbs],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-band">
      <div class="container">
        <app-breadcrumbs [items]="[{ label: 'Términos y Condiciones | Aviso de Privacidad' }]" />
        <h1>Términos y Condiciones | Aviso de Privacidad</h1>
      </div>
    </section>

    <section class="section">
      <div class="container layout">
        <nav class="toc card" aria-labelledby="toc-title">
          <h2 id="toc-title">Contenido</h2>
          <ol>
            @for (entry of toc; track entry.id) {
              <li>
                <a [href]="'#' + entry.id" (click)="jump($event, entry.id)">{{ entry.label }}</a>
                @if (entry.children) {
                  <ol>
                    @for (child of entry.children; track child.id) {
                      <li>
                        <a [href]="'#' + child.id" (click)="jump($event, child.id)">{{
                          child.label
                        }}</a>
                      </li>
                    }
                  </ol>
                }
              </li>
            }
          </ol>
        </nav>

        <article class="legal card">
          <p class="updated">Última actualización: 20 de Mayo de 2024</p>

          <h2 id="terminos">Términos y condiciones</h2>
          <p>¡Bienvenido a Mexico Marino!</p>
          <p>
            Estos términos y condiciones describen las reglas y regulaciones para el uso del sitio
            web de Mexico Marino, publicado en el sitio: www.mexicomarino.com
          </p>
          <p>
            Al acceder a este sitio web, asumimos que aceptas estos términos y condiciones. No
            continúes usando Mexico Marino si no estás de acuerdo con todos los términos y
            condiciones establecidos en esta página.
          </p>

          <h3 id="cookies">Cookies:</h3>
          <p>
            El sitio web utiliza cookies para ayudar a personalizar tu experiencia en línea. Al
            acceder a Mexico Marino, aceptaste utilizar las cookies necesarias.
          </p>
          <p>
            Una cookie es un archivo de texto que un servidor de páginas web coloca en tu disco
            duro. Las cookies no se pueden utilizar para ejecutar programas o enviar virus a tu
            computadora. Las cookies se te asignan de forma exclusiva y solo un servidor web en el
            dominio que emitió la cookie puede leerlas.
          </p>
          <p>
            Podemos utilizar cookies para recopilar, almacenar y rastrear información con fines
            estadísticos o de marketing para operar nuestro sitio web. Tienes la capacidad de
            aceptar o rechazar cookies opcionales. Hay algunas cookies obligatorias que son
            necesarias para el funcionamiento de nuestro sitio web. Estas cookies no requieren tu
            consentimiento ya que siempre funcionan. Ten en cuenta que al aceptar las cookies
            requeridas, también aceptas las cookies de terceros, que podrían usarse a través de
            servicios proporcionados por terceros si utilizas dichos servicios en nuestro sitio web,
            por ejemplo, una ventana de visualización de video proporcionada por terceros e
            integrada en nuestro sitio web.
          </p>

          <h3 id="licencia">Licencia:</h3>
          <p>
            A menos que se indique lo contrario, Mexico Marino y/o sus licenciantes poseen los
            derechos de propiedad intelectual de todo el material en Mexico Marino. Todos los
            derechos de propiedad intelectual son reservados. Puedes acceder desde Mexico Marino
            para tu uso personal sujeto a las restricciones establecidas en estos términos y
            condiciones.
          </p>

          <h3 id="no-debes">No debes:</h3>
          <ul>
            <li>Copiar o volver a publicar material de Mexico Marino</li>
            <li>Vender, alquilar o sublicenciar material de Mexico Marino</li>
            <li>Reproducir, duplicar o copiar material de Mexico Marino</li>
            <li>Redistribuir contenido de Mexico Marino</li>
          </ul>
          <p>Este acuerdo comenzará el fecha presente.</p>
          <p>
            Partes de este sitio web ofrecen a los usuarios la oportunidad de publicar e
            intercambiar opiniones e información en determinadas áreas. Mexico Marino no filtra,
            edita, publica ni revisa los comentarios antes de su presencia en el sitio web. Los
            comentarios no reflejan los puntos de vista ni las opiniones de Mexico Marino, sus
            agentes y/o afiliados. Los comentarios reflejan los puntos de vista y opiniones de la
            persona que publica. En la medida en que lo permitan las leyes aplicables, Mexico Marino
            no será responsable de los comentarios ni de ninguna responsabilidad, daños o gastos
            causados o sufridos como resultado de cualquier uso o publicación o apariencia de
            comentarios en este sitio web.
          </p>
          <p>
            Mexico Marino se reserva el derecho de monitorear todos los comentarios y eliminar los
            que puedan considerarse inapropiados, ofensivos o que incumplan estos Términos y
            Condiciones.
          </p>

          <h3 id="garantizas">Garantizas y declaras que:</h3>
          <ul>
            <li>
              Tienes derecho a publicar comentarios en nuestro sitio web y tienes todas las
              licencias y consentimientos necesarios para hacerlo;
            </li>
            <li>
              Los comentarios no invaden ningún derecho de propiedad intelectual, incluidos, entre
              otros, los derechos de autor, patentes o marcas comerciales de terceros;
            </li>
            <li>
              Los comentarios no contienen ningún material difamatorio, calumnioso, ofensivo,
              indecente o ilegal de otro modo, que sea una invasión de la privacidad.
            </li>
            <li>
              Los comentarios no se utilizarán para solicitar o promover negocios o actividades
              comerciales personalizadas o presentes o actividades ilegales.
            </li>
          </ul>
          <p>
            Por la presente, otorgas a Mexico Marino una licencia no exclusiva para usar,
            reproducir, editar y autorizar a otros a usar, reproducir y editar cualquiera de tus
            comentarios en todas y cada una de las formas, formatos, o medios.
          </p>

          <h3 id="hipervinculos">Hipervínculos a nuestro contenido:</h3>
          <p>
            Las siguientes organizaciones pueden vincularse a nuestro sitio web sin aprobación
            previa por escrito:
          </p>
          <ul>
            <li>Agencias gubernamentales;</li>
            <li>Motores de búsqueda;</li>
            <li>Organizaciones de noticias;</li>
            <li>
              Los distribuidores de directorios en línea pueden vincularse a nuestro sitio web de la
              misma manera que hacen hipervínculos a los sitios web de otras empresas que figuran en
              la lista; y
            </li>
            <li>
              Empresas acreditadas en todo el sistema, excepto que soliciten organizaciones sin
              fines de lucro, centros comerciales de caridad y grupos de recaudación de fondos de
              caridad que no pueden hacer hipervínculos a nuestro sitio web.
            </li>
          </ul>
          <p>
            Estas organizaciones pueden enlazar a nuestra página de inicio, a publicaciones o a otra
            información del sitio siempre que el enlace: (a) no sea engañoso de ninguna manera; (b)
            no implique falsamente patrocinio, respaldo o aprobación de la parte vinculante y sus
            productos y/o servicios; y (c) encaja en el contexto del sitio de la parte vinculante.
          </p>
          <p>
            Podemos considerar y aprobar otras solicitudes de enlaces de los siguientes tipos de
            organizaciones:
          </p>
          <ul>
            <li>fuentes de información de consumidores y/o empresas comúnmente conocidas;</li>
            <li>sitios de la comunidad .com;</li>
            <li>asociaciones u otros grupos que representan organizaciones benéficas;</li>
            <li>distribuidores de directorios en línea;</li>
            <li>portales de Internet;</li>
            <li>firmas de contabilidad, derecho y consultoría; y</li>
            <li>instituciones educativas y asociaciones comerciales.</li>
          </ul>
          <p>
            Aprobaremos las solicitudes de enlace de estas organizaciones si: (a) el enlace no nos
            haría vernos desfavorablemente a nosotros mismos ni a nuestras empresas acreditadas; (b)
            la organización no tiene registros negativos con nosotros; (c) el beneficio para
            nosotros de la visibilidad del hipervínculo compensa la ausencia de Mexico Marino; y (d)
            el enlace está en el contexto de información general de recursos.
          </p>
          <p>
            Estas organizaciones pueden enlazar a nuestra página de inicio siempre que el enlace:
            (a) no sea engañoso de ninguna manera; (b) no implique falsamente patrocinio, respaldo o
            aprobación de la parte vinculante y sus productos o servicios; y (c) encaja en el
            contexto del sitio de la parte vinculante.
          </p>
          <p>
            Si eres una de las organizaciones enumeradas en el párrafo 2 y estás interesada en
            vincularte a nuestro sitio web, debes informarnos enviando un correo electrónico a
            Mexico Marino. Incluye tu nombre, el nombre de tu organización, la información de
            contacto, así como la URL de tu sitio, una lista de las URL desde las que tienes la
            intención de vincular a nuestro sitio web y una lista de las URL de nuestro sitio a las
            que te gustaría acceder. Espera 2-3 semanas para recibir una respuesta.
          </p>
          <p>
            Las organizaciones aprobadas pueden hacer hipervínculos a nuestro sitio web de la
            siguiente manera:
          </p>
          <ul>
            <li>Mediante el uso de nuestro nombre corporativo; o</li>
            <li>
              Mediante el uso del localizador uniforme de recursos al que se está vinculando; o
            </li>
            <li>
              Usar cualquier otra descripción de nuestro sitio web al que está vinculado que tenga
              sentido dentro del contexto y formato del contenido en el sitio de la parte
              vinculante.
            </li>
          </ul>
          <p>
            No se permitirá el uso del logotipo de Mexico Marino u otro material gráfico para
            vincular sin un acuerdo de licencia de marca comercial.
          </p>

          <h3 id="responsabilidad-contenido">Responsabilidad del contenido:</h3>
          <p>
            No seremos responsables de ningún contenido que aparezca en tu sitio web. Aceptas
            protegernos y defendernos contra todas las reclamaciones que se presenten en tu sitio
            web. Ningún enlace(s) debe aparecer en ningún sitio web que pueda interpretarse como
            difamatorio, obsceno o criminal, o que infrinja, de otra manera viole o defienda la
            infracción u otra violación de los derechos de terceros.
          </p>
          <h4>Reserva de derechos:</h4>
          <p>
            Nos reservamos el derecho de solicitar que elimines todos los enlaces o cualquier enlace
            en particular a nuestro sitio web. Apruebas eliminar de inmediato todos los enlaces a
            nuestro sitio web cuando se solicite. También nos reservamos el derecho de modificar
            estos términos y condiciones y su política de enlaces en cualquier momento. Al vincular
            continuamente a nuestro sitio web, aceptas estar vinculado y seguir estos términos y
            condiciones de vinculación.
          </p>
          <h4>Eliminación de enlaces de nuestro sitio web:</h4>
          <p>
            Si encuentras algún enlace en nuestro sitio que sea ofensivo por cualquier motivo,
            puedes contactarnos e informarnos en cualquier momento. Consideraremos las solicitudes
            para eliminar enlaces, pero no estamos obligados a hacerlo ni a responder directamente.
          </p>
          <p>
            No nos aseguramos de que la información de este sitio web sea correcta. No garantizamos
            su integridad o precisión, ni prometemos asegurarnos de que el sitio web permanezca
            disponible o que el material en el sitio se mantenga actualizado.
          </p>

          <h3 id="exencion">Exención de responsabilidad:</h3>
          <p>
            En la medida máxima permitida por la ley aplicable, excluimos todas las
            representaciones, garantías y condiciones relacionadas con nuestro sitio web y el uso de
            este. Nada en este descargo de responsabilidad:
          </p>
          <ul>
            <li>
              limitará o excluirá nuestra responsabilidad o la tuya por muerte o lesiones
              personales;
            </li>
            <li>
              limitará o excluirá nuestra responsabilidad o la tuya por fraude o tergiversación
              fraudulenta;
            </li>
            <li>
              limitará cualquiera de nuestras responsabilidades o las tuyas de cualquier manera que
              no esté permitida por la ley aplicable; o
            </li>
            <li>
              excluirá cualquiera de nuestras responsabilidades o las tuyas que no puedan estar
              excluidas según la ley aplicable.
            </li>
          </ul>
          <p>
            Las limitaciones y prohibiciones de responsabilidad establecidas en esta sección y en
            otras partes de este descargo de responsabilidad: (a) están sujetas al párrafo anterior;
            y (b) regirá todas las responsabilidades que surjan en virtud de la exención de
            responsabilidad, incluidas las responsabilidades que surjan en el contrato, en agravio y
            por incumplimiento de la obligación legal.
          </p>
          <p>
            Siempre que el sitio web y la información y los servicios en el sitio se proporcionen de
            forma gratuita, no seremos responsables de ninguna pérdida o daño de cualquier
            naturaleza.
          </p>

          <h2 id="aviso-de-privacidad">Aviso de Privacidad</h2>
          <p>
            En Mexicomarino.com, respetamos y protegemos la privacidad de nuestros usuarios. Este
            aviso de privacidad tiene como objetivo informarle sobre cómo recopilamos, utilizamos y
            protegemos la información personal que nos proporciona a través de nuestro sitio web,
            donde se publican clasificados de embarcaciones.
          </p>

          <h3 id="responsable">Responsabilidad del Tratamiento de Datos Personales</h3>
          <p>
            Mexicomarino.com, es responsable del tratamiento de sus datos personales conforme a lo
            establecido en la Ley Federal de Protección de Datos Personales en Posesión de los
            Particulares.
          </p>

          <h3 id="datos-recopilados">Datos Personales Recopilados</h3>
          <p>
            Los datos personales que recopilamos a través de nuestros formularios de registro
            incluyen:
          </p>
          <ul>
            <li>Nombre completo</li>
            <li>Correo Electrónico</li>
            <li>Teléfono Móvil</li>
          </ul>

          <h3 id="finalidad">Finalidad del Tratamiento de Datos Personales</h3>
          <p>
            La información que usted nos proporciona será utilizada únicamente para los siguientes
            fines:
          </p>
          <ul>
            <li>Publicación de anuncios clasificados de embarcaciones.</li>
            <li>Contacto con usuarios interesados en los anuncios publicados.</li>
            <li>Gestión y administración de su cuenta en mexicomarino.com.</li>
            <li>Responder a sus consultas y proporcionar soporte técnico.</li>
          </ul>

          <h3 id="proteccion">Protección de Datos Personales</h3>
          <p>
            En Mexicomarino.com, implementamos las medidas de seguridad necesarias para proteger sus
            datos personales contra acceso no autorizado, uso indebido, alteración y destrucción.
            Utilizamos tecnologías y procedimientos adecuados para garantizar la confidencialidad de
            sus datos.
          </p>

          <h3 id="consentimiento">Consentimiento del Usuario</h3>
          <p>
            Al proporcionar sus datos personales a través de nuestros formularios de registro, usted
            consiente y acepta que Mexicomarino.com utilice dicha información conforme a los fines
            descritos en este aviso de privacidad. Nos comprometemos a no utilizar sus datos para
            ningún otro propósito sin su previo consentimiento.
          </p>

          <h3 id="derechos-arco">Derechos ARCO</h3>
          <p>
            Usted tiene el derecho de acceder, rectificar, cancelar u oponerse al tratamiento de sus
            datos personales (Derechos ARCO). Para ejercer estos derechos, puede ponerse en contacto
            con nuestro Departamento de Protección de Datos Personales a través del correo
            electrónico <a [href]="'mailto:' + privacyEmail">{{ privacyEmail }}</a> o en nuestra
            dirección física indicada anteriormente.
          </p>

          <h3 id="cambios">Cambios en el Aviso de Privacidad</h3>
          <p>
            Mexicomarino.com se reserva el derecho de modificar este aviso de privacidad en
            cualquier momento. Cualquier cambio será publicado en nuestro sitio web con la fecha de
            la última actualización.
          </p>
          <p><strong>Última actualización: 20 de Mayo de 2024</strong></p>
          <p>
            Para cualquier duda o aclaración respecto a este aviso de privacidad, por favor
            comuníquese con nosotros a través del correo electrónico:
            <a [href]="'mailto:' + privacyEmail">{{ privacyEmail }}</a>
          </p>
        </article>
      </div>
    </section>
  `,
  styles: `
    .page-band h1 {
      margin-top: 10px;
    }
    .layout {
      display: grid;
      grid-template-columns: 300px minmax(0, 1fr);
      gap: 24px;
      align-items: start;
    }
    .toc {
      position: sticky;
      top: 96px;
      max-height: calc(100vh - 120px);
      overflow: auto;
      padding: 20px 22px;
    }
    .toc h2 {
      margin-bottom: 12px;
      color: var(--navy);
      font-size: 0.95rem;
      font-weight: 700;
    }
    .toc ol {
      margin: 0;
      padding-left: 1.1em;
      font-size: 0.88rem;
    }
    .toc > ol > li {
      margin-bottom: 10px;
      font-weight: 500;
      color: var(--navy);
    }
    .toc ol ol {
      margin-top: 6px;
      font-weight: 400;
    }
    .toc li li {
      margin-bottom: 4px;
    }
    .toc a {
      color: var(--navy);
    }
    .toc a:hover {
      color: var(--blue);
      text-decoration: underline;
    }
    .legal {
      padding: 36px 44px 44px;
      line-height: 1.75;
    }
    .updated {
      display: inline-block;
      margin: 0 0 20px;
      padding: 4px 12px;
      border-radius: 4px;
      background: var(--ice);
      color: var(--navy);
      font-size: 0.85rem;
    }
    .legal h2,
    .legal h3,
    .legal h4 {
      color: var(--navy);
      scroll-margin-top: 100px;
    }
    .legal h2 {
      margin: 8px 0 18px;
      padding-bottom: 10px;
      border-bottom: 2px solid var(--yellow);
      font-size: clamp(1.4rem, 3vw, 1.8rem);
    }
    .legal h2 + p {
      margin-top: 0;
    }
    .legal h3 {
      margin: 32px 0 10px;
      font-size: 1.15rem;
    }
    .legal h4 {
      margin: 22px 0 8px;
      font-size: 1rem;
    }
    .legal p {
      margin: 0 0 14px;
    }
    .legal ul {
      margin: 0 0 14px;
      padding-left: 1.3em;
    }
    .legal li {
      margin-bottom: 6px;
    }
    .legal li::marker {
      color: var(--blue);
    }
    .legal a {
      color: var(--blue);
      text-decoration: underline;
      overflow-wrap: anywhere;
    }
    #aviso-de-privacidad {
      margin-top: 48px;
    }
    @media (max-width: 900px) {
      .layout {
        grid-template-columns: 1fr;
      }
      .toc {
        position: static;
        max-height: none;
      }
      .legal {
        padding: 24px 18px 28px;
      }
    }
  `,
})
export class Terms {
  protected readonly toc = TOC;
  protected readonly privacyEmail = PRIVACY_EMAIL;
  private readonly document = inject(DOCUMENT);

  constructor() {
    inject(Seo).set({
      title: "Términos y Condiciones | Aviso de Privacidad",
      description:
        "Términos y condiciones de uso y aviso de privacidad de Mexico Marino (mexicomarino.com), el sitio de clasificados de embarcaciones en México.",
      path: "/terminos-aviso",
    });
  }

  /**
   * Scroll to a section natively, so `scroll-margin-top` keeps the heading clear of the sticky
   * header (the router's anchor scrolling ignores it), and keep the URL shareable.
   */
  protected jump(event: MouseEvent, id: string): void {
    const target = this.document.getElementById(id);
    if (!target || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    const history = this.document.defaultView?.history;
    history?.replaceState(history.state, "", `#${id}`);
  }
}
