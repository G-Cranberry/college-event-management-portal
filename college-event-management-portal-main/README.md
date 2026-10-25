# CAMPUSLY — Multi-Page College Event Management Portal

Campusly is a frontend-only college event management and campus engagement prototype built with plain HTML5, CSS3, Vanilla JavaScript and LocalStorage.

## Multi-page structure

```text
CAMPUSLY/
├── index.html              # Sign up (default landing page)
├── signin.html             # Sign in
├── signup.html             # Redirects to index.html
├── firestore.rules         # Firestore security rules to publish
├── home.html               # Home dashboard
├── events.html             # Event discovery + event cards
├── transport.html          # Bus / carpool experience
├── wallet.html             # Digital event wallet + QR passes
├── registrations.html      # My registrations
├── gallery.html            # Event photo gallery
├── scanner.html            # Organizer pass scanner
├── profile.html            # Student / organiser profile
├── create.html             # Organiser create-event flow
├── manage.html             # Organiser management dashboard
├── style.css               # Shared styling
├── script.js               # Shared Vanilla JS logic
├── auth.js                 # Authentication (Firebase or local mode)
├── firebase-config.js      # Paste your Firebase config here
├── SETUP-AUTH.md           # How to enable cloud accounts + Google sign-in
└── README.md
```

## Navigation

Every major page has its own HTML file and uses the same shared navbar. Navigation is handled with normal links between the HTML files rather than replacing all page content inside `index.html`.

## Current prototype

- HTML5
- CSS3
- Vanilla JavaScript
- LocalStorage
- Real authentication: email + password, Google sign-in and password reset (see SETUP-AUTH.md)
- Event search and filters
- Individual/team registration flow
- Digital wallet with QR pass previews
- Real QR passes + organizer scanner (camera via BarcodeDetector, or type the pass ID)
- One account, two modes: switch between Participant and Organizer from the profile menu
- Organizer attendance and certificate tools, notifications for real activity
- Gallery uploads and local demo actions
- Event streak / badges
- Profile dashboard
- Light / dark theme
- Animated background
- Compact radial quick navigation inspired by the provided reference video

## Run

Open `index.html` in a browser (it starts on Sign Up), create an account, or use `signin.html` to sign in. A local server such as VS Code Live Server is recommended for the smoothest demo.

## Prototype note

The project is intentionally frontend-only. Registrations, attendance and certificates are shared between accounts through localStorage, so they only work between accounts used in the same browser until a backend is added. Cloud storage of events and registrations, secure QR validation, cloud storage, notifications and production integrations are future scope.

## Registration forms

Organisers design the registration form for each event (Create Event → *Registration form*, or **Manage → Form** after publishing):

- Add, remove and reorder fields; choose the type (short text, email, phone, number, long text, dropdown) and whether it is required.
- **Full name** and **Email** are always asked.
- For **team** events the same fields are asked for *every* team member: participants pick a team size and get one card per member.
- Organisers see each registrant's (and every team member's) answers under **Manage → Participants**.
- Editing a form later only affects new registrations; existing registrations keep the answers they gave.

## UI update (v2)
- Loading splash on sign in / sign up stays for at least 1.8s (`LOADER_MIN_MS` in `script.js`); sign up now has the splash too.
- New notification bell (ring + count badge) and inbox-style dropdown.
- New profile popover: avatar, role badge, Participant/Organizer slider, links, dark-mode switch, logout.
- Bigger 5-button radial wheel with a decorative dial ring and SVG icons.
- Profile pictures: 16 built-in avatars or upload + crop (stored as `avatar` on the user profile).
- Design layer appended at the end of `style.css` (tokens, buttons, cards, inputs, light + dark), tiny font sizes raised.
- Wallet redesigned as a frosted-glass pocket with fanned, colour-coded pass cards (tap a side card to bring it forward, ▶ opens the QR, swipe / ← → also work), a glossy arrow that follows the pointer, a ticket panel with the QR beside it, stat tiles and an empty state. Code: `renderWallet`, `walletPocketStage`, `setupWalletStack` in `script.js`; styles under "v2 — WALLET" in `style.css`.

## UI update (v3) — Wizarding campus theme
- New `magic.js` (plain JS, no libraries): moonlit castle with flickering windows, flying owl with a letter, golden snitch (tap it!), floating candles, aurora, shooting stars, drifting dust/petals and a wand sparkle trail. Injected on the home hero, sign in / sign up and the loading screen; a faint castle horizon sits behind inner pages.
- Dark mode = midnight castle, Light mode = parchment. Gold buttons, crest logo, Cinzel / IM Fell English fonts (loaded from Google Fonts).
- Organizer colour is now emerald (no orange). Notification badge/dots are ruby for participants and emerald for organizers.
- Notifications: every item is clickable now. Items with a page open it (organizers go to Manage instead of the attendee-only Certificates page); others open a message popup.
- Scene art lives under "v3 — WIZARDING CAMPUS THEME" at the end of `style.css`. `prefers-reduced-motion` turns the animations off.

### v3.1 tuning
- Owl redrawn as a snowy owl (feather-by-feather wings, slow wingbeats, curved glide, letter with wax seal); candles redrawn as real wax candles with melt pools, drips and a soft flickering flame.
- Palette rebalanced: dark mode is deep indigo (no longer near-black), light mode is a richer parchment. All leftover green/sage greys from the old theme were remapped; wallet pocket is burgundy + gold.
- Castle behind inner pages is much larger and now sits behind the content.
- Cursor is a magic wand (glowing tip, brighter on clickable things) with a bigger sparkle trail and a burst on click. Text fields keep the normal text cursor.

