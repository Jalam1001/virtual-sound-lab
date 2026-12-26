# Virtual Sound Laboratory

**Live:** https://jalam1001.github.io/virtual-sound-lab/ · **Release:** v0.1.0

An independent, open scientific web laboratory on the relationship between sound, human physiology, health and vitality. Static HTML, CSS, JavaScript and the Web Audio API — no backend, login, analytics, cookies, registration or stored personal data. Works in current Android, tablet and desktop browsers.

## Modules (top-level tabs)

| Tab | Hash link | Content |
|---|---|---|
| Diagnostics | `#diagnostics` | Auditory system, frequency range and aging, hearing preservation, references · **E.01 — Hearing Range Assessment v1.2** |
| Entrainment | `#entrainment` | Wave mechanics, beating, beat-frequency visualizer, neural oscillations, research findings, references · **E.02 — Acoustic Frequency and Entrainment Laboratory v0.2** (single tone and sweeps, monaural/binaural beats, isochronic pulsed tones) |
| Musical Affinity | `#musical-affinity` | Scope statement — content and experiments forthcoming |
| Therapeutics | `#therapeutics` | Scope statement — content and experiments forthcoming |

## Files

- `index.html`, `css/app.css`, `js/app.js` — site shell (visual design follows Virtual Light Panel v0.5.2 with a teal accent).
- `hearing-assessment.html` — E.01 v1.2 with a return bar to `index.html#diagnostics`.
- `dual-frequency-lab.html` — E.02 v0.2 with a return bar to `index.html#entrainment`.
- `source/` — the five input documents, preserved verbatim (01, 04 and 05 updated for E.02 v0.2).
- `scripts/build_experiments.py` — regenerates the two experiment pages from `source/` by inserting only the return bar.

## Audio safety

E.01 defaults to 25% volume (gain 0.05). E.02 defaults to 10% volume in all three modes (gain 0.05). Single tone: gain = volume × 0.5 (max 0.5). Dual: each tone is scaled by amplitude/2 so the sum stays within ±1 before a master gain capped at 0.5. Pulsed: a 0–1 square gate times master gain = volume/200 (max 0.5).

Research and education instrument, not a medical device. No diagnostic or therapeutic claims.

## Related

[Virtual Light Panel](https://jalam1001.github.io/virtual-light-panel/) · [Human Vitality & Healthspan](https://jalam1001.github.io/human-vitality-healthspan/) · [Javed Alam's Bio](https://jalam1001.github.io/bio/)
