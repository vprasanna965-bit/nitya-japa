# Nitya Japa

A calm, mindful mantra (japa) counter web app and installable **offline-ready PWA** built for mobile, tablet, and desktop.

**Live App:** [https://nitya-japa.cloud.run](https://nitya-japa.cloud.run)

## Features

- **Interactive 108-Bead Mala Ring** — tap anywhere on the ring (or press `Space` on desktop) to count. Supports `27`, `54`, or `108` beads per mala, Undo, Reset Today, soft bead/singing-bowl audio, and optional mobile vibration.
- **Daily Limit & Goal Tracking** — set your daily target by malas or exact bead count with live progress indicators and completion alerts.
- **Progress, Streaks & History** — track current streak, best streak, goals met, lifetime beads & malas, a 14-day bar chart, a 4-week rhythm heatmap, recent daily logs, and streak milestone badges (`1`, `3`, `7`, `21`, `40`, `108` days).
- **Reminders & Notifications** — configure a daily reminder time and custom message, plus individual alert toggles for mala completion, daily goal completion, and streak milestones.
- **Mantra Presets & Custom Mantras** — includes 6 sacred presets with Sanskrit script and meanings, plus up to 20 custom saved mantras.
- **Google Sign-In & Offline Sync** — sign in once with Google; progress caches locally via IndexedDB and syncs automatically across devices when back online.
- **Installable PWA & Responsive UI** — install directly to your home screen with bottom navigation on mobile, balanced 2-column chanting view on desktop, and warm light/dark themes.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm start
```

The server listens on `PORT` (default `8080`), serves the built app from `dist/`, and sets proper `manifest.webmanifest` and no-cache `sw.js` headers for offline updates.

## Android / Orion Store

You can install Nitya Japa directly from [https://nitya-japa.cloud.run](https://nitya-japa.cloud.run) on Android, iOS, and desktop, or download the Android APK from **Releases** (when published) for sideloading or installation via **Orion Store**.

## License

MIT

## Screenshots

| Chant | Progress | Mantras (Dark) | Reminders (Dark) |
| :---: | :---: | :---: | :---: |
| ![Chant](https://raw.githubusercontent.com/vprasanna965-bit/nitya-japa/main/screenshots/chant.png) | ![Progress](https://raw.githubusercontent.com/vprasanna965-bit/nitya-japa/main/screenshots/progress.png) | ![Mantras](https://raw.githubusercontent.com/vprasanna965-bit/nitya-japa/main/screenshots/mantras-dark.png) | ![Reminders](https://raw.githubusercontent.com/vprasanna965-bit/nitya-japa/main/screenshots/reminders-dark.png) |
