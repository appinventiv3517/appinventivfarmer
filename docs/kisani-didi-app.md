# Kisani Partner app: what was kept, removed and added

Kisani Partner is the app for Kisani Urjaa's field partners; Kisani Didi is one of its users. It is a separate app in the same repository (`src/didi`, opened at `/#/didi`; code paths keep the `didi` name).

Branding: the Kisani Partner logo (`src/didi/assets/kisani-partner-logo.webp`, client artwork with the background removed) on the splash, the native Android splash, About us and the desktop frame; the log-in header reads "Kisani Partner". Android app name: Kisani Partner (package `com.kisaniurjaa.didi.test` kept so test builds install over earlier ones). Role labels ("Kisani Didi · KD00001", leaderboard, tasks) still say Kisani Didi.
It reuses Ver 3's design system and leaves the Farmer App (`src/d3`) untouched.

## Kept from the Farmer App (Ver 3)

| Area | What is reused | How |
| --- | --- | --- |
| Tokens | Colours, type scale, spacing, radii, shadows, photo grade (`--fj3-*`) | `src/d3/styles/tokens.css` and `base.css` imported as they are |
| Components | Toggle, Chips, SectionTabs, Switch, Counter, TextField, TextArea, Sheet and dialog, Toast, SearchBox, BackButton, Photo, Lottie states | Imported from `src/d3` |
| Path-aware components | Button, IconButton, Row, SectionHead, EmptyState, ErrorState, Skeletons, Screen | Copied into `src/didi/ui` and `src/didi/layout` with `/didi` paths. They still use the Ver 3 CSS modules, so they look the same |
| Motion | Page rise and recede, tab cross-fade, `SWAP`, `stepMotion`, springs, `Cascade` and `Rise` reveals | Same tokens and variants |
| Splash | The same logo, loading bar and ivory glow | Footer reads "For Kisani Didis across India" |
| Onboarding | The full-screen photo welcome, language step, log-in frame, OTP boxes, password fields | Copy rewritten for the Didi role |
| Navigation | The floating dock: same pill, glyph style and selection | Five tabs: Home, Tasks, Farmers, Bookings, Profile. Attendance opens from the Home attendance card only |
| Hero | The Home photo hero with greeting and dateline, plus a card overlapping it | Attendance replaces the weather card |
| Weather | Live Open-Meteo weather with a labelled sample fallback and the spray advice | Shown as a farming tip for her farmers |

## Removed or not carried over

- **Farmer journeys:** Order FOM, Book a service, Requests, season records (forms), Add a field, Learn (news, videos, guides), Events, Machinery, Ask Didi voice.
- **Sign-up:** Kisani Didis are set up by Kisani Urjaa, so they only log in (Partner ID and password, or mobile OTP) and can reset the password. There is no account creation or three-step profile setup.
- **The centre New key in the dock:** a Didi's quick actions (attendance, her QR code) sit on Home instead.
- **Scanning farmer QR codes:** removed on request. The Didi shows her own QR code instead.
- **Desktop direction switcher:** the Kisani Didi build bundles only this app.

## Added for the Kisani Didi role

