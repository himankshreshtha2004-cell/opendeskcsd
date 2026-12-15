# OpsDesk by CSD

Operations and maintenance web app for C S Direkt Events & Exhibitions Pvt. Ltd. It is used to monitor and maintain the technical equipment (projectors, kiosks, media players, audio, lighting, lasers, show PCs, UPS) across all our museums and light & sound shows.

**Status:** working front-end app that starts empty – no sample data. All museums, equipment and staff are entered by Admin. Data is stored in the browser until the backend (database + file storage) is connected. See "What the production build must add" below.

## Run it

There is no build step and nothing to install.

- **Quickest:** open `index.html` in Chrome, Edge or Safari.
- **Local server (recommended, so camera upload works on phones on the same Wi-Fi):**
  ```
  python3 -m http.server 8080
  ```
  Then open http://localhost:8080
- **Hosting:** any static host works, e.g. Netlify, Vercel, GitHub Pages or an S3 bucket. Upload the whole folder.

First run shows **First-time setup**: create the Admin account (name, login ID, password, WhatsApp, email). Admin then adds museums, equipment (one by one or pasted from Excel) and login IDs. New users get a temporary password and must set their own at first sign-in. Passwords are stored as SHA-256 hashes.

## Android app (APK) and in-app updates

The repo is also an Android project (Capacitor 7). GitHub builds the APK for free.

**One-time setup**
1. Put the repo on Netlify (Add new site → Import from GitHub). `netlify.toml` already tells Netlify what to do: it runs `node scripts/build-web.js` and publishes `www/`. Note the site link, e.g. `https://opsdesk-csd.netlify.app`.
2. Put that link in `js/config.js` → `updateUrl`, commit.
3. GitHub → Actions → "Build Android APK" → **Run workflow**. When it shows a green ✓, open the run → scroll down → **Artifacts → OpsDesk-APK** → download.
4. Install `OpsDesk-by-CSD.apk` on the phones (allow "Install unknown apps" once).

**After that, every change is one push**
- Change `index.html`, `css/` or `js/` and push to GitHub. Netlify rebuilds the site with a new version number.
- Every installed app checks the site when it opens (and every 30 minutes). If there is a newer version it shows **"New update available – Update now"**. Tapping it downloads the new files and restarts the app. Data on the phone stays.
- Staff can also tap **Check for update** in the side menu (or on the login screen). The menu shows the app version (build date).
- You do NOT need a new APK for normal changes. Build a new APK only if the `android/` folder, `package.json` or `capacitor.config.json` change.

**Good to know**
- APKs are signed with a fixed key (`android/app/opsdesk-debug.keystore`), so a newer APK installs over the old one without losing data. An APK built before this key was added must be uninstalled once.
- Updates use the open-source Capgo updater plugin in self-hosted mode: files come only from your own site (`version.json` + `update.zip`), nothing is sent to Capgo.
- This is a debug-signed APK for internal use. For the Play Store a separate release key is needed.
- To build on your own PC: install Android Studio + Node 20, then `npm install` and `npm run apk`.

## Roles

| Role | Can do |
|---|---|
| Admin | Everything. The only role that can add, edit or delete museums, zones/galleries, equipment, documents, users and stock. Sees all sites, running hours, login hours, escalations and spare requests |
| Technical Team | Gets problems on app + WhatsApp + email, fixes them with photo proof, puts a problem on hold with a reason and new fix time, requests spares, does maintenance tasks, issues spares from store |
| Maintenance Staff | Daily equipment check at site (zone photo + OK / Problem for every equipment), reports problems with photo, gets alerted when a problem is not fixed in time and can call / WhatsApp the technician, uploads PO / datasheets (cannot edit or delete) |

## Who can sign in

- No self sign-up. Only Admin creates login IDs (Users & login hours → Create login ID) and puts each person in one department: Admin, Technical or Maintenance.
- At sign-in the person must choose their **department**; a login ID only works in its own department.
- Admin can set a **maximum number of active logins**; new IDs are blocked once the limit is reached.
- Admin can **switch off** any login: the person is signed out at once and cannot sign in until allowed again. Their past work stays in the records.
- **5 wrong passwords** lock the login for 15 minutes and alert Admin; Admin can reset the password to unlock.
- Temporary passwords must be changed at first sign-in. Passwords are stored as SHA-256 hashes.
- In the live build the same rules must be enforced on the server: sign-ups disabled in the auth service, role and site checks in the database (Row Level Security), and HTTPS only.

## How a problem flows

