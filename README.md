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

## Roles

| Role | Can do |
|---|---|
| Admin | Everything. The only role that can add, edit or delete museums, zones/galleries, equipment, documents, users and stock. Sees all sites, running hours, login hours, escalations and spare requests |
| Technical Team | Gets problems on app + WhatsApp + email, fixes them with photo proof, puts a problem on hold with a reason and new fix time, requests spares, does maintenance tasks, issues spares from store |
| Maintenance Staff | Daily equipment check at site (zone photo + OK / Problem for every equipment), reports problems with photo, gets alerted when a problem is not fixed in time and can call / WhatsApp the technician, uploads PO / datasheets (cannot edit or delete) |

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

## File storage

Photos are compressed in the browser (max 1600 px) before upload. For production use an object-storage bucket in India (e.g. Google Cloud Storage `asia-south1` Mumbai, or Supabase Storage), owned by the company account. Google Drive / Google One is not meant for app uploads.
