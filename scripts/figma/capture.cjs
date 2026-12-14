/*
 * Captures every Ver 3 screen, state and component into one Figma-ready JSON
 * file for the plugin in figma-plugin/.
 *
 *   npx vite --port 5199 &           (dev server: the component kit is dev-only)
 *   node scripts/figma/capture.cjs   → dist-figma/kisani-urjaa-ver3.figma.json
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const BASE_URL = process.env.FIGMA_BASE ?? 'http://localhost:5199/';
const OUT = path.resolve(__dirname, '../../dist-figma/kisani-urjaa-ver3.figma.json');
const ROOT = path.resolve(__dirname, '../..');
const FLOW = 'kisani-urjaa:v3-auth-flow';

/* ---------- states ---------- */
const DEMO = { version: 3, session: { onboarded: true, signedIn: true, verified: true, phone: '9000012345', location: 'skipped', demo: true }, profileDetails: { completed: 3 } };
const with_ = (a, b) => JSON.parse(JSON.stringify({ ...a, ...b, session: { ...a.session, ...(b.session || {}) }, profileDetails: { ...a.profileDetails, ...(b.profileDetails || {}) } }));
const EMPTY = with_(DEMO, { demo: { network: 'normal', emptyData: true } });
const OFFLINE = with_(DEMO, { demo: { network: 'offline', emptyData: false } });
const UNVERIFIED = with_(DEMO, { session: { verified: false } });
const FRESH = null;
const ONBOARDED = { version: 3, session: { onboarded: true, signedIn: false, verified: false, phone: '', location: 'unknown' } };
const ACCOUNT = { userId: 'RamPrasad', phone: '9876543210', passwordHash: '0' };
const HAS_ACCOUNT = { ...ONBOARDED, account: ACCOUNT, session: { ...ONBOARDED.session, phone: '9876543210' } };
const SETUP = (completed, details = {}) => ({ version: 3, account: ACCOUNT, session: { onboarded: true, signedIn: true, verified: true, phone: '9876543210', location: 'skipped', demo: false }, profileDetails: { completed, ...details } });
const FILLED = { didiId: 'KD00001', docType: 'driving-licence', idNumber: 'MH2820210006753', fullName: 'Ram Prasad Yadav', gender: 'male', dob: '1984-03-12', address: '11/24, Aamrapali, near Hanuman temple', pincode: '443303', state: 'Maharashtra', district: 'Buldhana', mandal: 'Buldhana', village: 'Ratanpur', relation: 'father', relationName: 'Paresh Kumar', altPhone: '9123456780', email: 'ram@example.com', education: 'High school' };

/* ---------- helpers for setups ---------- */
const frame = (p) => p.locator('#fj3-frame');
const click = (sel) => async (p) => { await frame(p).locator(sel).first().click(); };
const role = (r, name) => async (p) => { await frame(p).getByRole(r, { name, exact: true }).first().click(); };
const fill = (label, value) => async (p) => { await frame(p).getByLabel(label).first().fill(value); };
const seq = (...fns) => async (p) => { for (const f of fns) { await f(p); await p.waitForTimeout(350); } };

/* ---------- screens, in user-flow order ----------
 * pages → sections (sub-flows) → frames. Frame names start with the step
 * number inside their section, so the canvas reads left to right as a flow.
 */
const DEMO_NO_DIDI = with_(DEMO, { session: { noDidi: true }, profileDetails: { didiId: '' } });
const clickText = (text, exact = true) => async (p) => { await frame(p).getByText(text, { exact }).first().click(); };
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const scrollTo = (y) => async (p) => { await p.evaluate((y) => document.querySelectorAll('#fj3-frame [data-scroll-root]').forEach((e) => e.scrollTo(0, y)), y); };
const bookingStep = (n) => async (p) => {
  const f = frame(p);
  await f.locator('[role="radiogroup"] button').first().click();
  await p.waitForTimeout(300);
  const r = f.locator('[role="radio"]:not([disabled])');
  if (await r.count()) await r.first().click();
  await p.waitForTimeout(300);
  await f.getByLabel('Harvest date').fill(day(-1));
  if (n < 2) return;
  await f.getByRole('button', { name: /^Continue/ }).click();
  await p.waitForTimeout(700);
  await f.locator('[aria-labelledby="fj3-date"] button').nth(4).click();
  await f.locator('[aria-labelledby="fj3-slot"] button').first().click();
  if (n < 3) return;
  await f.getByRole('button', { name: /^Continue/ }).click();
};
const landStep = (n, how) => async (p) => {
  const f = frame(p);
  await f.getByLabel('Field name').fill('Canal field');
  await f.getByRole('textbox', { name: 'Area', exact: true }).fill('2');
  await f.getByRole('button', { name: 'Hectares', exact: true }).click();
  if (n < 2) return;
  await f.getByRole('button', { name: /^Continue/ }).click();
  await p.waitForTimeout(700);
  if (!how) return;
  if (how === 'gps') await f.getByRole('radio', { name: /Use current location/ }).click();
  else {
    await f.getByRole('radio', { name: /Enter PIN code/ }).click();
    await p.waitForTimeout(300);
    await f.getByLabel('PIN code').fill('');
    await f.getByLabel('PIN code').pressSequentially('443001');
    await p.waitForTimeout(900);
    await f.getByRole('button', { name: 'Ratanpur', exact: true }).click();
  }
  await p.waitForTimeout(1200);
  if (n < 3) return;
  await f.getByRole('button', { name: /^Continue/ }).click();
  await p.waitForTimeout(700);
  if (n < 4) return;
  await f.getByRole('button', { name: /^Save field/ }).click();
};
const SIGNUP = { purpose: 'signup', phone: '9876543210' };