1. Maintenance Staff taps **Problem** on an equipment (or Report a problem), takes a photo, picks zone/equipment and urgency.
2. The site's technician is alerted on **app, WhatsApp and email**. Fix time: High 2 h, Medium 4 h, Low 8 h (Admin can change).
3. Technician updates: In progress → Resolved (photo proof required). If it can't be fixed yet, **On hold** with a reason (waiting for spare / vendor visit / more time) and a new fix time.
4. If the fix time passes, the problem is **escalated to Admin and the site's Maintenance Staff**, who can Call / WhatsApp the technician or tap "Ask for update". Every missed fix time escalates again (level 2, 3 …).
5. Parts not in the store go through **Spare requests**: anyone raises → Admin orders (vendor, PO no., ETA) → Received (stock added, technician told to fix). If the ETA or needed-by date passes, the request is raised to Admin again.

## Modules

1. **Dashboard** – availability %, open/escalated problems, spare requests, maintenance tasks, AMC expiry, low stock; museums at a glance; needs attention; team online today with hours
2. **Live monitor** – per site open/closed, hours run, availability; equipment down now with technician, fix-by time and contact buttons; running hours, downtime and availability for every equipment (today / 7 days / month)
3. **Problems** – open, in progress, on hold, escalated, resolved; timeline of every update
4. **Spare requests** – request, order with ETA, receive into store, auto re-raise when overdue
5. **Maintenance tasks** – SOP library, one-time / daily / weekly / monthly, checklist with timestamps, photo proof
6. **Daily check** – zone photos, every equipment OK / Problem, general checks, observations; Admin view by date
7. **Equipment register** – type, make, model, serial, zone, PO no./date/amount, warranty, AMC, documents (PO, datasheet, manual, warranty, AMC, invoice), QR label, running hours, history
8. **AMC & vendors**, **Inventory & spares**, **Reports** (incl. availability per museum)
9. **Users & login hours** – login IDs with WhatsApp number and email; who is online, first login today, hours today and last 7 days
10. **Museums & settings** – museums, zones, opening hours (used for running hours), fix times, alert channels, alert log, storage

**Running hours** = each site's opening hours minus the time a problem was open on that equipment. In the live build projectors / show PCs can also report on/off status over the network (PJLink / SNMP) for to-the-minute hours.

## Files

```
index.html       page shell
js/vendor/       QR code libraries (bundled, work offline)
android/         Android project (Capacitor) – built into the APK
.github/workflows/android-apk.yml   builds the APK on GitHub
package.json, capacitor.config.json   Android build setup
scripts/build-web.js   builds www/ + version.json + update.zip (used by Netlify and the APK)
netlify.toml     Netlify build settings
js/version.js    app version (written by the build)
js/config.js     live-site settings (Google Drive URL + key)
google-apps-script/Code.gs   Drive + Sheet receiver to paste into Apps Script
css/styles.css   all styles (light and dark theme)
js/app.js        the whole app: data store, views, actions, forms
```

Libraries loaded from jsDelivr (no install):
- `qrcode-generator@1.4.4` – QR labels
- `jsqr@1.4.0` – reading a QR from a photo

## How the code is organised (`js/app.js`)

| Section | What it holds |
|---|---|
| `seed()` | Empty data store (no sample data) |
| state | `S` (all data) is saved to `localStorage` key `opsdesk.csd.v3`; `sess` is the signed-in user |
| `tick()` | Fix-time escalation (repeats on every missed fix time), overdue spare requests, AMC/warranty reminders (runs on load and every minute) |
| `runStats()` | Running hours, downtime and availability from opening hours and problem times |
| `v*()` functions | One per screen, returning HTML (`vDash`, `vMon`, `vSnags`, `vSnag`, `vTasks`, `vTask`, `vCheck`, `vLogsAdmin`, `vReqs`, `vReq`, `vAssets`, `vAsset`, `vAmc`, `vInv`, `vItem`, `vRep`, `vUsers`, `vSites`, `vNotifs`, `vHome`, `vLogin`) |
| `A` | Click actions (`data-a` attributes) |
| `F` | Form submit handlers (`data-f` attributes) |
| `CH` | Change handlers (`data-c` attributes) |
| `ingest()` | Photo compression, video length check, PDF size check |

### Data model (for the database design)

