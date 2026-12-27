# PWA Upload Bundle for GitHub Pages

Target repo: `tnt-40gaming/who-wants-to-be-a-billionaire-multiplayer`
Live game URL: `https://tnt-40gaming.github.io/who-wants-to-be-a-billionaire-multiplayer/online.html`

## Important findings caught on the live site
1. **Root URL is the Privacy Policy:** `https://tnt-40gaming.github.io/who-wants-to-be-a-billionaire-multiplayer/` currently serves the Privacy Policy (`index.html`), while `online.html` serves the actual game. Because of that, `manifest.json` intentionally sets:
   - `"start_url": "/who-wants-to-be-a-billionaire-multiplayer/online.html"`
   - `"id": "/who-wants-to-be-a-billionaire-multiplayer/online.html"`
   - In PWABuilder, analyze **`https://tnt-40gaming.github.io/who-wants-to-be-a-billionaire-multiplayer/online.html`** (not the root URL).
2. **`match-config.js` on GitHub Pages:** The live `match-config.js` currently has `window.MATCH_ORIGIN = '';` (unlike the Android app copy, which points to `https://who-wants-to-be-a-billionaire-multiplayer.onrender.com`). Update it on GitHub Pages if you want players on the GitHub Pages PWA to reach the Render multiplayer backend.

## 1. Upload these files to the root of your GitHub Pages repo
- `manifest.json`
- `sw.js`
- `offline.html`
- `icons/icon-192.png`
- `icons/icon-512.png`
- `icons/icon-maskable-192.png`
- `icons/icon-maskable-512.png`
- `screenshots/lobby-wide.png`
- `screenshots/lock-in-wide.png`

(Do **not** upload `HEAD_SNIPPET.html` or `README_UPLOAD.md` — those are just instructions.)

## 2. Edit `online.html` on GitHub
Paste the contents of `HEAD_SNIPPET.html` inside the `<head>...</head>` section of `online.html` (and optionally `ladder.html`, `vault.html`, and `ranks.html`).

Wait ~1–2 minutes for GitHub Pages to redeploy. Verify these return HTTP 200:
- `https://tnt-40gaming.github.io/who-wants-to-be-a-billionaire-multiplayer/manifest.json`
- `https://tnt-40gaming.github.io/who-wants-to-be-a-billionaire-multiplayer/sw.js`
- `https://tnt-40gaming.github.io/who-wants-to-be-a-billionaire-multiplayer/icons/icon-512.png`

## 3. Package & sign in PWABuilder (Android)
1. In PWABuilder (VS Code or `pwabuilder.com`), enter:
   `https://tnt-40gaming.github.io/who-wants-to-be-a-billionaire-multiplayer/online.html`
2. Click **Package For Stores** → **Android** → **Generate Package**.
3. Under **Signing key**, choose **Create new**.
   - Note: Since you chose a **new** key, use a fresh package ID if you don't own/have the original upload key for `com.billionaire.trivia` (e.g., `io.github.tnt40gaming.billionaire`). Google Play rejects updates signed with a different key.
4. Download the ZIP. Store `signing.keystore`, `signing-key-info.txt`, and your passwords safely **outside** the GitHub repo.

## 4. Upload `assetlinks.json` for full-screen TWA
From the downloaded PWABuilder Android ZIP, upload `assetlinks.json` to:
`.well-known/assetlinks.json`
in the root of your GitHub Pages repo (verify at `https://tnt-40gaming.github.io/who-wants-to-be-a-billionaire-multiplayer/.well-known/assetlinks.json`).
Remember: **do not** upload your `.keystore` or passwords to GitHub.
