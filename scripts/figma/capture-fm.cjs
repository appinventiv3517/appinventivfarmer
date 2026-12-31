/*
 * Captures every Farm Manager screen, sheet, dialog, error and empty state of
 * the Kisani Partner prototype into one Figma-ready JSON file.
 *
 *   VITE_APP=didi npx vite --mode demodidi --port 5199 &
 *   node scripts/figma/capture-fm.cjs        → dist-figma/farm-manager.figma.json
 *   FIGMA_ONLY='Complaints' …                → only the sections whose name matches
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const BASE_URL = process.env.FIGMA_BASE ?? 'http://localhost:5199/';
const OUT = process.env.FIGMA_OUT ?? path.resolve(__dirname, '../../dist-figma/farm-manager.figma.json');
const SHOTS = process.env.FIGMA_SHOTS;
const ROOT = path.resolve(__dirname, '../..');
const KEY = 'kisani-urjaa:didi';
const ROUTE_KEY = 'kisani-urjaa:didi-route';
const LOGIN_KEY = 'kisani-urjaa:didi-login';
const SIGNUP_KEY = 'kisani-urjaa:didi-signup';
const DRAFT_KEY = 'kisani-urjaa:didi-farmer-draft';
const DEVICE_H = 852;
// A weekday morning in the middle of a month, so greetings, times and date pickers read naturally.
const NOW = new Date(process.env.FIGMA_NOW ?? '2026-12-16T09:41:00+05:30');

/* ---------- states ---------- */
const ROLE = 'farm-manager';
const S = (extra = {}) => ({ dataVersion: 6, ...extra, session: { onboarded: true, signedIn: true, language: 'en', role: ROLE, account: ROLE, ...(extra.session || {}) } });
const IN = S();
const EMPTY = S({ demo: { slow: false, fail: false, empty: true } });
const FAILED = S({ demo: { slow: false, fail: true, empty: false } });
const SLOW = S({ demo: { slow: true, fail: false, empty: false } });
const OUT_ = S({ session: { signedIn: false } });
const ROLE_ONLY = S({ session: { signedIn: false, onboarded: false } });
const FRESH = null;
const ACCOUNT = (step, extra = {}) => S({ newAccount: { userId: 'rahul01', phone: '9876543210', passwordHash: 'x', createdAt: NOW.toISOString(), step, ...extra } });
const BASIC = { doc: 'Voter ID', front: 'pdf', back: 'pdf', idNumber: 'ABC1234567', fullName: 'Rahul Vasant Deshmukh', gender: 'Male', dob: '1986-03-05' };
const ADDRESS = { line: 'House 14, near Hanuman temple', pincode: '443001', state: 'Maharashtra', district: 'Buldhana', mandal: 'Buldhana', village: 'Ratanpur' };
const PERSONAL = { relation: 'father', relativeName: 'Vasant Deshmukh', altPhone: '9123456780', email: 'rahul@example.com', education: 'High school' };
const DRAFT = (completed, extra = {}) => ({ phone: '9876501234', didiId: '', docType: '', idNumber: '', fullName: '', gender: '', dob: '', address: '', pincode: '', state: '', district: '', mandal: '', otherMandal: '', village: '', photo: '', relation: 'father', relationName: '', altPhone: '', email: '', education: '', completed, ...extra });
const D1 = { didiId: 'KD00007', docType: 'voter-id', idNumber: 'ABC1234567', fullName: 'Ashok Baban Kharat', gender: 'male', dob: '1981-06-14' };
const D2 = { ...D1, address: 'House 8, near the market yard', pincode: '443106', state: 'Maharashtra', district: 'Buldhana', mandal: 'Buldhana', village: 'Dhad' };
const D3 = { ...D2, relationName: 'Baban Kharat', altPhone: '9123456780', email: 'ashok@example.com', education: 'High school' };

const isoIn = (n) => new Date(NOW.getTime() + n * 86_400_000).toISOString().slice(0, 10);

/* ---------- setup helpers ---------- */
const frame = (p) => p.locator('#fj3-frame');
const dlg = (p) => p.getByRole('dialog').last();
const seq = (...fns) => async (p) => {
  for (const f of fns) {
    await f(p);
    await p.waitForTimeout(450);
  }
};
const btn = (name, where = frame) => (p) => where(p).getByRole('button', { name }).first().click();
const link = (name) => (p) => frame(p).getByRole('link', { name }).first().click();
const tab = (name) => (p) => frame(p).getByRole('tab', { name }).first().click();
const radio = (name, where = frame) => (p) => where(p).getByRole('radio', { name }).first().click();
const fill = (label, value, where = frame) => (p) => where(p).getByLabel(label).first().fill(value);
const box = (value, name) => (p) => (name ? frame(p).getByRole('textbox', { name }) : frame(p).getByRole('textbox')).first().fill(value);
const dbtn = (name) => btn(name, dlg);
const pick = (label, option) => seq(btn(label), dbtn(option));
const search = (q) => (p) => frame(p).getByRole('searchbox').first().fill(q);
const wait = (ms) => (p) => p.waitForTimeout(ms);
const esc = (p) => p.keyboard.press('Escape');
const toastGone = wait(4200);
const pickDate = (label) => seq(btn(label), async (p) => {
  const c = dlg(p).getByRole('gridcell');
  const n = await c.count();
  let seen = 0;
  for (let i = 0; i < n; i++) if ((await c.nth(i).isEnabled()) && (await c.nth(i).innerText()).trim() && ++seen === 3) return c.nth(i).click();
  throw new Error('no date to pick');
});
const PHOTO = (name) => path.join(ROOT, process.env.FIGMA_PHOTOS || 'dist-figma/photos', name);
const upload = (i, file) => (p) => p.locator('input[type=file]').nth(i).setInputFiles(PHOTO(file));
const more = (n) => async (p) => { for (let i = 0; i < n; i++) await frame(p).getByRole('button', { name: /increase|more|add one|\+/i }).first().click(); };

const CHECKIN_FILL = seq(btn(/^Check in$/), wait(700), dbtn('On deputation'), (p) => dlg(p).getByRole('button', { name: /^Mandal/ }).click(), dbtn(/Lonar/), upload(0, 'selfie.jpg'), upload(1, 'meter.jpg'), fill(/KM reading/, '48215', dlg), wait(600));
const CHECKED_IN = seq(CHECKIN_FILL, dbtn(/^Check in at/), wait(2600));
const BOOK_FILL = seq(pick(/^Select KD/, /Sumita/), pick(/^Select Farmer/, /Ram Prasad/), pick(/^Land/, /Wheat/), pick(/^Crop/, /Mustard/), fill(/Area to clear/, '1'), pickDate(/^Slot date/), pick(/^Slot time/, /7:00/));
const TASK_FILL = seq(more(2), box('Two visits done in Chikhli. Three left.', /notes/i), upload(0, 'visit.jpg'), wait(600));
const COMPLAINT_FILL = seq(pick(/^Issue type/, /Machinery/), pick(/^Mandal/, /Chikhli/), pick(/^O&M/, /Deepak/), btn('Add location'), wait(1200), fill(/Description/, 'The baler belt snapped near the canal road.'), upload(0, 'visit.jpg'), wait(500));

