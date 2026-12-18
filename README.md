# Christmas Tree Studio

A cozy browser game: pick a tree, decorate it with ornaments, lights, garland, and toppers, then export a PNG. Built with Vite, React, TypeScript, and Tailwind. Hosted on GitHub Pages.

Live path: `https://fullstackslife.github.io/X-mas-tree/`

## Run locally

```bash
npm install
npm run dev
```

Useful scripts:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run preview
```

## Deploy to GitHub Pages

This repo deploys with **GitHub Actions** (not a branch publish).

1. Push to `main` (or run the workflow manually).
2. In the GitHub repo go to **Settings → Pages → Source** and choose **GitHub Actions**.
3. After the workflow finishes, open the Pages URL.

The Vite `base` is set from the git remote repo name (`/X-mas-tree/`) so assets work under the GitHub Pages subpath. `npm run build` also copies `dist/index.html` to `dist/404.html` so refreshes do not break.

## Features

- 5 trees, including the Charlie Brown tree (exactly one ornament, leans when placed)
- 20+ ornaments, light strands, garland, toppers, presents
- Elf on a Shelf addon: 5 elf poses, place anywhere in the scene, **Hide the Elf** button
- Drag and drop on desktop and mobile touch
- Undo / Redo / Clear / Random Decorate / Surprise Me
- Save to `localStorage`, export decorated tree as PNG
- Sound toggle (off by default), cozy music bed and short SFX

## Assets

See `ASSET_CREDITS.md` for image and ElevenLabs credit logging. Total ElevenLabs usage is under the 10,000 credit budget.
