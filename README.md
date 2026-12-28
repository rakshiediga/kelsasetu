# KelsaSetu (ಕೆಲಸಸೇತು) — Local Workers & Home Services Marketplace

A complete, mobile-friendly **Worker Finder & Home Services** web app built with **React + Vite + TypeScript + Tailwind CSS**, designed for **100% free hosting** on Vercel, Netlify, or Cloudflare Pages.

## Features Included

1. **Customer Marketplace**
   - Search workers by service (Plumber, Electrician, Carpenter, Painter, AC & Appliance, Home Cleaning, Mason, Welding)
   - Filter by location (Indiranagar, Koramangala, Jayanagar, HSR Layout, Whitefield, Mysuru, Hubballi, Mangaluru, etc.)
   - **Use My Location** quick button
   - **Active Now Only** & **Verified Only** filters
   - Full worker profile modal showing bio, skills, ratings, reviews & **completed work/services portfolio**
   - **Booking & Online Payment flow** (UPI, Card, Net Banking, or Pay After Work) with instant booking ID & transaction receipt
   - **My Bookings** tracker with cancel & star-rating review system

2. **Worker Portal**
   - Easy Worker **Sign Up & Login**
   - Prominent **Active / Offline Toggle Switch** — workers can go live or offline anytime with one tap
   - View incoming booking requests (Accept, Decline, Start Work, Mark Completed)
   - Track earnings & completed job counts
   - **My Portfolio / Services Manager** — add & delete completed projects that show up on the worker's public profile
   - Edit bio, visit rate, working hours, location, and skills

3. **Admin Panel**
   - Live platform KPIs (Total Workers, Active Live, Customers, Gross Volume, Platform Commission)
   - **Workers Management** — Verify / Unverify & Suspend / Restore workers
   - **Bookings & Payments Log** — Full view of all bookings, payment methods, and transaction IDs
   - **Customers List**
   - **Service Categories Manager** — Add new categories & hide/show existing ones
   - One-click **Reset Demo Data**

## Demo Login Credentials

You can use the **Try Demo** button inside the Login modal, or enter:
- **Customer:** `priya@example.com` / `1234`
- **Worker (Plumber):** `ramesh@kelsasetu.in` / `1234`
- **Admin:** `admin@kelsasetu.in` / `admin123`

## Run Locally

```bash
npm install
npm run dev
```

## Build for Production

```bash
npm run build
```

## Host for FREE (₹0/month)

### Option 1: Vercel (Recommended)
1. Push this folder to a free GitHub repository.
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → Import your repo.
3. Vercel auto-detects Vite (`npm run build` / output `dist`). Click **Deploy**!
4. Your app gets a free HTTPS URL (`https://your-app.vercel.app`) with SPA routing already configured via `vercel.json`.

### Option 2: Netlify Drop (No GitHub needed)
1. Run `npm run build` to create the `dist` folder.
2. Go to [app.netlify.com/drop](https://app.netlify.com/drop) and drag-and-drop the `dist` folder.
3. Live instantly on a free HTTPS URL!

## Going Production-Scale (Optional Free Upgrades)
Right now, data is stored cleanly in `localStorage` via `src/data/store.ts` so the app works immediately with zero backend setup. When you're ready for multi-device real-time sync & real payments:
- **Database & Auth:** Connect **Supabase** (free tier Postgres + Auth + Realtime) inside `src/data/store.ts`.
- **Real Online Payments:** Plug your **Razorpay** checkout key into `src/components/BookingPaymentModal.tsx`.
