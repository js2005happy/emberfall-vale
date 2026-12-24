# Emberfall Vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/js2005happy/emberfall-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/js2005happy/emberfall-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world game in one valley: Emberfall Village, the sunpetal
fields, the Old Bramble Windmill, the stone bridge over the River Liss,
Lake Miren and its lighthouse, Pinewood Hollow, the sunken ruins and the
Frostpeak Shrine — all crossable on foot or by bramble cart.

You are Wren, the village lantern-keeper's apprentice. The shrine flame has
gone out, so follow the golden route through six quests: talk to Elder
Mara, gather five sunpetals, drive flour to the windmill, light the three
shore beacons, claim the Emberheart at Frostpeak, and carry it home before
dark for Festival Night. Along the way: named villagers with dialogue,
sheep, coins and apples, a day that slides into dusk, passing rain,
fireflies, birds, a minimap and a full route map with the quest chain.

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server — `game/index.html` plays in
desktop Chrome offline, with no network requests and no build step.

- **WASD / arrows** move, **Shift** run, **E** talk / ride the cart / light
  beacons, **click** walk-to, **wheel** zoom, **M** route map, **F**
  lantern dusk, **R** restart.

## Handing it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
kit's vendored `vendor/makefun-game.ts`, unchanged.

Source layout: `game/src/world.js` (the valley: landmarks, roads, route,
quests), `game/src/render.js` (terrain, buildings, actors, HUD, maps),
`game/src/main.js` (state, input, quests, movement), `game/src/sound.js`
(synthesized music and effects — no audio files).

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
