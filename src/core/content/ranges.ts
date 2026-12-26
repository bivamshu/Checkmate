/** Something that is only there for part of the story, counted in finished episodes. Both ends are included. */
export interface Span {
  from?: number
  to?: number
}

export const during = (s: Span, period: number) => period >= (s.from ?? 0) && period <= (s.to ?? Infinity)

/** The last entry that has started and not ended. */
export function current<T extends Span>(items: readonly T[], period: number): T | undefined {
  return items.findLast((i) => during(i, period))
}

/** The value of a list like [[1, "easy"], [9, "hard"]] at this point in the story. */
export function stepAt<T>(steps: readonly [number, T][], period: number): T {
  return (steps.findLast(([from]) => from <= period) ?? steps[0])[1]
}
