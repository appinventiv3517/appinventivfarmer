/*
 * Captures every Kisani Partner (Didi app) screen, state and component into
 * one Figma-ready JSON file for the plugin in figma-plugin-didi/.
 *
 *   VITE_APP=didi npx vite --mode demodidi --port 5199 &   (dev server: the kit is dev-only)
 *   node scripts/figma/capture-didi.cjs                     → dist-figma/kisani-partner.figma.json
 *
 * Screens are grouped by flow; the plugin lays each flow out as a Figma
 * Section, in the order listed here.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const BASE_URL = process.env.FIGMA_BASE ?? 'http://localhost:5199/';
const OUT = process.env.FIGMA_OUT ?? path.resolve(__dirname, '../../dist-figma/kisani-partner.figma.json');
const ROOT = path.resolve(__dirname, '../..');
const KEY = 'kisani-urjaa:didi';
const ROUTE_KEY = 'kisani-urjaa:didi-route';
const LOGIN_KEY = 'kisani-urjaa:didi-login';
const SIGNUP_KEY = 'kisani-urjaa:didi-signup';
const DEVICE_H = 852;

/* ---------- states ---------- */
const S = (extra = {}) => ({ dataVersion: 3, ...extra, session: { onboarded: true, signedIn: true, language: 'en', ...(extra.session || {}) } });
const SIGNED = S();
const EMPTY = S({ demo: { slow: false, fail: false, empty: true } });
const FAILED = S({ demo: { slow: false, fail: true, empty: false } });
const LOGGED_OUT = S({ session: { signedIn: false } });
const FRESH = null;
const ACCOUNT = (step, extra = {}) => S({ newAccount: { userId: 'asha01', phone: '9876543210', passwordHash: 'x', createdAt: new Date().toISOString(), step, ...extra } });
const BASIC = { doc: 'Voter ID', front: 'pdf', back: 'pdf', idNumber: 'ABC1234567', fullName: 'Asha Ramesh Ingle', gender: 'Female', dob: '1990-04-12' };
const ADDRESS = { line: 'House 14, near Hanuman temple', pincode: '443001', state: 'Maharashtra', district: 'Buldhana', mandal: 'Buldhana', village: 'Ratanpur' };
const PERSONAL = { relation: 'spouse', relativeName: 'Ramesh Ingle', altPhone: '9123456780', email: 'asha@example.com', education: 'High school' };
const CHECKED_IN = () => {
  const now = new Date();
  const d = now.toISOString().slice(0, 10);
  const at = new Date(now.getTime() - 3 * 3600_000).toISOString();
  return S({ attendance: [{ date: d, in: at, place: 'Ratanpur', inProof: { lat: 20.5312, lng: 76.1824 } }] });
};

/* ---------- setup helpers ---------- */
const frame = (p) => p.locator('#fj3-frame');
const overlay = (p) => p.locator('#fj3-overlay');
const seq = (...fns) => async (p) => {
  for (const f of fns) {
    await f(p);
    await p.waitForTimeout(400);
  }
};
const btn = (name, where = frame) => async (p) => {
  await where(p).getByRole('button', { name }).first().click();
};
const link = (name) => async (p) => {
  await frame(p).getByRole('link', { name }).first().click();
};
const tab = (name) => async (p) => {
  await frame(p).getByRole('tab', { name }).first().click();
};
const radio = (name, where = frame) => async (p) => {
  await where(p).getByRole('radio', { name }).first().click();
};
const fill = (label, value) => async (p) => {
  await frame(p).getByLabel(label).first().fill(value);
};
const dialogBtn = (name) => async (p) => {
  await p.getByRole('dialog').last().getByRole('button', { name }).first().click();
};
const check = (name) => async (p) => {
  await p.getByRole('checkbox', { name }).first().click();
};
const scrollTo = (text) => async (p) => {
  await frame(p).getByText(text).first().scrollIntoViewIfNeeded();
};

