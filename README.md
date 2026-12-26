# Fast & Serious

Seven stunt jobs in the browser. The game rules, physics, rivals and scoring are written in
[Blood](https://github.com/anomalyco/blood) 0.0.23 and compiled to WebAssembly. The page only sends
inputs and draws what it reads back, using three.js.

| File | What it holds |
|---|---|
| `core.blood` | Shared state, car physics, damage, helpers |
| `cars.blood` | The five cars and how each one drives |
| `levels.blood` | The seven jobs |
| `bots.blood` | Robot drivers and the tests that prove each job can be won |
| `game.blood` | Functions the page calls |
| `web/` | Models, worlds, sound, HUD and menu |
| `index.html` | The built game, ready to host |

## Build

    blood test
    blood build --target wasm32-unknown-unknown --emit cdylib -o fast.wasm
    python3 build.py

Building needs Clang 16+ and `wasm-ld`. Then host `index.html` anywhere.

Fonts in `web/fonts.css`: Saira, Saira Extra Condensed and Libre Caslon Text (SIL Open Font License).
