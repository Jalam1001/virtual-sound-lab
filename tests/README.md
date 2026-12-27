# Acceptance tests

Headless Chromium (Playwright) checks for the four tabs, deep links, responsive layout, reference links, the beat visualizer, return navigation, E.01 and E.02 (including Web Audio graph and stereo-channel spectrum checks via an instrumented AudioNode.connect).

    npm i playwright && npx playwright install chromium
    BASE=https://jalam1001.github.io/virtual-sound-lab/ node tests/acceptance.js

Covers Module 03 (Musical Affinity landing, poster, abstract, Part A/B navigation). Optional: LIVE=1 also checks the bio and Human Vitality pages; SHOTS=1 saves screenshots to /workspace.
Headless checks do not replace listening tests on a real Android device with stereo headphones.
