<div align="center">

<a href="https://fast-and-serious.vercel.app"><img src="og.jpg" alt="Fast &amp; Serious: a red muscle car racing a yellow car at night in front of a cheering crowd" width="100%"></a>

# Fast & Serious

[![BloodPkg](https://bloodpkg.org/badge/viveknaskar/fast-and-serious.svg)](https://bloodpkg.org/pkg/viveknaskar/fast-and-serious/)

**Seven very serious stunt jobs. Free, in your browser.**

Race, drift, tow a safe, jump between towers and outrun a submarine.<br>
Nothing to install. Works with a keyboard or a touch screen.

### [▶ Play now](https://fast-and-serious.vercel.app)

</div>

<table>
<tr>
<td width="50%"><img src="docs/quarter-mile.jpg" alt="Quarter mile: the red car leading the yellow car past a cheering crowd"><br><b>Quarter mile.</b> Beat the yellow car.</td>
<td width="50%"><img src="docs/truck-job.jpg" alt="The truck job: chasing a cargo truck through the desert at sunset"><br><b>The truck job.</b> Take five crates. It is still moving.</td>
</tr>
<tr>
<td width="50%"><img src="docs/sideways-pass.jpg" alt="Sideways pass: drifting around a mountain bend at night"><br><b>Sideways pass.</b> Slide around the mountain.</td>
<td width="50%"><img src="docs/safe-driving.jpg" alt="Safe driving: a police car thrown into the air by a towed safe"><br><b>Safe driving.</b> The safe does the talking.</td>
</tr>
<tr>
<td width="50%"><img src="docs/endless-runway.jpg" alt="Endless runway: the red car driving up to the ramp of a moving cargo plane"><br><b>Endless runway.</b> Boarding is now open.</td>
<td width="50%"><img src="docs/window-shopping.jpg" alt="Window shopping: a hatchback flying between two towers"><br><b>Window shopping.</b> Next stop: the other tower.</td>
</tr>
<tr>
<td width="50%"><img src="docs/ice-breaker.jpg" alt="Ice breaker: a submarine breaking through the ice ahead of the car"><br><b>Ice breaker.</b> Yes, that is a submarine.</td>
<td width="50%"><img src="docs/garage.jpg" alt="The garage: the cars lined up with their headlights on"><br><b>The garage.</b> Five cars. Pick one.</td>
</tr>
</table>

## The jobs

| | Job | What you have to do | Note from management |
|:-:|---|---|---|
| 1 | **Quarter mile** | Beat the yellow car to the finish line | *Risk level: moderate.* |
| 2 | **The truck job** | Take 5 crates from a moving truck in 100 seconds | *Contents: toasters. We did not choose the cargo.* |
| 3 | **Sideways pass** | Slide around the bends to score 6,000 points | *Tyres are deducted from your pay.* |
| 4 | **Safe driving** | Tow a heavy safe and swing it into 12 police cars | *Yes, that is why it is called safe driving.* |
| 5 | **Endless runway** | Hook both wings of a moving plane, then drive into the back of it within 75 seconds | *Nobody has ever measured this runway.* |
| 6 | **Window shopping** | Jump out of the window into the next tower, twice, then stop before the last edge | *Parking validation is not available.* |
| 7 | **Ice breaker** | Outrun a submarine, reach the ramp and jump the gap | *The submarine is also very serious.* |

Each job is worth up to three stars. Your best results are saved in your browser.

## The garage

| Car | Type | Why you would pick it |
|---|---|---|
| **The Magistrate** | Muscle car | Fastest off the line, but slides wide in bends |
| **The Auditor** | Sports coupe | Highest top speed, but dents easily |
| **The Intern** | Hatchback | Best grip, but the lowest top speed |
| **The Notary** | Sport sedan | Good at everything, best at nothing |
| **The Foreman** | Pickup truck | Takes a third less damage |

## Controls

| Key | Action |
|---|---|
| <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> or <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> | Drive |
| <kbd>Space</kbd> | The job's special move: gear up, slide or whip |
| <kbd>E</kbd> | Gear up. In jobs 2 to 7, press it when the engine bar is green for a burst of speed |
| <kbd>Shift</kbd> or <kbd>N</kbd> | Nitro |
| <kbd>R</kbd> | Restart |
| <kbd>P</kbd> or <kbd>Esc</kbd> | Pause |
| <kbd>B</kbd> / <kbd>M</kbd> | Music / all sound |

On a touch screen, the buttons appear by themselves.

## How it works

The rules, physics, rivals and scoring are written in
[Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly. The page only sends inputs
and draws what it reads back, using [three.js](https://threejs.org).

**Robots test the game.** `bots.blood` has robot drivers that play every job, and the tests check that
each job can be won with every car. They also check that holding the gas and hoping never works.

| File | What it holds |
|---|---|
| `core.blood` | Shared state, car physics, damage, helpers |
| `cars.blood` | The five cars and how each one drives |
| `levels.blood` | The seven jobs |
| `bots.blood` | Robot drivers and tests |
| `game.blood` | Functions the page calls |
| `web/` | Models, worlds, sound, HUD and menu |
| `build.py` | Packs everything into one page |
| `index.html` | The built game, ready to host |
| `og.jpg` | Preview picture for shared links |
| `docs/` | Pictures for this page |

## Build it yourself

You need [Blood](https://github.com/anomalyco/blood#get-started) 0.0.23, Clang 16+, `wasm-ld` and
Python 3.

```sh
blood test
blood build --target wasm32-unknown-unknown --emit cdylib -o fast.wasm
python3 build.py
```

Then open `index.html`, or host it anywhere.

<details>
<summary><b>Deploying to the live site</b></summary>

<br>

Pushing to `main` updates the live site on Vercel. Vercel does not compile the game, so rebuild
`index.html` and commit it first. `.vercelignore` controls which files are published: only
`index.html` and `og.jpg`.

</details>

## License

The game's code and pictures are under the [MIT License](LICENSE).

The fonts Saira, Saira Extra Condensed and Libre Caslon Text are under the SIL Open Font License.
three.js and Blood are under the MIT License. Their full notices are in
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
