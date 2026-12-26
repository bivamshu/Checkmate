# Between episodes

Everything outside the episodes depends on the **period**: how many episodes have been finished. An entry with `"from": 5, "to": 8` is there after Episode 5 and gone after Episode 9 is finished. If several texts fit, the last one is used.

| File in `content/` | What it holds |
| --- | --- |
| `people.json` | Everyone Sam can play: strength and rating by period, playing style, openings, notes, what they say, how they look. |
| `town.json` | Places: what they look like, who is there on which day, what they say, what there is to do. |
| `encounters.story`, `encounters.json` | Short side scenes, and where and when each can happen. Each happens once. |
| `events.json` | Tournaments: day, venue, who can turn up, rounds, minutes, prizes, and what's said at each stage. |
| `puzzles.json` | Practice sets. `line` is Sam's move, the reply, Sam's move, and so on. |
| `seasons/*/recaps.json` | One recap per episode, in order, shown before the next one. |

Rules the game keeps:

- Losing never blocks anything, and a rating never does either.
- Looking and talking are free. A game, a job or a tournament uses up the day.
- Nobody Sam knows by name appears before he has met them. `visitors` in `events.json` are strangers from other clubs; playing one sets `met.<id>`, which puts them in the red book and in free play.
- Playing style only chooses between moves of about the same value (`leeway`, in centipawns), so it doesn't change how strong someone is much.
- Hints say what to look for, and never name the move.
- Sam learns how someone plays after one game, their openings after two, and their weakness after three.
- Settings are stored apart from the save, because they aren't progress.

## A tournament day

`src/core/career/` holds the rules and `src/ui/tournament/` the screens. The whole day is in the save, so it can be left and gone back to at any point.

1. **Arrive.** The form at the door. In longer events Sam can ask for one round off for half a point, but not the last.
2. **The wall.** Pairings, top board first, and what a result would mean.
3. **The round.** The other boards are real games (`room.ts`), played by a second engine in step with Sam's. Weaker players are less sure which move is best. If that engine fails, results come from the ratings.
4. **The break.** `COST` in `day.ts` is what each thing takes, in minutes. They only ever help: food stops one bad mistake, a puzzle or going through the last game gives a hint, asking about somebody shows what they play.
5. **A play-off**, in events with `playoff`, if Sam is level at the top. White has four minutes and must win; Black has three.
6. **The prizes.** One each at most. An event only gives the prizes it lists.

An event with `against` is a team match: one round, board against board, Sam on board three.

## Unfinished games

`KeptGames` stores a game after every move, apart from the save, with its clocks. A finished game is dropped from it. Time away isn't counted. Story, tournament and town games always go back to the same position, so closing the page doesn't undo a mistake.

`npm test` checks that every id exists, every opening and puzzle is legal, every side scene can happen and can be finished, and nobody turns up early.
