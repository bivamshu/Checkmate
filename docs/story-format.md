# Story script format

An episode is `episode.json` plus either a `scenes/` folder (Episodes 1 and 2) or one `script.story`. Scripts compile to the same scenes and go through the same checks: every move must be legal, every flag must be set somewhere, every line must be reachable.

One line is one paragraph on screen. `*asterisks*` are italics. Type plain quotes; they are curled for you. `#` starts a comment.

| Line | Meaning |
| --- | --- |
| `== lobby @ community-hall` | Starts a scene at a location from `world.json`. Scenes run in file order. |
| `{game=win}` … `{}` | Only if. `{a=x\|y & b=z}` works. A new `{…}` replaces the last one. |
| `? flag` | A choice. Options follow as `- [value] Text \| mike+5 other=x`, replies indented under each. |
| `? flag fen="…"` or `moves="…"` | A choice on the board. `- [value] @Nf3 Text` is picked by playing Nf3. |
| `! board w=sam b=mike moves="…"` | A scripted position. See below. Add `online` for the laptop look. |
| `! match vs=mike level=easy flag=game` | A live game. Optional: `play=b`, `fen`, `moves`, `clock=90/600` (seconds, Sam/opponent), `online=560 minutes=10`, `rated=1200`. Indented `book:` and `note:` lines. |
| `! set a=b`, `! add club.rating=20` | Changes flags silently. |

Flags without a dot belong to the episode: `game` in Episode 3 is `s01e03.game` elsewhere. `{rating}` and `{online}` in text show Sam's ratings.

Board lines, indented two spaces:

    text                 nothing moves
    > e5 text            this move plays itself
    < Nf3 text           the player has to find this move
      hint: text         shown after a wrong try (required)
      Nc3: text          said instead of the hint after this particular try
      note: text         added to "What Sam has learned"
