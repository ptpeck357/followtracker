const TARGET_TICKS = 4;

/** Whole-number axis ticks at round intervals that cover every value. */
export function getTicks(values: number[]): number[] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const roughStep = Math.max((max - min) / TARGET_TICKS, 1);
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const step = [1, 2, 5, 10].map((multiple) => multiple * magnitude).find((candidate) => candidate >= roughStep) ?? roughStep;

  const first = Math.max(0, Math.floor(min / step) * step);
  // A flat series still needs two ticks to give the axis some height.
  const last = Math.max(Math.ceil(max / step) * step, first + step);
  const count = Math.round((last - first) / step) + 1;
  return Array.from({ length: count }, (_, index) => first + index * step);
}

export function scaleLinear(value: number, [fromStart, fromEnd]: [number, number], [toStart, toEnd]: [number, number]): number {
  if (fromStart === fromEnd) return toStart;
  return toStart + ((value - fromStart) / (fromEnd - fromStart)) * (toEnd - toStart);
}
