/** Authored text, with *asterisks* for italics. */
export function Prose({ text }: { text: string }) {
  return text.split(/\*([^*]+)\*/).map((part, i) => (i % 2 === 1 ? <em key={i}>{part}</em> : part))
}