### v3.2 final polish
- Dark mode is back on the original midnight-castle palette (`#0b0912` / `#15111d` surfaces, gold lines), softened: lower-opacity gold borders and glows, gentle card depth, faint house-colour tints on the feature cards. Leftover green-grey dark surfaces were remapped to the same palette.
- Light mode keeps the richer parchment but swaps white for soft colour washes (gold, rose, lavender, sage); stat tiles cycle rose / sage / lavender / butter.
- Scene: dusky moon (no bright white), quiet muted candles that fade downward, Hedwig-style snowy owl (white with dark-brown flecks, amber eyes, Hogwarts letter) at ~58% opacity.
- Kept from v3.1: snowy owl, wax candles, bigger castle, wand cursor, burgundy wallet. Edits live in `style.css` (v3.2 section at the end) and `magic.js`.

## v4 — House palette, Hogwarts avatars, brown owl
- **Avatars:** 16 new presets drawn in SVG (`AVATAR_STUDENTS`, `avStudentSVG`, `avMagicSVG` in `script.js`): 12 house students (3 per house, with scarves, robes, glasses, pointed hats) + brown post owl, golden snitch, wand, potion flask. Old saved avatars keep working.
- **Owl:** now a brown owl (tawny wings, cream belly, face disk, amber eyes, ear tufts) in `magic.js`, shown at ~92% opacity.
- **Light theme:** one evenly lit parchment instead of dark→light jumps. Hero is a twilight sky that fades to dusk, footer is Gryffindor maroon, wallet stage / transport banner are plum rather than black, castle behind pages is a faint warm silhouette that fades upward.
- **Dark theme:** midnight-blue castle with maroon glow and gold; feature cards are tinted per house (Gryffindor / Slytherin / Ravenclaw / Hufflepuff).
- **UI polish:** house-coloured top bars on feature cards, softer card shadows, gold scrollbar + focus rings, rounder buttons/cards, event-cover fallback colour while photos load, spacing fix on transport cards.
- All v4 styles live in the last section of `style.css` ("v4 — HOUSE PALETTE & POLISH").

## v4.1 — JavaScript Promises (`promises.js`)
- **Campus Pulse** (home page, below "Your campus, in one place"): 4 simulated async "API" calls, each returns a Promise. Loaded with `Promise.all`, guarded by a 5 s `Promise.race` timeout, written with `async/await` + `try/catch/finally`. "Send owls again" re-runs it.
- **Owl Post** (the "You're in" popup after registering): `new Promise(resolve, reject)` delivery that fails ~25% of the time, auto-retried up to 3 times via `.catch()`, then `.then()` / `.catch()` / `.finally()` update the popup and push a notification.
- `promises.js` wraps `submitRegistration` instead of editing it; the only change in `script.js` is the `<section id="campusPulse">` placeholder in `renderHome()`.

## v4.2 — Profile medal synced with Achievements
- The medal + level you reach in **Achievements** (Bronze ◆ → Silver ★ → Gold ✦ → Legend ♛, based on events attended) now also shows on your profile: on the big profile photo, in the level pill (click it to jump to Achievements), on the navbar avatar, and in the account menu (with the level name).
- One source of truth: `currentMedal()` / `medalPin()` / `renderNavMedal()` in `script.js` read the same `LEVELS` table the Achievements card uses, so they can never disagree.
- Organizer mode shows the ♛ medal, same as the organizer Achievements card.
- Styles: last section of `style.css` ("Profile medal").

## v4.3 — Size, owl, colour
- **Size:** the portal (navbar, page content, footer, modal) is rendered at `--ui-zoom: .85` (≈ browser zoom 85%) on screens ≥ 1100px (`.9` between 1100–1280px). Mobile/tablet are untouched. Tune or disable via `--ui-zoom` at the end of `style.css`. The wand canvas, cursor glow, radial wheel and toasts sit outside the zoom because they use raw pixel coordinates; the card ripple in `script.js` compensates for the zoom.
- **Owl:** redrawn in `magic.js` (`owl()`): front-view brown eagle-owl with facial disc, orange eyes, ear tufts, barred buff underwing, feathered legs and a letter in its talons. Every feather is generated with a seeded RNG. Wings have two joints (shoulder + wrist) with a lagging hand, body lifts on the downstroke. It now glides in the top band above the headline. Animation CSS: "v4.3 — Realistic owl" in `style.css`.
- **Colour:** `--ruby` (italic accent words like "in one place.", "pulse.") changed from bright red `#a3141f` to deep burgundy `#7f2437`; the red "01" number and Campus Pulse icon are softened too.
- **UI:** the featured carousel now hides the details/CTA on the side cards so they read as a clean peek.


## v4.4 — Realistic brown owl (side view)
- The flying post-owl in `magic.js` was redrawn as a realistic brown eagle-owl in profile: faces right, flies left to right, wings beat up and down, letter hangs from its talons.
- Every feather is generated procedurally (asymmetric vanes, notched primaries, barbs, bars, splits), plus mottled ear tuft, tawny facial disc, amber eye, hooked beak, feathered legs and a fanned tail. A darker far wing sits behind the body.
- Split into SVG layers (far wing, letter, body, head, near wing); each is rasterised once and only moved by the GPU, so the wingbeat stays smooth. `prefers-reduced-motion` shows a static pose.
- CSS lives in the `v4.4` block at the end of `style.css`.