/* ---------- every Farm Manager screen, by flow ---------- */
const FLOWS = [
  ['01 · Launch and welcome', [
    { name: 'Splash', route: 'welcome', state: FRESH, splash: true },
    { name: 'Welcome · 1', route: 'welcome', state: FRESH },
    { name: 'Welcome · 2', route: 'welcome', state: FRESH, setup: btn('Next') },
    { name: 'Welcome · 3', route: 'welcome', state: FRESH, setup: seq(btn('Next'), btn('Next')) },
    { name: 'Choose your role', route: 'welcome/role', state: FRESH },
    { name: 'Choose your role · Farm Manager selected', route: 'welcome/role', state: FRESH, setup: radio('Farm Manager') },
    { name: 'Choose language', route: 'welcome/language', state: ROLE_ONLY },
  ]],
  ['02 · Log in', [
    { name: 'Log in · With OTP', route: 'login', state: OUT_ },
    { name: 'Log in · invalid number', route: 'login', state: OUT_, setup: seq(fill(/Registered mobile number/, '12345'), btn('Get OTP')) },
    { name: 'Log in · number not registered', route: 'login', state: OUT_, setup: seq(fill(/Registered mobile number/, '9876500000'), btn('Get OTP')) },
    { name: 'Enter OTP', route: 'login/otp', state: OUT_, session: { [LOGIN_KEY]: { phone: '9000000031', purpose: 'login' } } },
    { name: 'Enter OTP · wrong code', route: 'login/otp', state: OUT_, session: { [LOGIN_KEY]: { phone: '9000000031', purpose: 'login' } }, setup: (p) => p.keyboard.type('111111', { delay: 40 }), wait: 1600 },
    { name: 'Log in · User ID & Password', route: 'login', state: OUT_, setup: tab(/User ID/) },
    { name: 'Log in · wrong password', route: 'login', state: OUT_, setup: seq(tab(/User ID/), fill(/^User ID/, 'FM00001'), fill(/^Password/, 'wrongpass1'), btn(/^Log in$/)), wait: 1400 },
    { name: 'Forgot password', route: 'login/forgot', state: OUT_ },
    { name: 'Forgot password · not registered', route: 'login/forgot', state: OUT_, setup: seq(fill(/Registered mobile number/, '9876500000'), btn('Send OTP')) },
    { name: 'Set a new password', route: 'login/forgot?step=new', state: OUT_, session: { [LOGIN_KEY]: { phone: '9000000031', purpose: 'reset' } } },
    { name: 'Set a new password · mismatch', route: 'login/forgot?step=new', state: OUT_, session: { [LOGIN_KEY]: { phone: '9000000031', purpose: 'reset' } }, setup: seq(fill(/^New password/, 'manager@123'), fill(/^Confirm new password/, 'manager@12'), btn(/Save password/)) },
  ]],
  ['03 · Sign up', [
    { name: 'Sign up', route: 'signup', state: OUT_ },
    { name: 'Sign up · already registered', route: 'signup', state: OUT_, setup: seq(fill(/Mobile number/, '9000000031'), btn(/Get OTP|Continue/)) },
    { name: 'Verify mobile number', route: 'signup/otp', state: OUT_, session: { [SIGNUP_KEY]: { phone: '9876543210' } } },
    { name: 'Create User ID', route: 'signup/user-id', state: OUT_, session: { [SIGNUP_KEY]: { phone: '9876543210', verified: true } } },
    { name: 'Create User ID · error', route: 'signup/user-id', state: OUT_, session: { [SIGNUP_KEY]: { phone: '9876543210', verified: true } }, setup: seq(fill(/^User ID/, 'ab'), btn(/Continue/)) },
    { name: 'Create password', route: 'signup/password', state: OUT_, session: { [SIGNUP_KEY]: { phone: '9876543210', verified: true, userId: 'rahul01' } } },
    { name: 'Create password · mismatch', route: 'signup/password', state: OUT_, session: { [SIGNUP_KEY]: { phone: '9876543210', verified: true, userId: 'rahul01' } }, setup: seq(fill(/^Password/, 'abcd@12345'), fill(/^Confirm password/, 'abcd@1234'), btn(/Continue|Create/)) },
  ]],
  ['04 · Profile setup', [
    { name: 'Setup 1 · Basic details', route: 'setup/1', state: ACCOUNT(1) },
    { name: 'Setup 1 · select document', route: 'setup/1', state: ACCOUNT(1), setup: btn(/Document/) },
    { name: 'Setup 1 · document chosen', route: 'setup/1', state: ACCOUNT(1, { basic: { ...BASIC, front: undefined, back: undefined } }) },
    { name: 'Setup 1 · filled', route: 'setup/1', state: ACCOUNT(2, { basic: BASIC }) },
    { name: 'Setup 1 · errors', route: 'setup/1', state: ACCOUNT(1), setup: btn(/Continue|Next/) },
    { name: 'Setup 2 · Address', route: 'setup/2', state: ACCOUNT(2, { basic: BASIC }) },
    { name: 'Setup 2 · filled', route: 'setup/2', state: ACCOUNT(3, { basic: BASIC, address: ADDRESS }) },
    { name: 'Setup 3 · Personal details', route: 'setup/3', state: ACCOUNT(3, { basic: BASIC, address: ADDRESS }) },
    { name: 'Setup 3 · add photo', route: 'setup/3', state: ACCOUNT(3, { basic: BASIC, address: ADDRESS }), setup: btn(/profile photo/) },
    { name: 'Setup 3 · filled', route: 'setup/3', state: ACCOUNT(3, { basic: BASIC, address: ADDRESS, personal: PERSONAL }) },
    { name: 'Thanks for joining', route: 'setup/submitted', state: ACCOUNT('submitted', { basic: BASIC, address: ADDRESS, personal: PERSONAL, submittedAt: NOW.toISOString() }) },
  ]],
  ['05 · Home', [
    { name: 'Home', route: 'home', state: IN, wait: 1500 },
    { name: 'Home · checked in', route: 'home', state: IN, setup: CHECKED_IN },
    { name: 'Home · language', route: 'home', state: IN, setup: btn(/language/i) },
    { name: 'Weather details', route: 'home', state: IN, setup: seq(wait(800), btn(/degrees|real feel/i)), wait: 1200 },
    { name: 'Weather details · more', route: 'home', state: IN, setup: seq(wait(800), btn(/degrees|real feel/i), wait(900), dbtn(/More details/)), wait: 900 },
    { name: 'Weather · today', route: 'weather', state: IN, wait: 1500 },
    { name: 'Weather · another day', route: `weather/${isoIn(1)}`, state: IN, wait: 1500 },
    { name: 'Notifications', route: 'notifications', state: IN },
    { name: 'Notifications · unread', route: 'notifications', state: IN, setup: btn(/^Unread/) },
    { name: 'Notifications · empty', route: 'notifications', state: S({ unread: [] }), setup: btn(/^Unread/) },
  ]],
  ['06 · Scan QR', [
    { name: 'My QR code', route: 'scan', state: IN },
    { name: 'Scanner', route: 'scan', state: IN, camera: true, setup: btn('Scan QR'), wait: 1200 },
    { name: 'Scanner · camera not available', route: 'scan', state: IN, setup: btn('Scan QR'), wait: 1200 },
  ]],
  ['07 · Attendance', [
    { name: 'Attendance · not checked in', route: 'attendance', state: IN },
    { name: 'Check in', route: 'attendance', state: IN, setup: btn('Check in'), wait: 1500 },
    { name: 'Check in · on designated', route: 'attendance', state: IN, setup: seq(btn('Check in'), wait(700), dbtn('On designated')) },
    { name: 'Check in · on deputation', route: 'attendance', state: IN, setup: seq(btn('Check in'), wait(700), dbtn('On deputation')) },
    { name: 'Check in · select mandal', route: 'attendance', state: IN, setup: seq(btn('Check in'), wait(700), dbtn('On deputation'), dbtn(/^Mandal/)) },
    { name: 'Check in · filled', route: 'attendance', state: IN, setup: CHECKIN_FILL },
    { name: 'Check in · no location', route: 'attendance', state: IN, noGeo: true, setup: btn('Check in'), wait: 1500 },
    { name: 'Check in · done', route: 'attendance', state: IN, setup: seq(CHECKIN_FILL, dbtn(/^Check in at/)), wait: 500 },
    { name: 'Attendance · checked in', route: 'attendance', state: IN, setup: CHECKED_IN },
    { name: 'Check out', route: 'attendance', state: IN, setup: seq(CHECKED_IN, btn('Check out')), wait: 1200 },
    { name: 'Check out · filled', route: 'attendance', state: IN, setup: seq(CHECKED_IN, btn('Check out'), wait(800), upload(0, 'selfie.jpg')), wait: 800 },
    { name: 'Attendance · day complete', route: 'attendance', state: IN, setup: seq(CHECKED_IN, btn('Check out'), wait(800), upload(0, 'selfie.jpg'), wait(600), dbtn(/^Check out at/), wait(2600)) },
    { name: 'Attendance · past day', route: 'attendance', state: IN, setup: btn(/^View /) },
  ]],
  ['08 · Tasks', [
    { name: 'Tasks · Pending', route: 'tasks', state: IN },
    { name: 'Tasks · In progress', route: 'tasks', state: IN, setup: tab(/In progress/) },
    { name: 'Tasks · Closed', route: 'tasks', state: IN, setup: tab(/Closed/) },
    { name: 'Tasks · filters', route: 'tasks', state: IN, setup: btn(/^Filters/) },
    { name: 'Tasks · filters, pick a date', route: 'tasks', state: IN, setup: seq(btn(/^Filters/), dbtn(/^From/)) },
    { name: 'Tasks · no match', route: 'tasks', state: IN, setup: 'taskNoMatch' },
    { name: 'Tasks · empty', route: 'tasks', state: EMPTY },
    { name: 'Task · pending', route: 'tasks/T-3107', state: IN },
    { name: 'Add progress', route: 'tasks/T-3107/progress', state: IN },
    { name: 'Add progress · filled', route: 'tasks/T-3107/progress', state: IN, setup: TASK_FILL },
    { name: 'Task · progress saved', route: 'tasks/T-3107/progress', state: IN, setup: seq(TASK_FILL, btn('Save progress'), wait(1200)) },
    { name: 'Task · in progress', route: 'tasks/T-3104', state: IN },
    { name: 'Edit progress', route: 'tasks/T-3104/progress', state: IN },
    { name: 'Submit for approval', route: 'tasks/T-3104', state: IN, setup: btn('Submit for approval') },
    { name: 'Submitted for approval', route: 'tasks/T-3104', state: IN, setup: seq(btn('Submit for approval'), dbtn(/^Submit$/)), wait: 2200 },
    { name: 'Task · in review', route: 'tasks/T-3099', state: IN },
    { name: 'Task · rejected', route: 'tasks/T-3092', state: IN },
    { name: 'Resubmit task', route: 'tasks/T-3092/progress', state: IN },
    { name: 'Resubmit · confirm', route: 'tasks/T-3092/progress', state: IN, setup: seq(box('Added the boundary photos for plots 3 and 7.'), upload(0, 'visit.jpg'), wait(500), btn('Resubmit')) },
    { name: 'Task · resubmitted', route: 'tasks/T-3085', state: IN },
    { name: 'Task · approved', route: 'tasks/T-3071', state: IN },
    { name: 'Task · lapsed (can reopen)', route: 'tasks/T-3078', state: IN },
    { name: 'Reopen and add progress', route: 'tasks/T-3078/progress', state: IN },
    { name: 'Task · reopened', route: 'tasks/T-3078/progress', state: IN, setup: seq(more(1), box('Third route agreed for Sakegaon.', /notes/i), upload(0, 'visit.jpg'), wait(500), btn('Save progress'), wait(1500), toastGone) },
    { name: 'Task · lapsed (grace period over)', route: 'tasks/T-3066', state: IN },
    { name: 'Add progress · not allowed', route: 'tasks/T-3066/progress', state: IN },
    { name: 'Progress details', route: 'tasks/T-3104/history', state: IN },
    { name: 'Progress details · reviewed', route: 'tasks/T-3085/history', state: IN },
    { name: 'Progress details · proof', route: 'tasks/T-3104/history', state: IN, setup: btn(/^View /) },
  ]],
  ['09 · Farmers', [
    { name: 'Farmers', route: 'farmers', state: IN },
    { name: 'Farmers · filters', route: 'farmers', state: IN, setup: btn(/^Filters/) },
    { name: 'Farmers · select villages', route: 'farmers', state: IN, setup: seq(btn(/^Filters/), dbtn(/Village/), (p) => dlg(p).getByRole('checkbox', { name: /Lonar/ }).first().click(), (p) => dlg(p).getByRole('checkbox', { name: /Mehkar/ }).first().click()) },
    { name: 'Farmers · no results', route: 'farmers', state: IN, setup: search('zzzz') },
    { name: 'Farmers · empty', route: 'farmers', state: EMPTY },
    { name: 'Farmer · overview (unverified)', route: 'farmers/KU-F-10257', state: IN },
    { name: 'Farmer · verify', route: 'farmers/KU-F-10257', state: IN, setup: btn(/Verify now/) },
    { name: 'Farmer · verify (method chosen)', route: 'farmers/KU-F-10257', state: IN, setup: seq(btn(/Verify now/), radio(/Physical/, dlg), fill(/Remarks/, 'Met at the farm. Details match the ID.', dlg)) },
    { name: 'Farmer · verified just now', route: 'farmers/KU-F-10257', state: IN, setup: seq(btn(/Verify now/), radio(/Physical/, dlg), dbtn('Submit'), wait(1600)) },
    { name: 'Farmer · overview (verified)', route: 'farmers/KU-F-10231', state: IN },
    { name: 'Farmer · land & crops', route: 'farmers/KU-F-10231?tab=land', state: IN },
    { name: 'Farmer · land & crops (area history expanded)', route: 'farmers/KU-F-10231?tab=land', state: IN, setup: btn(/Area history/) },
    { name: 'Crops on this plot', route: 'farmers/KU-F-10231/lands/l2/crops', state: IN },
    { name: 'Farmer · land filters', route: 'farmers/KU-F-10231?tab=land', state: IN, setup: btn(/^Filters/) },
    { name: 'Farmer · no land matches', route: 'farmers/KU-F-10231?tab=land', state: IN, setup: 'landNoMatch' },
    { name: 'Farmer · no land', route: 'farmers/KU-F-10278?tab=land', state: IN },
    { name: 'Farmer · address', route: 'farmers/KU-F-10231?tab=address', state: IN },
    { name: 'Farmer · not found', route: 'farmers/KU-F-99999', state: IN },
    { name: 'Land location map · no land', route: 'farmers/KU-F-10278/lands/tag', state: IN },
    { name: 'Land location map', route: 'farmers/KU-F-10257/lands/tag?land=l2', state: IN },
    { name: 'Land location map · geo-fenced', route: 'farmers/KU-F-10257/lands/tag?land=l1', state: IN },
  ]],
  ['10 · Add farmer', [
    { name: 'Mobile number', route: 'farmers/new', state: IN },
    { name: 'Mobile number · already registered', route: 'farmers/new', state: IN, setup: fill(/Mobile number/, '9000010257') },
    { name: 'Enter the OTP', route: 'farmers/new', state: IN, setup: seq(fill(/Mobile number/, '9876501234'), btn('Proceed')), wait: 1800 },
    { name: 'Enter the OTP · wrong code', route: 'farmers/new', state: IN, setup: seq(fill(/Mobile number/, '9876501234'), btn('Proceed'), wait(1500), (p) => p.keyboard.type('111111', { delay: 40 })), wait: 1600 },
    { name: 'Farmer profile 1 · Personal details', route: 'farmers/new/details/1', state: IN, session: { [DRAFT_KEY]: DRAFT(0) } },
    { name: 'Farmer profile 1 · select Kisani Didi', route: 'farmers/new/details/1', state: IN, session: { [DRAFT_KEY]: DRAFT(0) }, setup: btn(/Kisani Didi/) },
    { name: 'Farmer profile 1 · select document', route: 'farmers/new/details/1', state: IN, session: { [DRAFT_KEY]: DRAFT(0) }, setup: btn(/Document/) },
    { name: 'Farmer profile 1 · filled', route: 'farmers/new/details/1', state: IN, session: { [DRAFT_KEY]: DRAFT(0, D1) }, setup: seq(upload(0, 'id-front.jpg'), upload(1, 'id-back.jpg'), toastGone) },
    { name: 'Farmer profile 1 · errors', route: 'farmers/new/details/1', state: IN, session: { [DRAFT_KEY]: DRAFT(0) }, setup: btn('Continue') },
    { name: 'Farmer profile 2 · Address details', route: 'farmers/new/details/2', state: IN, session: { [DRAFT_KEY]: DRAFT(1, D1) } },
    { name: 'Farmer profile 2 · select state', route: 'farmers/new/details/2', state: IN, session: { [DRAFT_KEY]: DRAFT(1, D1) }, setup: btn(/State/) },
    { name: 'Farmer profile 2 · select district', route: 'farmers/new/details/2', state: IN, session: { [DRAFT_KEY]: DRAFT(1, { ...D2, district: '', mandal: '', village: '' }) }, setup: btn(/District/) },
    { name: 'Farmer profile 2 · select mandal', route: 'farmers/new/details/2', state: IN, session: { [DRAFT_KEY]: DRAFT(1, { ...D2, mandal: '', village: '' }) }, setup: btn(/Mandal/) },
    { name: 'Farmer profile 2 · filled', route: 'farmers/new/details/2', state: IN, session: { [DRAFT_KEY]: DRAFT(1, D2) } },
    { name: 'Farmer profile 2 · errors', route: 'farmers/new/details/2', state: IN, session: { [DRAFT_KEY]: DRAFT(1, D1) }, setup: btn('Continue') },
    { name: 'Farmer profile 3 · Additional details', route: 'farmers/new/details/3', state: IN, session: { [DRAFT_KEY]: DRAFT(2, D2) } },
    { name: 'Farmer profile 3 · select education', route: 'farmers/new/details/3', state: IN, session: { [DRAFT_KEY]: DRAFT(2, D2) }, setup: btn(/Highest education/) },
    { name: 'Farmer profile 3 · filled', route: 'farmers/new/details/3', state: IN, session: { [DRAFT_KEY]: DRAFT(2, D3) }, setup: upload(0, 'selfie.jpg') },
    { name: 'Farmer profile 3 · errors', route: 'farmers/new/details/3', state: IN, session: { [DRAFT_KEY]: DRAFT(2, { ...D2, altPhone: '12345', email: 'ashok@' }) }, setup: btn('Submit') },
    { name: 'Farmer added', route: 'farmers/new/details/3', state: IN, session: { [DRAFT_KEY]: DRAFT(2, D3) }, setup: btn('Submit'), wait: 2500 },
    { name: 'New farmer · details', route: 'farmers/new/details/3', state: IN, session: { [DRAFT_KEY]: DRAFT(2, D3) }, setup: seq(btn('Submit'), wait(2200), btn('View farmer'), wait(1600)) },
  ]],
  ['11 · Data collection', [
    { name: 'Form cycles', route: 'farmers/KU-F-10231/collection', state: IN },
    { name: 'Form cycles · none', route: 'farmers/KU-F-10244/collection', state: IN },
    { name: 'Form cycles · no land', route: 'farmers/KU-F-10278/collection', state: IN },
    { name: 'Form cycle · in progress', route: 'farmers/KU-F-10231/collection/c2', state: IN },
    { name: 'Form cycle · complete', route: 'farmers/KU-F-10231/collection/c1', state: IN },
    { name: 'New form cycle', route: 'farmers/KU-F-10244/collection/new/land_prep/edit', state: IN },
    { name: 'New form cycle · select land', route: 'farmers/KU-F-10244/collection/new/land_prep/edit', state: IN, setup: btn(/^Select land/) },
    { name: 'New form cycle · errors', route: 'farmers/KU-F-10244/collection/new/land_prep/edit', state: IN, setup: seq(btn('Submit')) },
    ...[['land_prep', 'Land Preparation'], ['sowing', 'Sowing & Transplantation'], ['intercultivation', 'Intercultivation'], ['water', 'Water'], ['nutrient', 'Nutrient'], ['pesticide', 'Pesticide'], ['harvest', 'Harvest'], ['transport', 'Transport']].map(([k, t]) => ({ name: `Form · ${t} (view)`, route: `farmers/KU-F-10231/collection/c1/${k}`, state: IN })),
    ...[['land_prep', 'Land Preparation'], ['sowing', 'Sowing & Transplantation'], ['intercultivation', 'Intercultivation'], ['water', 'Water'], ['nutrient', 'Nutrient'], ['pesticide', 'Pesticide'], ['harvest', 'Harvest'], ['transport', 'Transport']].map(([k, t]) => ({ name: `Form · ${t} (edit)`, route: `farmers/KU-F-10231/collection/c1/${k}/edit`, state: IN })),
    { name: 'Form · fill in the next step', route: 'farmers/KU-F-10231/collection/c2/intercultivation/edit', state: IN },
    { name: 'Form · two forms in one step', route: 'farmers/KU-F-10231/collection/c1/water/edit', state: IN, setup: btn(/^Add another/) },
    { name: 'Form · delete form', route: 'farmers/KU-F-10231/collection/c1/water/edit', state: IN, setup: seq(btn(/^Add another/), wait(400), btn(/^Delete form 2/)) },
    { name: 'Form · select date', route: 'farmers/KU-F-10231/collection/c2/intercultivation/edit', state: IN, setup: btn(/^Date/) },
    { name: 'Form · not open yet', route: 'farmers/KU-F-10231/collection/c2/harvest/edit', state: IN },
    { name: 'Form · nothing submitted yet', route: 'farmers/KU-F-10231/collection/c2/harvest', state: IN },
  ]],
  ['12 · Bookings', [
    { name: 'Bookings', route: 'bookings', state: IN },
    { name: 'Bookings · one status', route: 'bookings', state: IN, setup: btn(/^Booking approved/) },
    { name: 'Bookings · filters', route: 'bookings', state: IN, setup: btn(/^Filters/) },
    { name: 'Bookings · select crops', route: 'bookings', state: IN, setup: seq(btn(/^Filters/), dbtn(/Crop/), (p) => dlg(p).getByRole('checkbox', { name: /Paddy/ }).first().click(), (p) => dlg(p).getByRole('checkbox', { name: /Cotton/ }).first().click()) },
    { name: 'Bookings · select farmer', route: 'bookings', state: IN, setup: seq(btn(/^Filters/), dbtn(/Farmer/)) },
    { name: 'Bookings · no results', route: 'bookings', state: IN, setup: search('zzzz') },
    { name: 'Bookings · empty', route: 'bookings', state: EMPTY },
    { name: 'Booking · awaiting approval', route: 'bookings/4627', state: IN },
    { name: 'Booking · approved', route: 'bookings/4619', state: IN },
    { name: 'Booking · rejected', route: 'bookings/4612', state: IN },
    { name: 'Booking · cancellation requested', route: 'bookings/4603', state: IN },
    { name: 'Booking · cancelled', route: 'bookings/4608', state: IN },
    { name: 'Booking · completed', route: 'bookings/4594', state: IN },
    { name: 'Booking · expired', route: 'bookings/4575', state: IN },
    { name: 'Booking · not found', route: 'bookings/9999', state: IN },
  ]],
  ['13 · New booking', [
    { name: 'New booking', route: 'bookings/new', state: IN },
    { name: 'New booking · select Kisani Didi', route: 'bookings/new', state: IN, setup: btn(/^Select KD/) },
    { name: 'New booking · select farmer', route: 'bookings/new', state: IN, setup: seq(pick(/^Select KD/, /Sumita/), btn(/^Select Farmer/)) },
    { name: 'New booking · farmer has no land', route: 'bookings/new', state: IN, setup: seq(pick(/^Select KD/, /Sumita/), pick(/^Select Farmer/, /Vitthal/)) },
    { name: 'New booking · select land', route: 'bookings/new', state: IN, setup: seq(pick(/^Select KD/, /Sumita/), pick(/^Select Farmer/, /Ram Prasad/), btn(/^Land/)) },
    { name: 'New booking · select crop', route: 'bookings/new', state: IN, setup: seq(pick(/^Select KD/, /Sumita/), pick(/^Select Farmer/, /Ram Prasad/), pick(/^Land/, /Wheat/), btn(/^Crop/)) },
    { name: 'New booking · select date', route: 'bookings/new', state: IN, setup: btn(/^Slot date/) },
    { name: 'New booking · select time', route: 'bookings/new', state: IN, setup: btn(/^Slot time/) },
    { name: 'New booking · errors', route: 'bookings/new', state: IN, setup: btn('Create booking') },
    { name: 'New booking · filled', route: 'bookings/new', state: IN, setup: BOOK_FILL },
    { name: 'New booking · check the details', route: 'bookings/new', state: IN, setup: seq(BOOK_FILL, btn('Create booking')) },
    { name: 'Booking created', route: 'bookings/new', state: IN, setup: seq(BOOK_FILL, btn('Create booking'), dbtn('Confirm booking')), wait: 2200 },
  ]],
  ['14 · Kisani Didis', [
    { name: 'My Kisani Didis', route: 'didis', state: IN },
    { name: 'My Kisani Didis · no results', route: 'didis', state: IN, setup: search('zzzz') },
    { name: 'Kisani Didi details', route: 'didis/KD00001', state: IN },
    { name: 'Kisani Didi details · no location or events', route: 'didis/KD00012', state: IN },
    { name: 'Kisani Didi details · filter events', route: 'didis/KD00001', state: IN, setup: btn(/^Filters/) },
    { name: 'Kisani Didi details · no events match', route: 'didis/KD00007', state: IN, setup: seq(btn(/^Filters/), dbtn(/Lapsed/), dbtn(/^Apply|^Show/)) },
    { name: 'Kisani Didi · not found', route: 'didis/KD99999', state: IN },
    { name: 'Event details · upcoming', route: 'didis/KD00007/events/ev4', state: IN },
    { name: 'Event details · with replies', route: 'didis/KD00001/events/ev1', state: IN },
    { name: 'Event details · completed', route: 'didis/KD00001/events/ev2', state: IN },
    { name: 'Event details · lapsed', route: 'didis/KD00001/events/ev3', state: IN },
    { name: 'Event details · farmer replies', route: 'didis/KD00001/events/ev1', state: IN, setup: btn(/^Interested/) },
    { name: 'Event · not found', route: 'didis/KD00001/events/ev999', state: IN },
  ]],
  ['15 · Complaints', [
    { name: 'My complaints', route: 'complaints', state: IN },
    { name: 'My complaints · filters', route: 'complaints', state: IN, setup: btn(/^Filters/) },
    { name: 'My complaints · no match', route: 'complaints', state: IN, setup: seq(btn(/^Filters/), dbtn('Resolved'), dbtn('Manpower'), dbtn(/^Apply|^Show/)) },
    { name: 'My complaints · empty', route: 'complaints', state: EMPTY },
    { name: 'Complaint · open', route: 'complaints/TKT0086', state: IN },
    { name: 'Complaint · waiting for O&M', route: 'complaints/TKT0083', state: IN },
    { name: 'Complaint · machinery', route: 'complaints/TKT0076', state: IN },
    { name: 'Complaint · resolved', route: 'complaints/TKT0047', state: IN },
    { name: 'Complaint · not found', route: 'complaints/TKT9999', state: IN },
    { name: 'Raise a complaint', route: 'complaints/new', state: IN },
    { name: 'Raise a complaint · select issue type', route: 'complaints/new', state: IN, setup: btn(/^Issue type/) },
    { name: 'Raise a complaint · machinery', route: 'complaints/new', state: IN, setup: pick(/^Issue type/, /Machinery/) },
    { name: 'Raise a complaint · select mandal', route: 'complaints/new', state: IN, setup: seq(pick(/^Issue type/, /Machinery/), btn(/^Mandal/)) },
    { name: 'Raise a complaint · no O&M in the mandal', route: 'complaints/new', state: IN, setup: seq(pick(/^Issue type/, /Machinery/), pick(/^Mandal/, /Shegaon/)) },
    { name: 'Raise a complaint · select O&M', route: 'complaints/new', state: IN, setup: seq(pick(/^Issue type/, /Machinery/), pick(/^Mandal/, /Chikhli/), btn(/^O&M/)) },
    { name: 'Raise a complaint · location not available', route: 'complaints/new', state: IN, noGeo: true, setup: seq(pick(/^Issue type/, /Machinery/), btn('Add location')), wait: 1200 },
    { name: 'Raise a complaint · other', route: 'complaints/new', state: IN, setup: pick(/^Issue type/, 'Other') },
    { name: 'Raise a complaint · filled', route: 'complaints/new', state: IN, setup: COMPLAINT_FILL },
    { name: 'Complaint raised', route: 'complaints/new', state: IN, setup: seq(COMPLAINT_FILL, btn('Raise complaint')), wait: 1200 },
  ]],
  ['16 · Profile', [
    { name: 'Profile', route: 'profile', state: IN },
    { name: 'Profile · text size', route: 'profile', state: IN, setup: btn(/Text size/) },
    { name: 'Profile · log out', route: 'profile', state: IN, setup: btn(/Log out/) },
    { name: 'My profile', route: 'profile/me', state: IN },
    { name: 'My profile · edit', route: 'profile/me', state: IN, setup: btn(/^Edit$/) },
    { name: 'My profile · edit errors', route: 'profile/me', state: IN, setup: seq(btn(/^Edit$/), fill(/Email/, 'rahul@'), btn('Save changes')) },
    { name: 'My profile · photo', route: 'profile/me', state: IN, setup: btn(/profile photo/) },
    { name: 'Change language', route: 'profile/language', state: IN },
    { name: 'Change password', route: 'profile/password', state: IN },
    { name: 'Change password · errors', route: 'profile/password', state: IN, setup: 'passwordErrors' },
    { name: 'Feedback', route: 'feedback', state: IN },
    { name: 'Feedback · filled', route: 'feedback', state: IN, setup: seq(radio('5 stars'), box('Bookings are much quicker now.')) },
    { name: 'Feedback · sent', route: 'feedback', state: IN, setup: seq(radio('5 stars'), btn('Submit'), wait(1200)) },
    { name: 'FAQs', route: 'profile/faqs', state: IN },
    { name: 'FAQs · no match', route: 'profile/faqs', state: IN, setup: search('zzzz') },
    { name: 'Contact us', route: 'profile/contact', state: IN },
    { name: 'Contact us · message sent', route: 'profile/contact', state: IN, setup: seq(box('Please call me about booking 4603.'), btn(/^Send/), wait(1200)) },
    { name: 'About us', route: 'profile/info/about', state: IN },
    { name: 'Privacy policy', route: 'profile/info/privacy', state: IN },
    { name: 'Delete account', route: 'profile/info/privacy', state: IN, setup: btn(/^Delete account$/) },
    { name: 'Terms & conditions', route: 'profile/info/terms', state: IN },
  ]],
  ['17 · System states', [
    { name: 'Loading · list', route: 'farmers', state: SLOW, wait: 250, noSettle: true },
    { name: 'Loading · details', route: 'farmers/KU-F-10231', state: SLOW, wait: 250, noSettle: true },
    { name: 'Something went wrong', route: 'farmers', state: FAILED, wait: 2600 },
  ]],
];
const CUSTOM = {
  // Nothing in the Pending tab falls in the last 7 days of due dates, so the date filter gives the empty result.
  taskNoMatch: seq(btn(/^Filters/), async (p) => {
    const chips = dlg(p).getByRole('button');
    const names = await chips.allInnerTexts();
    const i = names.findIndex((n) => /last 7|overdue|past/i.test(n));
    await chips.nth(i < 0 ? 0 : i).click();
  }, dbtn(/^Apply|^Show/)),
  landNoMatch: seq(btn(/^Filters/), async (p) => {
    const b = dlg(p).getByRole('button', { name: /\b0$/ });
    if (await b.count()) await b.first().click();
  }, dbtn(/^Apply|^Show/)),
  passwordErrors: async (p) => {
    const f = frame(p).locator('input');
    await f.nth(0).fill('wrongpass1');
    await f.nth(1).fill('abc');
    await f.nth(2).fill('abcd');
    await frame(p).getByRole('button', { name: /change password|save/i }).last().click();
  },
};

