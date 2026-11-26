# Baqsom Hotel: Phase 1 + 2 demo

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
- Role switcher (header): each role sees only its own tools (tabs under the header). The Manager's Staff page lists the permissions table.

## Phase 2 features

- **Front desk**: 14-day booking calendar, room status board (click a room for details), walk-in booking, check-in, check-out (settles the folio and sends a receipt), room move or upgrade with rate difference, rate change, extend stay, guest profiles with notes, folios, night audit with Close day, corporate accounts with an invoice view.
- **Guest portal** (My stay in the header, or /kiosk): pre-check-in, self check-in kiosk, digital key QR (simulated), room service charged to the folio, housekeeping and laundry requests, extend stay (overlap checked), live bill, express checkout, ratings and complaints.
- **Housekeeping**: checkout creates a cleaning task and marks the room dirty. Board by status, floor or staff. A room is sold again only after a supervisor passes inspection. Lost and found register.
- **Restaurant and bar**: menu with sold-out toggle, point of sale (table, takeaway, room), kitchen screen, sales summary.
- **Maintenance**: tickets with priority and technician. An urgent room ticket takes the room out of order (cannot be booked). Repair history per room.
- **Manager**: inventory with low-stock alerts, suppliers, purchase orders and receive goods, staff list, roster, attendance, permissions table, message log, audit log, complaints.

Data lives in one persisted store (src/store.ts, helpers and seed data in src/ops.ts). Tool lists per role: src/pages/staff/tools.ts.

## Demo walkthrough

1. As **Guest**, book a room and pay (Book now). Note the booking reference. Or use the seeded arrival BQS-D4E5F6 / aisha@example.ng.
2. Switch role to **Receptionist** > Bookings > open the booking > **Check in**.
3. Switch to **Guest** > My stay (reference and email) > Room service > order food (charged to the room).
4. Switch to **Restaurant** > Kitchen: move the order to preparing, ready, served.
5. As **Guest** (My stay) use Express checkout, or as Receptionist use **Settle folio and check out**. A receipt appears in the Message log.
6. Switch to **Housekeeping** > Tasks: the room has a cleaning task. Start, mark cleaned, then **Pass inspection**.
7. The room is bookable again (Room board shows it available; the Book page counts it for today).
8. Switch to **Manager**: dashboard totals, audit log, message log and complaints are updated.
## Deploy to Vercel

1. Push the `baqsom-hotel` folder to a Git repository and import it in Vercel.
2. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
3. `vercel.json` rewrites every route to `/index.html`. The app also uses hash routes, so deep links work.
