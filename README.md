# DuitKu — personal offline finance tracker

## Run
```
cd duitku
npm install
npm run dev
```

## Deploy (Netlify — hosts initial files only, app runs offline after)
```
npm run build
```
Publish `dist/`. No env vars, no backend.

## Notes
- Data lives in IndexedDB on-device. Backup via Settings (Tetapan) tab → Export JSON.
- Icons: `public/icon.svg` is the source; generate 192/512 PNGs from it before publishing (any converter) or update the manifest.
