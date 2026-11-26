# Baqsom Hotel: Phase 1 demo

Clickable demo of the Baqsom Hotel website, booking and simulated payments. Sample data only, no backend. Data is kept in your browser (localStorage); use **Reset demo** in the header to restore it.

## Install and run

```
npm install
npm run dev
```

Build: `npm run build` (output in `dist/`).

## Theme

Colours live in one place: `src/theme.css` (CSS variables for light and dark mode). `tailwind.config.js` maps them to class names.
Percentages (VAT, service charge, deposit), promo codes, add-ons and the cancellation policy are in `src/settings.ts`.

## Try it

- Promo code: `WELCOME10` (10% off). Any other code shows an error.
- Look up a sample booking: `BQS-A1B2C3` with `chinedu@example.ng`.
- Payments: tick "Simulate failure" to see the failure screen.
- Role switcher (header): Receptionist, Manager and Owner show live bookings and payments. Housekeeping, Restaurant and Maintenance are placeholders for Phase 2.

## Deploy to Vercel

1. Push the `baqsom-hotel` folder to a Git repository and import it in Vercel.
2. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
3. `vercel.json` rewrites every route to `/index.html`. The app also uses hash routes, so deep links work.
