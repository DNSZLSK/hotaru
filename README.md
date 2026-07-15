# Hotaru 蛍

A minimalist Lights Out puzzle. Tap a cell to flip it and its four cardinal
neighbours; turn every light off to win. Firefly / Japanese-night theme,
installable as a PWA and playable offline.

## Features

- 30 progressive levels, 4×4 to 7×7, each with a computed par and a 1–3 star rating
- Hint button that highlights an optimal move
- Endless mode, undo, locally saved progress
- Background music and night ambience with per-channel volume settings

## Development

```bash
npm install
npm run dev             # dev server
npm run dev -- --host   # expose on your LAN to try it on a phone
npm run build           # production build to dist/
npm run preview         # serve the production build
```

## How it works

Each level is a reproducible seed scrambled from a solved board, so it is always
solvable by construction. A Gaussian-elimination solver over GF(2) computes the
minimum number of moves (the par) and powers the hints.

## Stack

Vite · React · TypeScript. No backend; everything runs client-side.
