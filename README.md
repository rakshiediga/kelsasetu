# KelsaSetu (ಕೆಲಸಸೇತು) — Local Workers & Home Services Marketplace

A complete, installable **PWA + Android-ready** local workers marketplace built with **React + Vite + TypeScript + Tailwind CSS**, connected to **GitHub + Vercel (Free)** with built-in **Supabase Cloud Sync**, **OpenStreetMap Live GPS**, **Kannada / English Toggle**, and **Razorpay Serverless API**.

## Features Included

1. **Customer Marketplace**
   - Search by trade (`Plumber`, `Electrician`, `Carpenter`, `Painter`, `AC & Appliance`, `Home Cleaning`, `Mason`, `Welding`, `Krushi / Farm Work`, `Other`)
   - **Kannada / English (`EN / ಕನ್ನಡ`)** language toggle
   - **Live GPS Distance (`km away`)** + **OpenStreetMap pin** & Directions link
   - **Active Now Only** & **Verified Only** filters
   - Full worker profile with bio, skills, ratings, reviews & **completed work/service photos**
   - **Online Payment checkout** (UPI, Card, Net Banking, Pay After Work) + booking receipt
   - **My Bookings** tracker with cancel & post-work **star-rating review**

2. **Worker Portal**
   - Full KYC Signup: **Profile Photo**, **Aadhaar Number + Photo Upload**, **Current & Permanent Address**, **Experience**, **Service Sample Photo**, and **Other (Manual Work Entry)** for rural/krushi trades
   - One-tap **Active / Offline Toggle Switch**
   - **Share Live GPS Location** button
   - Incoming bookings workflow (`Accept` / `Decline` / `Start Work` / `Mark Completed`)
   - **My Work & Services** portfolio manager with photo uploads

3. **Admin Panel**
   - KPIs: Total Workers, Active Live, Customers, Gross Volume, Platform Commission
   - **KYC Inspection Modal**: view Aadhaar photo, Aadhaar number, profile photo, current & permanent address before verifying
   - Manage bookings, payments, customers, and dynamic service categories
   - Status badge: **Cloud DB Connected** vs **Local Demo Mode**

## Demo Login Credentials
- **Customer:** `priya@example.com` / `1234`
- **Worker (Plumber):** `ramesh@kelsasetu.in` / `1234`
- **Admin:** `admin@kelsasetu.in` / `admin123`

## Setup Free Cloud Database (Supabase)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** → paste `supabase/schema.sql` → click **Run**.
3. Copy **Project URL** & **anon public key** from **Settings → API**.
4. Add them in **Vercel → Project Settings → Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Redeploy — the Admin panel badge turns green (**Cloud DB Connected**)!

## Enable Real Online Payments (Razorpay)
Serverless endpoints are ready in `api/create-order.ts` and `api/verify-payment.ts`.
Add these in **Vercel → Project Settings → Environment Variables**:
- `VITE_RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`

## Build Real Android `.apk` (Capacitor)
`capacitor.config.ts` is already configured! Run on a machine with Android Studio:
```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap sync
npx cap open android
```
From Android Studio, choose **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
