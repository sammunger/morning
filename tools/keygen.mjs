// One-off: make key.json (public half only) from a passphrase.
// Usage: MORNING_PASSPHRASE='…' node tools/keygen.mjs
// Changing the passphrase means running this again and re-sealing the brief;
// every device then asks for the new passphrase.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeKey } from './brief-crypto.mjs';

const pass = process.env.MORNING_PASSPHRASE;
if (!pass || pass.length < 12) { console.error('Set MORNING_PASSPHRASE (12+ characters).'); process.exit(1); }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
fs.writeFileSync(path.join(root, 'key.json'), JSON.stringify(makeKey(pass), null, 1) + '\n');
console.log('Wrote key.json');
