// Shared helpers for sealing the morning brief.
// The page holds no plain text: each day's brief.json is encrypted to a public key
// (key.json). Only the passphrase, typed once on each device, can open it.
//
// Scheme: P-256 ECDH with a fresh key per brief, HKDF-SHA256, AES-256-GCM.
// The private key is derived from the passphrase with PBKDF2-SHA256 (600k rounds).
import crypto from 'node:crypto';

export const INFO = 'morning-brief v1';
const N = BigInt('0xFFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551');

const b64 = b => Buffer.from(b).toString('base64');
const b64url = b => Buffer.from(b).toString('base64url');
const unb64 = s => Buffer.from(s, 'base64');
const unb64url = s => Buffer.from(s, 'base64url');

// passphrase -> 32-byte private scalar in [1, n-1]
export function privateFromPassphrase(passphrase, kdf) {
  const raw = crypto.pbkdf2Sync(Buffer.from(passphrase.normalize('NFC'), 'utf8'), unb64(kdf.salt), kdf.iter, 48, 'sha256');
  const d = (BigInt('0x' + raw.toString('hex')) % (N - 1n)) + 1n;
  return Buffer.from(d.toString(16).padStart(64, '0'), 'hex');
}

export function makeKey(passphrase) {
  const kdf = { name: 'PBKDF2', hash: 'SHA-256', iter: 600000, salt: b64(crypto.randomBytes(16)) };
  const d = privateFromPassphrase(passphrase, kdf);
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.setPrivateKey(d);
  const pub = ecdh.getPublicKey(); // 0x04 || x || y
  return { v: 1, curve: 'P-256', kdf, pub: { x: b64url(pub.subarray(1, 33)), y: b64url(pub.subarray(33, 65)) } };
}

function recipientPub(key) {
  return Buffer.concat([Buffer.from([4]), unb64url(key.pub.x), unb64url(key.pub.y)]);
}

function aesKey(secret) {
  return Buffer.from(crypto.hkdfSync('sha256', secret, Buffer.alloc(0), Buffer.from(INFO), 32));
}

export function seal(plainText, key, date) {
  const eph = crypto.createECDH('prime256v1');
  eph.generateKeys();
  const k = aesKey(eph.computeSecret(recipientPub(key)));
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const ct = Buffer.concat([c.update(Buffer.from(plainText, 'utf8')), c.final(), c.getAuthTag()]);
  return { v: 1, date, epk: b64(eph.getPublicKey()), iv: b64(iv), ct: b64(ct) };
}

export function unseal(box, key, passphrase) {
  const me = crypto.createECDH('prime256v1');
  me.setPrivateKey(privateFromPassphrase(passphrase, key.kdf));
  const k = aesKey(me.computeSecret(unb64(box.epk)));
  const all = unb64(box.ct);
  const d = crypto.createDecipheriv('aes-256-gcm', k, unb64(box.iv));
  d.setAuthTag(all.subarray(all.length - 16));
  return Buffer.concat([d.update(all.subarray(0, all.length - 16)), d.final()]).toString('utf8');
}