| Module | Screens and states |
| --- | --- |
| Home | Greeting by time of day, name, date, notifications with unread count, language switch (replaces the profile initials; Profile stays in the dock). Attendance card with Check in and Check out. My QR code. Tasks overview (pending, in progress, in review) with a "needs your action" alert. Farmers preview with the not-verified count. Bookings: count awaiting a decision and the latest update. Weather and tip. Transactions summary. Leaderboard (mandal, state or national) |
| My Tasks | Pending, In progress and Closed tabs, with a filter sheet (status within the tab, due-date range). Statuses: Pending, In progress, In review, Approved, Rejected, Resubmitted, Lapsed, Removed. Details, actions and forms: see "Tasks and events from the live-app videos" below. Progress details: every update with date, count, files, approval or rejection, rejection reason and admin remarks; Add more progress or Resubmit. Demo builds can approve or reject a task in review from its screen (marked Prototype only) |
| Farmers | Search by name, ID, village or phone. Filter sheet: verification, profile status (All, Profile incomplete, Complete), village, registered date range. Each card carries a Verified or Unverified tag; verified farmers also get a green badge. Verification filter: All, Verified, Unverified. Farmer details show “The farmer is unverified” with Verify now, which opens the Verify farmer sheet: Verification method (required: Physical verification or Telephonic verification), Remarks (optional, 0/500), Cancel and Submit (disabled until a method is chosen). Once verified, the details show the method, date, who verified and the remarks. Cards with ID, phone, village and completion ring. Details in Overview, Land & crops and Address tabs: completion steps, personal details, active crops, land with a geo-tag outline and coordinates, full address. Loading, empty, error and not-found states |
| Land geo-tagging | Each land is Geo-fenced (boundary drawn), Geo-tagged (location pinned) or Not geo-fenced. Farmer overview: Geo-tag land card with counts and Tag now. Land & crops: status tag per land, Tag this land / Draw land boundary / Redraw boundary, and a filter (status, crop multi-select). Map screen (illustrated aerial map in the prototype; the real app uses satellite tiles and GPS): GPS accuracy, the farmer's lands with pins and boundaries, Go to land, my location, zoom, a swipeable card per land. Geo-tag and Draw boundary need you within 10 m of the land, else a message shows the distance (with a demo Walk there). Draw boundary: tap corners, Undo, Clear, live area in acres against the farmer's entry, Save boundary |
| Attendance | Live clock. Check in and out with a selfie and location. Worked hours. The last two attendance days only (no calendar or monthly stats, on request) |
| My QR code | The Didi's own QR code (holds `kisaniurjaa:didi:<Partner ID>`), name, cluster and Partner ID, shown large to be scanned. Drawn by a small built-in encoder (`src/didi/lib/qr.ts`), no extra package |
| Check in / Check out | A selfie (front camera) and the phone's location are both required before confirming, and are saved with the day's record. If location is off: Try again; the demo build also offers a clearly labelled sample location |
| Transactions | Totals for the chosen range. Filters by range and status. List and detail with reference copy and a link to support |
| Leaderboard | Mandal (her own, Buldhana), State (Maharashtra) or National, and This month or All time. Sample ranks stand in for Kisani Urjaa records. Podium for the top three. Her own row highlighted, or pinned below the list when she isn't in it |
| Farmer data collection | From Farmer details → Data collection forms (also a summary card on Overview). Form cycles follow one crop on one plot through 8 steps: Land Preparation, Sowing & Transplantation, Intercultivation, Water, Nutrient, Pesticide, Harvest, Transportation. One cycle in progress at a time; steps are filled in order. A new cycle starts at Land Preparation with land and crop chosen from the farmer's land. Steps 3–8 hold several forms (add, collapse, delete with confirmation). Pickers open as bottom sheets. Totals are worked out from the entries, each with an info button that says how. Each submitted step can be viewed (only filled fields, grouped) and edited; last updated by and at are kept. Fields follow the design PDF; option lists for Preparation type and Nutrient application method were not in it and are placeholders to confirm |
| Sign up and profile setup | From Login → Sign up (per the Kisani Partner onboarding design). Mobile number (invalid-number toast; already-registered check), OTP with 3 tries per code and resend after 60 s, Verified successfully, Create User ID (English only, info tip), Create password with confirm (mismatch toast), Thanks for joining. Then Profile details in 3 steps with a progress header (20%, 45%, 75%, 100%): 1 Basic — KYC document (Voter ID, Driving Licence, Kisan Card, Ration Card), front and back scans with preview, delete, missing-side and unreadable-file errors, ID number, full name, gender, date of birth; 2 Address — complete address, pincode fills state and district (sample pincode table: 443xxx, 444xxx), mandal and village pickers with search and Other; 3 Personal — profile photo, father or spouse name, alternate mobile (info tip), email, highest education. Submit → Thanks for joining, review in 24–48 hours. Logging in again with the new User ID or mobile resumes setup or shows the review screen. Login tabs: With OTP (default) and User ID & Password; the demo login is unchanged |
| Bookings | Straw clearing (baler) bookings for the cluster's farmers. Main tab. Search by booking number or farmer, status chips (incl. Expired), filter sheet (crop multi-select, farmer, visit-date range). Card: farmer and village, land name, crop, booked land size, booking ID, slot date, slot time range, status. Details: summary (crop and land, status, land size, crop, slot date and time, booked on, booking ID, created by Farmer / Kisani Didi / Admin), rejection reason and remarks, crop schedule (sowing and harvest date), land address details with Open in map, farmer information with call, assigned operator with call and each job's status (Slashing, Raking, Baling, Trolley) and due date, farmer cancellation reason |
| Notifications | Categories: new task, deadline, review, farmers, bookings (with the booking number, opening the booking), attendance, payments, announcements. Read and unread, mark all read, filters, and tapping opens the related screen |
| My transactions | Two tabs. Transactions: credited total, payment count and last credited date; period All time or Year (pick the year); payment list and detail (no status: every record is a credit). Bank accounts: list (account ending in ····, bank, IFSC, Primary tag), add more than one account (account number, holder name, bank, branch, IFSC, with checks and a duplicate check; optional Make primary), each account's details with Make primary and Remove (not for the primary account) |
| Weather | From the Home weather card (View all): place and source, temperature, condition, feels like, humidity, wind, rain, tip for farmers, next 12 hours, next 7 days; sample forecast with Try again when live data can't be reached |
| Profile | Profile card with role, Partner ID, farm manager and completion (no identity-verification tag, banner or row). My profile: Personal, Contact (mobile), Additional details (father's or spouse's name, family member's mobile, email, highest education; editable), Farm manager with call, Work area; edit and photo. Notifications on/off switch. Language, password, text size, About, Privacy policy with Delete account (confirm, then the account is cleared and the app returns to the welcome screens), Terms, FAQs, Contact, Log out |

## Rules kept to

- **Business rules:** none are invented.
  - Payments, scores and ranks are shown as records from Kisani Urjaa; the app does not calculate them.
  - Location at check-in is captured when available and never blocks the Didi.
  - Proof is optional at submission; the confirmation says when none is attached.
  - Privacy and Terms are marked as placeholder summaries.
- **Sample data:** dated relative to today, so the prototype always looks current. It is shared with the Farmer App story:
  - The Didi is Sumita Kumari (KD00001), the same Kisani Didi the Farmer App shows.
  - Ram Prasad Yadav, the Farmer App's sample farmer, is one of her farmers.
- **Language:** the Didi app is English only for now. Language choice is saved, and Hindi and Marathi need native-speaker review before they are added.
- **Demo login:** Partner ID `KD00001`, password `didi1234`, or mobile `90000 00001` with OTP `123456`.

## Release-ready build (no demo labels)

The app shows no demo, prototype or sample wording. Hand-off notes for developers:

- Test login (hard-coded in `src/didi/data/didi.ts`, `DIDI_DEMO`): User ID **KD00001**, password **didi1234**; or mobile **9000000001** with OTP **123456**. Replace with the real auth API.
- OTP entry is `src/didi/ui/OtpForm.tsx` (the Farmer App form without its prototype note).
- Weather: if Open-Meteo can't be reached, Home and the Weather screen say it isn't available, with Try again. No made-up forecast is shown.
- Land geo-tagging: the map is illustrated and your position is placed at the chosen land (`me` in `LandTagging.tsx`). Wire it to device GPS and satellite tiles; the 10 m rule and its message are already in place.
- Attendance check-in needs the phone's location; there is no sample-location fallback.
- Task reviews and farmer data come from sample data in `src/didi/data/*`; replace with the Kisani Urjaa APIs. Loading and error states are simulated in `useLoad` (`src/didi/ui/Kit.tsx`).

## Aligned with the reviewed Figma file (24 Dec 2026)

The Kisani Didi screens now follow the manual edits in the "Kisani Partners (KD)" Figma file. Where this section and the tables above differ, this section is current. Weather is deliberately unchanged.

- **Tasks:** the long description is gone from Task details. Proof is photos and videos only (no file upload).
- **Farmer overview:** profile completion is a % in the header card. The Geo-tag land, Profile completion and Active crops cards are removed.
- **Land & crops:** Current area with an expandable Area history (Farmer, K.D., Admin · Current), Crops count with a Crops on this plot page, Location and View on Map open Google Maps, one Geo-Tag/Geo - Fence Land button.
- **Land geo-fencing map:** one land card at a time (swipe for the next), one button, no Go to land. Once land is geo-fenced a Kisani Didi can't redraw it. The Farm Manager can't draw at all (see below).
- **Address:** View on Map replaces the list of coordinates.
- **Data collection:** Complete address replaces Survey no.
- **Bookings:** no "Straw clearing" label, intro or info note.
- **Transactions and Leaderboard:** no info note on All time and State. The payment reference is shown as the Transaction ID; Related task is removed.
- **Profile:** My profile shows photo, name, ID and % in one card, with no checklist. Contact us has the client's text, support hours and the message form.
- Shared screens change for the Farm Manager too.

## Farm Manager review changes (24 Dec 2026)

- **Home:** the line under the greeting shows only the district. The Kisani Didi section has See all, which opens a searchable list (`/didis`).
- **Attendance:** work type is On designated or On deputation; deputation asks for a mandal. After check-in the card shows the filled record (work type, mandal, KM reading, location, photos). Past days open the same record.
- **Farmers:** Overview, Land & crops and Address are the Kisani Didi screens. The Farm Manager views land but can't tag, draw or redraw. Total land shows in the farmer header for both roles, added up from current areas. The village filter matches any picked village, together with the other filters; the picked villages show above the list.
- **Kisani Didi details:** events filter by status and date and open a view-only event page.
- **Bookings:** New booking (Farm Manager only): Select KD, Select Farmer, land, crop, area, slot date and time, notes. It goes to Kisani Urjaa as Awaiting approval, created by Farm Manager.
- **Tasks:** see the next section.
- **Notifications:** no payments for the Farm Manager.
- **My profile:** one screen for both roles.
- **To confirm:** the deputation mandal list.

## Tasks and events from the live-app videos (24 Dec 2026)

`actionsFor` (`src/didi/data/tasks.ts`) is the one place that decides what a task allows.

- **Both roles:** no Start task. Add progress needs a photo or video (max 5; JPG, PNG or MP4; 30 MB each), the target completed and notes; Save progress stays off until all are there. Saving moves a pending task to In progress. Submit for approval is on Task details.
- **Kisani Didi:** Task or Event type, progress bar, due and assigned dates, score, target completed and Amount up to. Statuses include Removed.
- **Event tasks (Kisani Didi):** the action is Create event (`/tasks/:id/events/new`), as many times as needed. Title, date, start and end time (59 minutes' notice, end after start), villages, participants from those villages, optional location from the phone's GPS. Event details (`/tasks/:id/events/:event`): location with Open in Map, date, timings, villages, participants, interested and not interested farmers, Cancel event.
- **Farm Manager:** tasks only, with target and score but no amount or progress bar. Saved progress is one entry that stays editable until submitted. A lapsed task can still take progress for 7 days, then it is closed. The Farm Manager sees a Kisani Didi's events but can't change them.
- **Events** live in the store (`events`), so an event a Kisani Didi creates also shows on the Farm Manager's Kisani Didi details.
- **To confirm:** how an event becomes Completed and when it counts towards the task's target. Creating one leaves the target unchanged.

## Farm Operator role (25 Dec 2026)

Built from the live-app video. The operator is Arpit Verma (`OP00001`), who is already the assigned operator on the Kisani Didi's sample bookings. Data and rules: `src/didi/data/operator.ts`; sign-in for every role: `src/didi/data/accounts.ts`.

- **Same as the other roles:** onboarding, log in, forgot password, profile, notifications, language, weather. Profile has no payouts or leaderboard. FAQs are about bookings.
- **Tabs:** Home, Bookings, Attendance, Profile. **Home:** attendance, My QR code, weather, Booking overview (pending and completed), My bookings.
- **Bookings:** Pending, In progress and Others (completed, cancellation requested). Details: dates, process assigned with each status, progress timeline with totals, photos, crop dates, land address with Open in map, farmer and Kisani Didi with call buttons.
- **Check in and out (`/bookings/:id/visit`):** check-out records process type, Already completed, hours, acres, fuel, notes, tractor or vehicle number, equipment number and up to 5 photos.
- **Status comes from the visits:** a process is complete when its acres reach the booked land; a booking is complete when all its processes are. Kisani Didi and Farm Manager booking details show the operator's progress.
- **Attendance:** work type (mandal on deputation), selfie, location with a map. No fuel photo or KM reading.
- **My complaints (Profile, 28 Dec 2026, from the second video):** tickets with issue type, Open or Resolved, the O&M person with WhatsApp and call, and date; filter by status, issue type and date. Raise a complaint (`/complaints/new`): issue type is required; machinery also needs the mandal and location and offers the mandal's O&M people; Other needs a description. If the phone can't share its location, the place can be typed. Rules: `src/didi/data/complaints.ts`.
- **Feedback (Profile):** comments, star rating, photos and videos.
- **Farm Manager too (28 Dec 2026):** My complaints and Feedback are the same screens, with the Farm Manager's own tickets and a Complaint assigned notification. The Kisani Didi has neither.
- Attendance and changed passwords are now kept per role.
- **To confirm (not in the video):** the check-in screen before a visit, the work type options, bales for baling and tons for trolley, what Already completed does, and when a booking completes.

## O&M role (28 Dec 2026)

Built from the live-app video. The O&M person is Vinod Tayade (`ONM00001`). Onboarding and profile are the same screens as the other roles; Profile has no My complaints or Feedback.

- **Tabs:** Home, My Tickets, Profile. **Home:** Tickets overview (all, pending, in progress, resolved) and the latest four tickets.
- **My Tickets:** Open (pending and in progress) and Resolved. Resolved cards show the resolution notes.
- **Ticket details:** who raised it (WhatsApp, call), the 24-hour note, complaint details with Open in maps and attachments. Start working moves it to In progress; Mark as resolved opens Resolution details (notes required, photos and videos).
- **One record:** a ticket is the Farm Operator's or Farm Manager's own complaint, so resolving it shows as Resolved for them too. They see Open until then.
- **To confirm:** the due date is 24 hours after assignment, as the note on the ticket says. The live app's sample tickets had other due dates.

## MTCC role (28 Dec 2026)

Built from the client's design PDF. MTCC people only mark attendance. The demo person is Sanjay Reddy (`MTCC00001`). Onboarding, profile and delete account (Profile → Privacy policy) are the same as the other roles. No complaints or feedback.

- **Tabs:** Home, Attendance, Profile. **Home:** today's check-in card over the photo, this month as a calendar with the Present, Pending, Absent and Not marked counts, and the latest days.
- **Attendance:** the form is on the page: work type, location on a map, selfie, Check in; then a check-out selfie and Check out. A designated location also needs the fuel meter photo and KM reading at check-in, and the KM reading at check-out.
- **Attendance history (`/attendance/history`):** filter by status and date. **Attendance details (`/attendance/:date`):** selfie, place, time and KM reading of each check.
- A day is Pending until Kisani Urjaa approves it. Not marked counts Monday to Saturday.
- **To confirm:** the work type options and which of them need the KM reading (the design shows the form both ways), and that Sunday is off.

O&M Home has the open ticket that is due first over the photo, so both Homes match the other roles.

## Farm Manager in Figma (31 Dec 2026)

All 246 Farm Manager screens and states are on the "Farm Manager" page of the "Kisani Partners (KD)" Figma file, in 17 numbered sections. To rebuild them, or to do the same for another role:

1. `node scripts/figma/capture-fm.cjs` captures the prototype (dev server on port 5199; form photos go in `dist-figma/photos`).
2. `node scripts/figma/pack-figma.cjs dist-figma/farm-manager.figma.json dist-figma/packed` packs the data into SVG files, with `figma-builder.js`.
3. The Figma MCP server uploads those files to the page, runs the builder section by section, and then removes them.
