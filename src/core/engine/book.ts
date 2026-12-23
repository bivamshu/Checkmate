/** Prepared opening lines: each is a string of SAN moves from the starting position. */

/** The next prepared move after `played`, or null once the game has left every line. */
export function bookMove(lines: readonly string[], played: readonly string[], rng: () => number = Math.random): string | null {
  const next = lines
    .map((l) => l.split(' '))
    .filter((moves) => moves.length > played.length && played.every((san, i) => moves[i] === san))
    .map((moves) => moves[played.length])
  return next.length > 0 ? next[Math.floor(rng() * next.length)] : null
}
