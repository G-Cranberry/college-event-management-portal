# CAMPUSLY — React College Event Management Portal

Campusly is a React single-page college event management and campus engagement application converted from the original multi-page HTML/CSS/Vanilla JS portal while preserving all existing features and refining its editorial, subtle Harry Potter-inspired atmosphere.

## Project Structure

```text
├── index.html                        # Vite entry HTML (Google Fonts + root mount)
├── package.json                      # React 19, React Router 7, Vite 6, jsQR
├── vite.config.js                    # Vite build & dev configuration
├── firestore.rules                   # Firestore security rules
├── SETUP-AUTH.md                     # Firebase authentication setup guide
└── src/
    ├── main.jsx                      # React root entry
    ├── App.jsx                       # BrowserRouter, route guards & global layout shell
    ├── context/
    │   ├── AuthContext.jsx           # Session, auth providers, role switching (useContext)
    │   └── PortalContext.jsx         # Events, passes, wallet, transport, gallery, modals, theme
    ├── services/
    │   ├── firebaseConfig.js         # Firebase configuration
    │   ├── authService.js            # Firebase + PBKDF2 local authentication
    │   └── promisesService.js        # Campus Pulse (Promise.all/race) & Owl Post retry Promises
    ├── data/
    │   └── defaults.js               # Default events, gallery items, bus routes, form sanitizer
    ├── utils/
    │   ├── dates.js                  # Event date helpers
    │   ├── profile.js                # Profile completion validation helpers
    │   ├── qr.js                     # Pure-JS QR generator + BarcodeDetector/jsQR decoder
    │   ├── avatars.js                # 16 preset SVG avatar array (house students & artifacts)
    │   ├── achievements.js           # Levels, medals, and achievement badge definitions
    │   └── certificates.js           # Category-themed SVG certificates & PNG/SVG/poster export
    ├── assets/
    │   ├── castle-bg.jpg             # Atmospheric twilight castle backdrop
    │   ├── passbook-closed.jpg       # Weathered dark walnut calfskin book cover texture
    │   └── passbook-open.jpg         # Open antique parchment folio spread
    ├── components/
    │   ├── AmbientBackground.jsx     # Continuous layered background & subtle floating dust canvas
    │   ├── CampusPulse.jsx           # Home Promise telemetry panel (Promise.all + Promise.race)
    │   ├── CrestIcon.jsx             # Heraldic Campusly shield crest
    │   ├── EventCard.jsx             # Interactive tilt/ripple event card
    │   ├── FeaturedCarousel.jsx      # Home hero 3D featured event carousel
    │   ├── SpotlightCarousel.jsx     # Events page 3D spotlight carousel
    │   ├── FormBuilder.jsx           # Dynamic organiser registration form builder
    │   ├── LoadingSplash.jsx         # Atmospheric loading overlay
    │   ├── ModalHost.jsx             # Centralized modal & toast host
    │   ├── Navbar.jsx                # Sticky glass navbar, notifications popover, fortune-globe toggle
    │   ├── ThemeOrbButton.jsx        # Crystal fortune-globe on ornate stand for Light/Dark toggle
    │   ├── Footer.jsx                # Role-aware editorial footer
    │   ├── QrCode.jsx                # Scannable SVG QR component
    │   ├── RadialNav.jsx             # Golden Snitch trigger & concentric radial wheel navigation
    │   └── modals/                   # Event, registration, Owl Post, avatar cropper, wizards, manage
    ├── pages/
    │   ├── SignUpPage.jsx
    │   ├── SignInPage.jsx
    │   ├── HomePage.jsx
    │   ├── EventsPage.jsx
    │   ├── TransportPage.jsx
    │   ├── WalletPage.jsx
    │   ├── RegistrationsPage.jsx
    │   ├── CertificatesPage.jsx
    │   ├── GalleryPage.jsx
    │   ├── ScannerPage.jsx
    │   ├── CreateEventPage.jsx
    │   ├── ManagePage.jsx
    │   └── ProfilePage.jsx
    └── styles/
        └── portal.css                # Unified light parchment & midnight dark theme styles
```