/* ---------- sizing: which sides hug their content and which fill the parent ---------- */
const near = (a, b, e = 1.2) => Math.abs(a - b) <= e;
function sizing(n) {
  const kids = (n.children || []).filter((k) => k.positioning !== 'ABSOLUTE');
  kids.concat((n.children || []).filter((k) => k.positioning === 'ABSOLUTE')).forEach(sizing);
  if (n.type !== 'FRAME' || !n.layout) return;
  const L = n.layout, V = L.mode === 'VERTICAL';
  const [t, r, b, l] = L.padding;
  const innerW = n.width - l - r, innerH = n.height - t - b;
  for (const k of kids) {
    if (k.type === 'SPACER') { if (V) k.fillW = undefined; continue; }
    if (k.type === 'SVG') continue;
    if (V && near(k.width, innerW) && k.autoResize !== 'WIDTH_AND_HEIGHT') k.sizeH = 'FILL';
    if (!V && near(k.height, innerH) && k.type === 'FRAME' && k.children?.length) k.sizeV = 'FILL';
  }
  // In a row, the widest flexible child takes the free space when the row is full.
  if (!V && kids.length) {
    const used = kids.reduce((a, k) => a + k.width, 0) + L.spacing * (kids.length - 1);
    if (near(used, innerW)) {
      const flex = kids.filter((k) => (k.type === 'FRAME' && k.children?.length) || (k.type === 'TEXT' && k.autoResize === 'HEIGHT'));
      const w = flex.length ? Math.max(...flex.map((k) => k.width)) : 0;
      const top = flex.filter((k) => near(k.width, w));
      if (top.length && (top.length > 1 || w > innerW * 0.45)) top.forEach((k) => (k.sizeH = 'FILL'));
    }
  }
  // A row that is full, with free space between its items: space between, not a fixed gap.
  if (!V && kids.length > 1 && L.spacing > 20 && !kids.some((k) => k.sizeH === 'FILL') && near(kids.reduce((a, k) => a + k.width, 0) + L.spacing * (kids.length - 1), innerW)) {
    L.primary = 'SPACE_BETWEEN';
    n.spread = true;
  }
  if (!kids.length) return;
  const main = kids.reduce((a, k) => a + (V ? k.height : k.width), 0) + L.spacing * (kids.length - 1);
  // Only items with a size of their own can give a hugging frame its size; stretched ones can't.
  const cross = Math.max(0, ...kids.filter((k) => !(V ? k.sizeH : k.sizeV)).map((k) => (V ? k.width : k.height)));
  const hugMain = near(main, V ? innerH : innerW), hugCross = near(cross, V ? innerW : innerH);
  const canHugH = V ? hugCross && !kids.every((k) => k.sizeH === 'FILL') : hugMain && !kids.some((k) => k.sizeH === 'FILL');
  const canHugV = V ? hugMain : hugCross && !kids.every((k) => k.sizeV === 'FILL');
  n.hugH = canHugH && !n.spread;
  n.hugV = canHugV;
}

