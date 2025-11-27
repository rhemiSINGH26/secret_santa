# ✅ Deployment Checklist - Secret Santa Static Site

## Pre-Deployment Verification

### 1. Check All Required Files Exist
- [ ] `public/index.html` ✓
- [ ] `public/app.js` ✓
- [ ] `public/styles.css` ✓
- [ ] `public/assignments.json` ✓
- [ ] `public/generate.html` (optional - for regenerating)
- [ ] `public/generator.js` (optional - for regenerating)
- [ ] `render.yaml` ✓

### 2. Verify assignments.json
```bash
# Check if file exists and has content
ls -lh public/assignments.json
cat public/assignments.json | head -20
```

Expected structure:
```json
{
  "event": { "name": "...", "date": "...", "budget": "...", "message": "..." },
  "users": [ 
    { "id": 1, "name": "...", "username": "...", "salt": "...", "iv": "...", "ct": "..." }
  ]
}
```

### 3. Test Locally
```bash
cd /home/rhemi/secretsanta
python3 -m http.server 5173 --directory public
```

Then visit: http://localhost:5173

Try logging in with one of your test accounts.

### 4. Verify render.yaml Configuration
```bash
cat render.yaml
```

Should show:
```yaml
services:
  - type: web
    name: secretsanta
    env: static
    plan: free
    buildCommand: ""
    staticPublishPath: public
    autoDeploy: true
```

## Deployment Steps

### Option 1: Deploy to Render

1. **Initialize Git (if not done)**
```bash
cd /home/rhemi/secretsanta
git init
git add .
git commit -m "Static Secret Santa site ready for deployment"
```

2. **Create GitHub Repository**
   - Go to https://github.com/new
   - Name: `secretsanta` (or whatever you prefer)
   - Don't initialize with README
   - Click "Create repository"

3. **Push to GitHub**
```bash
git remote add origin https://github.com/YOUR_USERNAME/secretsanta.git
git branch -M main
git push -u origin main
```

4. **Deploy on Render**
   - Go to https://dashboard.render.com
   - Click "New +" → "Static Site"
   - Connect your GitHub account
   - Select the `secretsanta` repository
   - Render auto-detects `render.yaml`
   - Click "Create Static Site"

5. **Wait for Deployment**
   - First deployment takes ~2-3 minutes
   - You'll get a URL like: `https://secretsanta-xxxx.onrender.com`

6. **Test Your Live Site**
   - Visit your Render URL
   - Try logging in with test credentials
   - Verify snow animation, confetti, and music work

### Option 2: Deploy to Netlify (Fastest)

1. **Drag & Drop**
   - Go to https://app.netlify.com/drop
   - Drag the `public/` folder
   - Done! Instant deployment

2. **Or Connect Git**
   - Push to GitHub (steps above)
   - In Netlify, click "Add new site" → "Import an existing project"
   - Connect GitHub
   - Set **Publish directory**: `public`
   - Deploy!

### Option 3: GitHub Pages

1. **Push to GitHub** (see steps above)

2. **Enable GitHub Pages**
   - Go to repository Settings → Pages
   - Source: Deploy from a branch
   - Branch: `main`
   - Folder: `/public`
   - Save

3. **Access Your Site**
   - URL: `https://YOUR_USERNAME.github.io/secretsanta/`
   - Takes 1-2 minutes to go live

## Post-Deployment

### Share with Family
Send everyone the URL and their credentials:
```
🎅 Secret Santa 2025 🎄

Visit: https://your-site-url.com

Your Login:
Username: [their username]
Password: [their password]

Remember to keep your match a secret! 🤫✨
```

### Test Each Account
- [ ] Login with each user's credentials
- [ ] Verify they see their correct match
- [ ] Check that animations work
- [ ] Test music toggle

### Monitor
- Render/Netlify provide analytics
- Check for any errors in deployment logs
- Users can access 24/7 - it's just static files!

## Troubleshooting

### Issue: "Could not load assignments"
**Solution**: Make sure `assignments.json` is committed and pushed to GitHub

```bash
git add public/assignments.json
git commit -m "Add assignments data"
git push
```

### Issue: "Incorrect password" for all users
**Solution**: Regenerate assignments.json with correct passwords

1. Open `public/generate.html` locally
2. Use your setup from `sample/frontend_setup.json`
3. Generate new assignments
4. Replace `public/assignments.json`
5. Commit and push

### Issue: Styles not loading
**Solution**: Check that `styles.css` is in the `public/` folder and committed

### Issue: 404 on deployment
**Solution**: Verify `render.yaml` has `staticPublishPath: public`

## Security Notes

✅ **What's Secure:**
- Each user's recipient is encrypted with their password (PBKDF2 + AES-GCM)
- 100,000 iterations make brute-force attacks impractical
- Even with access to `assignments.json`, you can't see matches without passwords

⚠️ **Remember:**
- Passwords are NOT recoverable (by design)
- If someone forgets their password, you'll need to tell them their match manually
- Keep a backup of the original setup JSON in case you need to regenerate

## Success! 🎉

Your Secret Santa site is now:
- ✅ 100% Frontend (no backend required)
- ✅ Secure (encrypted with Web Crypto API)
- ✅ Beautiful (professional festive design)
- ✅ Deployed (accessible to everyone)
- ✅ Free (static hosting costs nothing)

**Enjoy your Secret Santa exchange! 🎅🎄✨**
