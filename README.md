# Virtual Sound Laboratory

**Live:** https://jalam1001.github.io/virtual-sound-lab/ · **Release:** v1.0.0 · [Release notes](CHANGELOG.md)

An independent, open scientific web laboratory on the relationship between sound, human physiology, health and vitality. Static HTML, CSS, JavaScript and the Web Audio API — no backend, login, analytics, cookies, registration or stored personal data. Works in current Android, tablet and desktop browsers.

## Modules (top-level tabs)

| Tab | Hash link | Content |
|---|---|---|
| Diagnostics | `#diagnostics` | Auditory system, frequency range and aging, hearing preservation, references · **E.01 — Hearing Range Assessment v1.2** |
| Entrainment | `#entrainment` | Wave mechanics, beating, beat-frequency visualizer, neural oscillations, research findings, references · **E.02 — Acoustic Frequency and Entrainment Laboratory v0.2** (single tone and sweeps, monaural/binaural beats, isochronic pulsed tones) |
| Musical Affinity | `#musical-affinity` | **Module 03 — Musical Affinity** landing page: overview poster, introduction, research workflow, evidence labels; links to Part A — Literature Review (published: short article, comprehensive article, verified references, Part A poster) and Part B — Experimental Research (published: research overview, EXP-001–004, computational-architecture supplement; EXP-005/006 planned) |
| Therapeutics | `#therapeutics` | Module 04 scope statement; links to **E04 — Auditory Therapeutics** (`therapeutics/`): structure published — entrance with poster, all seven sections 01–07 published and the shared research database (81 records) |

## Files

- `index.html`, `css/app.css`, `js/app.js` — site shell (visual design follows Virtual Light Panel v0.5.2 with a teal accent).
- `hearing-assessment.html` — E.01 v1.2 with a return bar to `index.html#diagnostics`.
- `dual-frequency-lab.html` — E.02 v0.2 with a return bar to `index.html#entrainment`.
- `source/` — input documents, preserved verbatim (01–05; 01, 04 and 05 updated for E.02 v0.2; 06 is the Module 03 introduction; 07–09 are the Part A short article (revised), comprehensive review and references).
- `scripts/build_experiments.py` — regenerates the two experiment pages from `source/` by inserting only the return bar.
- `therapeutics/` — E04 — Auditory Therapeutics structure, built by `scripts/build_e04.py` from `source/e04-structure/` (the supplied `E04-structure.zip`, kept verbatim) plus the poster in `therapeutics/assets/`. See `therapeutics/README.md`.

## Module 03 — Musical Affinity (Phase 1: landing and infrastructure · Phase 2: Part A published)

The landing content lives in the Musical Affinity tab (`index.html#musical-affinity`), like every other module. Supporting pages and future deliverables live in `musical-affinity/`:

```
musical-affinity/
├── README.md                     structure, status badges and evidence-label conventions
├── index.html                    redirect → ../index.html#musical-affinity
├── assets/
│   ├── module-03-overview.png    supplied overview poster (original, linked full size)
│   ├── module-03-overview-768.webp
│   ├── module-03-overview-1280.webp   responsive copies (srcset)
│   ├── module-03-part-a-poster.png    Part A poster “From Sound to Superstars” (stored once)
│   └── module-03-part-a-poster-768.webp, -1280.webp   responsive copies
├── part-a-literature/
│   ├── index.html, summary.html  short scientific article (primary entry point; index = copy with canonical → summary)
│   ├── literature-review.html    comprehensive scientific article (TOC, MathML equations)
│   ├── references.html           verified scientific references (anchor per entry)
│   ├── VERIFICATION.md           bibliographic verification log and corrections
│   └── README.md                 files, conventions, rebuild command
└── part-b-experiments/
    ├── index.html                Part B — Experimental Research landing (Module 03 overview poster, overview link, Phase I, supplement, Phase II planned)
    ├── summary.html              research overview (source/10)
    ├── experiment-001.html … experiment-004.html   Phase I publications (source/11–14)
    ├── computational-architecture.html             supplementary methodological publication (source/15)
    └── README.md                 files and sources
```

- `scripts/build_musical_affinity.py` generates the redirect; `scripts/build_part_b.py` generates the Part B pages from `source/10–15` (publication text and embedded figures verbatim); `scripts/build_part_a.py` generates the Part A pages from `source/07–09` (citations linked to the references, equations in MathML, no external renderer).
- `source/06-module-03-introduction.html` is the supplied introduction, kept verbatim. Its text appears unchanged in the landing tab.
- Acoustic analysis for Part B uses the independent [Pocket Sound Lab](https://jalam1001.github.io/pocket-sound-lab/). Its capabilities are not rebuilt here.

## Audio safety

E.01 defaults to 25% volume (gain 0.05). E.02 defaults to 10% volume in all three modes (gain 0.05). Single tone: gain = volume × 0.5 (max 0.5). Dual: each tone is scaled by amplitude/2 so the sum stays within ±1 before a master gain capped at 0.5. Pulsed: a 0–1 square gate times master gain = volume/200 (max 0.5).

Research and education instrument, not a medical device. No diagnostic or therapeutic claims.

## Related

[Virtual Light Panel](https://jalam1001.github.io/virtual-light-panel/) · [Pocket Sound Lab](https://jalam1001.github.io/pocket-sound-lab/) · [Human Vitality & Healthspan](https://jalam1001.github.io/human-vitality-healthspan/) · [Javed Alam's Bio](https://jalam1001.github.io/bio/)
