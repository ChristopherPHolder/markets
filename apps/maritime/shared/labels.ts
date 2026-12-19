import type { ListingType } from "./domain";

/** Human (Spanish) labels for category slugs. Unknown slugs fall back to the slug. */
export const CATEGORY_LABELS: Readonly<Record<string, string>> = {
  lancha: "Lancha",
  yate: "Yate",
  velero: "Velero",
  "moto-acuatica": "Moto Acuática",
  menores: "Menores",
  motor: "Motor",
  "articulo-marino": "Artículo Marino",
  pangas: "Panga",
  catamaran: "Catamarán",
};

export const LISTING_TYPE_LABELS: Readonly<Record<ListingType, string>> = {
  "embarcaciones-venta": "Embarcaciones en venta",
  motores: "Motores",
  "articulos-marinos": "Artículos Marinos",
};

export const categoryLabel = (slug: string): string => CATEGORY_LABELS[slug] ?? slug;

export const ACCOUNT_TYPE_LABELS: Readonly<Record<string, string>> = {
  particular: "Particular",
  empresarial: "Empresarial",
  broker: "Broker",
  distribuidor: "Distribuidor",
};

/** Labels for the free-form `extra` attributes of a listing, in display order. */
export const EXTRA_LABELS: Readonly<Record<string, string>> = {
  nombreEmbarcacion: "Nombre de la embarcación",
  propulsion: "Propulsión",
  numeroMotores: "Número de motores",
  velocidadMaxima: "Velocidad máxima",
  velocidadCrucero: "Velocidad crucero",
  tanqueCombustible: "Tanque de combustible",
  tanqueAgua: "Tanque de agua",
  camarotes: "Camarotes",
  categoriaMotor: "Categoría de motor",
  marca: "Marca",
  tipo: "Tipo",
  potencia: "Potencia",
  horasMotor: "Horas de motor",
  nombreArticulo: "Artículo",
  categoriaArticulo: "Categoría de artículo",
};

/** Categories offered for each listing type in the panel form. */
export const CATEGORIES_BY_TYPE: Readonly<Record<ListingType, ReadonlyArray<string>>> = {
  "embarcaciones-venta": [
    "lancha",
    "yate",
    "velero",
    "moto-acuatica",
    "catamaran",
    "pangas",
    "menores",
  ],
  motores: ["motor"],
  "articulos-marinos": ["articulo-marino"],
};

/** Mexican states, spelled like the imported listings so the location filter keeps working. */
export const MEXICAN_STATES: ReadonlyArray<string> = [
  "Todo Mexico",
  "Aguascalientes",
  "Baja California",
  "Baja California Sur",
  "Campeche",
  "CDMX",
  "Chiapas",
  "Chihuahua",
  "Coahuila",
  "Colima",
  "Durango",
  "Edo. Mexico",
  "Guanajuato",
  "Guerrero",
  "Hidalgo",
  "Jalisco",
  "Michoacan",
  "Morelos",
  "Nayarit",
  "Nuevo Leon",
  "Oaxaca",
  "Puebla",
  "Queretaro",
  "Quintana Roo",
  "San Luis Potosi",
  "Sinaloa",
  "Sonora",
  "Tabasco",
  "Tamaulipas",
  "Tlaxcala",
  "Veracruz",
  "Yucatan",
  "Zacatecas",
];

export const FUELS: ReadonlyArray<string> = ["Gasolina", "Diesel", "Eléctrico", "Híbrido", "Otro"];

/** Equipment checkboxes in the panel form: the most common values in existing listings. */
export const COMMON_EQUIPMENT: ReadonlyArray<string> = [
  "Ancla y sistema de anclaje",
  "Toldo o cubierta",
  "Bodega o espacio de almacenamiento",
  "GPS",
  "Equipo de seguridad (salvavidas, extintores)",
  "Sistema de Navegacion",
  "Baño o instalaciones sanitarias",
  "Bluetooth Audio",
  "Sonda o equipo de sonar",
  "Hielera",
  "Luces de navegación",
  "Porta cañas",
  "Equipo de primeros auxilios",
  "Sistema de Radio",
  "Equipamiento de pesca",
  "Cocina",
  "Planta electrica",
  "Cama de sol",
  "Flaps",
  "Aire acondicionado",
  "Minibar",
  "Asador",
  "Wifi",
];