function screens(ids) {
  return [
    ['01 · Onboarding', [
      ['1.1 First launch', 'Splash, three welcome slides and the language choice.', [
        { name: 'Splash', route: 'welcome', state: FRESH, splash: true },
        { name: 'Welcome · 1 Your farm', route: 'welcome', state: FRESH },
        { name: 'Welcome · 2 From waste to wealth', route: 'welcome', state: FRESH, setup: role('button', 'Next') },
        { name: 'Welcome · 3 Your Kisani Didi', route: 'welcome', state: FRESH, setup: seq(role('button', 'Next'), role('button', 'Next')) },
        { name: 'Choose language', route: 'welcome/language', state: FRESH },
        { name: 'Get started', route: 'start', state: ONBOARDED },
      ]],
      ['1.2 Set up account', 'Mobile number, OTP or Skip OTP, User ID, password. A toast confirms the account.', [
        { name: 'Set up account', route: 'auth', state: ONBOARDED },
        { name: 'Set up account · invalid number', route: 'auth', state: ONBOARDED, setup: role('button', 'Get OTP') },
        { name: 'OTP verification', route: 'auth/otp', state: ONBOARDED, flow: SIGNUP },
        { name: 'OTP verification · wrong code', route: 'auth/otp', state: ONBOARDED, flow: SIGNUP, setup: fill('OTP, 6 digits', '111111'), wait: 1300 },
        { name: 'OTP verification · verified', route: 'auth/otp', state: ONBOARDED, flow: SIGNUP, setup: fill('OTP, 6 digits', '123456'), wait: 500 },
        { name: 'Create User ID', route: 'auth/user-id', state: ONBOARDED, flow: { ...SIGNUP, verified: true } },
        { name: 'Create User ID · error', route: 'auth/user-id', state: ONBOARDED, flow: { ...SIGNUP, verified: true }, setup: seq(fill(/^User ID/, 'राम'), role('button', 'Continue')) },
        { name: 'Create password', route: 'auth/password', state: ONBOARDED, flow: { ...SIGNUP, verified: true, userId: 'RamPrasad' } },
        { name: 'Create password · mismatch', route: 'auth/password', state: ONBOARDED, flow: { ...SIGNUP, verified: true, userId: 'RamPrasad' }, setup: seq(fill(/^Password/, 'abcd@12345'), fill(/^Confirm password/, 'abcd@1234'), role('button', 'Continue')) },
        { name: 'Account created · toast', route: 'auth/password', state: ONBOARDED, flow: { ...SIGNUP, verified: true, userId: 'RamPrasad' }, setup: seq(fill(/^Password/, 'abcd@12345'), fill(/^Confirm password/, 'abcd@12345'), role('button', 'Continue')), wait: 700 },
      ]],
      ['1.3 Profile setup', 'Three steps; Kisani Didi, address and family details.', [
        { name: 'Step 1 · Personal details', route: 'profile/setup/1', state: SETUP(0) },
        { name: 'Step 1 · errors', route: 'profile/setup/1', state: SETUP(0), setup: role('button', 'Continue') },
        { name: 'Step 1 · filled', route: 'profile/setup/1', state: SETUP(0, FILLED) },
        { name: 'Step 1 · Select Kisani Didi', route: 'profile/setup/1', state: SETUP(0), setup: click('button[aria-haspopup="dialog"]') },
        { name: 'Step 2 · Address details', route: 'profile/setup/2', state: SETUP(1) },
        { name: 'Step 2 · filled', route: 'profile/setup/2', state: SETUP(1, FILLED) },
        { name: 'Step 2 · Select district', route: 'profile/setup/2', state: SETUP(1, { pincode: '443303', state: 'Maharashtra' }), setup: async (p) => { await frame(p).getByRole('button', { name: /District/ }).first().click(); } },
        { name: 'Step 3 · Additional details', route: 'profile/setup/3', state: SETUP(2) },
        { name: 'Step 3 · filled', route: 'profile/setup/3', state: SETUP(2, FILLED) },
        { name: 'Profile submitted · toast', route: 'profile/setup/3', state: SETUP(2, FILLED), setup: role('button', 'Submit'), wait: 900 },
        { name: 'Location access', route: 'auth/location', state: with_(DEMO, { session: { location: 'unknown' } }) },
      ]],
      ['1.4 Log in and recovery', 'OTP or User ID and password; forgotten password or User ID.', [
        { name: 'Log in · OTP', route: 'login', state: HAS_ACCOUNT },
        { name: 'Log in · User ID & password', route: 'login?with=password', state: HAS_ACCOUNT },
        { name: 'Log in · wrong password', route: 'login?with=password', state: HAS_ACCOUNT, setup: seq(fill(/^User ID/, 'RamPrasad'), fill(/^Password/, 'wrongpass1'), role('button', 'Continue')) },
        { name: 'Forgot password', route: 'auth/forgot-password', state: HAS_ACCOUNT },
        { name: 'Reset password', route: 'auth/reset-password', state: HAS_ACCOUNT, flow: { purpose: 'forgot-password', phone: '9876543210', verified: true } },
        { name: 'Password updated', route: 'auth/reset-password', state: HAS_ACCOUNT, flow: { purpose: 'forgot-password', phone: '9876543210', verified: true }, setup: seq(fill(/^New password/, 'newpass123'), fill(/^Confirm password/, 'newpass123'), role('button', 'Submit')), wait: 600 },
        { name: 'Forgot User ID', route: 'auth/forgot-user-id', state: HAS_ACCOUNT },
        { name: 'Enter password (forgot User ID)', route: 'auth/enter-password', state: HAS_ACCOUNT, flow: { purpose: 'forgot-user-id', phone: '9876543210', verified: true } },
      ]],
    ]],
    ['02 · Home', [
      ['2.1 Today', 'Home, its sheets and states.', [
        { name: 'Home', route: 'home', state: DEMO },
        { name: 'Home · number not verified', route: 'home', state: UNVERIFIED },
        { name: 'Home · no Kisani Didi assigned', route: 'home', state: DEMO_NO_DIDI, setup: scrollTo(560) },
        { name: 'Home · New sheet', route: 'home', state: DEMO, setup: click('button[aria-label^="New"]') },
        { name: 'Home · language sheet', route: 'home', state: DEMO, setup: click('[class*="heroActions"] > :nth-child(2)') },
        { name: 'Home · contact Kisani Didi', route: 'account/contact', state: DEMO, setup: clickText('Your Kisani Didi') },
        { name: 'Home · empty', route: 'home', state: EMPTY },
        { name: 'Home · offline', route: 'home', state: OFFLINE },
      ]],
      ['2.2 Weather', 'Only WeatherAPI fields: today (day / night), 3-day forecast, sun hours, precipitation.', [
        { name: 'Weather details', route: 'home', state: DEMO, setup: click('[class*="panel"]') },
        { name: 'Weather details · more details', route: 'home', state: DEMO, setup: seq(click('[class*="panel"]'), role('button', 'More details')) },
        { name: 'Weather details · night', route: 'home', state: DEMO, setup: seq(click('[class*="panel"]'), async (p) => { await frame(p).getByRole('button', { name: /Night/ }).first().click(); }) },
        { name: 'Weather · tomorrow', route: `weather/${day(1)}`, state: DEMO },
        { name: 'Weather · unavailable', route: 'home', state: OFFLINE },
      ]],
      ['2.3 QR and notifications', 'Farmer QR for the Kisani Didi; notification inbox.', [
        { name: 'My QR code', route: 'qr', state: DEMO },
        { name: 'Notifications', route: 'notifications', state: DEMO },
        { name: 'Notifications · empty', route: 'notifications', state: EMPTY },
      ]],
    ]],
    ['03 · Learn', [
      ['3.1 Browse', 'News, videos and articles; search and bookmarks.', [
        { name: 'Learn · News', route: 'learn', state: DEMO },
        { name: 'Learn · Videos', route: 'learn?tab=videos', state: DEMO },
        { name: 'Learn · Articles', route: 'learn?tab=articles', state: DEMO },
        { name: 'Search', route: 'search', state: DEMO },
        { name: 'Search · no results', route: 'search', state: DEMO, setup: async (p) => { await frame(p).getByRole('searchbox').first().fill('zzzz'); }, wait: 1000 },
        { name: 'Bookmarks', route: 'bookmarks', state: DEMO },
        { name: 'Bookmarks · empty', route: 'bookmarks', state: with_(DEMO, { bookmarks: [] }) },
        { name: 'Learn · empty', route: 'learn', state: EMPTY },
        { name: 'Learn · offline', route: 'learn', state: OFFLINE },
      ]],
      ['3.2 Read and watch', 'Story, article and video pages.', [
        { name: 'News story', route: 'news/n-straw-collection', state: DEMO },
        { name: 'Article', route: 'articles/a-soil-health-card', state: DEMO },
        { name: 'Video', route: 'videos/v-baling', state: DEMO },
      ]],
    ]],
    ['04 · Events', [
      ['4.1 Find events', 'Upcoming and other events; filter by status (12) and date.', [
        { name: 'Events · Upcoming', route: 'events', state: DEMO },
        { name: 'Events · Other', route: 'events?tab=other', state: DEMO },
        { name: 'Events · filter', route: 'events', state: DEMO, setup: async (p) => { await frame(p).getByRole('button', { name: /Filter/ }).first().click(); } },
        { name: 'Events · filter status list', route: 'events', state: DEMO, setup: seq(async (p) => { await frame(p).getByRole('button', { name: /Filter/ }).first().click(); }, async (p) => { await frame(p).getByRole('button', { name: /Status/ }).first().click(); }) },
        { name: 'Events · empty', route: 'events', state: EMPTY },
      ]],
      ['4.2 Event details', 'Every event state.', [
        { name: 'Event · registration open', route: 'events/e-training', state: DEMO },
        { name: 'Event · live', route: 'events/e-baling-demo', state: DEMO },
        { name: 'Event · postponed, seats full', route: 'events/e-water-meet', state: DEMO },
        { name: 'Event · registration closed', route: 'events/e-crop-health', state: DEMO },
        { name: 'Event · cancelled', route: 'events/e-tractor-safety', state: DEMO },
        { name: 'Event · attended', route: 'events/e-fom-field-day', state: DEMO },
      ]],
    ]],
    ['05 · FOM orders', [
      ['5.1 Order FOM', 'Quantity, live price, review and confirmation.', [
        { name: 'Requests · FOM orders', route: 'orders', state: DEMO },
        { name: 'Order FOM', route: 'orders/fom/new', state: DEMO },
        { name: 'Order FOM · quantity missing', route: 'orders/fom/new', state: DEMO, setup: role('button', 'Review') },
        { name: 'Order FOM · filled', route: 'orders/fom/new', state: DEMO, setup: fill(/^Quantity/, '500') },
        { name: 'Order FOM · review', route: 'orders/fom/new', state: DEMO, setup: seq(fill(/^Quantity/, '500'), role('button', 'Review')) },
        ...(ids.orders[0] ? [{ name: 'Order placed', route: ids.orders[0].href + '/placed', state: DEMO }] : []),
        { name: 'Order FOM · number not verified', route: 'orders/fom/new', state: UNVERIFIED },
        { name: 'Requests · empty', route: 'orders', state: EMPTY },
        { name: 'Requests · offline', route: 'orders', state: OFFLINE },
      ]],
      ['5.2 Order details', 'One per status.', ids.orders.map((o) => ({ name: `FOM order · ${o.status}`, route: o.href, state: DEMO }))],
    ]],
    ['06 · Bookings', [
      ['6.1 Book a field service', 'Crop and field, date and time, check and send.', [
        { name: 'Requests · Bookings', route: 'orders?tab=bookings', state: DEMO },
        { name: 'Bookings · filter', route: 'orders?tab=bookings', state: DEMO, setup: async (p) => { await frame(p).getByRole('button', { name: /Filter/ }).first().click(); } },
        { name: 'Book · 1 Crop and field', route: 'bookings/new', state: DEMO },
        { name: 'Book · 1 filled', route: 'bookings/new', state: DEMO, setup: bookingStep(1) },
        { name: 'Book · 2 Date and time', route: 'bookings/new', state: DEMO, setup: bookingStep(2) },
        { name: 'Book · 3 Check and send', route: 'bookings/new', state: DEMO, setup: bookingStep(3) },
        { name: 'Booking requested', route: 'bookings/4581/requested', state: DEMO },
      ]],
      ['6.2 Booking details', 'Every status; tasks split across operators.', [
        { name: 'Booking · pending', route: 'bookings/4581', state: DEMO },
        { name: 'Booking · approved, 2 operators', route: 'bookings/8458', state: DEMO, setup: scrollTo(900) },
        { name: 'Booking · in progress, 3 operators', route: 'bookings/8431', state: DEMO, setup: scrollTo(900) },
        { name: 'Booking · completed, 1 operator', route: 'bookings/8402', state: DEMO, setup: scrollTo(900) },
        { name: 'Booking · cancel sheet', route: 'bookings/8458', state: DEMO, setup: role('button', 'Cancel booking') },
        { name: 'Booking · cancellation requested', route: 'bookings/4410', state: DEMO },
        { name: 'Booking · rejected', route: 'bookings/5848', state: DEMO },
        { name: 'Booking · expired', route: 'bookings/4396', state: DEMO },
        { name: 'Booking · cancelled', route: 'bookings/4377', state: DEMO },
      ]],
    ]],
    ['07 · Fields and records', [
      ['7.1 My fields', 'Fields with location status and filter.', [
        { name: 'My fields', route: 'lands', state: DEMO },
        { name: 'My fields · not geofenced', route: 'lands', state: DEMO, setup: async (p) => { await frame(p).getByRole('button', { name: /^Not geofenced/ }).first().click(); } },
        { name: 'My fields · empty', route: 'lands', state: EMPTY },
        { name: 'Field · geofenced', route: 'lands/l-paddy', state: DEMO },
        { name: 'Field · geotagged', route: 'lands/l-wheat', state: DEMO },
        { name: 'Field · not geofenced', route: 'lands/l-cotton', state: DEMO },
        { name: 'Field · add crop', route: 'lands/l-cotton', state: DEMO, setup: role('button', 'Add crop') },
        { name: 'Field · add crop, sowing date', route: 'lands/l-cotton', state: DEMO, setup: seq(role('button', 'Add crop'), async (p) => { await frame(p).getByRole('button', { name: /Sowing date/ }).first().click(); }) },
      ]],
      ['7.2 Add a field', 'Area unit, then address by current location or PIN code.', [
        { name: 'Add field · 1 About the field', route: 'lands/new', state: DEMO },
        { name: 'Add field · 1 filled (hectares)', route: 'lands/new', state: DEMO, setup: landStep(1) },
        { name: 'Add field · 2 Choose how', route: 'lands/new', state: DEMO, setup: landStep(2) },
        { name: 'Add field · 2 Current location', route: 'lands/new', state: DEMO, setup: landStep(2, 'gps') },
        { name: 'Add field · 2 PIN code', route: 'lands/new', state: DEMO, setup: landStep(2, 'pin') },
        { name: 'Add field · 3 Check and save', route: 'lands/new', state: DEMO, setup: landStep(3, 'gps') },
        { name: 'Field saved', route: 'lands/new', state: DEMO, setup: landStep(4, 'gps'), wait: 1200 },
      ]],
      ['7.3 Season records', 'Records the Kisani Didi keeps for each crop cycle.', [
        { name: 'My forms', route: 'forms', state: DEMO },
        { name: 'My forms · empty', route: 'forms', state: EMPTY },
        { name: 'Season record', route: 'forms/fc-cotton', state: DEMO },
        ...(ids.step ? [{ name: 'Season step', route: ids.step, state: DEMO }] : []),
      ]],
    ]],
    ['08 · Me', [
      ['8.1 Account', 'Profile, farm details and preferences.', [
        { name: 'Me', route: 'account', state: DEMO },
        { name: 'Me · log out', route: 'account', state: DEMO, setup: role('button', 'Log out') },
        { name: 'My profile', route: 'account/profile', state: DEMO },
        { name: 'My profile · no Kisani Didi', route: 'account/profile', state: DEMO_NO_DIDI, setup: scrollTo(1400) },
        { name: 'Farm machinery', route: 'account/machinery', state: DEMO },
        { name: 'Livestock', route: 'account/livestock', state: DEMO },
        { name: 'Language', route: 'account/language', state: DEMO },
        { name: 'Change password', route: 'account/password', state: DEMO },
        { name: 'Verify your number', route: 'account/verify', state: UNVERIFIED },
      ]],
      ['8.2 Help and legal', 'Support and policies.', [
        { name: 'Help & FAQs', route: 'account/help', state: DEMO },
        { name: 'Contact us', route: 'account/contact', state: DEMO },
        { name: 'Contact us · support sheet', route: 'account/contact', state: DEMO, setup: clickText('Call 1800 000 0000') },
        { name: 'About', route: 'account/about', state: DEMO },
        { name: 'Privacy policy', route: 'account/legal/privacy', state: DEMO },
        { name: 'Terms & conditions', route: 'account/legal/terms', state: DEMO },
        { name: 'Page not found', route: 'no-such-page', state: DEMO },
      ]],
    ]],
  ];
}

