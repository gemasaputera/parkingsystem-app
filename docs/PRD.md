# Parking Plate Scanner Mobile App (Android) — PRD

Prepared by Gema · Client: Pak Kuncorro · Version 1.0 (Draft) · 5 December 2026

> Reference copy of the client PRD, stored for OpenSpec planning. The Figma file
> (ScanPark) remains the source of truth for visuals; this document is the source
> of truth for behavior.

## 1. Overview

### 1.1 Background
The client operates a motorcycle parking area and wants to replace manual counting with a mobile app. A parking attendant photographs each motorcycle's license plate with a phone; the app reads the plate and saves only the plate number (no photo is stored), and the manager can see how many motorcycles came each day, which plates they were, and the resulting earnings.

### 1.2 Product summary
An Android app built with React Native (Expo), backed by Supabase (Postgres, Auth, Edge Functions). Two roles:
- **Penjaga Parkir** (parking attendant): logs in with an account created by the admin, scans or captures a motorcycle plate in the parking field, confirms it, and submits.
- **Admin Parkir** (parking admin): sees a daily bar chart of motorcycle counts, taps a day to see the list of plate numbers, manages attendant accounts, sets the flat price per motorcycle, and sees daily earnings.

The attendant experience is optimistic and offline-tolerant: saving feels instant, and data syncs in the background.

### 1.3 Goals
1. An attendant records a motorcycle in a few taps, around 5 seconds.
2. The app feels instant even with weak mobile signal.
3. Each motorcycle is counted once per day.
4. The admin sees daily counts, plate lists and earnings without help.
5. The admin fully controls attendant accounts.

### 1.4 Non-goals (v1)
Exit scanning, hourly billing, or occupancy; online payment, receipts, printing; iOS, web admin panel, multi-location; vehicles other than motorcycles.

## 2. Users and Roles

| Role | Who | Main needs |
|---|---|---|
| Penjaga Parkir | Attendant in the field | Scan fast, see the day's total, know whether a scan was saved or rejected |
| Admin Parkir | Owner or manager | Counts, plate lists, earnings; manage attendants; set price; correct mistakes |

The app UI language is Bahasa Indonesia.

## 3. Decisions and Open Questions

### 3.1 Decisions made
- Platform: Android only (EAS build; APK for internal distribution)
- Frontend: React Native with Expo (dev build, not Expo Go, because of on-device OCR)
- Backend: Supabase (Auth, Postgres, Edge Functions)
- Connectivity: mobile data available; app must tolerate drops
- Pricing: one fixed price per motorcycle (Rp), admin-configurable
- Duplicate rule: same plate same day → not counted, "Motor ini sudah di scan hari ini"
- Count shown after scan: total motorcycles scanned today
- Attendant UX: optimistic — instant save with background sync
- Photos: never stored; used only for on-device OCR then discarded

### 3.2 Open questions for the client
1. Confirm the duplicate rule (same motorcycle twice in one day is counted once).
2. The exact price per motorcycle, and how often it may change.
3. How many attendants and admins will use the app?
4. Are weekly and monthly totals needed in addition to daily?
5. How long should plate numbers be kept?
6. Who will own the Supabase and Expo (EAS) accounts?
7. Is Play Store distribution needed later, or is a direct APK enough?
8. Which phones will attendants use (client-provided or personal), and which Android versions?
9. Should the admin also be able to scan plates, or is the admin account view-only?

## 4. User Flows

### 4.1 Attendant: scan a motorcycle
1. Attendant opens the app (already logged in) and sees the scan screen with Total motor hari ini.
2. Stands behind the motorcycle and points the camera at the rear plate, using the guide frame.
3. App captures the photo and runs on-device OCR on the cropped frame.
4. App shows the photo and the recognized plate in an editable field.
5. Attendant confirms or edits the plate and taps Simpan.
6. App checks the plate against today's known plates:
   - New plate: shows success immediately, increments the count, returns to the camera for the next scan.
   - Already scanned today: shows "Motor ini sudah di scan hari ini", does not count it.
7. In the background the app syncs the entry to the server; the photo is discarded after OCR and never saved.

### 4.2 Attendant: weak or no signal
- Saving still works. The entry goes into a local outbox and the count updates locally.
- A status chip shows how many entries are waiting to sync.
- When signal returns, entries sync automatically.
- If the server later rejects an entry as a duplicate, the entry is marked rejected, the count is corrected, and a visible banner tells the attendant.