/** Content centred in a wide box (buttons): centre it, instead of large equal paddings. */
function centre(n) {
  const L = n.layout;
  if (n.type === 'FRAME' && L?.mode === 'HORIZONTAL' && n.sizeH === 'FILL' && L.primary === 'MIN' && L.padding[3] > 24 && Math.abs(L.padding[1] - L.padding[3]) < 2 && !(n.children || []).some((k) => k.sizeH === 'FILL')) {
    L.primary = 'CENTER';
    L.padding = [L.padding[0], 16, L.padding[2], 16];
    n.hugH = false;
  }
  (n.children || []).forEach(centre);
}

/* ---------- remove wrapper layers that add nothing ---------- */
const plain = (n) => !n.fills?.length && !n.strokes?.length && !n.effects?.length && (n.opacity == null || n.opacity >= 1) && !n.blendMode;
const GENERIC = /^(div|span|section|ul|li|p|a|button|frame|offset|main|pages?|screen|header|footer|nav|form|article|svg|dl|dt|dd|strong|small)$/;
function slim(n) {
  if (!n.children) return n;
  n.children = n.children.map(slim).filter((k) => !(k.positioning === 'ABSOLUTE' && k.type === 'FRAME' && plain(k) && !k.children?.length));
  const k = n.children[0];
  if (n.children.length === 1 && n.type === 'FRAME' && k.type === 'FRAME' && plain(n) && !(n.radius || []).some(Boolean) && Math.abs(k.width - n.width) < 0.6 && Math.abs(k.height - n.height) < 0.6 && (k.positioning !== 'ABSOLUTE' || (Math.abs(k.x) < 0.6 && Math.abs(k.y) < 0.6))) {
    return { ...k, name: GENERIC.test(k.name) && !GENERIC.test(n.name) ? n.name : k.name, _abs: n._abs, positioning: n.positioning, x: n.x, y: n.y, clip: k.clip || n.clip };
  }
  return n;
}

