import { describe, expect, it } from "vitest";
import { getTicks, scaleLinear } from "./chartScale";

describe("getTicks", () => {
  it.each([
    [[248, 251], [248, 249, 250, 251]],
    [[1012, 1190], [1000, 1050, 1100, 1150, 1200]],
    [[5, 5], [5, 6]],
    [[0, 0], [0, 1]]
  ])("covers %j with round ticks", (values, expected) => {
    expect(getTicks(values)).toEqual(expected);
  });
});

describe("scaleLinear", () => {
  it("maps between ranges, including inverted ones", () => {
    expect(scaleLinear(5, [0, 10], [100, 0])).toBe(50);
  });

  it("handles an empty source range", () => {
    expect(scaleLinear(3, [3, 3], [10, 20])).toBe(10);
  });
});
