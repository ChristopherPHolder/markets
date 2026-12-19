/**
 * The site's own photographs: the home page's opening picture and bands, and the village's.
 * Freely licensed images from Wikimedia Commons (the same library as the demo data, see
 * scripts/demo/photos.json), hotlinked and credited on the page.
 */
export interface ShowcasePhoto {
  /** About 500 px wide. */
  readonly small: string;
  /** 1280 px wide. */
  readonly medium: string;
  /** 1920 px wide. */
  readonly large: string;
  readonly author: string;
  readonly license: string;
  readonly source: string;
}

export const SHOWCASE = {
  /** The opening photograph: a bay over an oxer at a show. */
  hero: {
    small:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/Gro%C3%9Fer_Preis_der_Stadt_Bietigheim-Bissingen_Springpr%C3%BCfung_Kl._S%2A%2A_%28Hindernis_11%29%2C_P1010356%2C_2024-09-01%2C_yj.jpg/500px-Gro%C3%9Fer_Preis_der_Stadt_Bietigheim-Bissingen_Springpr%C3%BCfung_Kl._S%2A%2A_%28Hindernis_11%29%2C_P1010356%2C_2024-09-01%2C_yj.jpg",
    medium:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/Gro%C3%9Fer_Preis_der_Stadt_Bietigheim-Bissingen_Springpr%C3%BCfung_Kl._S%2A%2A_%28Hindernis_11%29%2C_P1010356%2C_2024-09-01%2C_yj.jpg/1280px-Gro%C3%9Fer_Preis_der_Stadt_Bietigheim-Bissingen_Springpr%C3%BCfung_Kl._S%2A%2A_%28Hindernis_11%29%2C_P1010356%2C_2024-09-01%2C_yj.jpg",
    large:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/Gro%C3%9Fer_Preis_der_Stadt_Bietigheim-Bissingen_Springpr%C3%BCfung_Kl._S%2A%2A_%28Hindernis_11%29%2C_P1010356%2C_2024-09-01%2C_yj.jpg/1920px-Gro%C3%9Fer_Preis_der_Stadt_Bietigheim-Bissingen_Springpr%C3%BCfung_Kl._S%2A%2A_%28Hindernis_11%29%2C_P1010356%2C_2024-09-01%2C_yj.jpg",
    author: "Fyrtaarn",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Gro%C3%9Fer_Preis_der_Stadt_Bietigheim-Bissingen_Springpr%C3%BCfung_Kl._S**_(Hindernis_11),_P1010356,_2024-09-01,_yj.jpg",
  },
  /** The transport band: a horse lorry and drawbar trailer at a showground. */
  transport: {
    small:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/5/51/Horse_transporter_at_Hartpury_-_geograph.org.uk_-_7346227.jpg/500px-Horse_transporter_at_Hartpury_-_geograph.org.uk_-_7346227.jpg",
    medium:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/5/51/Horse_transporter_at_Hartpury_-_geograph.org.uk_-_7346227.jpg/1280px-Horse_transporter_at_Hartpury_-_geograph.org.uk_-_7346227.jpg",
    large:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/5/51/Horse_transporter_at_Hartpury_-_geograph.org.uk_-_7346227.jpg/1920px-Horse_transporter_at_Hartpury_-_geograph.org.uk_-_7346227.jpg",
    author: "Jonathan Hutchins",
    license: "CC BY-SA 2.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Horse_transporter_at_Hartpury_-_geograph.org.uk_-_7346227.jpg",
  },
  /** The trust band: a quiet portrait. */
  trust: {
    small:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Alt-Oldenburgerpferd.JPG/500px-Alt-Oldenburgerpferd.JPG",
    medium:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Alt-Oldenburgerpferd.JPG/1280px-Alt-Oldenburgerpferd.JPG",
    large:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Alt-Oldenburgerpferd.JPG/1920px-Alt-Oldenburgerpferd.JPG",
    author: "Ganida",
    license: "CC BY-SA 3.0",
    source: "https://commons.wikimedia.org/wiki/File:Alt-Oldenburgerpferd.JPG",
  },
  /** The village's opening photograph: a show arena with its flags and stands. */
  village: {
    small:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Maimarkt_Mannheim_-_Springreiten.JPG/500px-Maimarkt_Mannheim_-_Springreiten.JPG",
    medium:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Maimarkt_Mannheim_-_Springreiten.JPG/1280px-Maimarkt_Mannheim_-_Springreiten.JPG",
    large:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Maimarkt_Mannheim_-_Springreiten.JPG/1920px-Maimarkt_Mannheim_-_Springreiten.JPG",
    author: "Radosław Drożdżewski (Zwiadowca21)",
    license: "CC BY-SA 3.0",
    source: "https://commons.wikimedia.org/wiki/File:Maimarkt_Mannheim_-_Springreiten.JPG",
  },
} as const satisfies Record<string, ShowcasePhoto>;

/** `srcset` for a photo, from its three widths. */
export function srcset(photo: ShowcasePhoto): string {
  return `${photo.small} 500w, ${photo.medium} 1280w, ${photo.large} 1920w`;
}
