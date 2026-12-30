# claude-workspace

**Phone-first web tools built by an electrical facility engineer, for the work in front of him.**

On rotating shifts in a large office building in Seoul, a vague phone call has to
become a safe sequence of checks, and a new technician has to learn what "normal"
looks like, fast. These projects are built around that, in plain HTML, CSS and
JavaScript with no framework and no build step.

- ⚡ **[Elec-Guide](https://junguk2163007-ops.github.io/claude-workspace/elec-guide/)**: a 40-node decision flow from complaint call to duty log, works offline, checked by a graph validator.
- 🔎 **[Elec-Diag](https://junguk2163007-ops.github.io/claude-workspace/elec-diag/)**: 51 questions across 12 fields that end in *what to study next*, not a score.
- 🎮 **[Blackout Kingdom](https://junguk2163007-ops.github.io/claude-workspace/blackout-kingdom/)**: a Canvas 2D strategy game whose rules run headless in Node and are covered by a simulation test.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Build: none](https://img.shields.io/badge/build-none-brightgreen.svg)](#running-locally)

---

## Projects at a glance

| Project | Live demo | Size | What it is |
| --- | --- | --- | --- |
| **[Blackout Kingdom](blackout-kingdom/)** <br>*정전의 왕국* | [play](https://junguk2163007-ops.github.io/claude-workspace/blackout-kingdom/) | ~4,500 lines JS | A side-scrolling micro-strategy game on Canvas 2D. Every sprite is drawn in code, every sound is synthesized, and the rules run headless in Node so they can be tested without a screen. |
| **[Elec-Diag](elec-diag/)** <br>*전기실⚡진단노트* | [open](https://junguk2163007-ops.github.io/claude-workspace/elec-diag/) | ~3,000 lines JS<br>+ 156 KB data | A diagnostic notebook for an apprentice electrician: 51 questions across 12 subject areas that produce a map of what is actually understood, what is half-understood, and what to study next. |
| **[Elec-Guide](elec-guide/)** <br>*전광석화* | [open](https://junguk2163007-ops.github.io/claude-workspace/elec-guide/) | ~1,700 lines JS | A yes/no decision flow for on-site lighting and receptacle complaints, from the first phone call to the duty log. Works offline in the subway or a basement plant room. |
| **[next-actions](next-actions/)** <br>*다음 행동* | [live app](https://junguk2163007-ops.github.io/next-actions/) | single file | An earlier snapshot of a Clear-style gesture to-do PWA. Actively maintained in its own repository: [`junguk2163007-ops/next-actions`](https://github.com/junguk2163007-ops/next-actions). |

The repository also holds smaller personal apps, including [`notes/`](notes/) (offline-first
notes with optional Firebase sync), [`poolbox/`](poolbox/) (one view over S3-compatible
storage) and [`kura/`](kura/) (a comic and video reader).

![Blackout Kingdom](docs/screenshots/blackout-kingdom.png)

---

## Why this repository exists

The author works rotating shifts (day / evening / night) on the electrical team of
a large office building. In that job, the expensive failures are rarely the exotic
ones:

- An apprentice who cannot tell **"this reading is normal"** from **"this reading is
  about to trip"**, and therefore cannot follow a senior's instruction quickly.
- A lighting or receptacle complaint that arrives as one sentence on the phone
  ("the power outlet on 23F is dead") and has to be turned into a **safe, ordered
  sequence of checks** at the panel, under time pressure, sometimes at 2 a.m.
- A duty log that has to be written afterwards, from memory.

`elec-diag` and `elec-guide` are the author's own answers to the second and third
problems, and they are used on a phone, on site, the way they are written here.
`blackout-kingdom` is the hobby project: a game about a world that has lost power,
which is the one subject he knows from the inside.

The design rule that ties the two work tools together is the same: **do not show a
score, show what to do next.** A quiz that ends in "7/10" tells an apprentice nothing
about which concept is missing. Both apps are built to end in a short, specific
instruction instead.

## How the code was written

Every project was developed one feature at a time, in pair programming with an AI
coding assistant, with a commit after each working step — which is why the history
reads like a design diary rather than a release schedule. The code comments and all
UI text are in Korean, because the author is the user; the structure is meant to be
readable without them: small modules, one responsibility each, and the balance
numbers pulled out into a single `config.js` where possible.

The three featured projects use no runtime libraries, and none of them has a build
step. That is a deliberate constraint: these files are opened on a phone in a basement, and they
have to work in ten years without a toolchain upgrade.

---

## 1. Blackout Kingdom — `blackout-kingdom/`

A side-scrolling micro-strategy game in the spirit of *Kingdom Two Crowns*, built
with its own world, art and rules — no assets, names, or screens copied from it.

The player is a king who can only walk left and right and choose where to throw
coins. Archers and swordsmen live their own lives: they hunt, collect, fight, get hurt, and retreat. The design target was not complexity but **feedback** —
the physical pleasure of a coin popping out of a killed chicken, the arc of an arrow
that actually misses at long range, a half-second freeze on a hit.

### What is implemented today

| System | What it does |
| --- | --- |
| **One currency** | Coins are the only resource. Building, hiring, upgrading and repairing are all "throw a coin at a spot". |
| **Raids** | Every 40 seconds (first at 35s) a raid spawns from the nearest enemy lair. Each raid raises the level, which raises the spawn budget and unlocks new monsters. |
| **Six monster types** | Shade, crawler, coin thief (steals coins from the ground or the king, and returns them if killed), brute (breaks walls), winged shade and wraith (fly over walls and dive at the king). |
| **Archers** | Independent AI: hunt animals on their own, pick up loose coins, hand them to the king when he walks past, shoot from behind the wall during a raid, lose their bow when hit, re-arm at the archer post. |
| **Swordsmen** | Stand outside the wall, block and cut, retreat to recover when downed, then return. No population cap — only a rising hire price. |
| **Barricades** | Three levels: wooden fence (4 coins, 8 HP) → stone wall (6, 18) → guard tower (9, 28) with its own archer. Repair costs 3; a destroyed barricade starts again from level 0. |
| **Lairs and expeditions** | Four lairs (±780 and ±1180). A war banner (5 coins) sends every swordsman and half the archers to attack the nearest one. Destroying a lair drops 15 or 25 coins and weakens future raids. Destroying all four wins the game. |
| **Scenery** | Four regions (town → fields → forest → wasteland) drawn in three parallax layers with region-specific props: dead cars, warning signs, glowing mushrooms, purple crystal. |
| **Sound** | All effects synthesized with the Web Audio API. The background music is composed and played live in `src/audio/music.js`: a calm Am–F–C–G progression that shifts to Am–B♭–Am–E with drums when enemies are on the field. No audio files exist. |
| **Feel** | Hit-stop on kills and impacts, screen shake, particle rings, rising numbers, a coin magnet, and a rising pitch when you collect coins in a row. |
| **Controls** | `←` `→` / `A` `D` to move, `↓` / `S` / `Space` to invest, `M` and `N` to toggle sound and music. On touch devices, on-screen buttons appear and the layout switches. |

### What is designed but not built yet

The repository is honest about the gap between the design document and the code.
[`GAME_DESIGN.md`](blackout-kingdom/GAME_DESIGN.md) (Korean) is the full design brief,
and [`CLAUDE.md`](blackout-kingdom/CLAUDE.md) tracks what is done and what is next.
Not implemented:

- **The power grid (milestone M2).** The identity of the game is that power is a
  *condition*, not a resource: buildings only work inside the lit area, and the safe
  zone grows as you extend the grid outward from the central generator. Right now the
  generator is drawn, switched off, and waiting. This is the next milestone.
- **A day/night cycle** (raids run on a timer instead), **losing** (there is no game
  over yet, only victory), and **villager quirks** (job + one odd habit per villager).

### Architecture

The split that makes the project testable is strict:

```
blackout-kingdom/
  index.html            canvas + touch buttons + victory screen
  src/config.js         every balance number in one place (difficulty lives here)
  src/core/             the rules. No DOM, no canvas, no window — runs in Node
    world.js            createWorld(), stepWorld(world, dt, intent) — the whole simulation
    king.js coins.js animals.js archers.js swordsmen.js arrows.js
    enemies.js spots.js waves.js lairs.js util.js
  src/render/           reads the world, draws it, owns every effect
    renderer.js         drawing + particles + shake (~58 KB, the largest file)
    scenery.js          three-layer parallax and region props
  src/audio/            Web Audio synthesis and live music
  src/input/            keyboard + touch → one intent { move, invest }
  src/main.js           fixed-step loop with hit-stop, wiring only
  tests/sim.test.js     the rules, simulated for five in-game minutes
  tools/serve.js        a static server with no install
```

Rules communicate with presentation **only through events**: `core` emits
`coinCollected`, `enemyKilled`, `lairDestroyed`… and the renderer and audio layer
decide how that looks and sounds. That is why the same simulation can run with no
screen attached, and why porting the rules to another engine later would mean
translating `src/core/` alone.

### Run and test

```
cd blackout-kingdom
npm start        # local server at http://localhost:8080 (prints the LAN address for a phone)
npm test         # headless simulation, no browser, no dependencies
```

`npm test` drives the real `stepWorld` loop for 18,000 fixed steps with a scripted
player and checks what came out: that raids escalate past level 6, that all six
monster types appear, that flying monsters stay between the ground and the top of
the screen, a controlled swordsman-only duel, lair damage, and the victory
condition. The point is that game balance can be changed in `config.js` and the
consequences checked in a second, without playing.

---

## 2. Elec-Diag — `elec-diag/`

![Elec-Diag](docs/screenshots/elec-diag.png)

*전기실⚡진단노트 — an electrical-room diagnostic notebook for a new member of a
facility electrical team.*

A normal quiz tells you your score. This one is built to answer a harder question:
**which concept is missing, and what should I learn next?** It is written for someone
new to the job who studies alone between shifts.

### How it works

The subject is split into **12 fields**, from basic theory (voltage, current, Ohm's
law, single/three-phase, power factor) through incoming substation equipment (DS,
LBS, VCB, transformers, arresters, CT/PT, protective relays), distribution and panel
boards, breakers, grounding, motors, lighting, emergency power, electrical safety,
inspection and fault response, up to drawings and site vocabulary. Each field has
**four levels of understanding**, and the goal of each level is written in plain
language:

| Level | Stage | Goal |
| --- | --- | --- |
| 1 | Concept | explain in your own words why this exists |
| 2 | Names and layout | tell equipment apart by name, location and role |
| 3 | Normal vs. abnormal | read a checklist or meter and judge it |
| 4 | Cause and response | infer why it happened, know the order of action, and follow a senior's instruction |

There are **51 questions** in total (13 / 13 / 12 / 13 by level), each with a short
explanation of the answer and a line connecting it to the actual building.

### The diagnosis rule

- Two correct answers in a row in a field → that field is **○ understood**.
- A wrong answer drops you to the level below and opens a **backtracking lesson**:
  two or three prerequisite concept cards written in everyday language, a second
  explanation with a different analogy for "I still don't get it", and then a
  re-check question on the concept itself. Failing the re-check marks the field
  **✕ needs work**.
- Two "I don't know" answers in a row → also **✕**, so guessing is not rewarded and
  admitting ignorance is not punished.
- The record ends as ○ understood / △ partial / ✕ needs work with the reason
  attached, per field.

### What the apprentice gets at the end

- **A study map (학습 지도)** with the 12 fields and their prerequisite graph
  (1 → 2 → 3,4 → 5,6 → 7,8,9; 10 in parallel; 11,12 last), so the order of study is
  not guessed.
- **A next-step recommendation** from three explicit rules: if any field is ✕, start
  from its weakest prerequisite; otherwise take the lowest-numbered field never
  diagnosed; otherwise take the △ field that reached the lowest level.
- **A question list for a senior (선임자에게 물어볼 것)** — every concept card the
  apprentice marked "still hard" is collected on one screen, ready to show to a
  senior in person instead of trying to remember what to ask.

### Privacy and storage

The app has no backend and no account. Records live in `sessionStorage`, so a
diagnosis session survives a refresh and disappears when the tab is closed; a visit
here never leaves traces on a shared panel PC. Before closing, the whole record
(answers, per-field status, question list) can be **exported as JSON** from the
records screen, which says in plain words when the record will disappear.

It is installable to the home screen (web app manifest, iOS meta tags, maskable
icons) and laid out for one-handed use on a phone.

### Files

```
elec-diag/
  index.html            shell: top bar, tab bar, mount point
  style.css             design system: dark industrial palette, tape accent, meters
  app.js                the whole diagnostic engine and every view (state machine + render)
  data/fields.js        12 fields: summary, key points, prerequisites  (window.FIELDS)
  data/questions.js     51 questions with lessons, re-checks, explanations (window.QUESTIONS)
  manifest.webmanifest  install metadata
  icons/                SVG + PNG 192/512/maskable/Apple touch
```

The data files are plain script globals on purpose: the content can be edited and
opened with no server, and a new field or question needs no change to `app.js`.

---

## 3. Elec-Guide — `elec-guide/`

![Elec-Guide](docs/screenshots/elec-guide.png)

*전광석화 (電光石火) — lighting and receptacle complaint handling, for the electrical
team, on site.*

A complaint arrives by phone as one vague sentence. The app turns it into a
**decision flow the technician walks with a thumb**: reception and initial facts →
which circuit → what the meter reads → the cause → the safety steps in order → the
recovery → the duty log entry. Every screen is a yes/no question or a short
instruction; nothing has to be typed except a voltage reading, and even that is
optional.

### Contents

- **40-node flow** in [`flow.js`](elec-guide/flow.js), in five node types:
  `question` (2–3 buttons), `info` (reading + next), `check` (an ordered checklist
  that must be completed top to bottom), `result` (a verdict badge), `record` (the
  duty log).
- **Safety before convenience.** Ordered checklists for isolation and verification
  cannot be skipped in a different order; permanent warnings stay on screen instead
  of hiding behind a tooltip. The footer states it on every screen: this is an
  auxiliary guide, and the site's safety rules come first.
- **Numbers from the field.** Optional voltage measurement inputs are carried into
  the duty log automatically.
- **A duty-log output.** At the end the app assembles the visit into the log format
  used on shift — reception, verdict, measured values, actions — with a preview and a
  copy button, so the log is written before the details are forgotten.
- **Path breadcrumb.** A collapsible record of the route taken, so the technician can
  see what was already ruled out and step back without losing answers.
- **Offline by design.** A service worker caches the whole app on first visit; a
  basement plant room or an elevator lobby has no signal. Updates arrive through a
  versioned cache with a "new version available [apply]" bar, never by surprise.
- **Field ergonomics.** Light / dark / auto themes, an optional screen wake lock, large
  tap targets, and `noindex` so an internal tool does not appear in search results.

### Why the flow is data, not code

`flow.js` holds the flow; `app.js` only renders whatever node it is given. Adding a
new complaint branch means adding a node and pointing one edge at it — no change to
the renderer. The trade-off of a graph, of course, is that a misplaced `next` can
strand a screen, so the repository ships a validator:

```
cd elec-guide
node validate.js
```

It checks that every `next` and every option points at a node that exists, that no
node is unreachable from `START`, that no node is a dead end without a route to the
duty log, that the only allowed cycle is the deliberate retry edge, that floors are
written as `23F` and not `23층`, and that every file listed in the service worker's
cache actually exists on disk. This is the guard rail that lets a non-programmer
extend the app safely.

`sw.js` carries a `VERSION` that must be raised with each content change; `README.md`
in that folder documents the whole authoring process in Korean.

---

## 4. next-actions — `next-actions/`

An earlier snapshot of a Clear-style gesture to-do app (swipe to complete, pull to
add, offline service worker, Web Audio feedback). The maintained version — with its
own live demo, documentation, private-repo sync and release history —
lives in its own repository: **[junguk2163007-ops/next-actions](https://github.com/junguk2163007-ops/next-actions)**.
The copy here is kept only so that old links and the Pages path keep working.

---

## Repository layout

```
claude-workspace/
├── README.md                  this file (also the landing page of the GitHub Pages site)
├── LICENSE                    MIT
├── docs/screenshots/          the images above, captured from the live sites
├── blackout-kingdom/          game: rules, renderer, audio, tests
├── elec-diag/                 diagnostic notebook: app + data + icons
├── elec-guide/                decision-flow guide: flow + renderer + validator + service worker
├── next-actions/              earlier snapshot of the to-do PWA (maintained elsewhere)
└── notes/ poolbox/ kura/ …    smaller personal apps
```

Each folder is a complete, standalone site. The root has no `index.html`; GitHub
Pages renders this README as the landing page and serves every folder below it as
its own path, so a project can be linked directly, moved, or split into its own
repository without breaking the others.

## Running locally

No install step, no build step, no dependencies. Any static server works —
Blackout Kingdom carries a tiny built-in one (`tools/serve.js`) that needs no install.

**Blackout Kingdom** — uses ES modules, so it must be served over HTTP:

```
cd blackout-kingdom
npm start            # node tools/serve.js → http://localhost:8080
```

**Elec-Diag** — plain scripts, but the manifest and icons behave better over HTTP:

```
cd elec-diag
python3 -m http.server 8080
```

**Elec-Guide** — served over HTTP so the service worker can register:

```
cd elec-guide
python3 -m http.server 8080
```

To check it from a phone on the same Wi-Fi, open `http://<your-computer-ip>:8080`.
Note that offline caching and the clipboard API need HTTPS, which is what GitHub
Pages provides.

## Deployment

`main` is published by GitHub Pages from the repository root, so pushing to `main`
is the deployment — there is no pipeline to maintain and no secrets in the repo.
Every folder is served under its own path:

| Path | URL |
| --- | --- |
| `/` | https://junguk2163007-ops.github.io/claude-workspace/ |
| `/blackout-kingdom/` | https://junguk2163007-ops.github.io/claude-workspace/blackout-kingdom/ |
| `/elec-diag/` | https://junguk2163007-ops.github.io/claude-workspace/elec-diag/ |
| `/elec-guide/` | https://junguk2163007-ops.github.io/claude-workspace/elec-guide/ |

## Testing

| Project | Command | What it verifies |
| --- | --- | --- |
| Blackout Kingdom | `cd blackout-kingdom && npm test` | The simulation alone: wave escalation, all six monster types, flying-enemy bounds, a swordsman-only duel, lair damage, victory. No browser, no canvas. |
| Elec-Guide | `cd elec-guide && node validate.js` | The flow graph: links, reachability, dead ends, allowed cycles, floor notation, service-worker asset list. |
| Elec-Diag | — | Content is data; the diagnosis rules are small enough to read directly in `app.js`. |

Both commands need nothing beyond a Node.js runtime (18+ for the `node:` imports in
the validator). The game's test is the one that matters most: it is what allows the
balance numbers in `config.js` to be changed with evidence rather than by feel.

## Design principles

These apply to the three featured projects.

1. **No runtime dependencies, no build step.** Static files that will still open in
   ten years, on a phone, in a basement.
2. **Rules separated from presentation.** In the game this is `core/` vs `render/` and
   an event bus; in Elec-Guide it is `flow.js` vs `app.js`; in Elec-Diag it is
   `data/` vs the engine. Each side can be changed, tested, or replaced alone.
3. **Content is data.** Flow nodes, questions, concept cards and balance numbers live
   in files a non-programmer can edit, with a validator where a mistake would be
   silent.
4. **Tell the user the next action, not a score.** Both work tools end in something
   to do: the weakest prerequisite to study, the next check to perform, the duty log
   line to paste.
5. **Keep records on the phone.** No backend, no accounts, no analytics. The only
   external requests are two web fonts in Elec-Diag.
6. **Say what is not done.** `CLAUDE.md` and `GAME_DESIGN.md` keep the implemented
   state and the plan apart, so the README never has to guess.

## Status and history

The history runs from 2026-10-23 to today, and the interesting part is the order:

- **2026-10-23 → 10-24** — design brief and project rules first, then the first
  playable slice: the king walks, a chicken dies, a coin pops out, an archer's arrow
  lands.
- **2026-10-29 → 10-31** — the game grows into its design (monster variety and raid
  levels, swordsmen, flying monsters, three-stage barricades, lairs, expeditions,
  victory), and `elec-diag` is added to the same repository.
- **2026-12-06** — MIT license, README rewritten as a project overview, to-do app
  snapshot merged.
- **2026-12-11** — `elec-guide` (전광석화) v1.1.0 added, with its validator and
  offline support.
- **2026-12-13** — concept explanations above every question in
  Elec-Diag, and a full visual pass on Elec-Guide (theme v2, branding, two UI bugs).

The next milestone for the game is the power grid described above; the next work on
the two tools is content — more fields, more complaint branches — which their
file-based structure is designed to absorb.

## License

[MIT](LICENSE) © 2026 junguk2163007-ops.

Blackout Kingdom uses no third-party assets: its art is drawn in code and its sound
is synthesized, as recorded in `blackout-kingdom/CREDITS.md`. Some of the other apps
vendor open-source libraries in their `vendor/` folders, under those libraries' own
licenses.
