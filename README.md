# Morning

Sam's morning brief, published to GitHub Pages and refreshed before 5 am (Adelaide time) each day.

The brief itself is encrypted (`brief.enc.json`). The page asks for a passphrase once on each device and decrypts it in the browser; nothing readable is stored in this repository.

- `index.html` renders the brief
- `key.json` is the public half of the key (safe to publish)
- `tools/seal.mjs` checks a day's `brief.json` against `tools/FORMAT.md` and encrypts it
- `tools/keygen.mjs` makes a new key if the passphrase ever changes

Fonts: Figtree and Source Serif 4, under the SIL Open Font License (see `fonts/`).
