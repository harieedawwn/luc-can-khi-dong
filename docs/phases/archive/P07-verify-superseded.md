Status: TODO
Needs: P02, P03, P06
Touches: only files with confirmed defects
Model: Sonnet 5.5 · high — independent verify pass (the builders don't grade their own work)
Chain: no
Deploy: yes · Screenshots: ≤12, 2 contact sheets
Read: docs/source-docs/MASTER_SPEC.md (all), docs/spec/notes.md, docs/DESIGN.md (Bans), all docs/phases/*.md Done-when lists, skill web-ui-multidevice (device checker)

## Do
Report only spec gaps, missing edge-case tests, correctness or data-loss bugs. Skip style. Paste the command output that proves each claim. Then fix what you found (small fixes inline; anything big → new phase file).
Checklist: 10 bugs of MASTER_SPEC §5; header rules at 5 viewports + Zalo/Facebook in-app UA; rotate overlay; fullscreen on Android Chrome emulation; reload-new-version flow end to end on the deployed Pages URL; tiers (SwiftShader = low, governor recovers); decimal comma everywhere visible; no glyph icons; no grids behind stages; physics fingerprints; 0 console errors in a 2-minute scripted session on both tabs.
## Done when
- [ ] Every checklist item has PASS with evidence or a fix commit.
- [ ] CI green on main, Pages URL serves the new version.json.
## Log
