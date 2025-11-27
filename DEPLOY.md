# 🚀 Deploy Your Secret Santa Static Site

Your Secret Santa app is **100% frontend** - no backend required! Here's how to deploy it:

## ✅ What You Have (All Frontend)

- `public/index.html` - Login page with encryption/decryption
- `public/app.js` - Client-side JavaScript (Web Crypto API)
- `public/styles.css` - Professional festive styling
- `public/assignments.json` - Encrypted recipient data
- `public/generate.html` - Browser-based generator
- `public/generator.js` - Assignment algorithm (runs in browser)

**Everything runs in the browser. No server needed!**

---

## 🎯 Deploy to Render (Recommended)

### Step 1: Push to GitHub
```bash
cd /home/rhemi/secretsanta
git init
git add .
git commit -m "Initial commit - Secret Santa static site"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/secretsanta.git
git push -u origin main
```

### Step 2: Create Static Site on Render
1. Go to [render.com](https://render.com)
2. Click **"New +"** → **"Static Site"**
3. Connect your GitHub repository
4. Render will auto-detect `render.yaml`
5. Click **"Create Static Site"**

### Step 3: Done! 🎉
Your site will be live at: `https://your-app-name.onrender.com`

---

## 🌐 Alternative: Deploy to Netlify

### Drag & Drop Method:
1. Go to [netlify.com](https://netlify.com)
2. Drag the `public/` folder to the Netlify drop zone
3. Done! Your site is live

### Git Method:
1. Push to GitHub (see Step 1 above)
2. Connect repository in Netlify
3. Set **Publish directory**: `public`
4. Deploy!

---

## 📄 Alternative: GitHub Pages

### Option 1: Using GitHub Actions
1. Push to GitHub
2. Go to Settings → Pages
3. Source: GitHub Actions
4. Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy Static Site

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to GitHub Pages
        uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./public
```

### Option 2: Manual
1. Push to GitHub
2. Settings → Pages
3. Source: Deploy from branch
4. Branch: `main`, Folder: `/public`
5. Save

Your site: `https://YOUR_USERNAME.github.io/secretsanta/`

---

## 🔒 Important: assignments.json

**Before deploying**, make sure you have:

1. ✅ Generated `assignments.json` using `public/generate.html`
2. ✅ Placed it in the `public/` folder
3. ✅ Committed it to your repository

Without `assignments.json`, users won't be able to log in!

---

## 🧪 Test Locally First

```bash
cd /home/rhemi/secretsanta
python3 -m http.server 5173 --directory public
```

Then visit: `http://localhost:5173`

Test with:
- Username: `rhemi`
- Password: `Rhemi2025!`

---

## ✨ Features (All Client-Side!)

- 🔐 **Encryption**: PBKDF2 + AES-GCM (100,000 iterations)
- ❄️ **Snow Animation**: Canvas-based falling snow
- 🎊 **Confetti**: Celebration animation on reveal
- 🎵 **Music**: Toggle festive jingle bells
- 📱 **Responsive**: Works on all devices
- 🎨 **Professional**: Elegant festive design

---

## 🆘 Troubleshooting

### "Could not load assignments"
- Make sure `assignments.json` is in the `public/` folder
- Check browser console for errors

### "Incorrect password"
- Verify the password in `sample/frontend_setup.json`
- Passwords are case-sensitive

### "Site not loading"
- Check that all files are in the `public/` folder
- Verify `render.yaml` points to `public/` as `staticPublishPath`

---

## 🎁 That's It!

Your Secret Santa site is **purely static** - no backend, no database, no server-side code. Just HTML, CSS, and JavaScript that runs entirely in the browser!

**Share the URL with your family and let the festive fun begin! 🎅🎄✨**