/* ---------- grids and wrapped rows become nested rows and columns ---------- */
const r2 = (v) => Math.round(v * 100) / 100;
/** Auto Layout for items that sit one after another: padding, gap (or spacers) and alignment from their positions. */
function stack(kids, V, W, H) {
  const p = V ? 'y' : 'x', s = V ? 'height' : 'width', cp = V ? 'x' : 'y', cs = V ? 'width' : 'height';
  const list = [...kids].sort((a, b) => a[p] - b[p]);
  const gaps = list.slice(1).map((k, i) => r2(k[p] - list[i][p] - list[i][s]));
  const even = gaps.every((g) => Math.abs(g - gaps[0]) < 0.75);
  const cross = V ? W : H, main = V ? H : W;
  const offs = list.map((k) => k[cp]), ends = list.map((k) => cross - k[cp] - k[cs]);
  const lo = Math.max(0, Math.min(...offs)), hi = Math.max(0, Math.min(...ends));
  const same = (v) => v.every((x) => Math.abs(x - v[0]) < 0.75);
  let counter = 'MIN', c0 = lo, c1 = hi;
  if (!same(offs)) {
    if (list.every((k, i) => Math.abs(offs[i] - ends[i]) < 1.5)) { counter = 'CENTER'; c0 = c1 = 0; }
    else if (same(ends)) { counter = 'MAX'; c0 = 0; }
  }
  const first = Math.max(0, list[0][p]), last = Math.max(0, main - list[list.length - 1][p] - list[list.length - 1][s]);
  const children = [];
  list.forEach((k, i) => {
    if (i && !even && gaps[i - 1] > 0.01) children.push({ type: 'SPACER', name: 'spacer', width: V ? 1 : gaps[i - 1], height: V ? gaps[i - 1] : 1 });
    const extra = counter === 'MIN' ? r2(k[cp] - c0) : 0;
    let node = { ...k, positioning: undefined };
    if (extra > 0.5) node = { type: 'FRAME', name: 'offset', width: V ? r2(k.width + extra) : k.width, height: V ? k.height : r2(k.height + extra), layout: { mode: V ? 'HORIZONTAL' : 'VERTICAL', spacing: 0, padding: V ? [0, 0, 0, extra] : [extra, 0, 0, 0], primary: 'MIN', counter: 'MIN' }, children: [node] };
    children.push(node);
  });
  return { layout: { mode: V ? 'VERTICAL' : 'HORIZONTAL', spacing: even && gaps.length ? Math.max(0, gaps[0]) : 0, padding: V ? [first, c1, last, c0].map(r2) : [c0, last, c1, first].map(r2), primary: 'MIN', counter }, children };
}
/** Splits items into bands that don't touch, down the page (V) or across it. */
function bands(kids, V) {
  const p = V ? 'y' : 'x', s = V ? 'height' : 'width';
  const out = [];
  let edge = -Infinity;
  for (const k of [...kids].sort((a, b) => a[p] - b[p])) {
    if (k[p] >= edge - 1) out.push([k]); else out[out.length - 1].push(k);
    edge = Math.max(edge, k[p] + k[s]);
  }
  return out;
}
function cut(kids, W, H, V = true, depth = 0) {
  for (const dir of [V, !V]) {
    const b = bands(kids, dir);
    if (b.length < 2) continue;
    const items = b.map((g) => {
      if (g.length === 1) return g[0];
      const x = Math.min(...g.map((k) => k.x)), y = Math.min(...g.map((k) => k.y));
      const w = r2(Math.max(...g.map((k) => k.x + k.width)) - x), h = r2(Math.max(...g.map((k) => k.y + k.height)) - y);
      const inner = depth < 5 && cut(g.map((k) => ({ ...k, x: r2(k.x - x), y: r2(k.y - y) })), w, h, !dir, depth + 1);
      return inner && { type: 'FRAME', name: dir ? 'row' : 'column', x, y, width: w, height: h, ...inner };
    });
    if (items.every(Boolean)) return stack(items, dir, W, H);
  }
  return null;
}
function arrange(n) {
  const kids = n.children || [];
  const all = kids.length > 1 && kids.every((k) => k.positioning === 'ABSOLUTE');
  const flow = kids.filter((k) => !k._abs);
  if (n.type === 'FRAME' && all && flow.length > 1 && flow.every((k) => k.y > -1 && k.x > -1)) {
    let back = [], res = cut(flow, n.width, n.height);
    // A header photo that the next card overlaps stays behind; everything after it flows.
    if (!res && flow.length > 2) { back = [flow[0]]; res = cut(flow.slice(1), n.width, n.height); }
    if (res) {
      n.layout = res.layout;
      const abs = kids.filter((k) => k._abs);
      n.children = [...back, ...abs.filter((k) => kids.indexOf(k) < kids.indexOf(flow[0])), ...res.children, ...abs.filter((k) => kids.indexOf(k) > kids.indexOf(flow[0]))];
    }
  }
  (n.children || []).forEach(arrange);
}