/* ---------- every screen, by flow ---------- */
const FLOWS = [
  ['01 · Launch and welcome', [
    { name: 'Splash', route: 'welcome', state: FRESH, splash: true },
    { name: 'Welcome · 1', route: 'welcome', state: FRESH },
    { name: 'Welcome · 2', route: 'welcome', state: FRESH, setup: btn('Next') },
    { name: 'Welcome · 3', route: 'welcome', state: FRESH, setup: seq(btn('Next'), btn('Next')) },
    { name: 'Choose language', route: 'welcome/language', state: FRESH },
  ]],
  ['02 · Log in', [
    { name: 'Log in · With OTP', route: 'login', state: LOGGED_OUT },
    { name: 'Log in · invalid number', route: 'login', state: LOGGED_OUT, setup: seq(fill(/Registered mobile number/, '12345'), btn('Get OTP')) },
    { name: 'Log in · User ID & Password', route: 'login', state: LOGGED_OUT, setup: tab(/User ID/) },
    { name: 'Log in · wrong password', route: 'login', state: LOGGED_OUT, setup: seq(tab(/User ID/), fill(/^User ID/, 'KD00001'), fill(/^Password/, 'wrongpass1'), btn(/^Log in$/)), wait: 1400 },
    { name: 'Enter OTP', route: 'login/otp', state: LOGGED_OUT, session: { [LOGIN_KEY]: { phone: '9000000001', purpose: 'login' } } },
    { name: 'Enter OTP · wrong code', route: 'login/otp', state: LOGGED_OUT, session: { [LOGIN_KEY]: { phone: '9000000001', purpose: 'login' } }, setup: async (p) => { await p.keyboard.type('111111'); }, wait: 1600 },
    { name: 'Forgot password', route: 'login/forgot', state: LOGGED_OUT },
  ]],
  ['03 · Sign up', [
    { name: 'Sign up', route: 'signup', state: LOGGED_OUT },
    { name: 'Sign up · already registered', route: 'signup', state: LOGGED_OUT, setup: seq(fill(/Mobile number/, '9000000001'), btn(/Get OTP|Continue/)) },
    { name: 'Verify mobile number', route: 'signup/otp', state: LOGGED_OUT, session: { [SIGNUP_KEY]: { phone: '9876543210' } } },
    { name: 'Create User ID', route: 'signup/user-id', state: LOGGED_OUT, session: { [SIGNUP_KEY]: { phone: '9876543210', verified: true } } },
    { name: 'Create User ID · error', route: 'signup/user-id', state: LOGGED_OUT, session: { [SIGNUP_KEY]: { phone: '9876543210', verified: true } }, setup: seq(fill(/^User ID/, 'ab'), btn(/Continue/)) },
    { name: 'Create password', route: 'signup/password', state: LOGGED_OUT, session: { [SIGNUP_KEY]: { phone: '9876543210', verified: true, userId: 'asha01' } } },
    { name: 'Create password · mismatch', route: 'signup/password', state: LOGGED_OUT, session: { [SIGNUP_KEY]: { phone: '9876543210', verified: true, userId: 'asha01' } }, setup: seq(fill(/^Password/, 'abcd@12345'), fill(/^Confirm password/, 'abcd@1234'), btn(/Continue|Create/)) },
  ]],
  ['04 · Profile setup', [
    { name: 'Setup 1 · Basic details', route: 'setup/1', state: ACCOUNT(1) },
    { name: 'Setup 1 · document chosen', route: 'setup/1', state: ACCOUNT(1, { basic: { ...BASIC, front: undefined, back: undefined } }) },
    { name: 'Setup 1 · filled', route: 'setup/1', state: ACCOUNT(2, { basic: BASIC }) },
    { name: 'Setup 1 · select document', route: 'setup/1', state: ACCOUNT(1), setup: btn(/Document/) },
    { name: 'Setup 2 · Address', route: 'setup/2', state: ACCOUNT(2, { basic: BASIC }) },
    { name: 'Setup 2 · filled', route: 'setup/2', state: ACCOUNT(3, { basic: BASIC, address: ADDRESS }) },
    { name: 'Setup 3 · Personal details', route: 'setup/3', state: ACCOUNT(3, { basic: BASIC, address: ADDRESS }) },
    { name: 'Setup 3 · filled', route: 'setup/3', state: ACCOUNT(3, { basic: BASIC, address: ADDRESS, personal: PERSONAL }) },
    { name: 'Setup 3 · add photo', route: 'setup/3', state: ACCOUNT(3, { basic: BASIC, address: ADDRESS }), setup: btn(/profile photo/) },
    { name: 'Thanks for joining', route: 'setup/submitted', state: ACCOUNT('submitted', { basic: BASIC, address: ADDRESS, personal: PERSONAL, submittedAt: new Date().toISOString() }) },
  ]],
  ['05 · Home', [
    { name: 'Home', route: 'home', state: SIGNED },
    { name: 'Home · checked in', route: 'home', state: CHECKED_IN() },
    { name: 'Home · language', route: 'home', state: SIGNED, setup: btn(/language/i) },
    { name: 'Notifications', route: 'notifications', state: SIGNED },
    { name: 'Notifications · empty', route: 'notifications', state: EMPTY },
    { name: 'My QR code', route: 'qr', state: SIGNED },
    { name: 'Weather', route: 'weather', state: SIGNED, wait: 2500 },
  ]],
  ['06 · Attendance', [
    { name: 'Attendance', route: 'attendance', state: SIGNED },
    { name: 'Attendance · checked in', route: 'attendance', state: CHECKED_IN() },
  ]],
  ['07 · Tasks', [
    { name: 'Tasks · Pending', route: 'tasks', state: SIGNED },
    { name: 'Tasks · In progress', route: 'tasks', state: SIGNED, setup: tab(/In progress/) },
    { name: 'Tasks · Closed', route: 'tasks', state: SIGNED, setup: tab(/Closed/) },
    { name: 'Tasks · filters', route: 'tasks', state: SIGNED, setup: btn(/^Filters/) },
    { name: 'Tasks · empty', route: 'tasks', state: EMPTY },
    { name: 'Task · pending', route: 'tasks/T-2611', state: SIGNED },
    { name: 'Event task · pending', route: 'tasks/T-2620', state: SIGNED },
    { name: 'Event task · in progress', route: 'tasks/T-2605', state: SIGNED },
    { name: 'Create event', route: 'tasks/T-2620/events/new', state: SIGNED },
    { name: 'Task · in progress', route: 'tasks/T-2598', state: SIGNED },
    { name: 'Task · in review', route: 'tasks/T-2590', state: SIGNED },
    { name: 'Task · rejected', route: 'tasks/T-2584', state: SIGNED },
    { name: 'Task · approved', route: 'tasks/T-2561', state: SIGNED },
    { name: 'Task history', route: 'tasks/T-2576/history', state: SIGNED },
    { name: 'Add progress', route: 'tasks/T-2598/progress', state: SIGNED },
    { name: 'Resubmit task', route: 'tasks/T-2584/progress', state: SIGNED },
  ]],
  ['08 · Farmers', [
    { name: 'Farmers', route: 'farmers', state: SIGNED },
    { name: 'Farmers · filters', route: 'farmers', state: SIGNED, setup: btn(/^Filters/) },
    { name: 'Farmers · select villages', route: 'farmers', state: SIGNED, setup: seq(btn(/^Filters/), dialogBtn(/Village/), check(/Lonar/), check(/Mehkar/)) },
    { name: 'Farmers · no results', route: 'farmers', state: SIGNED, setup: async (p) => { await frame(p).getByRole('searchbox').first().fill('zzzz'); } },
    { name: 'Farmers · empty', route: 'farmers', state: EMPTY },
    { name: 'Farmer · overview (unverified)', route: 'farmers/KU-F-10257', state: SIGNED },
    { name: 'Farmer · verify', route: 'farmers/KU-F-10257', state: SIGNED, setup: seq(btn(/Verify now/), radio(/Physical/, (p) => p.getByRole('dialog').last())) },
    { name: 'Farmer · overview (verified)', route: 'farmers/KU-F-10231', state: SIGNED },
    { name: 'Farmer · land & crops', route: 'farmers/KU-F-10231?tab=land', state: SIGNED },
    { name: 'Farmer · land & crops (area history expanded)', route: 'farmers/KU-F-10231?tab=land', state: SIGNED, setup: btn(/Area history/) },
    { name: 'Crops on this plot · 10 active crops', route: 'farmers/KU-F-10231/lands/l2/crops', state: SIGNED },
    { name: 'Farmer · land filters', route: 'farmers/KU-F-10231?tab=land', state: SIGNED, setup: btn(/^Filters/) },
    { name: 'Farmer · address', route: 'farmers/KU-F-10231?tab=address', state: SIGNED },
    { name: 'Farmer · no land', route: 'farmers/KU-F-10278?tab=land', state: SIGNED },
  ]],
  ['09 · Land geo-tagging', [
    { name: 'Land geo tagging', route: 'farmers/KU-F-10257/lands/tag?land=l2', state: SIGNED },
    { name: 'Land geo tagging · geo-fenced', route: 'farmers/KU-F-10257/lands/tag?land=l1', state: SIGNED },
    { name: 'Draw land boundary', route: 'farmers/KU-F-10257/lands/tag?land=l2', state: SIGNED, setup: seq(btn(/^Geo-Tag/), async (p) => {
      const box = await p.locator('#fj3-frame svg[role=img]').first().boundingBox();
      const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
      for (const [dx, dy] of [[-90, -110], [80, -120], [100, 60], [-70, 80]]) { await p.mouse.click(cx + dx, cy + dy); await p.waitForTimeout(200); }
    }) },
  ]],
  ['10 · Data collection', [
    { name: 'Form cycles', route: 'farmers/KU-F-10231/collection', state: SIGNED },
    { name: 'Form cycle', route: 'farmers/KU-F-10231/collection/c2', state: SIGNED },
    { name: 'Form · view', route: 'farmers/KU-F-10231/collection/c2/sowing', state: SIGNED },
    { name: 'Form · fill in', route: 'farmers/KU-F-10231/collection/c2/intercultivation', state: SIGNED },
    { name: 'Form cycles · none', route: 'farmers/KU-F-10244/collection', state: SIGNED },
  ]],
  ['11 · Bookings', [
    { name: 'Bookings', route: 'bookings', state: SIGNED },
    { name: 'Bookings · filters', route: 'bookings', state: SIGNED, setup: btn(/^Filters/) },
    { name: 'Bookings · select crops', route: 'bookings', state: SIGNED, setup: seq(btn(/^Filters/), dialogBtn(/Crop/), check(/Paddy/), check(/Cotton/)) },
    { name: 'Bookings · empty', route: 'bookings', state: EMPTY },
    { name: 'Booking · approved (2 operators)', route: 'bookings/4619', state: SIGNED },
    { name: 'Booking · awaiting approval', route: 'bookings/4627', state: SIGNED },
    { name: 'Booking · rejected', route: 'bookings/4612', state: SIGNED },
    { name: 'Booking · cancellation requested', route: 'bookings/4603', state: SIGNED },
    { name: 'Booking · completed', route: 'bookings/4594', state: SIGNED },
    { name: 'Booking · expired', route: 'bookings/4575', state: SIGNED },
  ]],
  ['12 · My transactions', [
    { name: 'Transactions · All time', route: 'transactions', state: SIGNED },
    { name: 'Transactions · Year', route: 'transactions', state: SIGNED, setup: radio('Year') },
    { name: 'Transaction', route: 'transactions/TX-90377', state: SIGNED },
    { name: 'Bank accounts', route: 'transactions?tab=accounts', state: SIGNED },
    { name: 'Bank account details', route: 'transactions?tab=accounts', state: SIGNED, setup: btn(/ending in 4821/) },
    { name: 'Add bank account', route: 'transactions/accounts/new', state: SIGNED },
    { name: 'Add bank account · errors', route: 'transactions/accounts/new', state: SIGNED, setup: seq(fill(/Bank account number/, '12'), fill(/^Bank name/, 'HDFC Bank'), fill(/Bank branch name/, 'Mehkar'), fill(/IFSC code/, 'HDFC12'), btn(/^Save$/)) },
  ]],
  ['13 · Leaderboard', [
    { name: 'Leaderboard · State', route: 'leaderboard', state: SIGNED },
    { name: 'Leaderboard · Mandal', route: 'leaderboard', state: SIGNED, setup: tab(/Mandal/) },
    { name: 'Leaderboard · National', route: 'leaderboard', state: SIGNED, setup: tab(/National/) },
  ]],
  ['14 · Profile', [
    { name: 'Profile', route: 'profile', state: SIGNED },
    { name: 'Profile · text size', route: 'profile', state: SIGNED, setup: btn(/Text size/) },
    { name: 'Profile · log out', route: 'profile', state: SIGNED, setup: btn(/Log out/) },
    { name: 'My profile', route: 'profile/me', state: SIGNED },
    { name: 'My profile · edit', route: 'profile/me', state: SIGNED, setup: btn(/^Edit$/) },
    { name: 'My profile · photo', route: 'profile/me', state: SIGNED, setup: btn(/profile photo/) },
    { name: 'Change language', route: 'profile/language', state: SIGNED },
    { name: 'Change password', route: 'profile/password', state: SIGNED },
    { name: 'FAQs', route: 'profile/faqs', state: SIGNED },
    { name: 'Contact us', route: 'profile/contact', state: SIGNED },
    { name: 'About us', route: 'profile/info/about', state: SIGNED },
    { name: 'Privacy policy', route: 'profile/info/privacy', state: SIGNED },
    { name: 'Delete account', route: 'profile/info/privacy', state: SIGNED, setup: btn(/^Delete account$/) },
    { name: 'Terms & conditions', route: 'profile/info/terms', state: SIGNED },
  ]],
  ['15 · System states', [
    { name: 'Loading', route: 'farmers', state: S({ demo: { slow: true, fail: false, empty: false } }), wait: 200, noSettle: true },
    { name: 'Something went wrong', route: 'farmers', state: FAILED, wait: 2600 },
    { name: 'Page not found', route: 'no-such-page', state: SIGNED },
  ]],
];

