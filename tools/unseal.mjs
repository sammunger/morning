// Debugging aid: decrypt brief.enc.json with the passphrase and print the JSON.
// Usage: MORNING_PASSPHRASE='…' node tools/unseal.mjs [brief.enc.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unseal } from './brief-crypto.mjs';

const pass = process.env.MORNING_PASSPHRASE;
if (!pass) { console.error('Set MORNING_PASSPHRASE.'); process.exit(1); }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const box = JSON.parse(fs.readFileSync(path.resolve(process.argv[2] || path.join(root, 'brief.enc.json')), 'utf8'));
const key = JSON.parse(fs.readFileSync(path.join(root, 'key.json'), 'utf8'));
process.stdout.write(unseal(box, key, pass) + '\n');
