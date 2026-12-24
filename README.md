# Bright Spark

A UK electrician game for the browser. You're the new apprentice at Watts & Daughter, and Filament Row has a street of dark houses and a party tonight. Wire up plugs, ceiling roses, switches, sockets and a consumer unit, and light the place up.

**Play it:** https://matthewbroatch.github.io/bright-spark/

The circuits are simulated properly: any correct wiring works, and wrong wiring does what it would really do. Mostly bang.

```
npm install
npm run dev     # http://localhost:5273
npm test
npm run build   # one self-contained dist/index.html
```

How it is designed: [docs/GAME.md](docs/GAME.md). How the electrics are modelled: [src/engine/README.md](src/engine/README.md). Where the facts come from: [docs/ACCURACY.md](docs/ACCURACY.md).

## Where it stands (24 December 2026)

Early version, still being built. The first full playtest is done: see [docs/QA.md](docs/QA.md).

**Known problem, being fixed now:** the game can mark some unsafe wiring as safe, such as an earth on a live terminal or an appliance wired past its isolator. Don't take a pass here as proof that wiring is safe.

## Please note

This is a game for understanding how homes are wired, not training to do the work. Real mains electricity kills. For anything beyond a plug or a like-for-like swap, use a registered electrician.
