/** Brand, contact details and navigation for Mexico Marino. */
export const SITE = {
  name: "Mexico Marino",
  tagline: "Lanchas en venta",
  description:
    "Compra y vende lanchas, yates, veleros, motos acuáticas, motores y artículos marinos en México. ¡Anuncia tu embarcación sin costo!",
  phone: "+52 992973864",
  phoneHref: "tel:+52992973864",
  email: "contacto.mexicomarino@gmail.com",
  facebook: "https://www.facebook.com/mexicomarinomx",
  instagram: "https://www.instagram.com/mexicomarino",
} as const;

export interface NavLink {
  readonly label: string;
  readonly path: string;
  readonly query?: Readonly<Record<string, string>>;
}

/** "Buscar" dropdown in the header. */
export const SEARCH_LINKS: ReadonlyArray<NavLink> = [
  { label: "Embarcaciones en venta", path: "/clasificados/embarcaciones-venta" },
  { label: "Lanchas", path: "/clasificados", query: { categoria: "lancha" } },
  { label: "Yates", path: "/clasificados", query: { categoria: "yate" } },
  { label: "Motos Acuaticas", path: "/clasificados", query: { categoria: "moto-acuatica" } },
  { label: "Veleros", path: "/clasificados", query: { categoria: "velero" } },
  { label: "Motores", path: "/clasificados/motores" },
];

export const MAIN_LINKS: ReadonlyArray<NavLink> = [
  { label: "Brokers y Distribuidores", path: "/brokers" },
  { label: "Articulos Marinos", path: "/clasificados/articulos-marinos" },
  { label: "Blog", path: "/blog" },
];

/** "En venta:" quick links under the home search. */
export const QUICK_CATEGORIES: ReadonlyArray<NavLink> = [
  { label: "Lancha", path: "/clasificados", query: { categoria: "lancha" } },
  { label: "Yate", path: "/clasificados", query: { categoria: "yate" } },
  { label: "Velero", path: "/clasificados", query: { categoria: "velero" } },
  { label: "Moto Acuatica", path: "/clasificados", query: { categoria: "moto-acuatica" } },
  { label: "Menores", path: "/clasificados", query: { categoria: "menores" } },
];

export const FOOTER_PAGES: ReadonlyArray<NavLink> = [
  { label: "Términos y Condiciones | Aviso de Privacidad", path: "/terminos-aviso" },
  { label: "Panel", path: "/panel" },
  { label: "Login y Registro", path: "/login-and-register" },
  { label: "Anúnciate en nuestro banner", path: "/contacto-banner" },
];

export const FOOTER_CATEGORIES: ReadonlyArray<NavLink> = [
  { label: "Lancha", path: "/clasificados", query: { categoria: "lancha" } },
  { label: "Velero", path: "/clasificados", query: { categoria: "velero" } },
  { label: "Moto Acuatica", path: "/clasificados", query: { categoria: "moto-acuatica" } },
  { label: "Yate", path: "/clasificados", query: { categoria: "yate" } },
];
