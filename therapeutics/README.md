# E04 — Auditory Therapeutics (structure)

Deployed entrance: https://jalam1001.github.io/virtual-sound-lab/therapeutics/

Reached from the Therapeutics tab (index.html#therapeutics) through the "Open E04" launch card. The four top-level tabs are unchanged.

| Page | Path |
|---|---|
| Entrance (supplied poster at the top) | index.html |
| 01 — Science of Sound and Healing | sections/01-science-of-sound-and-healing/ — published (E04.01, with assets/poster.png) |
| 02 — Music as Medicine | sections/02-music-as-medicine/ — published (E04.02, with assets/poster.png, stored once) |
| 03 — Frequency and Vibrational Therapeutics | sections/03-frequency-and-vibrational-therapeutics/ — published (E04.03, with assets/poster.png, stored once) |
| 04 — The Human Voice as a Therapeutic Instrument | sections/04-human-voice/ — published (E04.04, with assets/poster.png, stored once) |
| 05 — Sound, Sleep and Restoration | sections/05-sound-sleep-and-restoration/ |
| 06 — Traditional and Cross-Cultural Sound Healing | sections/06-traditional-and-cross-cultural-sound-healing/ |
| 07 — Personalized Sound Therapeutics | sections/07-personalized-sound-therapeutics/ |
| Shared research database (81 records: 37 archive entries + 44 evidence records) | E04-auditory-therapeutics-research.html |

Sections 01–04 are published; sections 05–07 are placeholders ("Planned") to be replaced one at a time; keep each folder name so its URL stays stable.

## Sources and rebuild

- source/e04-structure/ and source/e04-structure.zip — the supplied structure, verbatim. STRUCTURE-README.md is its README.
- assets/e04-auditory-therapeutics-poster.png — the supplied poster (1536 × 1024), unchanged; -768.webp and -1536.webp are responsive copies with the same 3:2 aspect ratio.
- python3 scripts/build_e04.py regenerates the pages. Supplied content is unchanged; the script only adds the poster to the entrance and return links to the Therapeutics tab (and, on the database, back to the E04 entrance).

- source/e04-01/ and source/e04-01.zip — the supplied E04.01 files (PRD.md, index.html, poster.png), verbatim. build_e04.py copies them into sections/01-science-of-sound-and-healing/ unchanged.

- E04.02 (sections/02-music-as-medicine/) is the supplied page and poster, verbatim, stored only there (no copy under source/). build_e04.py leaves it untouched and sets the section 02 entrance card to Available. Its SHA-256 values are recorded in tests/acceptance.js.

- E04.03 (sections/03-frequency-and-vibrational-therapeutics/) and E04.04 (sections/04-human-voice/) are the supplied pages and posters, verbatim, each stored only in its section folder (no copy under source/). build_e04.py leaves them untouched and sets the section 03 and 04 entrance cards to Available. Their SHA-256 values are recorded in tests/acceptance.js. The E04.04 microphone checks (emulated microphone) are run separately, not in the full suite.
