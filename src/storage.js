import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const EVENT_FILE = path.join(DATA_DIR, 'event.json');

export function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function saveEvent(data) {
  ensureDataDir();
  fs.writeFileSync(EVENT_FILE, JSON.stringify(data, null, 2));
}

export function loadEvent() {
  try {
    const raw = fs.readFileSync(EVENT_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

export function hasEvent() {
  return fs.existsSync(EVENT_FILE);
}