/* ---------- headings that animate word by word become one text layer ---------- */
function joinWords(n) {
  if (n.type === 'FRAME' && n.children?.length > 1 && n.children.every((k) => k.type === 'FRAME' || k.type === 'TEXT')) {
    const leaves = [];
    let ok = true;
    const scan = (k, x, y) => {
      if (k.type === 'TEXT') return leaves.push({ t: k, x: x + (k.x || 0), y: y + (k.y || 0) });
      if (k.type !== 'FRAME' || !plain(k)) return (ok = false);
      (k.children || []).forEach((c) => scan(c, x + (k.x || 0), y + (k.y || 0)));
    };
    n.children.forEach((k) => scan(k, 0, 0));
    const key = (l) => JSON.stringify([l.t.style, l.t.ranges]);
    const words = n.name.split(/\s+/);
    if (ok && leaves.length > 1 && leaves.every((l) => key(l) === key(leaves[0])) && leaves.map((l) => l.t.characters.trim()).join(' ') === words.join(' ')) {
      let text = '', y = null;
      for (const l of leaves) {
        text += (text ? (Math.abs(l.y - y) > 10 ? '\n' : ' ') : '') + l.t.characters.trim();
        y = l.y;
      }
      const lines = text.split('\n').length, lh = leaves[0].t.style.lineHeight || leaves[0].t.style.fontSize * 1.2;
      n.children = [{ ...leaves[0].t, name: 'heading', characters: text, x: 0, y: 0, width: n.width, height: lines * lh, autoResize: 'HEIGHT', truncate: undefined, positioning: undefined, _abs: false }];
      n.layout = { mode: 'VERTICAL', spacing: 0, padding: [0, 0, 0, 0], primary: 'MIN', counter: 'MIN' };
      return;
    }
  }
  (n.children || []).forEach(joinWords);
}

