# claude-workspace

**A workshop, not a framework.** Small, self-contained web apps that run straight from static hosting — no bundler, no server, no runtime dependencies.

Every project here is plain HTML, CSS, and JavaScript, deployed through GitHub Pages:

| Project | Live | What it is |
| --- | --- | --- |
| **[Blackout Kingdom](blackout-kingdom/)** | [play](https://junguk2163007-ops.github.io/claude-workspace/blackout-kingdom/) | A side-scrolling micro-strategy game on Canvas 2D |
| **[Elec-Diag](elec-diag/)** | [open](https://junguk2163007-ops.github.io/claude-workspace/elec-diag/) | A diagnostic and study-note app for electrical facility work |
| **[next-actions](next-actions/)** | [live app](https://junguk2163007-ops.github.io/next-actions/) | An earlier snapshot of the gesture to-do app, now maintained in its own repository |

---

## Blackout Kingdom — `blackout-kingdom/`

A 2D side-scrolling micro-strategy game in the spirit of *Kingdom Two Crowns*, with its own world, art, and rules. The world has lost power. Build a power grid, push the light outward, earn coins, and survive the night raids.

- **One currency, one decision** — the player only moves left and right and chooses where to spend coins. Villagers and soldiers work, fight, and die on their own.
- **Power as a condition, not a resource** — buildings need to be inside the lit grid to operate. Extending the grid is how the safe zone grows.
- **Original everything** — every visual is drawn in code, every sound is synthesized with the Web Audio API. No external assets; licenses and credits are tracked in [`CREDITS.md`](blackout-kingdom/CREDITS.md).
- **Logic separated from rendering** — simulation lives in `src/core/`, presentation in `src/render/`, so the rules can be tested and later ported.
- **Tested without a screen** — `npm test` runs a headless simulation over several in-game days.
- **Keyboard and touch** — arrow keys / A-D on desktop, on-screen controls on a phone.

The full design document is [`GAME_DESIGN.md`](blackout-kingdom/GAME_DESIGN.md).

```bash
cd blackout-kingdom
npm start     # local dev server
npm test      # headless simulation tests
```

## Elec-Diag — `elec-diag/`

A diagnostic notebook for someone learning electrical facility work. Instead of a quiz score, it produces a map of what you actually understand and what to study next.

- **Level-based diagnosis** — questions are grouped by field and level; two correct answers in a row mark a field as understood.
- **Backtracking lessons** — a wrong answer drops you one level, teaches the underlying concept, then re-checks it.
- **Honest record** — each field ends up as ○ understood, △ partial, or ✕ needs work, with the reason attached.
- **A question list for a senior** — concepts you flagged as "still hard" are collected on one screen, ready to ask about in person.
- **Next-study recommendation** — prerequisites first, then untouched fields, then the weakest partial area.
- **Exportable** — the whole record can be exported as JSON before the tab closes.

Runs entirely in the browser, with no backend. It is installable to the home screen (web app manifest, iOS meta tags) and keeps its layout usable on a phone.

## next-actions — `next-actions/`

An earlier snapshot of a Clear-style gesture to-do PWA (swipe to complete, pull to add, offline service worker, optional GitHub-backed sync). The maintained version, with its own live demo and release history, is the separate [`next-actions`](https://github.com/junguk2163007-ops/next-actions) repository.

## How the site is published

The repository root is served by GitHub Pages, and this README is the landing page. Each subfolder is a standalone site of its own, so a project can be opened directly by URL and moved or split out without touching the others.

## License

[MIT](LICENSE) © 2026 junguk2163007-ops
