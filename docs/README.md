# Steady docs

Read the functional specification first. It says what Steady 1.0.0 does in every case, with the source file for each number.

| File | What it is |
|---|---|
| `steady-fsd-v1.0.docx` | Functional specification (Thai), the approved issue · named `STEADY-FSD-v1.0-APPROVED.docx` before 2026-12-07 |
| `src/fsd.md` | Working source of the FSD. Edit this file, never the .docx. Version 2.0 (12 chapters: use cases, screens, states, business rules, traceability, open issues) is waiting for approval here |
| `src/build-fsd.js` | Renders `src/fsd.md` into .docx with the cover and the logo colours · usage at the top of the file · `npm install` once in `src/` |
| `src/make-cover.py` · `src/cover.jpg` | Script that draws the cover art, and its output |

**Issuing a new FSD version:** once the owner approves the source, clear `status` in the front matter of `src/fsd.md`, run `node docs/src/build-fsd.js --out docs/steady-fsd-v<M>.<m>.docx`, and keep only the newest .docx in this folder (git keeps the older ones).

The developer guide for the code is [`../steady/README.md`](../steady/README.md).
