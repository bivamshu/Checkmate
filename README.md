# Checkmate

A story about chess, and the people you play it with. It runs in the browser, needs no account, and plays offline once it has been opened.

```
npm install
npm run dev      # play it, including the unreleased episodes
npm test
npm run lint
npm run build
```

Episodes marked `in-development` can only be played with `npm run dev`. To release one, set `"status": "released"` in its `episode.json`.

| Where | What |
| --- | --- |
| `content/` | The story, people, town, puzzles, tournaments. No code. |
| `src/core/` | Rules, engine, saves, story, career. No React. |
| `src/ui/` | The screens. |
| `docs/story-format.md` | How to write an episode or a side scene. |
| `docs/between-episodes.md` | How the town, people, puzzles and tournaments work. |

The opponents use [Stockfish](https://stockfishchess.org), which is under the GPL. Its licence is in `public/stockfish`.
