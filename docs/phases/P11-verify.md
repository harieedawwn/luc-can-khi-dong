Status: CLAIMED 23:14Z 2026-12-16
Needs: P08, P09, P10, P12, P13
Touches: only files with confirmed defects
Model: Sonnet 5.5 · medium — lean verify: mostly scripted checks, fix only confirmed defects (budget-conscious; builders' own Playwright specs already cover layout)
Chain: no
Deploy: yes · Screenshots: ≤12, 2 contact sheets
Read: docs/source-docs/BRIEF-2026-12-17-tinh-gon-ui.md, docs/spec/notes.md (round 2), docs/DESIGN.md, P08–P10 Done-when lists, skill web-ui-multidevice (device checker)

## Do
Report only spec gaps, missing edge-case tests, correctness bugs. Skip style opinions. Paste command output as evidence. Then fix (small inline; big → new phase file).
Checklist: the 9 brief items one by one; both tabs share the skeleton (same card widths, fonts, components — compare computed styles of `.kit-card`, `.kit-seg`, `.kit-btn--primary` across both iframes); header rules at 5 viewports + Zalo/Facebook UA; no clipped/overflowing text anywhere (scan all visible elements); physics fingerprints; 2-minute scripted session per tab with 0 console errors; deployed Pages serves the new version.json.
## Done when
- [ ] Every checklist item PASS with evidence or a fix commit; CI green; Pages updated.
## Log
