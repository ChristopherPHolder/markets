/**
 * The site's own photographs: the home page's opening picture, the category tiles and
 * the editorial band. Freely licensed images from Wikimedia Commons (the same set as
 * the demo listings, see scripts/demo-photos.json), hotlinked and credited on the page.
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
  hero: {
    small:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Saint-Laurent-d%27Aigouze_-_Camargue_horses_-_04.jpg/500px-Saint-Laurent-d%27Aigouze_-_Camargue_horses_-_04.jpg",
    large:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Saint-Laurent-d%27Aigouze_-_Camargue_horses_-_04.jpg/1920px-Saint-Laurent-d%27Aigouze_-_Camargue_horses_-_04.jpg",
    medium:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Saint-Laurent-d%27Aigouze_-_Camargue_horses_-_04.jpg/1280px-Saint-Laurent-d%27Aigouze_-_Camargue_horses_-_04.jpg",
    author: "Benjamin Smith",
    license: "CC BY-SA 4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Saint-Laurent-d%27Aigouze_-_Camargue_horses_-_04.jpg",
  },
  horses: {
    small:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Lusitano_Hengst_%28132668445%29.jpeg/500px-Lusitano_Hengst_%28132668445%29.jpeg",
    large:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Lusitano_Hengst_%28132668445%29.jpeg/1920px-Lusitano_Hengst_%28132668445%29.jpeg",
    medium:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Lusitano_Hengst_%28132668445%29.jpeg/1280px-Lusitano_Hengst_%28132668445%29.jpeg",
    author: "Petra Taenzer",
    license: "CC BY 3.0",
    source: "https://commons.wikimedia.org/wiki/File:Lusitano_Hengst_(132668445).jpeg",
  },
  tack: {
    small:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Selle_%C3%A0_piquer.JPG/500px-Selle_%C3%A0_piquer.JPG",
    large:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Selle_%C3%A0_piquer.JPG/1920px-Selle_%C3%A0_piquer.JPG",
    medium:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Selle_%C3%A0_piquer.JPG/1280px-Selle_%C3%A0_piquer.JPG",
    author: "Seb35",
    license: "CC BY-SA 3.0",
    source: "https://commons.wikimedia.org/wiki/File:Selle_%C3%A0_piquer.JPG",
  },
  transport: {
    small:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Merfeld%2C_Wildpferdefang_--_2014_--_0451.jpg/500px-Merfeld%2C_Wildpferdefang_--_2014_--_0451.jpg",
    large:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Merfeld%2C_Wildpferdefang_--_2014_--_0451.jpg/1920px-Merfeld%2C_Wildpferdefang_--_2014_--_0451.jpg",
    medium:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Merfeld%2C_Wildpferdefang_--_2014_--_0451.jpg/1280px-Merfeld%2C_Wildpferdefang_--_2014_--_0451.jpg",
    author: "Dietmar Rabich",
    license: "CC BY-SA 4.0",
    source: "https://commons.wikimedia.org/wiki/File:Merfeld,_Wildpferdefang_--_2014_--_0451.jpg",
  },
  property: {
    small:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/Caballos_y_embalse_de_Arrocampo.JPG/500px-Caballos_y_embalse_de_Arrocampo.JPG",
    large:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/Caballos_y_embalse_de_Arrocampo.JPG/1920px-Caballos_y_embalse_de_Arrocampo.JPG",
    medium:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/Caballos_y_embalse_de_Arrocampo.JPG/1280px-Caballos_y_embalse_de_Arrocampo.JPG",
    author: "Lito Encinas",
    license: "CC BY-SA 3.0",
    source: "https://commons.wikimedia.org/wiki/File:Caballos_y_embalse_de_Arrocampo.JPG",
  },
  sellers: {
    small:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/73/Mare_and_foal_in_the_Azores.jpg/500px-Mare_and_foal_in_the_Azores.jpg",
    large:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/73/Mare_and_foal_in_the_Azores.jpg/1920px-Mare_and_foal_in_the_Azores.jpg",
    medium:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/73/Mare_and_foal_in_the_Azores.jpg/1280px-Mare_and_foal_in_the_Azores.jpg",
    author: "Feliciano Guimarães from Guimarães, Portugal",
    license: "CC BY 2.0",
    source: "https://commons.wikimedia.org/wiki/File:Mare_and_foal_in_the_Azores.jpg",
  },
  trust: {
    small:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/21/Img2457_Pre8_%28205636159%29.jpeg/500px-Img2457_Pre8_%28205636159%29.jpeg",
    large:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/21/Img2457_Pre8_%28205636159%29.jpeg/1920px-Img2457_Pre8_%28205636159%29.jpeg",
    medium:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/21/Img2457_Pre8_%28205636159%29.jpeg/1280px-Img2457_Pre8_%28205636159%29.jpeg",
    author: "Susanne Neudecker",
    license: "CC BY 3.0",
    source: "https://commons.wikimedia.org/wiki/File:Img2457_Pre8_(205636159).jpeg",
  },
  village: {
    small:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Selle_%C3%A0_piquer.JPG/500px-Selle_%C3%A0_piquer.JPG",
    large:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Selle_%C3%A0_piquer.JPG/1920px-Selle_%C3%A0_piquer.JPG",
    medium:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Selle_%C3%A0_piquer.JPG/1280px-Selle_%C3%A0_piquer.JPG",
    author: "Seb35",
    license: "CC BY-SA 3.0",
    source: "https://commons.wikimedia.org/wiki/File:Selle_%C3%A0_piquer.JPG",
  },
} as const satisfies Record<string, ShowcasePhoto>;

/** `srcset` for a photo, from its three widths. */
export function srcset(photo: ShowcasePhoto): string {
  return `${photo.small} 500w, ${photo.medium} 1280w, ${photo.large} 1920w`;
}
