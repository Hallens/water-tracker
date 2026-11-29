# Water Tracker (iPhone home-screen app)

A standalone build of the Water Tracker from the Claude design canvas. It installs on an iPhone
from Safari, opens full screen, works offline and keeps your data on the phone.

## Put it online (one time)

**Netlify Drop (easiest)**
1. Go to https://app.netlify.com/drop and sign in (free account).
2. Drag this whole `water-tracker` folder onto the page.
3. Copy the `https://….netlify.app` address it gives you.

**GitHub Pages (alternative)**
1. In GitHub Desktop: File → Add local repository → this folder → create a repository → Publish (untick "Keep this code private" or Pages won't be free).
2. On github.com open the repository → Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)` → Save.
3. After a minute the address is `https://<your-name>.github.io/water-tracker/`.

## Install on the iPhone

1. Open the address in **Safari** (not Chrome).
2. Tap **Share** → **Add to Home Screen** → **Add**.
3. Open **Water** from the home screen. Leave it open for a minute the first time so Drip's clips download for offline use.
4. Reminders: Settings tab → turn on notifications inside the app (iOS 16.4 or newer). They only fire while the app is open or recently used.

## Updating

1. Copy the newest `Main.dc.html` from the design canvas into `src/`.
2. Run `node build.js`.
3. In `sw.js`, change `VERSION` (e.g. `wt-v2`) so phones download the update.
4. Upload the folder again the same way (drag onto your Netlify site's Deploys page, or commit + push in GitHub Desktop).

## Files

- `src/Main.dc.html` – the design-canvas source
- `build.js` – turns it into `index.html`
- `runtime.js` – renders the canvas template with Preact (`vendor/preact.js`, MIT licence)
- `sw.js` – offline cache (including Drip's clips)
- `clips/` – Drip's mood videos, `icons/` – home-screen icons, `fonts/` – Fredoka and Nunito (SIL OFL)
