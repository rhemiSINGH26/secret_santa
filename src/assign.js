import crypto from 'crypto';

/**
 * @typedef {import('./types.js').Participant} Participant
 * @typedef {import('./types.js').Assignment} Assignment
 */

function shuffle(arr) {
  // Fisher-Yates shuffle using crypto random
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const r = crypto.randomBytes(4).readUInt32BE(0) / 0xffffffff;
    const j = Math.floor(r * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Check feasibility quickly: every participant must have at least one allowed recipient
 * @param {Participant[]} participants
 */
function basicFeasible(participants) {
  return participants.every((p, i) =>
    participants.some((q, j) => i !== j && String(q.family) !== String(p.family))
  );
}

/**
 * Build allowed recipients index per giver index
 * @param {Participant[]} participants
 * @returns {number[][]}
 */
function buildAllowed(participants) {
  const n = participants.length;
  const allowed = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue; // no self
      if (String(participants[i].family) === String(participants[j].family)) continue; // no same family
      allowed[i].push(j);
    }
  }
  return allowed;
}

/**
 * Create Secret Santa assignments with constraints (no self, no same-family).
 * Uses backtracking with MRV heuristic and randomization.
 * @param {Participant[]} participants
 * @returns {Assignment[]}
 */
export function assignSecretSanta(participants) {
  if (!Array.isArray(participants) || participants.length < 2) {
    throw new Error('Need at least 2 participants');
  }
  // Normalize family to string to avoid numeric/string mismatches
  const normalized = participants.map(p => ({
    name: String(p.name || '').trim(),
    email: String(p.email || '').trim().toLowerCase(),
    family: String(p.family)
  }));
  const emails = new Set();
  for (const p of normalized) {
    if (!p.name || !p.email || !p.family) throw new Error('Each participant needs name, email, and family');
    if (emails.has(p.email)) throw new Error(`Duplicate email: ${p.email}`);
    emails.add(p.email);
  }

  if (!basicFeasible(normalized)) {
    throw new Error('Constraint infeasible: some participants have no cross-family options');
  }

  const n = normalized.length;
  const allowed = buildAllowed(normalized).map(shuffle); // randomize options per giver

  // Order givers by fewest allowed options (MRV heuristic)
  const givers = Array.from({ length: n }, (_, i) => i).sort((a, b) => allowed[a].length - allowed[b].length);
  const assignedRecipient = Array(n).fill(-1);
  const recipientTaken = Array(n).fill(false);

  function backtrack(pos) {
    if (pos === n) return true;
    const giver = givers[pos];
    // Try recipients in random order but prefer those less popular to reduce dead-ends
    const options = shuffle(allowed[giver]);
    for (const rec of options) {
      if (recipientTaken[rec]) continue;
      assignedRecipient[giver] = rec;
      recipientTaken[rec] = true;
      if (backtrack(pos + 1)) return true;
      assignedRecipient[giver] = -1;
      recipientTaken[rec] = false;
    }
    return false;
  }

  // Try a few attempts with different randomization to escape unlucky orders
  const ATTEMPTS = 50;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    assignedRecipient.fill(-1);
    recipientTaken.fill(false);
    // Re-shuffle allowed options between attempts for more randomness
    for (let i = 0; i < n; i++) allowed[i] = shuffle(allowed[i]);
    if (backtrack(0)) {
      return assignedRecipient.map((recIdx, giverIdx) => ({
        giver: normalized[giverIdx],
        recipient: normalized[recIdx]
      }));
    }
  }

  throw new Error('Failed to find a valid assignment after several attempts');
}