/* Composed components taken from real screens. */
const HARVEST = [
  ...['Home', 'Tasks', 'Farmers', 'Bookings', 'Profile'].map((n, i) => ({ route: ['home', 'tasks', 'farmers', 'bookings', 'profile'][i], state: SIGNED, sel: 'nav', name: `Bottom navigation/Active=${n}`, group: 'Navigation' })),
  { route: 'bookings/4619', state: SIGNED, sel: 'header', name: 'Top bar/Type=back', group: 'Navigation' },
  { route: 'farmers', state: SIGNED, sel: 'article, a[href*="/farmers/KU-"]', name: 'Card/Kind=farmer', group: 'Cards' },
  { route: 'bookings', state: SIGNED, sel: 'a[href*="/bookings/4627"]', name: 'Card/Kind=booking', group: 'Cards' },
  { route: 'tasks', state: SIGNED, sel: 'a[href*="/tasks/T-"]', name: 'Card/Kind=task', group: 'Cards' },
  { route: 'farmers/KU-F-10231?tab=land', state: SIGNED, sel: 'article', name: 'Card/Kind=land', group: 'Cards' },
  { route: 'farmers/KU-F-10257', state: SIGNED, sel: 'header[class*="head"]', name: 'Card/Kind=farmer header', group: 'Cards' },
  { route: 'farmers/KU-F-10257', state: SIGNED, sel: '[class*="tagCard"]', name: 'Card/Kind=geo-tag summary', group: 'Cards' },
  { route: 'transactions?tab=accounts', state: SIGNED, sel: 'ul[class*="accList"]', name: 'Card/Kind=bank accounts', group: 'Cards' },
  { route: 'transactions', state: SIGNED, sel: '[class*="summary"]', name: 'Card/Kind=credited summary', group: 'Cards' },
  { route: 'profile', state: SIGNED, sel: 'button[class*="card"]', name: 'Card/Kind=profile', group: 'Cards' },
  { route: 'home', state: SIGNED, sel: '[class*="attend"]', name: 'Card/Kind=attendance', group: 'Home' },
  { route: 'home', state: SIGNED, sel: 'button[class*="scan"]', name: 'Card/Kind=my QR code', group: 'Home' },
  { route: 'home', state: SIGNED, wait: 3500, sel: 'a[href$="/weather"][class*="card"]', name: 'Card/Kind=weather', group: 'Home' },
  { route: 'bookings/4619', state: SIGNED, sel: '[class*="ops"]', name: 'Card/Kind=assigned operators', group: 'Cards' },
  { route: 'login/otp', state: LOGGED_OUT, session: { [LOGIN_KEY]: { phone: '9000000001', purpose: 'login' } }, sel: '[class*="otpBoxes"]', name: 'OTP input', group: 'Inputs' },
  { route: 'setup/1', state: ACCOUNT(1), sel: '[class*="head"]', name: 'Setup progress', group: 'Patterns' },
];

