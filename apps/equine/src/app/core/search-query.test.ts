import { describe, expect, it } from "vite-plus/test";
import { hasFilters, parseSearch, PER_PAGE } from "./search-query";

const params = (query: string) => new URLSearchParams(query);

describe("parseSearch", () => {
  it("reads filters from the URL", () => {
    expect(
      parseSearch(
        "horses",
        params("breed=friesian&discipline=dressage&ageMax=10&heightMin=160&sort=price-asc&page=2"),
      ),
    ).toEqual({
      category: "horses",
      breed: "friesian",
      discipline: "dressage",
      ageMax: 10,
      heightMin: 160,
      sort: "price-asc",
      page: 2,
      perPage: PER_PAGE,
    });
  });

  it("drops values that aren't valid instead of failing the search", () => {
    expect(
      parseSearch("horses", params("breed=unicorn&sex=x&country=ZZ&priceMin=-5&page=0&video=1")),
    ).toEqual({ category: "horses", perPage: PER_PAGE });
  });

  it("knows when filters are set", () => {
    expect(hasFilters(parseSearch("tack", params("sort=newest&page=3")))).toBe(false);
    expect(hasFilters(parseSearch("tack", params("country=FR")))).toBe(true);
  });
});
