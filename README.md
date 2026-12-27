# GlassBOX 2.0 — Custom Handicraft Atelier

A custom handicraft marketplace built from the [Glassbox Editorial Redesign](https://www.figma.com/design/Q4SA46XlJPVCPtXDhnkiIj) Figma system with React, Tailwind CSS, Firebase Authentication (Google + Email/Password), Cloud Firestore, and an automatic `localStorage` fallback when Firebase keys are not configured yet.

## Features
- **Authentication:** Google Sign-In (`GoogleAuthProvider`), Email/Password sign-up & sign-in, password reset, and public/private profile sync (`users/{uid}` private, `makers/{uid}` public).
- **Customer Workspace:** Publish custom commission briefs with dimensions, materials, deadlines, budget ceilings, and auto-compressed reference photos; compare artisan quotes; approve quotes atomically; track milestones; chat live; complete demo checkout; and submit ratings + written reviews.
- **Artisan Studio:** Browse open requests, filter by category, pass per-artisan (`declinedBy`), submit/edit/withdraw quotes, post workshop progress photos, and manage a public portfolio gallery.
- **Live Notifications:** Unread bell popover with mark-read and direct jump to orders.
- **Security:** Hardened `firestore.rules` (owner-only PII, role/state-gated transitions, quote-amount verification, raster-only data URL guards) and composite `firestore.indexes.json`.

## Local Development
```bash
npm install
cp .env.example .env.local
npm run dev
```

## Connect Firebase (Google Auth + Cloud Firestore)
1. Sign in and create/select a Firebase project:
   ```bash
   npx -y firebase-tools@latest login
   npx -y firebase-tools@latest projects:create glassbox-2 --display-name "GlassBOX 2.0"
   npx -y firebase-tools@latest use glassbox-2
   npx -y firebase-tools@latest firestore:databases:create "(default)" --location="asia-south1"
   npx -y firebase-tools@latest deploy --only auth,firestore
   npx -y firebase-tools@latest apps:create web glassbox-web
   npx -y firebase-tools@latest apps:sdkconfig WEB <YOUR_APP_ID>
   ```
2. Add the 5 `VITE_FIREBASE_*` keys to `.env.local` locally and as **GitHub Repository Secrets** for GitHub Pages.
3. Add `derajkumar.github.io` and `localhost` under **Firebase Console → Authentication → Settings → Authorized domains** for Google Sign-In.