/* Components taken from real screens (in addition to the component kit). */
const HARVEST = [
  { route: 'home', state: DEMO, sel: 'nav[aria-label="Main"]', name: 'Navigation/Active=Home' },
  { route: 'learn', state: DEMO, sel: 'nav[aria-label="Main"]', name: 'Navigation/Active=Learn' },
  { route: 'orders', state: DEMO, sel: 'nav[aria-label="Main"]', name: 'Navigation/Active=Requests' },
  { route: 'account', state: DEMO, sel: 'nav[aria-label="Main"]', name: 'Navigation/Active=Me' },
  { route: 'home', state: DEMO, sel: '[class*="panel"]', name: 'Weather card' },
  { route: 'home', state: DEMO, sel: '[class*="quickTile"]', name: 'Quick action tile' },
  { route: 'home', state: DEMO, sel: 'a[href$="/lands/new"]', name: 'Card/Kind=add field' },
  { route: 'account', state: DEMO, sel: 'section[aria-label="Profile"]', name: 'Profile card' },
  { route: 'auth/otp', state: ONBOARDED, flow: { purpose: 'signup', phone: '9876543210' }, sel: '[class*="otpBoxes"]', name: 'OTP input' },
  { route: 'profile/setup/1', state: SETUP(0), sel: '[role="group"][aria-label="Profile progress"]', name: 'Profile progress' },
  { route: 'auth', state: ONBOARDED, setup: role('button', 'Get OTP'), sel: '#fj3-overlay [class*="toast"]', name: 'Toast/Tone=error' },
];

