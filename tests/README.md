# Acceptance tests

Headless Chromium (Playwright) checks for the four tabs, deep links, responsive layout, reference links, the beat visualizer, return navigation, E.01 and E.02 (including Web Audio graph and stereo-channel spectrum checks via an instrumented AudioNode.connect).

    npm i playwright && npx playwright install chromium
    BASE=https://jalam1001.github.io/virtual-sound-lab/ node tests/acceptance.js

Covers Module 03 (Musical Affinity landing, poster, abstract, Part A/B navigation). Optional: LIVE=1 also checks the bio and Human Vitality pages; SHOTS=1 saves screenshots to /workspace.
Headless checks do not replace listening tests on a real Android device with stereo headphones.

Module 03 Part A (Phase 2) checks:
- All three pages return 200 and carry the Module 03 · Part A heading.
- The same poster `src` and `srcset` appear at the top of both articles, undistorted, and the poster PNG is served.
- The complete supplied text of both articles is present, every paragraph and heading compared against `source/07`–`08`.
- Author–year citations link to existing reference anchors.
- All 9 table-of-contents anchors resolve, and clicking one scrolls its heading below the sticky header.
- The 3 MathML equations render and fit the page.
- References and back-links work from every page.
- The references page has 20 entries and keeps every supplied URL. External links return 2xx, or are DOIs registered at doi.org whose publishers block automated clients.
- The landing tab is unchanged apart from the Part A badge (SHA-256 of the panel against Phase 1), and the overview poster is unchanged (SHA-256).
- Part B is still Forthcoming, with its infrastructure intact.
- With `SHOTS=1`, screenshots go to `/workspace/vsl-part-a-{short,review,refs}-{mobile,desktop}.png` and `/workspace/vsl-part-a-review-equations-{mobile,desktop}.png`.