/* ---------- run ---------- */
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1200 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const extractSrc = fs.readFileSync(path.join(__dirname, 'extract.js'), 'utf8');
  await page.goto(BASE_URL + '#/didi/welcome');
  await page.waitForTimeout(2500);

  async function open(s) {
    await page.evaluate(({ state, session, route, KEY, ROUTE_KEY }) => {
      localStorage.clear();
      sessionStorage.clear();
      if (state) localStorage.setItem(KEY, JSON.stringify(state));
      for (const [k, v] of Object.entries(session || {})) sessionStorage.setItem(k, JSON.stringify(v));
      sessionStorage.setItem(ROUTE_KEY, '/didi/' + route);
    }, { state: s.state, session: s.session, route: s.route, KEY, ROUTE_KEY });
    await page.goto(BASE_URL + '#/didi/' + s.route);
    await page.reload();
    await page.waitForTimeout(s.noSettle ? s.wait ?? 200 : 2000);
    await page.evaluate(extractSrc);
    if (s.setup) {
      await s.setup(page);
      await page.waitForTimeout(s.wait ?? 1000);
    } else if (s.wait && !s.noSettle) await page.waitForTimeout(s.wait);
  }

  async function expandAndExtract(name) {
    await page.evaluate((H) => {
      const f = document.getElementById('fj3-frame');
      let extra = 0;
      for (const el of f.querySelectorAll('*')) {
        const cs = getComputedStyle(el);
        if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1 && el.clientHeight > 300) {
          el.scrollTop = 0;
          extra = Math.max(extra, el.scrollHeight - el.clientHeight);
        }
      }
      // Sheets, dialogs and the map keep the phone height.
      if (document.querySelector('#fj3-overlay [role="dialog"], [role="dialog"]') || document.querySelector('#fj3-frame svg[role=img][class*="svg"]')) extra = 0;
      f.style.height = H + extra + 'px';
    }, DEVICE_H);
    await page.waitForTimeout(600);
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

  const images = {};
  const pages = [];
  const failed = [];
  for (const [flow, list] of FLOWS) {
    const frames = [];
    for (const s of list) {
      try {
        if (s.splash) {
          const c2 = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
          const p2 = await c2.newPage();
          await p2.goto(BASE_URL + '#/didi/welcome');
          await p2.evaluate(() => localStorage.clear());
          await p2.reload();
          await p2.waitForTimeout(900);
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
        process.stdout.write(`✓ ${flow} / ${s.name}\n`);
      } catch (e) {
        failed.push(`${flow} / ${s.name}`);
        process.stdout.write(`✗ ${flow} / ${s.name}: ${e.message.split('\n')[0]}\n`);
      }
    }
    pages.push({ name: flow, frames });
  }

  // Components: the kit, then composed ones from screens.
  const components = [];
  await open({ route: 'figma-kit', state: SIGNED });
  await page.evaluate((H) => {
    const f = document.getElementById('fj3-frame');
    const sc = f.querySelector('[data-scroll-root]');
    f.style.height = H + (sc.scrollHeight - sc.clientHeight) + 'px';
  }, DEVICE_H);
  await page.waitForTimeout(900);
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
        const el = document.querySelector('#fj3-frame ' + sel.split(', ').join(', #fj3-frame '));
        return el ? window.__figExtract(el, { name }) : null;
      }, { sel: h.sel, name: h.name });
      if (!res) throw new Error('not found: ' + h.sel);
      Object.assign(images, res.images);
      components.push({ name: h.name, group: h.group, node: res.node });
      process.stdout.write(`✓ component ${h.name}\n`);
    } catch (e) {
      failed.push('component ' + h.name);
      process.stdout.write(`✗ component ${h.name}: ${e.message.split('\n')[0]}\n`);
    }
  }

  // Tokens.
  await open({ route: 'home', state: SIGNED });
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
  const tmp = path.join(require('os').tmpdir(), 'figma-images-didi.json');
  fs.writeFileSync(tmp, JSON.stringify(list));
  const conv = JSON.parse(execFileSync('python3', ['-I', path.join(__dirname, 'images.py'), tmp], { maxBuffer: 1 << 30 }).toString());
  const refMap = Object.fromEntries(list.map((l) => [l.url, l.key]));

  /* ---------- styles from tokens ---------- */
  const styles = require('./tokens.cjs').buildStyles(tokens, { prefix: 'Kisani Partner' });

  /* ---------- tidy nodes: refs, style links ---------- */
  const colorKey = (c) => c && [c.r, c.g, c.b, c.a].map((v) => Math.round(v * 1000)).join(',');
  const colorStyleByKey = {};
  for (const c of styles.colors) if (!colorStyleByKey[colorKey(c.color)]) colorStyleByKey[colorKey(c.color)] = c.name;
  const WEIGHT = { 100: 'Thin', 200: 'Extra Light', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold', 800: 'Extra Bold', 900: 'Black' };
  const sameText = (t, st) => t.fontWeight === st.fontWeight && Math.abs(t.fontSize - st.fontSize) < 0.1 && (t.textCase || 'ORIGINAL') === (st.textCase || 'ORIGINAL') && (t.lineHeight == null || st.lineHeight == null || Math.abs(t.lineHeight - st.lineHeight) < 0.6);
  // Every type combination the app uses gets a style: the token styles first, then "More/…" for the rest.
  {
    const seen = new Map();
    const scan = (n) => {
      if (n.type === 'TEXT' && !styles.text.some((t) => sameText(t, n.style))) {
        const st = n.style;
        const key = [st.fontWeight, st.fontSize, st.lineHeight, st.textCase || 'ORIGINAL', st.letterSpacing || 0].join('|');
        if (!seen.has(key)) seen.set(key, { st, count: 0 });
        seen.get(key).count++;
      }
      (n.children || []).forEach(scan);
    };
    for (const pg of pages) pg.frames.forEach(scan);
    components.forEach((c) => scan(c.node));
    const extra = [...seen.values()].sort((a, b) => b.st.fontSize - a.st.fontSize || b.st.fontWeight - a.st.fontWeight);
    for (const { st } of extra) {
      const lh = st.lineHeight ? Math.round(st.lineHeight * 100) / 100 : null;
      styles.text.push({
        name: `Kisani Partner/More/${st.fontSize} ${WEIGHT[st.fontWeight] || st.fontWeight}${lh ? ' · ' + lh : ''}${st.textCase && st.textCase !== 'ORIGINAL' ? ' · ' + st.textCase.toLowerCase() : ''}`,
        token: 'used in screens',
        fontFamily: 'Plus Jakarta Sans',
        fontWeight: st.fontWeight,
        cssWeight: st.fontWeight,
        fontSize: st.fontSize,
        lineHeight: lh ?? Math.round(st.fontSize * 1.25),
        letterSpacing: Math.round((st.letterSpacing || 0) * 100) / 100,
        textCase: st.textCase || 'ORIGINAL',
      });
    }
  }
  const textStyleFor = (st) => styles.text.find((t) => sameText(t, st));
  let count = 0;
  function tidy(n) {
    if (!n) return;
    count++;
    delete n._abs;
    for (const f of n.fills || []) {
      if (f.type === 'IMAGE') f.ref = refMap[f.ref] || f.ref;
      if (f.type === 'SOLID') f.style = colorStyleByKey[colorKey(f.color)];
    }
    for (const s2 of n.strokes || []) if (s2.type === 'SOLID') s2.style = colorStyleByKey[colorKey(s2.color)];
    if (n.type === 'TEXT') {
      const ts = textStyleFor(n.style);
      if (ts) n.textStyle = ts.name;
      n.style.colorStyle = colorStyleByKey[colorKey(n.style.color)];
    }
    (n.children || []).forEach(tidy);
  }
  for (const pg of pages) for (const f of pg.frames) {
    f.radius = undefined;
    f.clip = true;
    tidy(f);
  }
  for (const c of components) tidy(c.node);

  const out = {
    schema: 'kisani-partner.figma/1',
    meta: { title: 'Kisani Partner', generated: new Date().toISOString(), device: { width: 393, height: DEVICE_H, name: 'iPhone 15 / 393 × 852' }, screens: pages.reduce((a, p) => a + p.frames.length, 0), components: components.length, nodes: count, notes: 'Photos: Kisani Urjaa (client) and AI concept images (replace before launch). Hindi and Marathi strings need native-speaker review.' },
    styles,
    images: Object.fromEntries(conv.map((c) => [c.key, { mime: c.mime, width: c.width, height: c.height, base64: c.base64 }])),
    pages,
    components,
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out));
  console.log(`\n${out.meta.screens} screens, ${components.length} components, ${count} nodes, ${Object.keys(out.images).length} images → ${OUT} (${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB)`);
  if (failed.length) console.log('FAILED:\n  ' + failed.join('\n  '));
  if (errors.length) console.log('Page errors:', [...new Set(errors)].slice(0, 5));
})();
