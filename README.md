# Morning

Sam's morning brief, published to GitHub Pages and refreshed before 5 am (Adelaide time) each day.

The brief itself is encrypted (`brief.enc.json`). The page asks for a passphrase once on each device and decrypts it in the browser; nothing readable is stored in this repository.

- `index.html` renders the brief: a live sky header for where you are, and Today, Week, Mail and News tabs
- `sw.js` and `manifest.webmanifest` let it open from the Home Screen like an app and work offline
- `key.json` is the public half of the key (safe to publish)
- `tools/seal.mjs` checks a day's `brief.json` against `tools/FORMAT.md` and encrypts it
- `tools/keygen.mjs` makes a new key if the passphrase ever changes

Fonts: Figtree and Cormorant Garamond, under the SIL Open Font License (see `fonts/`).
