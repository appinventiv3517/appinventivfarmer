# Kisani Partner · Figma builder

A Figma plugin that builds the Kisani Partner app in a Figma file. The app data is the `kisani-partner.figma.json` file in this folder; you pick it in the plugin window.

## Install (Figma desktop app)

1. Unzip `kisani-partner-figma-plugin.zip` anywhere.
2. In Figma desktop: **Plugins → Development → Import plugin from manifest…** and pick `manifest.json`.
3. Install the **Plus Jakarta Sans** font (Google Fonts) for exact type. Without it the plugin uses Inter.

## Build

1. Open a new, empty Figma design file.
2. **Plugins → Development → Kisani Partner · Figma builder**. In the plugin window choose (or drop) `kisani-partner.figma.json` from this folder, then click **Build in this file**. It takes a few minutes; keep the plugin window open.
   (The data is a separate file because Figma will not start a plugin whose `ui.html` is several MB.)

## What you get

| Page | Contents |
|---|---|
| Cover | Title, flows and counts |
| Foundations | Colours (semantic and palette), text styles, corner radii, spacing, elevation, motion |
| Components | Every component as a Figma component; variants combined into component sets (Button, Text field, Status tag, Note, Empty state, Error state, Card, Bottom navigation …) |
| Screens | Every screen and state, one **Section per flow** (Launch, Log in, Sign up, Profile setup, Home, Attendance, Tasks, Farmers, Land geo-tagging, Data collection, Bookings, My transactions, Leaderboard, Profile, System states). Screens run left to right in flow order on a fixed grid: 393 px wide, 80 px apart, all top-aligned; sections are stacked 240 px apart |

- Every frame uses **Auto Layout** (direction, padding, gaps and alignment measured from the app). Icons are SVG.
- Colours, text and shadows are **local styles**; colours, radii and spacing are also **variables** (collection “Kisani Partner tokens”). Layers are linked to those styles.
- Screen frames are named `07.03 Task · pending` (flow 07, screen 3).
- Re-running the plugin rebuilds the pages and updates the styles in place.

## Regenerate

```bash
VITE_APP=didi npx vite --mode demodidi --port 5199 &     # the component kit is dev-only
node scripts/figma/capture-didi.cjs                       # → dist-figma/kisani-partner.figma.json
node scripts/figma/bundle-didi-plugin.cjs                 # → dist-figma/kisani-partner-figma-plugin(.zip)
PLUGIN_DIR=figma-plugin-didi node scripts/figma/mock-figma.cjs dist-figma/kisani-partner.figma.json   # test without Figma
```
