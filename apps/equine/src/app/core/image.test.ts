import { describe, expect, it } from "vite-plus/test";
import { sized, srcset } from "./image";

const commons =
  "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/Grand_Prix_Rennes.jpg/1280px-Grand_Prix_Rennes.jpg";

describe("card images", () => {
  it("asks Wikimedia Commons for a smaller copy", () => {
    expect(sized(commons, 500)).toBe(
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/Grand_Prix_Rennes.jpg/500px-Grand_Prix_Rennes.jpg",
    );
  });

  it("offers every standard width", () => {
    expect(
      srcset(commons)
        ?.split(", ")
        .map((s) => s.split(" ")[1]),
    ).toEqual(["500w", "960w", "1280w"]);
  });

  it("leaves other images alone", () => {
    expect(sized("/images/demo/products/a-b.svg", 500)).toBe("/images/demo/products/a-b.svg");
    expect(srcset("/images/demo/products/a-b.svg")).toBeNull();
  });
});