## Preserved Features

- **Authentication & Dual-Mode Accounts**: Sign up (with College, Roll No, Degree, Year, Role) & Sign in (Firebase or PBKDF2 local fallback), plus instant Participant / Organizer mode switching.
- **Homepage Entry & Profile Completion Guard**: Opens directly onto the editorial homepage (`/`), persists profile updates across refreshes, and prompts incomplete profiles before event registration or creation.
- **Events & Registration Flow**: Spotlight carousel, live search & category filters, organiser scope toggle, Solo & dynamic Team registration (add/remove teammates up to the organiser's limit with required `*` fields and strict 10-digit phone validation), and **Owl Post** confirmation delivery (`new Promise` + `.then().catch().finally()` auto-retry).
- **Passbook (`WalletPage`)**: Antique weathered walnut-leather Passbook that opens to a *"I solemnly swear that I am up to no good."* Marauder's Oath & Pass Index spread, followed by passes sorted nearest-upcoming first with concluded events archived at the end, scannable QR leaves, and full pass inspection modal.
- **Transport**: 4-step college bus reservation wizard with animated bus header accent, carpool ride offer & request wizards, accept/decline rider management, and organiser transport demand dashboard.
- **Gallery**: Event-scoped photo albums, poster SVG download, local team photo uploads (`FileReader`), deletion for uploaders/organisers, and demo social share actions.
- **Profile, Medals & Avatar Studio**: Synced Explorer levels/medals (Bronze → Silver → Gold → Legend), role-specific achievement badges, edit profile modal, and 16 preset avatars rendered from an array plus drag-and-drop image cropper.
- **Organizer Studio**: Deep maroon organizer theme, Create Event with dynamic Form Builder, Manage Dashboard (Participants, Form Editor, date-gated Attendance, and themed SVG/PNG Certificates), and QR Pass Scanner (`BarcodeDetector` + `jsQR`).
- **Golden Snitch Radial Wheel, Fortune-Globe Theme Toggle & Magic Wand Cursor**: Concentric navigation wheel triggered by an animated Golden Snitch (`Navigate ✦`), a glowing crystal fortune-globe on an ornate stand for Light/Dark mode switching, and an enchanted magic wand pointer.

## Setup & Run

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   ```
4. Preview the production build locally:
   ```bash
   npm run preview
   ```

> **Auth note**: `src/services/firebaseConfig.js` preserves the repository's Firebase configuration. To run completely offline with local browser-only accounts, set `CAMPUSLY_FIREBASE = null` in `src/services/firebaseConfig.js` (see `SETUP-AUTH.md`).

## REST API (`server/`)

A small Express REST API sits beside the React app. It reads and writes the same Firestore `events`
collection through the Firestore REST API, so `firestore.rules` still enforce ownership and privacy
(write requests forward the caller's Firebase ID token; no secret keys are needed).

```
cd server
npm install
npm start        # http://localhost:4000
npm test         # offline tests (Firestore is mocked)
```

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/health` | – | Service status |
| GET | `/api/events?q=&limit=` | – | List / search events |
| GET | `/api/events/stats` | – | Event, seat and registration totals |
| GET | `/api/events/:id` | – | One event |
| POST | `/api/events` | Bearer token | Create event (`title`, `seats` required; `createdBy` comes from the token) |
| DELETE | `/api/events/:id` | Bearer token | Delete your own event |

Example:
```
curl http://localhost:4000/api/events?q=hack
curl -X POST http://localhost:4000/api/events \
  -H "Authorization: Bearer <FIREBASE_ID_TOKEN>" -H "Content-Type: application/json" \
  -d '{"title":"Coding Contest","seats":30,"venue":"Main Hall"}'
```
Optional env vars: `PORT`, `FIREBASE_PROJECT_ID`, `FIREBASE_API_KEY`.
