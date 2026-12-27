# Virtual Sound Laboratory

**Live:** https://jalam1001.github.io/virtual-sound-lab/ · **Release:** v0.1.0

An independent, open scientific web laboratory on the relationship between sound, human physiology, health and vitality. Static HTML, CSS, JavaScript and the Web Audio API — no backend, login, analytics, cookies, registration or stored personal data. Works in current Android, tablet and desktop browsers.

## Modules (top-level tabs)

| Tab | Hash link | Content |
|---|---|---|
| Diagnostics | `#diagnostics` | Auditory system, frequency range and aging, hearing preservation, references · **E.01 — Hearing Range Assessment v1.2** |
| Entrainment | `#entrainment` | Wave mechanics, beating, beat-frequency visualizer, neural oscillations, research findings, references · **E.02 — Acoustic Frequency and Entrainment Laboratory v0.2** (single tone and sweeps, monaural/binaural beats, isochronic pulsed tones) |
| Musical Affinity | `#musical-affinity` | **Module 03 — Musical Affinity** landing page: overview poster, introduction, research workflow, evidence labels; links to Part A — Literature Review and Part B — Laboratory Experiments (deliverables forthcoming) |
| Therapeutics | `#therapeutics` | Scope statement — content and experiments forthcoming |

## Files

- `index.html`, `css/app.css`, `js/app.js` — site shell (visual design follows Virtual Light Panel v0.5.2 with a teal accent).
- `hearing-assessment.html` — E.01 v1.2 with a return bar to `index.html#diagnostics`.
- `dual-frequency-lab.html` — E.02 v0.2 with a return bar to `index.html#entrainment`.
- `source/` — input documents, preserved verbatim (01–05; 01, 04 and 05 updated for E.02 v0.2; 06 is the Module 03 introduction).
- `scripts/build_experiments.py` — regenerates the two experiment pages from `source/` by inserting only the return bar.

## Module 03 — Musical Affinity (Phase 1)

The landing content lives in the Musical Affinity tab (`index.html#musical-affinity`), like every other module. Supporting pages and future deliverables live in `musical-affinity/`:

```
musical-affinity/
├── README.md                     structure, status badges and evidence-label conventions
├── index.html                    redirect → ../index.html#musical-affinity
├── assets/
│   ├── module-03-overview.png    supplied overview poster (original, linked full size)
│   ├── module-03-overview-768.webp
│   └── module-03-overview-1280.webp   responsive copies (srcset)
├── part-a-literature/
│   ├── index.html                Part A — Literature Review (deliverables forthcoming)
│   └── README.md                 planned files: summary.html, literature-review.html, references.html, part-a-overview.png
└── part-b-experiments/
    ├── index.html                Part B — Laboratory Experiments (deliverables forthcoming)
    ├── README.md                 planned files: summary.html, experiments/<id>/index.html, methods-data.html, part-b-overview.png
    ├── experiments/README.md     one folder per experiment report (b01-<slug>/)
    ├── data/README.md            numerical datasets
    ├── scripts/README.md         analysis scripts
    └── plots/README.md           comparative plots
```

- `scripts/build_musical_affinity.py` generates the Part A and Part B pages and the redirect with the shared header, tabs and footer.
- `source/06-module-03-introduction.html` is the supplied introduction, kept verbatim. Its text appears unchanged in the landing tab.
- Acoustic analysis for Part B uses the independent [Pocket Sound Lab](https://jalam1001.github.io/pocket-sound-lab/). Its capabilities are not rebuilt here.

## Audio safety

E.01 defaults to 25% volume (gain 0.05). E.02 defaults to 10% volume in all three modes (gain 0.05). Single tone: gain = volume × 0.5 (max 0.5). Dual: each tone is scaled by amplitude/2 so the sum stays within ±1 before a master gain capped at 0.5. Pulsed: a 0–1 square gate times master gain = volume/200 (max 0.5).

Research and education instrument, not a medical device. No diagnostic or therapeutic claims.

## Related

[Virtual Light Panel](https://jalam1001.github.io/virtual-light-panel/) · [Pocket Sound Lab](https://jalam1001.github.io/pocket-sound-lab/) · [Human Vitality & Healthspan](https://jalam1001.github.io/human-vitality-healthspan/) · [Javed Alam's Bio](https://jalam1001.github.io/bio/)