/* ---------- stand-ins for outside services, so screens show real content ---------- */
function weatherBody() {
  const d0 = new Date();
  const dd = (i) => { const d = new Date(d0); d.setDate(d.getDate() + i); return d.toISOString().slice(0, 10); };
  const hours = [];
  for (let i = 0; i < 72; i++) { const d = new Date(dd(0) + 'T00:00'); d.setHours(i); hours.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:00`); }
  const H = (f) => hours.map((_, i) => f(i % 24, Math.floor(i / 24)));
  return {
    current: { time: hours[13], temperature_2m: 20, apparent_temperature: 16, relative_humidity_2m: 36, weather_code: 0, wind_speed_10m: 15.5, precipitation_probability: 1, visibility: 10000, uv_index: 3.4, dew_point_2m: 4, cloud_cover: 0, wind_direction_10m: 306, wind_gusts_10m: 27.4 },
    hourly: { time: hours, temperature_2m: H((h, d) => (h >= 20 ? 11 : 10 + d + Math.max(0, 10 * Math.sin(((h - 6) / 12) * Math.PI)))), weather_code: H((h, d) => [0, 2, 3][d]), precipitation_probability: H((h) => (h > 18 ? 6 : 4)), apparent_temperature: H((h) => (h >= 20 ? 9 : 17)), relative_humidity_2m: H((h) => (h >= 20 ? 58 : 40)), wind_speed_10m: H(() => 11.2), visibility: H(() => 10000), uv_index: H((h) => (h >= 18 || h < 7 ? 0 : 3.6)), dew_point_2m: H(() => 4), cloud_cover: H((h, d) => [0, 30, 70][d]), wind_direction_10m: H(() => 310), wind_gusts_10m: H(() => 23.1) },
    daily: { time: [dd(0), dd(1), dd(2)], weather_code: [0, 2, 3], temperature_2m_max: [20, 21, 21], temperature_2m_min: [11, 10, 10], precipitation_probability_max: [5, 4, 4], precipitation_sum: [0, 0, 0], rain_sum: [0, 0, 0], snowfall_sum: [0, 0, 0], wind_speed_10m_max: [15, 14, 13], sunrise: [dd(0) + 'T07:04', dd(1) + 'T07:05', dd(2) + 'T07:05'], sunset: [dd(0) + 'T17:25', dd(1) + 'T17:25', dd(2) + 'T17:26'] },
  };
}
async function mockServices(ctx) {
  const json = (body) => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
  await ctx.route(/api\.open-meteo\.com/, (r) => r.fulfill(json(weatherBody())));
  await ctx.route(/nominatim\.openstreetmap\.org/, (r) => r.fulfill(json({ address: { village: 'Ratanpur', county: 'Buldhana', state_district: 'Buldhana District', state: 'Maharashtra', postcode: '443001' } })));
  await ctx.route(/api\.postalpincode\.in/, (r) => r.fulfill(json([{ Status: 'Success', PostOffice: [{ Name: 'Ratanpur', Block: 'Buldhana', District: 'Buldhana', State: 'Maharashtra' }, { Name: 'Dhad', Block: 'Buldhana', District: 'Buldhana', State: 'Maharashtra' }, { Name: 'Sundarkhed', Block: 'Buldhana', District: 'Buldhana', State: 'Maharashtra' }] }])));
}

/* ---------- run ---------- */
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1200 }, reducedMotion: 'reduce', geolocation: { latitude: 20.531, longitude: 76.184 }, permissions: ['geolocation'] });
  await mockServices(ctx);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const extractSrc = fs.readFileSync(path.join(__dirname, 'extract.js'), 'utf8');

  async function open(s) {
    await page.goto(BASE_URL + '#/d3/welcome');
    await page.evaluate(({ state, flow, FLOW }) => {
      localStorage.clear();
      sessionStorage.clear();
      if (state) localStorage.setItem('kisani-urjaa:state', JSON.stringify(state));
      if (flow) sessionStorage.setItem(FLOW, JSON.stringify(flow));
    }, { state: s.state, flow: s.flow, FLOW });
    await page.goto(BASE_URL + '#/d3/' + s.route);
    await page.reload();
    await page.waitForTimeout(1700);
    await page.evaluate(extractSrc);
    if (s.setup) {
      await s.setup(page);
      await page.waitForTimeout(s.wait ?? 900);
    }
  }

  async function expandAndExtract(name) {
    await page.evaluate(() => {
      const f = document.getElementById('fj3-frame');
      let extra = 0;
      for (const el of f.querySelectorAll('*')) {
        const cs = getComputedStyle(el);
        if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1 && el.clientHeight > 300) {
          el.scrollTop = 0;
          extra = Math.max(extra, el.scrollHeight - el.clientHeight);
        }
      }
      // sheets and dialogs keep the screen height
      if (document.querySelector('#fj3-overlay [role="dialog"]')) extra = 0;
      f.style.height = 852 + extra + 'px';
    });
    await page.waitForTimeout(500);
    if (process.env.FIGMA_SHOTS) {
      fs.mkdirSync(process.env.FIGMA_SHOTS, { recursive: true });
      const box = await page.locator('#fj3-frame').boundingBox();
      await page.setViewportSize({ width: 1600, height: Math.max(1200, Math.ceil(box.y + box.height + 20)) });
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(process.env.FIGMA_SHOTS, name.replace(/[^\w·-]+/g, '_') + '.png'), clip: await page.locator('#fj3-frame').boundingBox() });
      await page.setViewportSize({ width: 1600, height: 1200 });
    }
    return page.evaluate((n) => window.__figExtract(document.getElementById('fj3-frame'), { name: n }), name);
  }

  // IDs that are generated from today's date.
  await open({ route: 'orders', state: DEMO });
  const ids = {};
  await page.waitForSelector('a[href*="/orders/fom/FOM"]', { timeout: 15000 }).catch(() => {});
  ids.orders = await page.evaluate(() => {
    const seen = new Set(), out = [];
    for (const a of document.querySelectorAll('a[href*="/orders/fom/"]')) {
      const href = a.getAttribute('href').replace(/^#\/d3\//, '');
      if (/new$/.test(href) || seen.has(href)) continue;
      const status = /Rejected/.test(a.textContent) ? 'rejected' : /Approved/.test(a.textContent) ? (/Dispatched ·/.test(a.textContent) ? 'dispatched' : 'approved') : 'pending';
      if (out.some((o) => o.status === status)) continue;
      seen.add(href);
      out.push({ href, status });
    }
    return out;
  });
  await open({ route: 'forms/fc-cotton', state: DEMO });
  ids.step = (await page.evaluate(() => [...document.querySelectorAll('a[href*="/steps/"]')].map((a) => a.getAttribute('href'))[0]))?.replace(/^#\/d3\//, '');
  console.log('ids', ids);

  const images = {};
  const pages = [];
  for (const [pageName, groups] of screens(ids)) {
   const sections = [];
   for (const [section, note, list] of groups) {
    const frames = [];
    for (const s of list) {
      try {
        if (s.splash) {
          const c2 = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
          await mockServices(c2);
          const p2 = await c2.newPage();
          await p2.goto(BASE_URL + '#/d3/welcome');
          await p2.evaluate(() => localStorage.clear());
          await p2.reload();
          await p2.waitForTimeout(1250);
          await p2.evaluate(extractSrc);
          const res = await p2.evaluate((n) => window.__figExtract(document.getElementById('fj3-frame'), { name: n }), 'Splash');
          Object.assign(images, res.images);
          frames.push(res.node);
          await c2.close();
        } else {
          await open(s);
          const res = await expandAndExtract(s.name);
          Object.assign(images, res.images);
          frames.push(res.node);
        }
        process.stdout.write(`✓ ${section} / ${s.name}\n`);
      } catch (e) {
        process.stdout.write(`✗ ${section} / ${s.name}: ${e.message.split('\n')[0]}\n`);
      }
    }
    sections.push({ name: section, note, frames });
   }
   pages.push({ name: pageName, sections });
  }

  // Components: the kit, then the ones taken from screens.
  const components = [];
  await open({ route: 'figma-kit', state: DEMO });
  await page.evaluate(() => {
    const f = document.getElementById('fj3-frame');
    const sc = f.querySelector('[data-scroll-root]');
    f.style.height = 852 + (sc.scrollHeight - sc.clientHeight) + 'px';
  });
  await page.waitForTimeout(800);
  const kit = await page.evaluate(() => {
    const out = [], imgs = {};
    for (const el of document.querySelectorAll('[data-figma-component]')) {
      const res = window.__figExtract(el, { name: el.getAttribute('data-figma-component') });
      Object.assign(imgs, res.images);
      out.push({ name: el.getAttribute('data-figma-component'), group: el.closest('[data-figma-group]')?.getAttribute('data-figma-group') || 'Components', node: res.node });
    }
    return { out, imgs };
  });
  Object.assign(images, kit.imgs);
  components.push(...kit.out);
  for (const h of HARVEST) {
    try {
      await open(h);
      const res = await page.evaluate(({ sel, name }) => {
        const el = document.querySelector('#fj3-frame ' + sel) || document.querySelector(sel);
        return el ? window.__figExtract(el, { name }) : null;
      }, { sel: h.sel, name: h.name });
      if (!res) throw new Error('not found: ' + h.sel);
      Object.assign(images, res.images);
      components.push({ name: h.name, group: h.name.startsWith('Navigation') ? 'Navigation' : h.name.startsWith('Card') ? 'Cards' : 'Patterns', node: res.node });
      process.stdout.write(`✓ component ${h.name}\n`);
    } catch (e) {
      process.stdout.write(`✗ component ${h.name}: ${e.message.split('\n')[0]}\n`);
    }
  }

  // Tokens.
  await open({ route: 'home', state: DEMO });
  const tokens = await page.evaluate(() => window.__figTokens(document.querySelector('.fj3')));
  await browser.close();

  /* ---------- images → JPEG/PNG base64 ---------- */
  const list = Object.entries(images).map(([url, sz], i) => {
    const key = 'img' + String(i).padStart(3, '0');
    let file = null, data = null;
    if (url.startsWith('data:')) data = url;
    else {
      const p = decodeURIComponent(new URL(url, BASE_URL).pathname);
      for (const cand of [path.join(ROOT, p), path.join(ROOT, 'public', p)]) if (fs.existsSync(cand)) { file = cand; break; }
    }
    return { key, url, file, data, w: sz.w, h: sz.h };
  });
  const tmp = path.join(require('os').tmpdir(), 'figma-images.json');
  fs.writeFileSync(tmp, JSON.stringify(list));
  const conv = JSON.parse(execFileSync('python3', ['-I', path.join(__dirname, 'images.py'), tmp], { maxBuffer: 1 << 30 }).toString());
  const refMap = Object.fromEntries(list.map((l) => [l.url, l.key]));

  /* ---------- styles from tokens ---------- */
  const styles = require('./tokens.cjs').buildStyles(tokens);

  /* ---------- tidy nodes: refs, style links, screen roots ---------- */
  const colorKey = (c) => c && [c.r, c.g, c.b, c.a].map((v) => Math.round(v * 1000)).join(',');
  const colorStyleByKey = {};
  for (const c of styles.colors) if (!colorStyleByKey[colorKey(c.color)]) colorStyleByKey[colorKey(c.color)] = c.name;
  const textStyleFor = (st) => styles.text.find((t) => t.fontWeight === st.fontWeight && Math.abs(t.fontSize - st.fontSize) < 0.1 && (t.lineHeight == null || st.lineHeight == null || Math.abs(t.lineHeight - st.lineHeight) < 0.6));
  let count = 0;
  function tidy(n) {
    if (!n) return;
    count++;
    delete n._abs;
    for (const f of n.fills || []) {
      if (f.type === 'IMAGE') f.ref = refMap[f.ref] || f.ref;
      if (f.type === 'SOLID') f.style = colorStyleByKey[colorKey(f.color)];
    }
    for (const s of n.strokes || []) if (s.type === 'SOLID') s.style = colorStyleByKey[colorKey(s.color)];
    if (n.type === 'TEXT') {
      const ts = textStyleFor(n.style);
      if (ts) n.textStyle = ts.name;
      n.style.colorStyle = colorStyleByKey[colorKey(n.style.color)];
    }
    (n.children || []).forEach(tidy);
  }
  for (const pg of pages) for (const sec of pg.sections) for (const f of sec.frames) {
    f.radius = undefined;
    f.clip = true;
    tidy(f);
  }
  for (const c of components) tidy(c.node);

  const out = {
    schema: 'kisani-urjaa.figma/1',
    meta: { title: 'Kisani Urjaa · Ver 3', generated: new Date().toISOString(), device: { width: 393, height: 852, name: 'iPhone 15 / 393 × 852' }, screens: pages.reduce((a, p) => a + p.sections.reduce((b, x) => b + x.frames.length, 0), 0), components: components.length, nodes: count, notes: 'Photos: Kisani Urjaa (client) and AI concept images (replace before launch). Hindi and Marathi strings need native-speaker review.' },
    styles,
    images: Object.fromEntries(conv.map((c) => [c.key, { mime: c.mime, width: c.width, height: c.height, base64: c.base64 }])),
    pages,
    components,
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out));
  console.log(`\n${out.meta.screens} screens, ${components.length} components, ${count} nodes, ${conv.length} images → ${OUT} (${(fs.statSync(OUT).size / 1048576).toFixed(1)} MB)`);
  if (errors.length) console.log('page errors:', [...new Set(errors)].slice(0, 5));
})();