### 4.3 Admin: dashboard
1. Admin logs in and lands on the dashboard.
2. A bar chart shows motorcycles per day for the selected range (default last 7 days; 30 days available).
3. Earnings per day are shown (count × price at the time of each entry).
4. Tapping a bar opens that day's list: plate number, time, attendant.
5. Admin can open an entry to see its details, or void it with a reason.

### 4.4 Admin: user management
1. Admin opens Kelola Penjaga, sees the list of attendants with status.
2. Admin creates an attendant (name, username); the app generates a password and shows it once.
3. Admin can edit the name, reset the password (generates a new one), and deactivate or reactivate an attendant.

### 4.5 Admin: price and profile
- Pengaturan: set the price per motorcycle (Rp). Changes apply only to entries made after the change.
- Profil: shows name, role, email; allows changing password and logging out.

## 5. Functional Requirements

Priority: P0 = required for first release, P1 = important, P2 = later.

### 5.1 Authentication

| ID | Requirement | Priority |
|---|---|---|
| AUTH-1 | Login with username and password (attendants use a username that maps to a synthetic email such as username@parkir.local) | P0 |
| AUTH-2 | A default Admin account is seeded (adminparkir@mail.com) and must change its password on first login (must_change_password flag) | P0 |
| AUTH-3 | Session persists across app restarts, including offline | P0 |
| AUTH-4 | Role-based routing: attendants see the scan flow, admins see the dashboard | P0 |
| AUTH-5 | Deactivated users cannot log in or sync new entries | P0 |
| AUTH-6 | Change own password | P0 |

### 5.2 Scanning (Penjaga)

