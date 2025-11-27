import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import bcrypt from 'bcryptjs';
import cookieSession from 'cookie-session';
import { assignSecretSanta } from './assign.js';
import { sendAssignmentEmails } from './email.js';
import { saveEvent, loadEvent, hasEvent, ensureDataDir } from './storage.js';

dotenv.config();

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Views & static
app.set('view engine', 'ejs');
app.set('views', path.join(process.cwd(), 'views'));
app.use('/static', express.static(path.join(process.cwd(), 'public')));

const PORT = process.env.PORT || 3000;
const SECRET_TOKEN = process.env.SECRET_TOKEN || '';
const SESSION_SECRET = process.env.SESSION_SECRET || 'change-me';

app.use(
  cookieSession({
    name: 'ssess',
    secret: SESSION_SECRET,
    httpOnly: true,
    sameSite: 'lax',
  })
);

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

// Root -> login
app.get('/', (req, res) => {
  res.redirect('/login');
});

// Login page
app.get('/login', (req, res) => {
  const ev = loadEvent();
  res.render('login', { title: ev?.event?.name || 'Secret Santa', error: null });
});

app.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    const data = loadEvent();
    if (!data) return res.status(503).render('login', { title: 'Secret Santa', error: 'Not set up yet' });
    const users = data.participants || [];
    const user = users.find(u => String(u.username).toLowerCase() === String(username || '').toLowerCase());
    if (!user) return res.status(401).render('login', { title: data.event?.name || 'Secret Santa', error: 'Invalid login' });
    const ok = await bcrypt.compare(String(password || ''), user.passwordHash);
    if (!ok) return res.status(401).render('login', { title: data.event?.name || 'Secret Santa', error: 'Invalid login' });
    req.session.userId = user.id;
    res.redirect('/me');
  } catch (e) {
    console.error(e);
    res.status(400).render('login', { title: 'Secret Santa', error: 'Login error' });
  }
});

app.get('/logout', (req, res) => {
  req.session = null;
  res.redirect('/login');
});

app.get('/me', (req, res) => {
  const data = loadEvent();
  if (!data) return res.status(503).send('Not set up yet');
  const uid = req.session?.userId;
  if (!uid) return res.redirect('/login');
  const me = data.participants.find(p => p.id === uid);
  if (!me) return res.redirect('/login');
  const pair = data.assignments.find(a => a.giverId === uid);
  const recipient = data.participants.find(p => p.id === pair?.recipientId);
  res.render('me', { event: data.event, me, recipient });
});

// Protected draw endpoint - requires Authorization: Bearer <SECRET_TOKEN>
app.post('/api/draw', async (req, res) => {
  try {
    const auth = req.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!SECRET_TOKEN || token !== SECRET_TOKEN) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

  const { event, participants, dryRun } = req.body || {};
  const dry = (String(req.query?.dryRun).toLowerCase() === 'true') || Boolean(dryRun);
    if (!Array.isArray(participants) || participants.length < 2) {
      return res.status(400).json({ error: 'participants must be a non-empty array' });
    }

  const assignments = assignSecretSanta(participants);

    if (dry) {
      // For safety, never return the mapping; just the feasibility
      return res.json({ ok: true, assigned: assignments.length });
    }

    // SMTP config from env
    const smtp = {
      host: mustEnv('SMTP_HOST'),
      port: Number(mustEnv('SMTP_PORT')),
      secure: asBool(process.env.SMTP_SECURE || 'false'),
      user: mustEnv('SMTP_USER'),
      pass: mustEnv('SMTP_PASS'),
      fromEmail: mustEnv('FROM_EMAIL'),
      fromName: process.env.FROM_NAME || undefined,
      subject: process.env.EMAIL_SUBJECT || undefined
    };

    const sent = await sendAssignmentEmails(assignments, event || {}, smtp);

    return res.json({ ok: true, sent: sent.length });
  } catch (err) {
    console.error(err);
    return res.status(400).json({ error: err?.message || 'Bad Request' });
  }
});

// Protected setup: seeds users with passwords, runs assignment, persists to disk
app.post('/api/setup', async (req, res) => {
  try {
    const auth = req.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!SECRET_TOKEN || token !== SECRET_TOKEN) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { event, participants } = req.body || {};
    if (!Array.isArray(participants) || participants.length < 2) {
      return res.status(400).json({ error: 'participants must be a non-empty array' });
    }
    // Validate usernames and passwords
    const cleaned = participants.map((p, i) => ({
      id: i + 1,
      name: String(p.name || '').trim(),
      email: p.email ? String(p.email).trim().toLowerCase() : undefined,
      family: String(p.family),
      username: String(p.username || '').trim(),
      password: String(p.password || ''),
    }));
    if (cleaned.some(p => !p.name || !p.username || !p.password || !p.family)) {
      return res.status(400).json({ error: 'Each participant needs name, username, password, and family' });
    }
    // uniqueness checks
    const usernames = new Set();
    for (const p of cleaned) {
      const key = p.username.toLowerCase();
      if (usernames.has(key)) return res.status(400).json({ error: `Duplicate username: ${p.username}` });
      usernames.add(key);
    }

    // Run assignment using name/email/family only
    const assignmentsPairs = assignSecretSanta(cleaned.map(({ name, email, family }) => ({ name, email: email || `${Math.random()}@local`, family })));

    // Build id mapping from names to ids (names must be unique for this mapping)
    const byName = new Map(cleaned.map(p => [p.name, p.id]));
    if (byName.size !== cleaned.length) return res.status(400).json({ error: 'Participant names must be unique for setup' });

    const assignments = assignmentsPairs.map(a => ({
      giverId: byName.get(a.giver.name),
      recipientId: byName.get(a.recipient.name),
    }));

    // Hash passwords and persist
    const participantsPersist = [];
    for (const p of cleaned) {
      const passwordHash = await bcrypt.hash(p.password, 10);
      participantsPersist.push({ id: p.id, name: p.name, email: p.email, family: p.family, username: p.username, passwordHash });
    }

    const data = { event: event || {}, participants: participantsPersist, assignments };
    ensureDataDir();
    saveEvent(data);
    res.json({ ok: true, participants: participantsPersist.length, assignments: assignments.length });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err?.message || 'Setup failed' });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.listen(PORT, () => {
  console.log(`Secret Santa service listening on :${PORT}`);
});

function mustEnv(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env: ${name}`);
  return v;
}

function asBool(v) {
  return ['1', 'true', 'yes', 'on'].includes(String(v).toLowerCase());
}
