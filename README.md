# Mirrorwick — Spot the Difference

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounties/best-spot-the-difference-game-20261216-0400)
[![make.fun rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/jibulbulish/mirrorwick-20261216/rank.svg)](https://make.fun/bounties/best-spot-the-difference-game-20261216-0400)
[![make.fun reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/jibulbulish/mirrorwick-20261216/reward.svg)](https://make.fun/bounties/best-spot-the-difference-game-20261216-0400)

*Twin paintings, ten quiet lies in each.*

Mirrorwick is a complete, original spot-the-difference game that plays offline
in a desktop browser from its own files. Six hand-painted scenes hang on a
gallery wall; each right-hand twin hides **exactly ten differences** from its
partner — a lamp gone dark, a cat slipped away, a planet that lost its rings.

## The six paintings

1. **Harbor at First Light** — lighthouse, sailboats, one pier cat
2. **Cabin Under the Pines** — snow, lamplight, an owl keeping secrets
3. **Lantern Market** — bread, bunting, a bicycle ready for flowers
4. **The Koi Pond Garden** — blossom, bridges, three very calm fish
5. **Observatory in the Dunes** — a ringed planet watches over the camp
6. **The Autumn Local** — steam, maples, and the 4 o'clock that never was

Every scene is painted twice by the *same* canvas painter function; the twin
pass flips exactly the ten planted differences, so the pictures can never
drift apart anywhere else. All art is code — no images, no fonts, no network.

## How to play

- Click a spot on **either** painting where the twins disagree. A correct find
  rings both twins in gold with a check; the counter shows how many still hide.
- Wrong clicks cost 150 points and break your streak; consecutive finds build
  a streak bonus. Three hints per painting pulse around a hiding place.
- A 2.2× magnifier lens follows your cursor for tiny details.
- Three difficulty tiers (Cozy / Classic / Expert) shrink the click rings and
  raise the score multiplier.
- Keyboard: arrows move the crosshair, Enter marks, H hints, M magnifier,
  R restarts, Esc returns to the gallery, 1–6 picks a painting.
- Finish fast with no mistakes and no hints for three stars. Best scores and
  stars persist in the browser; synthesized sound effects, mutable.

## Run it

Serve `game/` with any static file server and open `index.html`, e.g.
`npx serve game` or `python3 -m http.server -d game`. No build step.

Hand-in (make.fun): `MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts` copies `game/`
and `screenshots/` out and writes `dossier.json` via `vendor/makefun-game.ts`.

## License

Offline, no external assets. MIT — see [LICENSE](LICENSE).
