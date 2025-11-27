import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { assignSecretSanta } from '../src/assign.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const jsonPath = process.argv[2] || path.join(__dirname, '..', 'sample', 'participants.json');
  const raw = fs.readFileSync(jsonPath, 'utf8');
  const payload = JSON.parse(raw);
  const { participants, event } = payload;
  const assignments = assignSecretSanta(participants);
  console.log(`Assigned ${assignments.length} pairs for event: ${event?.name || 'Secret Santa'}`);
  for (const a of assignments) {
    console.log(`${a.giver.name} (${a.giver.family}) -> ${a.recipient.name} (${a.recipient.family})`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
