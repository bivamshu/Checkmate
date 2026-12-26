# Between episodes

Everything outside the episodes depends on the **period**: how many episodes have been finished. An entry with `"from": 5, "to": 8` is there after Episode 5 and gone after Episode 9 is finished. If several texts fit, the last one is used.

| File in `content/` | What it holds |
| --- | --- |
| `people.json` | Everyone Sam can play: strength and rating by period, playing style, openings, notes, what they say, how they look. |
| `town.json` | Places: what they look like, who is there on which day, what they say, what there is to do. |
| `encounters.story`, `encounters.json` | Short side scenes, and where and when each can happen. Each happens once. |
| `events.json` | Club tournaments: who can turn up, rounds, minutes. |
| `puzzles.json` | Practice sets. `line` is Sam's move, the reply, Sam's move, and so on. |
| `seasons/*/recaps.json` | One recap per episode, in order, shown before the next one. |

Rules the game keeps:

- Losing never blocks anything, and a rating never does either.
- Looking and talking are free. A game, a job or a tournament uses up the day.
- Nobody appears in a list, a tournament or the town before Sam has met them.
- Playing style only chooses between moves of about the same value (`leeway`, in centipawns), so it doesn't change how strong someone is much.
- Hints say what to look for, and never name the move.
- Sam learns how someone plays after one game, their openings after two, and their weakness after three.
- Settings are stored apart from the save, because they aren't progress.

`npm test` checks that every id exists, every opening and puzzle is legal, every side scene can happen and can be finished, and nobody turns up early.
