# Secret Santa — 100% Frontend (No Backend)

A static website where each participant logs in with a username/password and the page decrypts their Secret Santa recipient entirely in the browser. No server, no database. The assignment data is stored as encrypted JSON (assignments.json) so nobody can see others’ matches without the correct password.

## Features
- No self and no same-family assignments (works for your 4/3/3 case)
- Private reveal via username/password login (per person)
- End-to-end in the browser using Web Crypto (PBKDF2 + AES-GCM)
- No backend, no API, no database
- One-click deploy as a Static Site (Render, Netlify, GitHub Pages)

## Quick start (local)

1) Generate assignments.json (in your browser)
- Open public/generate.html (just double-click it or use any static server)
- Paste an object like sample/setup.json
- Click Generate, then Download assignments.json

2) Place assignments.json next to index.html
- Copy the downloaded assignments.json into the public/ folder

3) Open public/index.html
- Enter your username/password to see your recipient

Notes:
- Everything happens in the browser - no server required
- Each user needs their username and password to decrypt their match

## Data format (assignments.json)
```json
{
  "event": { "name": "Family Christmas 2025", "date": "2025-12-24", "budget": "$50", "message": "Have fun!" },
  "users": [
    {
      "id": 1,
      "name": "Alice",
      "family": "F1",
      "username": "alice",
      "salt": "base64...",
      "iv": "base64...",
      "ct": "base64...",
      "iterations": 100000
    }
  ]
}
```
Notes:
- The recipient’s name is encrypted per user using PBKDF2 (SHA-256, iterations) + AES-GCM.
- Only the correct password can decrypt and reveal the recipient.

## Deploy on Render (Static Site)

1) Push this repo to GitHub
2) Create a Static Site in Render (render.yaml already configured)
3) Before deploying, add your generated assignments.json to public/
4) Deploy — Render will serve the public/ folder

## Troubleshooting
- If index.html shows "Missing assignments.json", generate and place it in public/
- If someone forgets their password, there's no way to decrypt their recipient — you'll need to regenerate (or share it manually)
- The generator enforces: no self, no same-family (works for 4/3/3 families)

## Static Site - No Backend Required
This is a 100% frontend application. All encryption/decryption happens in the browser using Web Crypto API. No server-side code runs - it's just HTML, CSS, and JavaScript files.

## License
MIT