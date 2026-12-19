import { describe, expect, it } from "vite-plus/test";
import { savedQuery } from "./search-name";
import { parseSearch } from "./search-query";

describe("savedQuery", () => {
  it("keeps the filters, sorted, without paging or sorting", () => {
    const query = parseSearch(
      "horses",
      new URLSearchParams(
        "sort=price-asc&page=3&levelMin=135&breed=holsteiner&priceMax=50000&currency=EUR",
      ),
    );
    expect(savedQuery(query)).toBe("breed=holsteiner&currency=EUR&levelMin=135&priceMax=50000");
  });

  it("is empty without filters", () => {
    expect(savedQuery(parseSearch("transport", new URLSearchParams("page=2")))).toBe("");
  });
});
