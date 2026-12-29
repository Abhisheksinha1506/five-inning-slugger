# Five Inning Slugger

![Concept art: Bottom of the ninth: a batter crushes a fastball under stadium lights as the catcher stares.](docs/concept-art.svg)

Five innings of timed batting and fielding against the computer.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://five-inning-slugger.vercel.app

![five-inning-slugger Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["paintPark, batter, begin, layer"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Stripe"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Full baseball loop** — pitch, swing, contact, base running,
  outs, innings, and final score, all simulated headlessly.
- **Three pitch types** — fastball, curveball, and changeup with
  different speeds and timing windows.
- **Timing-based contact** — perfect/good/late/early/foul/whiff
  swing timing maps to HR/triple/double/single/out outcomes.
- **Fielding minigame** — CPU at-bats resolve through a sweeping
  glove marker; timing decides outs, errors, and runs.
- **Extra innings** — tied games play on until decided (capped).
- **Headless-testable sim** — pure JS core; `tests/smoke.js` plays
  complete games without a browser.
- **Zero dependencies** — plain HTML5 canvas and vanilla JS.

## How to play / controls

Open `game/index.html` directly in any modern browser — no server
required.

| Situation | Control |
|---|---|
| Batting | SPACE or click as the pitch dot enters the green zone |
| Fielding | SPACE or click when the glove marker crosses the green band |
| Restart after game over | R |
| Back to title | T |

## Getting started

1. Clone or download this repository.
2. Open `game/index.html` in a browser, or run
   `python3 -m http.server` inside `game/` and visit
   `http://localhost:8000`.
3. Press SPACE to play ball.

To verify the simulation without a browser:

```
node game/tests/smoke.js
```

To lint all JavaScript:

```
for f in game/js/*.js game/tests/*.js; do node --check "$f"; done
```

## Game content

The game plays five innings (plus extras if tied). Top halves you
bat; bottom halves you field. Batting: each pitch travels toward
the plate and you get one swing — time it inside the green strike
zone for contact; perfect timing can produce home runs. Three
strikes or three outs ends your half. Fielding: the CPU bats and
either strikes out, hits the ball (time your glove), or launches a
home run you cannot field. Runs score through standard base
advancement; runners left on base at the half-inning do not score.

## Project structure

```
game/            Playable browser game (static site)
  index.html     Entry point
  css/style.css  Page styling
  js/data.js     Innings, pitches, timing windows, colors
  js/sim.js      Pure simulation core (GF_SIM.step)
  js/render.js   Canvas diamond, players, timing meters
  js/game.js     Input shell and title/game-over flow
  tests/smoke.js Headless Node smoke test
wiki/            Documentation wiki (open wiki/index.html)
  01-overview.md … 05-faq.md
docs/            Build plan, playtest notes, known issues
TITLE.txt        Canonical game title
DESCRIPTION.txt  One-line repo description
TOPICS.txt       GitHub topics
LICENSE          MIT license
TODO.md          Future work
BUILD_COMMANDS.txt  Lint/smoke commands used by the build gate
```

## Roadmap / known issues

See `docs/KNOWN_ISSUES.md` and `TODO.md`.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