| ID | Requirement | Priority |
|---|---|---|
| SCAN-1 | Camera with a plate guide frame; crop to the frame before OCR | P0 |
| SCAN-2 | On-device OCR proposes a plate number | P0 |
| SCAN-3 | Plate is editable and normalized (uppercase, spacing, Indonesian plate pattern check; mismatch only warns, never blocks) before save | P0 |
| SCAN-4 | Manual plate entry when OCR fails | P0 |
| SCAN-5 | Instant duplicate check against today's known plates, with "Motor ini sudah di scan hari ini" | P0 |
| SCAN-6 | After saving, show Total motor hari ini (and optionally the attendant's own count) | P0 |
| SCAN-7 | Photo used only for OCR then discarded; temporary image file deleted right after OCR | P0 |
| SCAN-8 | List of the attendant's recent scans with sync status | P1 |
| SCAN-9 | Flashlight toggle for low light | P1 |
| SCAN-10 | Warn when a plate differs by one character from a plate already scanned today | P1 |

### 5.3 Sync and offline

| ID | Requirement | Priority |
|---|---|---|
| SYNC-1 | Every save writes to a local outbox first; the UI never waits for the network | P0 |
| SYNC-2 | Each entry has a client-generated UUID, so retries are safe | P0 |
| SYNC-3 | Background sync on app foreground, connectivity change, and a timer, with retry and backoff | P0 |
| SYNC-4 | Entries sync as small text records only (no photo upload) | P0 |
| SYNC-5 | Server duplicate rejection is shown to the attendant and the count is corrected | P0 |
| SYNC-6 | Today's plates cached locally, refreshed periodically so duplicates are caught across attendants | P0 |
| SYNC-7 | Visible sync status chip (e.g. "3 menunggu sinkron") | P1 |

### 5.4 Admin analytics

| ID | Requirement | Priority |
|---|---|---|
| DASH-1 | Bar chart of motorcycles per day with selectable range (7/30 days; voided excluded; empty days zero) | P0 |
| DASH-2 | Tapping a bar shows that day's list of plates with time and attendant | P0 |
| DASH-3 | Estimated earnings per day (sum of price_snapshot on non-voided entries) | P0 |
| DASH-4 | Summary cards: today's count, today's earnings, range total | P1 |
| DASH-5 | Entry detail (plate, time, attendant) with a void action | P1 |
| DASH-6 | Filter by attendant; search by plate | P1 |
| DASH-7 | Export the day or range as CSV | P2 |

### 5.5 User management (Admin)

| ID | Requirement | Priority |
|---|---|---|
| USR-1 | Create attendant (name, username) with a generated password shown once | P0 |
| USR-2 | Edit attendant name | P0 |
| USR-3 | Reset password (generates a new one) | P0 |
| USR-4 | Deactivate or reactivate an attendant (no hard delete) | P0 |
| USR-5 | List attendants with status and today's scan count | P1 |

### 5.6 Settings, profile, corrections

| ID | Requirement | Priority |
|---|---|---|
| SET-1 | Set the price per motorcycle (Rp); each entry stores the price at its creation | P0 |
| PRF-1 | Profile screen with name, role, email, change password, logout | P0 |
| ADM-1 | Admin can void an entry with a reason (soft delete); a voided plate can be scanned again that day | P0 |
| ADM-2 | Audit log of voids, price changes and user changes | P1 |
| ADM-3 | Entries record plate_source; admin can filter manual entries and see each attendant's share | P1 |

## 6. Permissions

| Action | Penjaga Parkir | Admin Parkir |
|---|---|---|
| Scan and submit entries | Yes | Yes (optional) |
| See today's total count | Yes | Yes |
| See today's plate list | Yes (internal, for duplicate detection) | Yes |
| See entries of past days | No | Yes |
| See earnings | No | Yes |
| Edit or delete a submitted entry | No | Void only |
| Manage users | No | Yes |
| Change the price | No | Yes |
| Change own password and view own profile | Yes | Yes |

Enforcement: permissions are enforced by Supabase RLS and server functions. Hiding screens is not sufficient.

## 7. Optimistic UX and Sync Specification

### 7.1 Local data
- Outbox table (expo-sqlite): id (UUID), plate, plate_normalized, plate_source, captured_at, status, attempts, last_error.
- Status values: pending, syncing, synced, rejected_duplicate, failed.
- Today cache: today's plates and count fetched from the server.

### 7.2 Behavior
1. On Simpan, the app first checks the cache and the outbox for the same normalized plate today. If found, it shows the duplicate message and stops.
2. Otherwise it writes to the outbox (status pending) and shows success instantly. The displayed count is the cached server count plus pending outbox items, excluding rejected ones.
3. A sync worker sends one entry at a time through `submit_entry`, which returns created, already_synced, or duplicate.
4. created and already_synced mark the entry synced. duplicate marks it rejected_duplicate, lowers the count, and shows a banner.
5. Network or server errors keep the entry pending and retry with backoff.
6. Photos are never stored: OCR on device, then discard.
7. The today cache refreshes on app open, after each sync, and every 30–60 seconds in the foreground.

### 7.3 Time rules
- Local date is UTC+7 (Asia/Jakarta).
- Each entry stores captured_at (device) and created_at (server); large differences are flagged for the admin.
- Daily grouping always uses the Asia/Jakarta date. At midnight the app resets its today count and cache.

## 8. Non-functional Requirements

| Area | Requirement |
|---|---|
| Responsiveness | Saving shows feedback in under 300 ms regardless of network |
| OCR latency | Plate proposed within about 2 seconds on a mid-range Android phone |
| Reliability | No entry is lost if the app is closed, crashes, or loses signal before sync |
| Data size | Each entry is a small text record; no image data stored |
| Usability | Large touch targets, usable outdoors, Bahasa Indonesia |
| Compatibility | Android 8+ (to be confirmed) |
| Scale | Several hundred entries per day; years of history |

## 9. Technical Design

### 9.1 Architecture
Android app (Expo / React Native) — Penjaga: camera, OCR, outbox, sync; Admin: dashboard, users, settings — over HTTPS (supabase-js) to Supabase: Auth, Postgres (tables, RLS, RPC), Edge Functions (admin user management).

### 9.2 Stack
Expo dev build (EAS), TypeScript, supabase-js, expo-sqlite (outbox), expo-camera, expo-image-manipulator (crop), ML Kit text recognition (OCR), expo-network or NetInfo, react-native-gifted-charts.

### 9.3 Data model
- **profiles**: id (= auth user), username, full_name, role, active, must_change_password
- **entries**: id (UUID from phone), plate, plate_normalized, plate_source (ocr/edited/manual), captured_at, created_at, entry_date (generated, Asia/Jakarta), created_by, price_snapshot, voided, void_reason, voided_by, voided_at
- **settings**: key, value (price_per_motorcycle)
- **audit_log**: id, user_id, action, entity, entity_id, detail, at
- Unique index on (plate_normalized, entry_date) where voided = false.

### 9.4 Server functions
- `submit_entry(id, plate, plate_source, captured_at)` → created / already_synced / duplicate
- `daily_counts(from, to)` → date, count, earnings (admin only)
- `entries_by_day(date)` → plate list (admin only)
- `today_summary()` → today's total count

### 9.5 Edge Functions (privileged)
`admin-create-user`, `admin-reset-password`, `admin-set-active` verify the caller is an admin and use the service-role key (never shipped in the app). Attendant accounts use pre-confirmed synthetic emails.

### 9.6 RLS summary
- profiles: own row; admins read all
- entries: attendants read today's; admins read all; inserts only via submit_entry; only admins void
- settings: active users read; admins write
- Storage: not used

## 10. OCR Approach and Validation
ML Kit on-device text recognition; guide-frame crop; normalize with the Indonesian plate pattern (1–2 letters, 1–4 digits, 0–3 letters); look-alike correction by position (O→0, I→1 inside digits); attendant always confirms. Validation target: ≥80% exact match on a 30–50 photo pilot set, plate proposed in ≤2s. Cloud vision fallback possible (internet + per-scan cost).

## 11. Screens
- Penjaga: Login, Scan (camera and total count), Confirm plate, Recent scans and sync status, Profile.
- Admin: Login, Dashboard (bar chart, summary cards), Day detail (plate list), Entry detail (plate, time, void), Kelola Penjaga (list, create, edit, reset password, activate), Pengaturan (price), Profile.

## 12. Security and Privacy
Plate numbers are personal data (UU PDP): role-limited access + retention. Photos never stored. Passwords via Supabase Auth; generated passwords shown once. Default admin must change password at first login. Service-role key only in Edge Functions. Deactivation revokes access; history remains.

## 13. Edge Cases and Risks

| Risk | Mitigation |
|---|---|
| OCR misreads a plate | Editable field, manual entry, guide frame, validation |
| Wrong plate saved | Admin voids; plate rescannable |
| Two attendants, same bike | DB unique index; loser sees rejection banner |
| Signal drops mid-sync | Outbox with UUIDs, idempotent submit |
| Phone clock wrong | Store device + server times; flag differences |
| Day boundary | Group by Asia/Jakarta date |
| Admin password forgotten | Supabase dashboard / owner-controlled recovery |
| Session expires offline | Keep the outbox; sync resumes after login |
| Free-tier pausing | Use a production-suitable plan |
| ML Kit needs a dev build | EAS dev builds from the start |
| No photo for disputes | Accepted trade-off; attendant confirms every plate |

## 14. Release Plan

| Phase | Scope |
|---|---|
| 0. Validation | OCR benchmark; confirm open questions |
| 1. Backend | Supabase schema, RLS, RPCs, Edge Functions, seeded admin |
| 2. Penjaga MVP | Login, camera, OCR, confirm, outbox, sync, duplicate handling, today's count |
| 3. Admin MVP | Dashboard bar chart, day list, earnings, price setting, user management, profile |
| 4. Hardening | Void entries, filters, field test, bug fixes |
| 5. Delivery | EAS APK, short user guide (Bahasa Indonesia) |
| Later | CSV export, weekly/monthly reports, exit scanning, Play Store |

## 15. Success Metrics
- Average scan ≤ ~5 seconds
- ≥80% first-pass OCR accuracy in the field test
- No lost entries across offline periods
- Any day's plate list and earnings reachable in two taps from the dashboard
- Daily count matches an independent manual count within agreed tolerance

## 16. Acceptance Tests
1. Airplane mode: scan 5 plates; reconnect; all 5 appear on the dashboard exactly once.
2. Kill the app mid-sync; reopen; nothing lost, nothing duplicated.
3. Two phones, same plate, same moment: exactly one counted; the other shows the rejection banner.
4. Same plate twice in one day: "Motor ini sudah di scan hari ini"; count unchanged.
5. Entry scanned 23:59 offline, synced 00:05, appears on the earlier day.
6. Price change: old entries keep the old price; new entries use the new one.
7. Voided entry leaves count and earnings; its plate can be scanned again that day.
8. Deactivated attendant cannot log in; pending entries rejected with a clear message.
9. No plate image remains in app storage after a scan.
10. A plate not matching the pattern can still be saved after a warning.

## 17. Out of Scope for v1
iOS, web admin, exit scanning and occupancy, hourly/tiered pricing, online payments, receipts, non-motorcycle vehicles, multi-location.

## 18. Open Items
- Client answers to §3.2; final price; OCR validation result and cloud-fallback decision; ownership of Supabase/Expo accounts.
