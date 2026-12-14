# Family Expense

Expense tracker for two people. Built with Next.js, Neon Postgres (on Vercel), and Capacitor for Android/iOS.

## Run on this PC
```
npm install
npm run dev
```
Open http://localhost:3000. Without `DATABASE_URL`, it uses a local test database in `.pglite/`.

## Live site (Vercel)
Project `family-expense` on the TEKNOLIKHA team, at https://family-expense-teknolikha.vercel.app.
Environment variables: `DATABASE_URL` (added when Neon is connected), `SESSION_SECRET`, `SETUP_CODE`.

## Install on phones (fastest)
- **Android (Chrome):** open the site → menu ⋮ → *Add to Home screen / Install app*.
- **iPhone (Safari):** open the site → Share → *Add to Home Screen*.

## Android APK
The app inside the APK loads the live site, so new features show up without rebuilding.
- **On this PC:** install Android Studio, then `npx cap sync android` and `npx cap open android` → Build → Build APK(s).
- **In the cloud:** push this folder to GitHub, then Actions → *Build Android APK* → Run. Download the APK from the run's artifacts.

## iOS app
Needs a Mac with Xcode and an Apple Developer account ($99/year) to install on iPhones or publish.
On the Mac: `npm install && npx cap sync ios && npx cap open ios`, then build in Xcode.
Until then, use the iPhone home-screen install above. It works like an app.