- **sites** – id, name, city, type (museum/show), opening time, closing time, weekly off, zones[]
- **users** – id, name, login, role (admin/tech/staff), sites[], phone (WhatsApp), email
- **sessions** – uid, start, last active, end (login hours)
- **requests** – id, item, qty, siteId, snagId, requested by, needed by, status (requested/ordered/received/cancelled), ETA, vendor, PO no., updates[]
- **vendors** – id, name, category, contact person, phone, email
- **assets** – id (e.g. `JYO-PRJ-001`), tag, siteId, category, make, model, serial, zone, po {no, date, amount}, status (working/fault/repair), procured, warranty, vendorId, docs[], events[]
- **contracts** – id, siteId, title, vendorId, kind (AMC/Warranty), expiry, assets[]
- **snags** – id, assetId, siteId, title, description, priority, status (open/progress/hold/resolved), reporter, assignee, created, SLA hours, due (fix-by time), hold {reason, eta}, escalation count, media[], timeline[], escalated, proof[], spares[], notes, resolvedAt
- **tasks** – id, title, SOP code, steps[], done{step: time}, assets[], assetDone{}, siteId, assignee, schedule, due date/time, photo required, push, proof[], notes, history[]
- **logs** (daily check) – date, siteId, userId, zones{zone: photo+time}, eq{assetId: OK/problem+time+photo}, checks{item: time}, observations[], submitted time
- **items** – id, siteId, name, category, qty, min, log[] (issue/return/add, qty, by, ref)
- **notifications** – to (user or admins), kind, title, body, link, time, read

## What the production build must add

The prototype keeps data in one browser only. For live use across 7–8 sites:

1. Backend + database (all users see the same data), hosted in India, daily automatic backups, account in the company's name
2. Real authentication: hashed passwords, forced password change at first login, role checks on the server
3. File storage for photos, PDFs and videos (100 GB over 5 years, expandable), with server-side checks
4. Real alert sending: web push, WhatsApp Business API and email (SMTP / SES) for new problems, escalations, spare ETAs and reminders
5. Server-side scheduler (e.g. pg_cron every 5 min) for fix-time escalation, overdue spare requests, AMC reminders and recurring tasks
6. Excel/PDF export, QR label printing (sheet of labels)
7. Subdomain: `opsdesk.<company domain>` with HTTPS
8. Optional: installable PWA / Android app with offline photo queue

## Equipment import from Excel

Equipment register → **Import**. Columns in this order (copy rows from Excel and paste):

`Museum | Zone / gallery | Type | Make | Model | Serial no. | PO no. | PO date | PO amount | Installed on | Warranty till | Vendor | IP address (optional)`

The museum must exist; new zones and vendors are added automatically. Dates as DD-MM-YYYY or YYYY-MM-DD.

## Real-time status: manual now, automatic later

- **Now (manual):** Maintenance Staff do the daily check (zone photo + OK / Problem per equipment) and report faults with a photo. Running hours are counted from the time each equipment was added, using the site's opening hours minus the time a problem was open.
- **Later (automatic, optional):** a small always-on gateway (mini PC / Raspberry Pi) on each site's show network polls equipment that has an IP address every minute and sends on/off/error to the server – projectors over PJLink, UPS over SNMP, show PCs / media players by ping or a small agent, ESP32 exhibits by a Wi-Fi heartbeat. The gateway starts with the site power, so nobody has to switch anything on in the app. Equipment without a network port (buttons, lights, simple exhibits) stays manual.

## Google Drive – photos, documents and records

All photos, short videos and documents (PO, datasheets, manuals, warranty) go to the company Google Drive, and every record is added to a Google Sheet:

```
OpsDesk by CSD/
  <Museum>/
    Daily checks/<date>/        zone photos, equipment photos, observations
    Problems/Problem 12 - <title>/   reported photos, fix proof
    Maintenance tasks/<task>/   completion proof
    Equipment documents/<P-01 Epson …>/   PO, datasheet, manual, warranty
  OpsDesk records (Google Sheet) – tabs: Problems, Daily checks, Spare requests, Maintenance tasks, Equipment
```

**Setup (10 minutes, once):**
1. Sign in to the **company** Google account that has the storage (Google Workspace or Google One).
2. Open script.google.com → New project → paste `google-apps-script/Code.gs` → change `KEY` to a long secret → Save.
3. Deploy → New deployment → type **Web app** → Execute as **Me** → Who has access **Anyone** → Deploy → allow access → copy the **Web app URL**.
4. Put the URL and key in `js/config.js` (for everyone), or in the app: Museums & settings → Google Drive → Save → **Test**.

Notes:
- The script can only add files and add rows. It cannot read, list or delete anything.
- If Drive is not connected or the network is down, uploads wait in the app and are sent automatically (every 2 minutes) once connected.
- Photos are compressed before upload (max 1600 px), videos must be under 30 s, PDFs up to 25 MB. Storage used counts against the Google account's quota.
- Apps Script has daily usage limits; for 7–8 sites and compressed photos this is normally enough. If the team grows a lot, move files to Google Cloud Storage or Supabase Storage.
- Drive stores files and the record sheet. Shared live data between phones (users, problems, checks) still needs the database (see below).

