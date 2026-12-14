# Kisani Urjaa · Ver 3 importer (Figma plugin)

Builds the Ver 3 design in Figma from `kisani-urjaa-ver3.figma.json`.

## Install (Figma desktop app)

1. Unzip `kisani-urjaa-ver3-figma-plugin.zip` anywhere.
2. In Figma desktop: **Plugins → Development → Import plugin from manifest…** and pick `manifest.json`.
3. Optional but recommended: install the **Plus Jakarta Sans** font (Google Fonts) and, for Indian-language
   text, **Noto Sans Devanagari / Gurmukhi / Gujarati / Oriya / Telugu**. Without them the importer uses Inter.

## Import

1. Open a new, empty Figma design file.
2. **Plugins → Development → Kisani Urjaa · Ver 3 importer**.
3. Choose `kisani-urjaa-ver3.figma.json` and click **Import into this file**. It takes a minute or two.

## What you get

| Page | Contents |
|---|---|
| Cover | Title, notes and an index of every page and section |
| Style guide | Colours (semantic and palette), type scale, corner radii, spacing, elevation, motion and the photo treatment |
| Components | Every component as a Figma component; variants combined into component sets (Button, Text field, Field tile, Date field, Filter button, Navigation…) |
| 01 · Onboarding | 1.1 First launch → 1.2 Set up account → 1.3 Profile setup → 1.4 Log in and recovery |
| 02 · Home | 2.1 Today → 2.2 Weather → 2.3 QR and notifications |
| 03 · Learn | 3.1 Browse → 3.2 Read and watch |
| 04 · Events | 4.1 Find events → 4.2 Event details |
| 05 · FOM orders | 5.1 Order FOM → 5.2 Order details |
| 06 · Bookings | 6.1 Book a field service → 6.2 Booking details |
| 07 · Fields and records | 7.1 My fields → 7.2 Add a field → 7.3 Season records |
| 08 · Me | 8.1 Account → 8.2 Help and legal |

- Each sub-flow is a **Figma section** with its number, name and a one-line note. Screens run left to right in the
  order a farmer meets them, numbered `01 ·`, `02 ·`…, with an arrow between steps. Every list has its empty
  state (and offline state where it applies) beside it.
- Screens are 393 × 852 (iPhone width); long screens are full length.
- Every frame uses **Auto Layout** (direction, padding, gaps and alignment measured from the app). Icons are SVG.
- Colours, text and shadows are **local styles**; colours, radii and spacing are also **variables** (collection
  “Ver 3 tokens”). Screen layers are linked to those styles.
- Photos carry the brand grade as image filters plus the soft-light apricot wash layer.

Re-running the import updates the styles and variables in place and adds the pages again.

## Regenerate the JSON

```bash
npm install
npx vite --port 5199 &                 # the component kit is dev-only
node scripts/figma/capture.cjs         # → dist-figma/kisani-urjaa-ver3.figma.json
node scripts/figma/mock-figma.cjs dist-figma/kisani-urjaa-ver3.figma.json   # importer test without Figma
node scripts/figma/qa.cjs dist-figma/kisani-urjaa-ver3.figma.json          # overlap, wrapping, contrast, shadow checks
```
