// Node script to generate public/assignments.json from a participants JSON
// Usage: node scripts/generate-assignments.js input.json output.json

import fs from 'fs';
import path from 'path';
import { webcrypto as nodeCrypto } from 'crypto';

const crypto = nodeCrypto;

function randInt(max) {
  const u32 = new Uint32Array(1);
  crypto.getRandomValues(u32);
  return Math.floor((u32[0] / 0xffffffff) * max);
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildAllowed(participants) {
  const n = participants.length;
  const allowed = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      if (String(participants[i].family) === String(participants[j].family)) continue;
      allowed[i].push(j);
    }
  }
  return allowed;
}

function assignSecretSanta(participants) {
  const n = participants.length;
  const allowed = buildAllowed(participants).map(shuffle);
  const givers = Array.from({ length: n }, (_, i) => i).sort((a, b) => allowed[a].length - allowed[b].length);
  const taken = Array(n).fill(false);
  const assigned = Array(n).fill(-1);

  function backtrack(pos) {
    if (pos === n) return true;
    const giver = givers[pos];
    const options = shuffle(allowed[giver]);
    for (const rec of options) {
      if (taken[rec]) continue;
      assigned[giver] = rec;
      taken[rec] = true;
      if (backtrack(pos + 1)) return true;
      assigned[giver] = -1;
      taken[rec] = false;
    }
    return false;
  }

  for (let attempt = 0; attempt < 50; attempt++) {
    taken.fill(false); assigned.fill(-1);
    for (let i = 0; i < n; i++) allowed[i] = shuffle(allowed[i]);
    if (backtrack(0)) return assigned;
  }
  throw new Error('Failed to find a valid assignment');
}

function bytesToB64(bytes) {
  return Buffer.from(bytes).toString('base64');
}

async function deriveKey(password, salt, iterations) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), { name: 'PBKDF2' }, false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
}

async function encryptRecipient(recipientName, password, iterations = 100000) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, iterations);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(recipientName));
  return {
    salt: bytesToB64(salt),
    iv: bytesToB64(iv),
    ct: bytesToB64(new Uint8Array(ct)),
    iterations
  };
}

async function main() {
  const inputPath = process.argv[2] || path.join(process.cwd(), 'sample', 'frontend_setup.json');
  const outputPath = process.argv[3] || path.join(process.cwd(), 'public', 'assignments.json');
  const payload = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
  const participants = (payload.participants || []).map((p, i) => ({
    id: i + 1,
    name: String(p.name || '').trim(),
    family: String(p.family || '').trim(),
    username: String(p.username || '').trim(),
    password: String(p.password || ''),
  }));
  if (participants.length < 2) throw new Error('Need at least 2 participants');
  if (participants.some(p => !p.name || !p.family || !p.username || !p.password)) {
    throw new Error('Each participant needs name, family, username, and password');
  }
  const namesUnique = new Set(participants.map(p => p.name)).size === participants.length;
  if (!namesUnique) throw new Error('Participant names must be unique');
  const usernamesUnique = new Set(participants.map(p => p.username.toLowerCase())).size === participants.length;
  if (!usernamesUnique) throw new Error('Usernames must be unique');

  const assignedIdx = assignSecretSanta(participants);
  const usersOut = [];
  for (let i = 0; i < participants.length; i++) {
    const giver = participants[i];
    const recipient = participants[assignedIdx[i]];
    const enc = await encryptRecipient(recipient.name, giver.password);
    usersOut.push({
      id: giver.id,
      name: giver.name,
      family: giver.family,
      username: giver.username,
      salt: enc.salt,
      iv: enc.iv,
      ct: enc.ct,
      iterations: enc.iterations
    });
  }
  const output = { event: payload.event || {}, users: usersOut };
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
  console.log(`Wrote ${usersOut.length} users to ${outputPath}`);
}

main().catch(err => { console.error(err); process.exit(1); });
