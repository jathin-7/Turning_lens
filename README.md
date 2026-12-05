# Turing Lens: Real vs. Synthetic

An interactive **Apple VisionOS Spatial Glassmorphism** photo-detective club game built with React, Vite, Tailwind CSS, Framer Motion, and a zero-dependency Web Audio synthesizer. Spot whether high-resolution images are authentic camera shots or AI-generated impostors before the countdown expires.

---

## Features

- **Dolby Atmos / IMAX Pre-Roll Intro**: 6.5-second optical aperture intro sequence (`src/components/IntroSequence.jsx`) paired with a synthesized Web Audio soundscape (`src/utils/soundEngine.js`), `Skip Intro` support, `sessionStorage` gate, and a navbar replay button.
- **VisionOS Spatial Glass UI**: Animated aurora mesh backdrop (`src/components/AmbientBackdrop.jsx`), beveled frosted-glass surfaces, mouse-tracked 3D perspective tilt cards (`src/components/SpatialGlassCard.jsx`), and an interactive Bento showcase (`src/components/HeroLandingView.jsx`).
- **Club Team Lobby & Quick Rules**: Compulsory team name registration (`src/components/SetupModal.jsx`) followed by a concise 4-card rules briefing (`src/components/RulesBriefingModal.jsx`) before Round 1 starts.
- **Interactive Inspection Tools**:
  - **2.5x Magnifying Loupe** (`1.8x` / `2.5x` / `3.5x`) with smooth `requestAnimationFrame` cursor/touch tracking (`src/components/ForensicViewport.jsx`).
  - **High-Contrast Edge Lens** using a cached Sobel edge-detection processor (`src/utils/forensicCanvasRenderer.js`).
- **Escalating Tiers & Zero-Negative Scoring**:
  - 5 difficulty tiers (`25s` → `21s` → `18s` → `15s` → `12s`) in `src/data/roundsData.js`.
  - `+100` base points per correct answer + `+25` consecutive streak bonus, with `+0` for wrong or timed-out rounds (zero negative points).
  - Animated green checkmark / red cross reveal badges (`src/components/ResultGlyph.jsx`), pulsing SVG flaw beacons (`src/components/ForensicRevealPanel.jsx`), and final debrief (`src/components/MissionDebriefModal.jsx`).
- **Persistent Leaderboard**: Saves completed team runs to `localStorage` under `turing_lens_leaderboard` and displays rankings in `src/components/LeaderboardDrawer.jsx`.
- **Inline Dev Editor (`?dev=true` or `Ctrl + Shift + D`)**: Click directly on any round image to set `{ x, y }` beacons, edit titles/explanations inline, flip `isSynthetic`, and copy the updated `roundsData.js` module to your clipboard.

---

## Tech Stack

- **Frontend**: React 19, Vite 8, Tailwind CSS v4, Framer Motion, Lucide React
- **Audio**: Zero-dependency Web Audio API synthesizer (`src/utils/soundEngine.js`)
- **Asset Pipeline**: Node.js + `sharp` (`scripts/syncCustomRounds.mjs`)

---

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Build for production
npm run build
```

> **Note (Vite 8 lock error)**: If you see `Found another Vite dev process`, either open the active URL shown in the error or run `npm run dev -- --bypass-lock`.

---

## Adding or Updating Curated Images

1. Drop your images inside `my-curated-images/` with `"ai"` or `"real"` anywhere in each filename (for example: `ai_alley.jpg`, `real_street.png`).
2. Run the sync script:

```bash
node scripts/syncCustomRounds.mjs
```

This clears `public/rounds/`, converts every curated image to optimized `.webp` (`01.webp`, `02.webp`, …), interleaves AI and Real rounds naturally, and regenerates `src/data/roundsData.js`. The UI automatically scales to match the total number of curated rounds.

---

## Project Structure

```text
├── netlify.toml                # Netlify build, SPA redirect & cache config
├── supabase_setup.sql          # Supabase leaderboard table & RLS policies
├── my-curated-images/          # Source AI & Real images for syncing
├── public/
│   ├── favicon.svg             # App optical aperture icon
│   └── rounds/                 # Auto-generated WebP round plates
├── scripts/
│   └── syncCustomRounds.mjs    # Sharp-based WebP converter & roundsData generator
└── src/
    ├── App.jsx                 # Core game state, scoring & leaderboard sync
    ├── components/             # Intro, Hero, Setup, Rules, Arena, Viewport, Reveal & Modals
    ├── data/
    │   ├── roundsData.js       # Auto-generated round deck & beacon coordinates
    │   └── mockLeaderboard.js  # Offline/local fallback entries
    ├── lib/
    │   └── supabaseClient.js   # Supabase client initialization
    └── utils/
        ├── forensicCanvasRenderer.js # Cached Sobel edge-detection processor
        ├── leaderboardService.js     # Cloud + localStorage leaderboard & Realtime sync
        └── soundEngine.js      # Zero-dependency Web Audio synthesizer
```

---

## Deploying to Netlify

1. Run `supabase_setup.sql` once in your **Supabase Dashboard → SQL Editor**.
2. Import this GitHub repository into **Netlify** (`netlify.toml` automatically sets `npm run build` and `dist`).
3. In **Netlify → Site configuration → Environment variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Trigger **Deploy** — the live leaderboard will sync in real time across all player devices.
