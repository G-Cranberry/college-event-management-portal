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
    │   ├── qr.js                     # Pure-JS QR generator + BarcodeDetector/jsQR decoder
    │   ├── avatars.js                # 16 preset SVG avatar array (house students & artifacts)
    │   ├── achievements.js           # Levels, medals, and achievement badge definitions
    │   └── certificates.js           # Category-themed SVG certificates & PNG/SVG/poster export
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
    │   ├── Navbar.jsx                # Sticky glass navbar, notifications popover, profile menu
    │   ├── Footer.jsx                # Role-aware editorial footer
    │   ├── QrCode.jsx                # Scannable SVG QR component
    │   ├── RadialNav.jsx             # Concentric radial wheel navigation (wheel/swipe/keyboard)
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
- **Home & Campus Pulse**: 3D featured event carousel, 4 house-accented feature cards, and **Campus Pulse** powered by `Promise.all`, `Promise.race` (5 s timeout), and `async/await`.
- **Events & Registration Flow**: Spotlight carousel, live search & category filters, organiser scope toggle, Individual & Team registration forms with organiser-defined custom fields, and **Owl Post** confirmation delivery (`new Promise` + `.then().catch().finally()` auto-retry).
- **Digital Wallet**: Frosted burgundy-and-gold glass pocket with fanned category-coded pass cards, pointer-tracking arrow, keyboard/swipe controls, scannable QR ticket panel, and full pass modal.
- **Transport**: 4-step college bus reservation wizard, carpool ride offer & request wizards, accept/decline rider management, and organiser transport demand dashboard.
- **Gallery**: Event-scoped photo albums, poster SVG download, local team photo uploads (`FileReader`), deletion for uploaders/organisers, and demo social share actions.
- **Profile, Medals & Avatar Studio**: Synced Explorer levels/medals (Bronze → Silver → Gold → Legend), role-specific achievement badges, edit profile modal, and 16 preset avatars rendered from an array plus drag-and-drop image cropper.
- **Organizer Studio**: Create Event with dynamic Form Builder, Manage Dashboard (Participants, Form Editor, date-gated Attendance, and themed SVG/PNG Certificates), and QR Pass Scanner (`BarcodeDetector` + `jsQR`).
- **Radial Wheel Navigation**: Concentric quarter-circle wheel with mouse-wheel, touch-swipe, and keyboard arrow rotation plus Escape/backdrop scroll lock.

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
