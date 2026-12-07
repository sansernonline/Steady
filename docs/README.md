# Steady docs

Read the functional specification first. It says what Steady 1.0.0 does in every case, with the source file for each number.

| File | What it is |
|---|---|
| `steady-fsd-v2.0.docx` | Functional specification (Thai), the approved issue (2026-12-07) · issue 1.0 lives in git history as `STEADY-FSD-v1.0-APPROVED.docx` |
| `src/fsd.md` | Working source of the FSD (12 chapters: use cases, screens, states, business rules, traceability, open issues). Edit this file, never the .docx. Add `status: รออนุมัติ` to the front matter while a new version waits for approval |
| `src/build-fsd.js` | Renders `src/fsd.md` into .docx with the cover and the logo colours · usage at the top of the file · `npm install` once in `src/` |
| `src/make-cover.py` · `src/cover.jpg` | Script that draws the cover art, and its output |

**Issuing a new FSD version:** once the owner approves the source, clear `status` in the front matter of `src/fsd.md`, run `node docs/src/build-fsd.js --out docs/steady-fsd-v<M>.<m>.docx`, and keep only the newest .docx in this folder (git keeps the older ones).

The developer guide for the code is [`../steady/README.md`](../steady/README.md).