/* ---------- run ---------- */
(async () => {
  const only = process.env.FIGMA_ONLY && new RegExp(process.env.FIGMA_ONLY);
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const extractSrc = fs.readFileSync(path.join(__dirname, 'extract.js'), 'utf8');
  const errors = [];
  const images = {};
  let TOKENS;
  const context = async (s) => {
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 1200 }, reducedMotion: s.splash ? 'no-preference' : 'reduce', timezoneId: 'Asia/Kolkata', locale: 'en-IN', permissions: [...(s.noGeo ? [] : ['geolocation']), ...(s.camera ? ['camera'] : [])], geolocation: { latitude: 20.1512, longitude: 76.5012 } });
    await ctx.route((u) => u.hostname !== 'localhost' && /^http/.test(u.protocol), (r) => r.abort());
    const page = await ctx.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror', (e) => errors.push(e.message));
    if (!s.camera) await page.addInitScript(() => { if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('no camera')); });
    await page.clock.setFixedTime(NOW);
    return { ctx, page };
  };
  async function capture(s) {
    const { ctx, page } = await context(s);
    try {
      // A blank page on the app's origin, so the state is in place before the app starts.
      await page.route('**/__blank', (r) => r.fulfill({ contentType: 'text/html', body: '<p>blank</p>' }));
      await page.goto(BASE_URL + '__blank');
      await page.evaluate(({ state, session, route, KEY, ROUTE_KEY, splash }) => {
        localStorage.clear();
        sessionStorage.clear();
        if (state) localStorage.setItem(KEY, JSON.stringify(state));
        for (const [k, v] of Object.entries(session || {})) sessionStorage.setItem(k, JSON.stringify(v));
        if (!splash) sessionStorage.setItem(ROUTE_KEY, '/didi/' + route);
      }, { state: s.state, session: s.session, route: s.route, splash: s.splash, KEY, ROUTE_KEY });
      await page.goto(BASE_URL + '#/didi/' + s.route);
      await page.locator('#fj3-frame').waitFor({ timeout: 20000 });
      await page.waitForTimeout(s.splash ? 900 : s.noSettle ? s.wait ?? 200 : 2000);
      await page.evaluate(extractSrc);
      const setup = typeof s.setup === 'string' ? CUSTOM[s.setup] : s.setup;
      if (setup) {
        await setup(page);
        await page.waitForTimeout(s.wait ?? 900);
      } else if (s.wait && !s.noSettle) await page.waitForTimeout(s.wait);
      if (!TOKENS) TOKENS = JSON.stringify(await page.evaluate(() => window.__figTokens(document.querySelector('.fj3'))));
      // Show the whole screen: grow the frame until nothing scrolls. A sheet grows only as far as its own content needs.
      if (!s.splash) for (let i = 0; i < 4; i++) {
        const more = await page.evaluate((H) => {
          const f = document.getElementById('fj3-frame');
          const dialogs = [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.getBoundingClientRect().height > 10);
          const root = dialogs.length ? dialogs[dialogs.length - 1] : f;
          if (!dialogs.length && f.querySelector('svg[role=img][class*="svg"]')) return 0;
          let extra = 0;
          for (const el of [root, ...root.querySelectorAll('*')]) {
            const cs = getComputedStyle(el);
            if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1 && el.clientHeight > (dialogs.length ? 100 : 300)) {
              el.scrollTop = 0;
              extra = Math.max(extra, el.scrollHeight - el.clientHeight);
            }
          }
          if (extra) f.style.height = f.getBoundingClientRect().height + extra + 'px';
          return extra;
        }, DEVICE_H);
        await page.waitForTimeout(500);
        if (!more) break;
      }
      await page.evaluate(() => { document.activeElement?.blur?.(); });
      if (SHOTS) {
        fs.mkdirSync(SHOTS, { recursive: true });
        const b = await page.locator('#fj3-frame').boundingBox();
        // Tall enough for the whole frame wherever the page centres it.
        await page.setViewportSize({ width: 1600, height: Math.max(1200, Math.ceil(b.height * 2 + 400)) });
        await page.waitForTimeout(250);
        await page.screenshot({ path: path.join(SHOTS, s.file + '.png'), clip: await page.locator('#fj3-frame').boundingBox() });
      }
      const text = (await page.locator('#fj3-frame').innerText()).replace(/\s+/g, ' ');
      const res = await page.evaluate((n) => window.__figExtract(document.getElementById('fj3-frame'), { name: n }), s.name);
      // Photos picked in a form live in the page as blobs: keep the picture itself.
      for (const u of Object.keys(res.images).filter((x) => x.startsWith('blob:'))) {
        const data = await page.evaluate(async (x) => { const b = await (await fetch(x)).blob(); return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); }); }, u);
        res.images[data] = res.images[u];
        delete res.images[u];
        const swap = (n) => { for (const f of n.fills || []) if (f.ref === u) f.ref = data; (n.children || []).forEach(swap); };
        swap(res.node);
      }
      Object.assign(images, res.images);
      const node = { ...slim(res.node), name: s.name, positioning: undefined, x: 0, y: 0 };
      joinWords(node);
      arrange(node);
      sizing(node);
      centre(node);
      return { node, text };
    } finally {
      await ctx.close();
    }
  }

  const pages = [];
  const failed = [];
  const texts = {};
  const jobs = [];
  for (const [flow, list] of FLOWS) {
    if (only && !only.test(flow)) continue;
    const pg = { name: flow, frames: [] };
    pages.push(pg);
    list.forEach((s, i) => jobs.push(async () => {
      s.file = `${flow.slice(0, 2)}.${String(i + 1).padStart(2, '0')}`;
      for (let t = 0; t < 2; t++) {
        try {
          const { node, text } = await capture(s);
          pg.frames[i] = node;
          texts[s.file] = `${s.name} | ${text}`;
          return;
        } catch (e) {
          if (t) { failed.push(`${s.file} ${s.name}: ${e.message.split('\n')[0]}`); }
        }
      }
    }));
  }
  let next = 0;
  await Promise.all(Array.from({ length: Number(process.env.FIGMA_WORKERS || 6) }, async () => { while (next < jobs.length) await jobs[next++](); }));
  for (const pg of pages) pg.frames = pg.frames.filter(Boolean);
  await browser.close();
  if (failed.length) console.log('FAILED:\n  ' + failed.join('\n  '));
  if (SHOTS && fs.existsSync(SHOTS)) fs.writeFileSync(path.join(SHOTS, 'texts.json'), JSON.stringify(texts, null, 1));

  const components = [];
  // Tokens.
    const tokens = JSON.parse(TOKENS);
  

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
  const tmp = path.join(require('os').tmpdir(), 'figma-images-fm.json');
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
    meta: { title: 'Kisani Partner · Farm Manager', generated: new Date().toISOString(), device: { width: 393, height: DEVICE_H, name: 'iPhone 15 / 393 × 852' }, screens: pages.reduce((a, p) => a + p.frames.length, 0), components: components.length, nodes: count, notes: 'Photos: Kisani Urjaa (client) and AI concept images (replace before launch). Hindi and Marathi strings need native-speaker review.' },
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
