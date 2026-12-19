# Changelog

All notable changes to ClubMotion will be documented in this file.

## [1.2.24] - 2026-12-19

### Changed
- The Serbian version no longer uses formal address: "Izaberi", "možeš", "tvoj" instead of "Izaberite", "možete", "vaš". This includes form errors, the new password email and the suggested emails for join requests.

### Fixed
- After signing up for a training, the Serbian button says "✓ Dolazim" (before: "✓ Dolazite").

## [1.2.23] - 2026-12-19

### Added
- **The rest of the app in Serbian:** membership payments, competition fees, room planner, ledger, custom payments, presets and imports, with their messages and form errors. The whole app is now in both languages.
- Excel, CSV and PDF exports (ledger, annual report, competition fees, room plan, attendance, achievements) come out in the language of the person who downloads them.

### Changed
- In Serbian, amounts are shown as 12.500,50 and competition dates as 12.–14. sep. 2026.
- Not translated: what the club typed in, the descriptions the app writes into the ledger, and the CSV template for membership payments (the import reads it).

## [1.2.22] - 2026-12-19

### Added
- **More of the app in Serbian:** members (list, add, edit, fill gender), join requests, notes, writing news and polls, editing and importing trainings and exercises, sign-up history, attendance and achievements import, pulling from dbcrews, all settings and the time calculator, with their messages.
- Still in English: payments, competition fees, ledger, custom payments, and the Excel/PDF exports.

### Changed
- Browsers are told not to translate the app automatically (Google Translate), since it has its own language choice.
- The suggested emails for join requests are in the language of the admin who sends them; they can be edited before sending.
- The time calculator, until now only in Serbian, is in English when the app is in English.

### Fixed
- "Water" and "Gym" under the trainings calendar stayed in English in the Serbian version.

## [1.2.21] - 2026-12-19

### Added
- **The app in Serbian** (English stays the default). Choose English or Srpski in the menu above Logout, or on the sign-in, forgotten password and join pages.
- Translated so far: everything members use (Home, profile, member card, My Payments, attendance, trainings, exercises, achievements, news, polls, documents, directory), with messages and form errors. The admin pages are still in English.
- Notifications from the app go out in both languages; each person gets the one they chose in the app.
- What the club typed in (categories, news, polls, session types, reasons…) is never translated.

### Changed
- The exercise card shows "W" and "rest" in English (before: "Ž" and "pauza").

**Needs a database update** to remember the language on the account: Settings → App settings → Database updates. Until then it is remembered in the browser.

For developers: texts go through `__()` (`resources/js/i18n.js` in React, Laravel's own in PHP) with the English text as the key; translations are in `lang/sr.json`.

## [1.2.20] - 2026-12-19

### Fixed
- Members no longer get the same notification twice when:
  - two trainers cancel the same training (only the first cancellation counts; the second trainer sees that it was already cancelled). Putting a training back on and cancelling it again still notifies.
  - a news post is unpublished and published again. The edit page says that the notification was already sent.

**Needs a database update** (for the news part): Settings → App settings → Database updates.

## [1.2.19] - 2026-12-19

### Fixed
- The "Turn on notifications" banner sometimes showed in the installed app although notifications were already on: it checked before OneSignal had finished loading. It now waits for that.

## [1.2.18] - 2026-12-19

### Changed
- **Home page:** the training tiles show the next two trainings by date, whatever their type (before: the next water and the next gym training, which could skip a training in between). The label is now "Next trainings".

## [1.2.17] - 2026-12-19

### Added
- Admins and superusers with a member profile have "My Profile" in the profile menu and the side menu (to reach their passkeys).

### Fixed
- The Passkeys section could be missing on your own profile, depending on how the server's database returns numbers.

## [1.2.16] - 2026-12-19

### Added
- **Passkeys**: sign in with Face ID, a fingerprint or the device PIN instead of a password. "Sign in with a passkey" is on the login page; email and password keep working as before.
- My Profile → Passkeys: add, see and remove your passkeys (up to 10). Adding one asks for the password if you signed in more than 15 minutes ago.
- After signing in with a password, Home offers to add a passkey ("Not now" hides it on that device).

**Needs `composer install` on the server** (new library `lbuchs/webauthn`) **and a database update:** Settings → App settings → Database updates. Until both are done the passkey parts stay hidden.

## [1.2.15] - 2026-12-15

### Changed
- Who's coming on the next-training card is a tidy numbered list: two columns where the longest names fit, one column on phones (instead of name bubbles of different widths).

## [1.2.14] - 2026-12-14

### Added
- **Coach** role, below admin and superuser. A coach can: create and edit trainings and exercises; cancel a training and put it back; see the sign-up history and get the push notifications for sign-ups and withdrawals; keep attendance (with import/export); view the members list and profiles (no editing, no other members' payments). No admin functions: no Payments, Ledger, Settings, Notes, Tools or Join requests. As a member the coach still has My Profile and My Payments.
- Set it on a member's Edit page (Role → coach).

### Changed
- Push notifications for sign-ups and withdrawals go to admins, superusers and coaches.

**Needs a database update:** Settings → App settings → Database updates (adds the coach role).

## [1.2.13] - 2026-12-14

### Changed
- Short schedule periods (up to a week, e.g. a holiday training on 1 Jan): the training form shows the period's actual dates with their weekday (e.g. "Friday, 1 Jan 2027") and picks that day by itself, also when the date is in the next year. A training whose day doesn't fall in such a period is marked in red ("No Monday in this period"), because it would never take place.

## [1.2.12] - 2026-12-14

### Changed
- The WhatsApp invite for a gym training starts with 🏋️ (water trainings keep 🛶).

## [1.2.11] - 2026-12-14

### Fixed
- The "Turn on notifications" banner no longer shows to members who already get notifications on another device. On iPhone a WhatsApp link opens in the browser, not in the app on the Home Screen, so the browser tab asked them again. The app now tells the server (once a day) that push is on, and the banner stays hidden for them for 30 days.

**Needs a database update:** Settings → App settings → Database updates. Each member's app reports itself the next time it is opened.

## [1.2.10] - 2026-12-14

### Added
- **Turn on notifications** banner on Home for members who don't get push notifications yet. The button asks the phone for permission right away. If notifications were blocked on the phone, the banner shows how to turn them on (iPhone, Android, computer). On iPhone in a Safari tab it explains that notifications work only from the app added to the Home Screen. **Not now** hides it for 14 days.

## [1.2.9] - 2026-12-14

### Changed
- Sign-up history for all trainings has **← Next training only** to go back to the next training's history, and each training's date opens the history of just that training.

## [1.2.8] - 2026-12-14

### Changed
- **Sign-up history** on the next-training card now shows only that training's sign-ups and withdrawals. **All trainings →** on that page (and the link in Settings → Training schedule) still shows every training of the last 60 days and ahead.

## [1.2.7] - 2026-12-14

### Changed
- The **I'm coming** button on the next-training card is now large and full width on phones (and "✓ You're coming" just as big once signed up), so signing up is the obvious thing to do.

## [1.2.6] - 2026-12-14

### Fixed
- Home (next training, news, polls) and the sign-up history now refresh by themselves: when the app comes back on screen, when a push notification arrives or is tapped while the app is open, and every 30 seconds while it is open. The app installed on a phone's home screen used to keep showing the old list, with no way to pull to refresh.

## [1.2.5] - 2026-12-14

### Added
- Trainers and admins get a push notification when a member signs up for the next training ("Ana is coming") or withdraws ("Ana can't come"), with how many are coming. The one who signs up is not notified about themselves.
- **Sign-up history**: who signed up and who withdrew, and when, per training (last 60 days and ahead). Opened with the **Sign-up history** button on the next-training card on Home, or from Settings → Training schedule → Upcoming trainings. Trainers and admins only.

**Needs a database update:** Settings → App settings → Database updates. The history starts from that moment.

## [1.2.4] - 2026-12-14

### Added
- **Undo cancel** now asks whether to send a notification: "Training is back on" goes to those who signed up, or to all members if chosen. After that, **Tell the WhatsApp group it's on** writes "✅ Trening ipak ima: …" for the club group.

## [1.2.3] - 2026-12-14

### Added
- **Cancel a training** (bad weather, competition…), on the day or ahead of time. Admins and trainers cancel from the next-training card on Home or from **Settings → Training schedule → Upcoming trainings** (next four weeks), with an optional reason; **Undo cancel** puts it back. The weekly schedule is not changed and nothing has to be deleted afterwards.
- Members see the next training in red as **Cancelled** with the reason and when the training after it is; "I'm coming" is off for it.
- A push notification goes to those who signed up, or to all members if chosen; **Tell the WhatsApp group** writes "❌ Otkazan trening: …" for the club group.

**Needs a database update:** Settings → App settings → Database updates.

## [1.2.2] - 2026-12-14

### Added
- **Link to the training sign-up:** `/next-training` opens Home at the next training's "I'm coming" card and highlights it.
- **Share on WhatsApp** (admins and trainers): on the next-training card, on a published news post and on an open poll. It opens WhatsApp with a ready message in Serbian and the link; you pick the group and send. Works with any WhatsApp account.

### Fixed
- **After signing in, you land on the page you opened** (e.g. a poll or news link from WhatsApp) instead of Home.

## [1.2.1] - 2026-12-14

### Fixed
- **Saving news or notes with an emoji failed** ("Incorrect string value … for column 'body'"). The database connection uses MySQL utf8, which can't hold emoji. The text of news and notes is now saved with escaped characters, so emoji are kept. Titles, poll questions and answers, document titles and descriptions drop emoji instead of failing to save.

## [1.2.0] - 2026-12-13

Minor release that rounds up the club features added in 1.1.6–1.1.14: training schedule with "I'm coming", members directory and self-service contact details, QR code for the membership fee, news, documents and polls.

### Fixed
- **Members' top menu** no longer runs into the profile menu on medium screens. It now works like the staff menu: shown from 1024 px (side menu below that), icons and the name from 1280 px. **Show Card** moved to the profile menu for everyone; it stays as the big button on Home.

## [1.1.14] - 2026-12-13

### Added
- **Polls.** Admins ask a question with 2–20 answers and choose per poll: **public** (everyone sees who chose what; members can change their vote while it is open) or **anonymous** (only the counts are kept, nobody, admins included, sees who chose what; a vote can't be changed), and one or several answers. Voting can close at a set time or when the admin closes it; admins can reopen, edit (answers are locked once someone voted) and delete polls. Active members vote; they see the results after voting or when the poll closes. Open polls a member hasn't answered show on Home ("Your vote is needed"). Optional push notification when a poll opens.
- Polls in the menus: More → Polls for staff, user menu and side menu for members.

### Changed
- **Admins and trainers who are also members** get **My Payments** (their own fees and the QR code to pay this month) on Home, in the user menu and in the side menu.

**Needs a database update:** Settings → App settings → Database updates.

## [1.1.13] - 2026-12-13

### Added
- **Club documents.** Members open and download the club's forms and statute under **Documents** (user menu, side menu, Home tile). Admins add documents (PDF, Word, Excel, text or picture), change their title, description or file, put them in order and delete them.
- Starts with the documents from motion.rs: Molba za prijem u klub Motion, Pristupnica, Izjava člana kluba Motion, Zahtev za registraciju i licenciranje sportista and Statut kluba (bundled in database/documents and added by the database update).

**Needs a database update:** Settings → App settings → Database updates.

## [1.1.12] - 2026-12-13

### Added
- **Club news.** Admins write news with the same editor as Notes (headings, lists, links, pasted or dropped pictures), save it as a draft or publish it. Members read it under **News** (user menu, side menu, Home tile) and see the news of the last 30 days at the top of Home. Drafts are seen only by admins; a published post can be unpublished, edited or deleted.
- When publishing, admins can send a push notification to everyone who allowed notifications (when OneSignal is set up).

**Needs a database update:** Settings → App settings → Database updates.

## [1.1.11] - 2026-12-13

### Added
- **QR code for this month's membership fee** on My Payments (NBS IPS "nalog za uplatu"): members scan it with their bank's app, and the payment order is filled in — the month's expected fee, the club's account, payment code 289, purpose "Članarina MM/YYYY" and the membership number as the reference (model 00). The details are also shown for typing them in by hand. A paid or exempt month shows a note instead; a month without an expected fee shows no code.
- **Settings → Payment slip (QR):** recipient account (checked with its control number), name and address, payment code, purpose and reference. Superusers can view it, admins change it. Starts with the club's details from motion.rs; no database update needed.

## [1.1.10] - 2026-12-13

### Added
- **Members directory** (`/directory`): active members who agreed to it, with photo, phone and email (tap to call or write) and a search box. Linked from the side menu, the profile menu and the Home page for members, and from **More** for staff.
- **My contact details:** on their own profile, members change their **phone** and their **consent to appear in the Members directory** (photo already worked). All other details stay with the club. The profile shows whether the member is in the directory (also to staff). Needs a database update (Settings → App settings).

## [1.1.9] - 2026-12-13

### Changed
- **Top menu for admins and superusers** fits on one line again, so the profile menu (Settings, Logout) is always visible: Ledger, Custom payments, Notes, Tools and Join Requests moved under **More** (with the join-request count), "Show Card" moved to the profile menu, and icons and the user's name show only on wide screens. Below 1024 px staff get the side menu. The members' menu is unchanged.

## [1.1.8] - 2026-12-13

### Changed
- **Training schedule:** periods may overlap. On days covered by more than one period the shorter one applies (between equally long ones, the one added last), so a holiday break or a training camp can be put inside Winter or Summer. A period without trainings works as a break. Each period shows which longer periods it applies instead of.

## [1.1.7] - 2026-12-13

### Changed
- **Several sessions of the same type on one day** (e.g. a morning and an evening water training). An attendance session has an optional **start time**, shown in the grid, calendar and day view; it is needed only when a day has more than one session of a type. Two sessions of one type at the same time (or both without a time) are refused with a message instead of an error.
- **Training schedule:** a day may have several trainings of the same type, as long as they start at different times.
- **"I'm coming"** is for the training at its start time; in Attendance a sign-up goes to the session with the same start time, or to the only session of that type that day.
- Needs a database update (Settings → App settings).

## [1.1.6] - 2026-12-13

### Added
- **Training schedule** (Settings → Training schedule): parts of the year (e.g. Winter 1 Oct → 31 Mar, Summer 1 Apr → 30 Sep) with their weekly trainings — day, time, attendance session type, and the Trainings content (water/gym) it links to. Admins edit it; superusers can view it. Periods may not overlap, and a day can't have two trainings of the same type. Needs a database update (Settings → App settings).
- **"I'm coming"** on the Home page: the next scheduled training (today's until it ends) with a button to sign up or cancel and the names of everyone coming. Only for the next training; only active members can sign up.
- **Attendance:** members who said "I'm coming" are offered as a suggestion — an amber ring on their checkbox, a "+N coming" button on the session column and a "Mark them present" button in the day view.

## [1.1.5] - 2026-11-18

### Changed
- **Trainings import:** an item in the import file can list the older title(s) of a training (`replaces`). A training with the same type and date and an older title is updated and renamed instead of added a second time, so a revised plan with new titles replaces the old one.

## [1.1.4] - 2026-11-15

### Changed
- **Home page:** the next-training tiles are set apart as a reminder row — small "Next training" label, light tinted background (blue = water, orange = gym), no shadow, and more space before the menu cards.

## [1.1.3] - 2026-11-15

### Changed
- **Back links removed from all pages** (Settings, Ledger, Notes, Custom payments, Payments, Members, member card); the menu is used to move around. "Back to Login" on the forgot-password page stays (no menu before login).
- **View as member:** picking a member closes the panel right away, then the page reloads as that member.

## [1.1.2] - 2026-11-15

### Changed
- **Home page:** the "Active members" tile is removed; the next water and gym trainings are tiles the same size as the menu cards. New **Trainings** card right after Attendance, in the same order as the menu (for staff and members).
- **No back links** on the Trainings pages (Exercises, Import, training and exercise forms) and no "Back to Members" link on a member's page; the menu is used to move around.

## [1.1.1] - 2026-11-15

### Changed
- Training page header follows the other pages: the training title on the left, Edit (admins and superusers) on the right; the "← Trainings" link is removed.

## [1.1.0] - 2026-11-15

New feature release: **Trainings** (built up in 1.0.41–1.0.44).

### Added
- **Trainings section** — water and gym trainings members can read before they come, in a month/week calendar (plus a list with past trainings as the archive) with Water/Gym filters.
- **Training details** — description, image gallery, video links (YouTube/Vimeo play on the page) and files.
- **Exercises as separate records** — a gym training lists its exercises in order (everyone / women / men, sets, rest, suggested loads); tap one to open just that exercise with its illustration, muscles and how to do it.
- **Exercise library** (Trainings → Exercises) with search; admins and superusers add and edit exercises.
- **Import** (admins and superusers) — adds or updates many trainings and exercises at once from a prepared import file; the winter 2026/27 water and gym plans were imported this way.
- **Home page** — the next water and gym training as tiles; all Home cards are now smaller tiles in a grid.

## [1.0.44] - 2026-11-15

### Changed
- **Home page cards are smaller and in a grid.** Active members and the next water and gym training are three small tiles at the top (one row on desktop; two per row on phones, a lone last tile spans the row). The menu cards below (Members, Attendance, Payments, …) are compact tiles: 2 per row on phones (name only), up to 4 per row on larger screens with a short description.

## [1.0.43] - 2026-11-15

### Added
- **Exercises as separate records.** A gym training now lists its exercises one by one: order, who does it (everyone / women / men), sets × reps, rest and suggested load for women and men. Tap an exercise to open just that exercise — illustration, this day's dose, muscles and how to do it; arrows/swipe move to the next one.
- **Exercise library** (Trainings → Exercises) — every exercise once, with illustration, muscles and instructions; search by name or muscle. Admins and superusers add and edit exercises (name, image, muscles, how to); an exercise used in trainings cannot be deleted.
- **Exercises in the training form** — pick from the library or type a new name, set group, sets, rest, loads, reorder with arrows.
- **Import adds exercises** — the import file can carry the exercise library (with images) and each training's exercises. A training that already exists (same type, date and title) is now updated (description, exercises; listed old attachments removed) instead of skipped. Existing library exercises only get fields they are missing.

### Fixed
- Matching exercise names and training titles that start with Č/Š/Ž etc. is done in PHP, so it works the same on every database.

### Database
- **After deploy, run Settings → App settings → Database updates** (creates `exercises` and `training_exercises`). Until then the Trainings page shows a notice.

## [1.0.42] - 2026-11-15

### Added
- **Images on trainings** — separate "Images" section in the training form (thumbnails, add/remove). On the training page images show as a gallery; tap one to open it full screen (arrows/swipe, Download).
- **Video links on trainings** — up to 10 links per training with an optional label. YouTube (watch, youtu.be, Shorts) and Vimeo play right on the training page (YouTube without tracking cookies); other links open in a new tab. Calendar and list show file (📎) and video (▶) counts.
- **Trainings → Import** (admins and superusers) — adds many trainings at once from a prepared `trainings-import.json` plus its images and PDFs. Shows the list first (new / already in the app / missing files), then imports one training per request with a progress bar. Trainings with the same type, date and title are skipped, so re-running is safe. A file used by many trainings (e.g. the whole plan PDF) is uploaded once and shared.

### Changed
- **Every training now needs a date.** The "Programs" (no date) section is gone; past trainings stay in the calendar and in List → Past as the archive.
- Removing a shared file from one training no longer deletes it for the others.

### Database
- **After deploy, run Settings → App settings → Database updates** (adds `links` to `trainings`). Until then the Trainings page shows a notice.

## [1.0.41] - 2026-11-15

### Added
- **Trainings** — new section at `/trainings` (menu item after Attendance) where water and gym trainings are published for members to read before they come. Every logged-in member can view; admins and superusers add, edit and delete.
  - **Calendar view** by month (short colored badges per day: blue = water, orange = gym; "+N more" opens that week) or by week (full titles), plus a List view (upcoming / past). Filter All / Water / Gym. On phones the month shows dots and tapping a day lists its trainings. Click any training to open its details.
  - Each training has a type, title, optional date (no date = general program, shown under the calendar), description and files (PDF, images, Word/Excel/PowerPoint, txt/csv, mp4/mov; up to 50 MB each, or less if the server's PHP limit is lower). PDFs open in the browser, images show on the page, other files download.
  - Staff can click **+** on a calendar day to add a training with that date filled in.
  - Files are stored in `storage/app/trainings` (not public) and open only for logged-in users; files of a deleted training are no longer served.
- **Next training card on Home** — shows the next water and the next gym training (today or later) with a link to the calendar.
- **After deploy, run Settings → App settings → Database updates** (creates `trainings` and `training_files`). Until then the Trainings page shows a notice.

## [1.0.40] - 2026-11-06

### Changed
- **Database updates moved to Settings → App settings** (`/settings/app`, admins only). The new "App settings" item on the Settings page holds app maintenance; Database updates is its first section. Removed from the Tools page.

## [1.0.39] - 2026-11-06

### Added
- **Database updates on the Tools page (admins only).** Lists database migrations that are in the code but not yet run on the server and runs them with one button (same as `php artisan migrate`), then shows the result. Already applied updates are skipped. Superusers don't see it. After this deploy, use it to create the Notes tables from v1.0.38 instead of the hosting panel.

## [1.0.38] - 2026-11-06

### Added
- **Notes** — new staff notebook at `/notes` (menu and Home card), shared by all admins and superusers. Each note has a title, formatted text (bold, italic, underline, headings, lists, quotes, code, links), an optional member and attachments. Images can be pasted or dropped into the text. Search by title and text, filter by member; deleted notes can be restored. Ctrl/Cmd+S saves, and leaving with unsaved changes asks first.
  - Pasted images and attachments are stored on the server in `storage/app/notes` (not public) and open only through the app for admins and superusers. Images up to 10 MB, attachments up to 50 MB, or less if the server's PHP upload limit is lower (the page shows the limit). Files removed from a note are deleted when it is saved; uploads never saved into a note are removed after 2 days.
  - **Run `php artisan migrate` from the hosting panel after deploy** (creates `admin_notes` and `admin_note_files`). Notes do not work until it runs.

### Changed
- **Custom payments moved to `/custom-payments`** (old `/notes/categories` link redirects). Its menu item and Home card now use a banknote icon. Data and tables are unchanged.
- "+ Add note" button on Custom payments now says "+ Add payment".

## [1.0.37] - 2026-11-06

### Changed
- **"Notes" renamed to "Custom payments".** The admin section for per-member amounts kept outside the Ledger is now called Custom payments in the menu, on the Home card, on its pages (list, deleted, categories) and in its messages. The web address stays /notes; no data changes.

## [1.0.36] - 2026-10-27

### Changed
- **Home page cards follow the menu order.** For staff, Achievements now comes right after Payments.

## [1.0.35] - 2026-10-27

### Changed
- **Members list keeps your place.** After opening a member and going back (Back to Members or the browser back button), the list returns to where you scrolled, with the same filter.

## [1.0.34] - 2026-10-27

### Fixed
- **Mobile side menu scrolls.** On short screens the open side menu can now be scrolled to reach all items and Logout.

## [1.0.33] - 2026-10-27

### Removed
- **"Add Member" card removed from the home page.** New members are still added from the Members page.

## [1.0.32] - 2026-10-24

### Fixed
- **"Paid by" shown the same everywhere.** A guest's payment with no payer set means the participant paid; members' room plan and payment list now say "paid by Maja …" like the staff guest details, instead of leaving it blank. Same in the participant's payment history.

## [1.0.31] - 2026-10-24

### Added
- **Members see their own payments in the room plan** (read-only): under their own line and under each of their guests, with date, method, amount and who paid. The payment list on their competition card also shows "paid by …" and which guest a payment was for. Other people's payments stay hidden; only totals and status show for them.

## [1.0.30] - 2026-10-24

### Changed
- **Members' room plan (My Payments) uses the same numbers as the staff page.** Each room shows beds used and paid / fee with what's left; each person shows their accommodation, paid / fee and status, with guests in other rooms on their own line (Guest badge). Replaces the list price per person × beds, which ignored child and supporter prices.

## [1.0.29] - 2026-10-24

### Changed
- **A host's row shows their own part.** When a participant's guests are in another room, the participant's fee, paid, remaining and status on the list are for themselves only (e.g. Ivana 630 / 1,040), with each guest below ("+ guest Ivan Aleksić: 260 / 520 · 260 left"). The full fee with guests is still in their details.

## [1.0.28] - 2026-10-24

### Changed
- **Room header shows paid / fee for the room**, e.g. "paid 840.00 / 1,460.00 EUR · 620.00 EUR left". Guests in the room count with their share; a host's guests in another room are counted there, not in the host's room. If the fees don't match the room's accommodation yet, the accommodation is shown too ("room 1,460.00 EUR"). "Not in a room" shows its totals as well.

## [1.0.27] - 2026-10-24

### Added
- **Guest breakdown on the host.** A participant whose guests are in another room shows "Includes guest Ivan Aleksić 520.00 EUR (260.00 EUR left)" under their name, and their details show each guest's paid / share plus the participant's own part, so it's clear why the fee is higher.

## [1.0.26] - 2026-10-24

### Added
- **Guest details.** **View** (or tapping) a guest in another room opens their own details: accommodation share, paid, remaining, status and only their payments (edit/delete), with **+ Payment** and a link to the participant who brought them.

### Changed
- **"Paid by" accepts a typed name** as well as a club member: type a name and choose *Use "…" (not a member)*. Payments from a guest's line start with the guest's name filled in.

## [1.0.25] - 2026-10-24

### Changed
- **Guests in another room look like participants** on the competition page (row on desktop, card on phones): name with a **Guest** badge, their accommodation share as the amount, paid / remaining, a status (Unpaid, Partial, Paid…), last payment date, and **+ Payment** / **View**. Their payments still count towards the fee of the participant who brought them.

## [1.0.24] - 2026-10-24

### Fixed
- **View button on guest lines on mobile.** Guests placed in another room now have **View** next to **+ Payment** on phones too; it opens the participant who brought them.

## [1.0.23] - 2026-10-24

### Changed
- **Room planner and Update fees are now buttons** (same style as + Add Participants) instead of text links. Update fees turns amber and shows "N out of date" when fees need updating.

## [1.0.22] - 2026-10-24

### Added
- **Room total in the room header** on the competition page: the room's accommodation cost for the whole stay (from Accommodation prices), next to the beds.

## [1.0.21] - 2026-10-24

### Added
- **Collapsible rooms** on the competition page (Group by room). Tap a room header to collapse or expand it; a collapsed room shows who is in it on one line. **Collapse all / Expand all** next to Group by room. Remembered per competition in this browser; while searching, all rooms open so matches show.

## [1.0.20] - 2026-10-24

### Changed
- **"Additional" is now "Guests"** in participant details (the athletes, supporters and children a participant brings).

## [1.0.19] - 2026-10-24

### Changed
- **Names of additional people shown everywhere** they're listed: participant rows and cards, the room planner, the room plan PDF and My Payments, e.g. "+2 supporters (Ana, Marko), +2 children (Mia 8, 4)". Unnamed people are counted ("Ana, +1"); children without a name show just their age.

## [1.0.18] - 2026-10-24

### Fixed
- **Participants with no fee yet no longer show as "Paid".** A fee of 0 with nothing paid now shows **No fee yet** (grey), with its own filter when any exist. It isn't counted as paid in the totals or the export.

## [1.0.17] - 2026-10-24

### Added
- **"Fees out of date" notice.** When room changes alter someone's accommodation after fees were last updated, the rooms bar shows "N fees out of date" next to **Update fees…**, and each affected fee is marked **out of date** (hover for old vs new accommodation, click to open Update fees). Fees still change only when you press Update fees.

### Fixed
- **Update fees** now also lists participants whose fee already matches but whose recorded accommodation differs, so the out-of-date marker can always be cleared.

## [1.0.16] - 2026-10-24

### Changed
- **"Paid by" is now a club member**, picked from a dropdown with search (accents ignored, e.g. "dorde" finds "Đorđe"). Empty means the participant paid. The member's name still shows in the payment history, export and Ledger note.

### Requires
- Database migration `2026_10_24_150000_add_paid_by_member_to_competition_payments` (run `php artisan migrate` from the hosting panel). Until it runs, the chosen member's name is saved but not linked to the member.

## [1.0.15] - 2026-10-24

### Added
- **Names for additional people.** In a participant's details, each extra athlete, supporter and child can get a name. Names show in the room planner and room lists, e.g. "Ana (Maja's supporter)".
- **+ Payment for people in another room.** Additional people placed in a different room now have a **+ Payment** button on their room line. The payment counts towards their participant's fee, starts at their accommodation share, and the line shows how much they've paid.
- **"Paid by" on competition payments.** Optional name of who actually paid; shown in the payment history, the export and the Ledger entry note.

### Requires
- Database migration `2026_10_24_120000_add_extra_names_and_paid_by` (run `php artisan migrate` from the hosting panel). Until it runs, the page works as before and the name / "Paid by" fields stay hidden.

## [1.0.14] - 2026-10-22

### Changed
- **Competition fee payments default to Ledger off.** "Post to Ledger" starts unticked when adding a participant's payment; editing an existing payment keeps its saved setting.

## [1.0.13] - 2026-10-22

### Security
- **Member API (`/api/*`) is staff-only.** Regular members can no longer read, edit or delete members through the API; `/api/register` is admin-only.
- **Superusers can't take over admin accounts:** only an admin can reset an admin's password, and member create/edit saves only the validated form fields (the linked login `user_id` can no longer be set from a request).
- **Member photos** are saved with an extension taken from the file's real content (jpg/png), never from the uploaded file name.
- **Login, forgot-password and reset-password** are limited to 5 attempts per minute.
- **Removed `/clear-cache` and `/migrate`** (development helpers).

## [1.0.12] - 2026-10-22

### Security
- **Events platform settings are admin-only to change.** Superusers can still view them and run the sync, but only admins can change the API key or club.
- **The events API address can no longer be edited in the app.** It comes from config (`EVENTS_API_URL`, https only, default events.motion.rs), so the saved key can't be sent to another server.
- **Requests to the events platform no longer follow redirects**, so the API key header is never forwarded elsewhere.

## [1.0.11] - 2026-10-22

### Changed
- **Two-way sync with the events platform** (Settings → Events platform → Open sync). Pick the fields (EDBF ID, birth date, gender) and the direction: **Events → ClubMotion** saves the events values on members, **ClubMotion → Events** sends our values to the athletes there (needs an API key with `athletes.write`). Rows that only fill empty values from a safe match are pre-ticked; overwrites and doubtful matches need a manual tick, and every save asks for confirmation. Names are not synced.

## [1.0.10] - 2026-10-22

### Added
- **Settings → Events platform.** Save the events.motion.rs API key (stored encrypted), club name and API address.
- **Sync EDBF IDs** from the events platform: fetches the club's athletes, matches them to members by name (accents and word order ignored) and birth date, and shows a review list. Safe matches that fill an empty EDBF ID are pre-ticked; birth-date mismatches, partial names and existing different IDs need a manual tick; ambiguous and unmatched athletes are listed separately. Needs the events platform `athletes/for-club` endpoint and an API key with `athletes.read`.

## [1.0.9] - 2026-10-22

### Changed
- **Night Dragon card layout:** name and member ID under the photo now match Teal Wave (name first, ID below).

## [1.0.8] - 2026-10-22

### Changed
- **Night Dragon card layout:** the top now has the centered logo with "Member card" under it, matching Teal Wave.

## [1.0.7] - 2026-10-22

### Changed
- **Closing the member card.** Tapping anywhere outside the card (normal or full screen) closes it and returns to the home page (admins viewing a member's card go back to that member). The ✕ button was removed.

## [1.0.6] - 2026-10-22

### Fixed
- **Member card full screen would not close on iPhone.** Added a ✕ close button, made the area outside the card respond to taps on iOS Safari, and the phone's Back button now closes full screen too.

## [1.0.5] - 2026-10-22

### Changed
- **Member card full screen** closes only when you tap outside the card (or press Esc); tapping the card itself keeps it open.

## [1.0.4] - 2026-10-22

### Added
- **Show Card chip on the home page**, above the welcome title, for everyone with a linked member profile.

## [1.0.3] - 2026-10-22

### Changed
- **Show Card for admins and superusers.** The menu item now appears for every user with a linked member profile, not only regular members.

## [1.0.2] - 2026-10-22

### Added
- **Digital member card.** Members open it from **Show Card** (first item in their menu) to show at the gym or club. It shows photo, name, member ID, category, member since and EDBF ID (inactive members get a red INACTIVE label), plus a live ticking clock so screenshots are easy to spot. The card is vertical (portrait), made for phones. Tap for full screen; the screen stays on while it is open.
- **Settings → Member card.** Choose one of three motion.rs-styled layouts (Teal Wave, Night Dragon, Clean White) and optionally upload your own portrait background image (about 638 × 1012 px) with light or dark text on top.
- Admins and superusers can open any member's card from the member profile (**Show Card**).

## [1.0.1] - 2026-10-21

### Added
- **Participant email in competition fee details.** The participant modal shows the member's email under the name, with a Copy button.

## [1.0.0] - 2026-10-18

First stable release. ClubMotion now covers the club's day-to-day work end to end:

- **Members** — profiles with photos, gender, EDBF ID and IDBF age categories; list with sorting, filters and two-level grouping; join requests.
- **Membership fees** — yearly payment grid, member payment history and My Payments for members.
- **Competition fees** — participants (athletes / supporters, additional people, children by date of birth), payments in EUR or RSD, payments to the organizer, Ledger posting with two-way sync, exports.
- **Accommodation** — room planner with room types, stay dates, prices by room type and child age band, per-person costs, separating additional people, snapshots, PDF and Excel export, and a read-only room plan for members; trip planner access for chosen participants.
- **Attendance, achievements, Ledger, notes and tools**, plus Settings (member categories) and "View as member" for admins.

No functional changes compared to 0.9.156.

## [0.9.156] - 2026-10-17

### Fixed
- **Group by room: rooms with only separated people were missing.** Such rooms are now shown, and separated people are listed (in italics, with their accommodation) under their room.

## [0.9.155] - 2026-10-17

### Changed
- **Room planner: "+ Add participant…" only offers people who fit.** It lists only people (with their party) whose beds fit the room's free beds, and is hidden when nobody fits (e.g. the room is full).

## [0.9.154] - 2026-10-17

### Added
- **Room plan PDF: amounts per person and room total.** Each occupant (incl. separated people) shows their accommodation amount, and each room card a room total, matching the room planner.

## [0.9.153] - 2026-10-17

### Changed
- **Rooms sorted by the number shown on them** ("Room 205" → 205; untitled rooms by their own number) everywhere rooms are listed (planner, group by room, member room plan, PDF, export).

## [0.9.152] - 2026-10-17

### Added
- **Room planner: separate additional people.** A participant's additional athlete, supporter or child can be separated (⇆ menu) and placed in another room as e.g. "Maja's supporter #1"; ✕ / "back with Maja" puts them back. Beds, prices (per person, shown per row), the PDF, the Excel Rooms sheet, the member room plan and snapshots follow each person's room. All costs still go to the registering participant. Deleting a room makes separated people in it unassigned.

### Note
- Requires running `/migrate` after deploy (adds `competition_participants.split_extras`). Run `/clear-cache` if separating returns 404.

## [0.9.151] - 2026-10-14

### Changed
- **Room planner → Prices: compact child age bands**, shown as three small boxes side by side (name and age range; price and "bed").

## [0.9.150] - 2026-10-14

### Added
- **Children's dates of birth and age-based child pricing.** In the participant window, children are entered as a list of dates of birth (showing age and band). Room planner → Prices has editable age bands (default Babies 0–1 free, no bed; Children 2–6 and Teens 7–17 at adult price, taking a bed) with a price per child for the stay (empty = adult bed share) and a "takes a bed" option. Age is counted at check-in. Children who take a bed count in beds used, rooms needed, snapshots and the export; children without a DOB stay free with no bed. Labels show children's ages; the room plan PDF lists the bands.

### Note
- Requires running `/migrate` after deploy (adds `competition_participants.children_dobs`). Saving a participant fails until it runs.

## [0.9.149] - 2026-10-11

### Changed
- **My Payments → Competition Fees: year filter always shown** (when there is at least one competition).

## [0.9.148] - 2026-10-11

### Added
- **My Payments → Competition Fees: year filter** (All years / each year with competitions), shown when competitions span more than one year; remembered in the browser.

## [0.9.147] - 2026-10-11

### Changed
- **My Payments: tabs "Membership Fees" and "Competition Fees"**, like the admin Payments page. `?tab=competition` opens the competition tab directly.

## [0.9.146] - 2026-10-11

### Changed
- **"View as member" moved to the profile menu** (admins only). It opens a picker with a diacritic-insensitive search (name or membership number, keyboard navigation) listing members with a login (not admins). The button on the member page is removed.

## [0.9.145] - 2026-10-11

### Changed
- **Members list on mobile: role badge aligned to the right** of the "Registered" line.

## [0.9.144] - 2026-10-11

### Changed
- **Members list on mobile: role badge moved to the "Registered" line**, so names use the full width and aren't cut off on smaller phones.

## [0.9.143] - 2026-10-11

### Changed
- **Members list on mobile: more compact cards.** The role badge is next to the name and the category badge is on the ID line, removing the separate badge row.

## [0.9.142] - 2026-10-11

### Changed
- **Members list: more compact rows.** Table cell padding reduced from 16px to 8px (rows about 57px instead of 73px).

## [0.9.141] - 2026-10-11

### Fixed
- **My Payments / member payment history: months without a record are empty.** They showed "Pending" although nothing was recorded; they now show "−", matching the admin payments grid.

## [0.9.140] - 2026-10-11

### Removed
- **Competition Fees list: total cards** (Expected / Collected / Remaining / Competitions / Participants across all competitions). Figures are per competition in the table.
- **Organizer section: "Remaining"** (collected − paid to organizer); only "Paid to organizer" is shown.

## [0.9.139] - 2026-10-11

### Changed
- **Organizer section: "Collected − paid" renamed to "Remaining"** (tooltip: collected from participants minus paid to the organizer).

## [0.9.138] - 2026-10-11

### Changed
- **Update fees with accommodation: "Fee = accommodation" by default.** The new fee is the calculated accommodation (an existing fee such as a deposit is included in it). "Fee + accommodation" remains available to keep the current fee and add accommodation on top.

## [0.9.137] - 2026-10-11

### Added
- **Currency per competition payment** (participant payments and payments to the organizer). Defaults to the competition's currency; when paid in the other currency, the form asks for the amount actually paid and what it counts as in the competition's currency. Fees and totals use the counted amount; the Ledger records the actual amount in that currency's bucket (two-way sync updates the actual amount). Shown as "11,700.00 RSD (= 100.00 EUR)".

### Note
- Requires running `/migrate` right after deploy (adds `currency` and `currency_amount` to competition payments and organizer payments). Recording competition payments fails until it runs.

## [0.9.136] - 2026-10-11

### Added
- **Payments to the competition organizer.** New "Organizer" section on the competition page: paid to organizer, collected − paid, and a list of payments (amount, date, method, purpose, ledger category, note) with add/edit/delete. Cash and bank payments are posted to the Ledger as expenses (bucket by method and currency) with two-way sync. Included as an "Organizer" sheet in the XLSX export.
- **"Post to Ledger" per payment** (default on) for both organizer payments and participants' competition payments, for money that didn't go through the club's cash or account. Toggling it adds or removes the Ledger entry.

### Note
- Requires running `/migrate` right after deploy (creates `competition_organizer_payments`, adds `competition_payments.post_to_ledger`). Recording competition payments fails until it runs.

## [0.9.135] - 2026-10-11

### Fixed
- **Snapshots: "people placed" count.** The count now includes participants' additional athletes and supporters (children don't take a bed), matching "beds used", instead of counting participants only.

## [0.9.134] - 2026-10-11

### Fixed
- **Wrong app link `club.motion.rs/home`.** Signed-in users opening the login page were redirected to `/home` (which doesn't exist). They now go to the home page, and old `/home` links redirect to `/`.

### Security
- **Removed `public/db_test.php`**, a database connection test page that contained the production database credentials. The database password must be changed on the host (it remains in git history).

## [0.9.133] - 2026-10-11

### Changed
- **Room plan PDF: price table on top.** Per-person and whole-room prices for each room type, with a note on stay length, supporter discount and children; prices removed from individual room cards.

## [0.9.132] - 2026-10-11

### Added
- **Room plan PDF.** "📄 PDF" button in the room planner downloads the room plan (rooms in bed colors with stay dates, list prices and occupants with extras; people not in a room listed at the end). No personal amounts, fees or notes.

## [0.9.131] - 2026-10-11

### Added
- **Member room plan shows room prices.** Each room card on My Payments shows the list price per person and for the whole room (when accommodation prices are set). Personal amounts and discounts are not shown.

## [0.9.130] - 2026-10-11

### Added
- **Room planner: under-capacity marking.** Rooms with free beds (including empty rooms) get a dashed orange border and "N beds free", alongside the red over-capacity marking.

## [0.9.129] - 2026-10-10

### Added
- **Accommodation pricing and auto-calculation.** Room planner "Prices": price per person for the whole stay per room type, supporter discount, and "Charge empty beds" (a room not full is split among its occupants). Each participant's accommodation is calculated from their room and party (children free, no bed), minus the discount per supporter, pro-rated by nights versus the default stay. Shown per person and per room in the planner, as a total on the competition page and per participant in the list.
- **Update fees with accommodation.** Review dialog (old → new accommodation and fee per participant, selectable) that replaces the accommodation part of each fee; re-applying never double-counts.

### Note
- Requires running `/migrate` after deploy (adds `competitions.accommodation` and `competition_participants.accommodation_applied`). Saving prices fails until it runs.

## [0.9.128] - 2026-10-10

### Changed
- **Room cards colored by bed count.** Room planner and member room plan cards have pale backgrounds per bed count (1 gray, 2 blue, 3 green, 4 amber, 5 violet). Over-capacity rooms get a thick red border; the member's own room a thick indigo border.

## [0.9.127] - 2026-10-10

### Added
- **Attendance yearly: sort by name or total.** Sort dropdown next to the filters (name A–Z, or most attended first); remembered in the browser.

## [0.9.126] - 2026-10-10

### Changed
- **Member categories moved to Settings.** New "Settings" item in the profile menu (admins & superusers) opens a Settings page; Member categories are now at /settings/categories instead of under Tools.

## [0.9.125] - 2026-10-10

### Added
- **Tools → Member categories.** List of membership categories with age range, description and member counts; add, edit and delete (delete only when no members are in the category).

### Changed
- **Age-based categories use the IDBF rule:** age = age reached during the current calendar year (current year − birth year), so a member's category stays the same for the whole year. Members in age-based categories are re-checked the next time the Members list is opened.

## [0.9.124] - 2026-10-10

### Changed
- **Members list: two-level grouping.** After choosing Group by (gender or category), a second "Then by" dropdown groups each group by the other option, with indented sub-headers and counts. Both choices are remembered in the browser.
- **Members list: Category removed from Sort** (still available under Group by).

## [0.9.123] - 2026-10-10

### Added
- **Fill gender from names.** A "Fill gender from names" link on the Members list (shown while some members have no gender) opens a review page that guesses gender from each first name (Serbian naming rules with exceptions; unisex names flagged as unsure). Staff correct guesses (Male / Female / Skip) and save; only empty genders are filled, existing values are never overwritten.

## [0.9.122] - 2026-10-10

### Added
- **Member gender and EDBF ID.** New fields on member create/edit and the member page; included in the members API (`gender`: M/F/null, `edbf_id`).
- **Members list: gender column, gender filter and Group by** (gender or category, with counts; categories in age order). Sort applies within groups; Sort and Group by are remembered in the browser.

### Note
- Requires running `/migrate` after deploy (adds `members.gender` and `members.edbf_id`). Saving a member fails until it runs.

## [0.9.121] - 2026-10-10

### Added
- **Members list: Sort dropdown** (ID / Name / Category) next to Show. Category sorts by age band (as in the stats), then name; members without a category last. The choice is remembered in the browser.

## [0.9.120] - 2026-10-10

### Added
- **Room plan snapshots.** A "Snapshots" section in the room planner saves the current plan (rooms, assignments, stay dates, default dates, room types) under a name, lists saved snapshots (rooms, people placed, when and by whom) and restores or deletes them. Restoring replaces the current plan; participants added since the snapshot become unassigned on default dates, removed ones are skipped. Fees, payments and notes are never changed.

### Note
- Requires running `/migrate` after deploy (creates `competition_room_snapshots`). Run `/clear-cache` if snapshot actions return 404.

## [0.9.119] - 2026-10-10

### Added
- **Stay dates (check-in / check-out).** The room planner has a default check-in/check-out for everyone (initially the competition's start/end dates). Each participant can have their own dates (participant window "Stay", or in the planner before being placed); dates equal to the default follow it. Room cards show the room's dates and nights; changing them sets the dates for everyone in the room, and rooms whose occupants' dates differ are flagged. Dates are shown in the participant list (when different from the default), group-by-room headers, My Payments (own stay and room plan) and the export (Check-in/Check-out columns; Rooms sheet with check-in, check-out and nights).

### Note
- Requires running `/migrate` after deploy (adds `competitions.rooms_check_in/rooms_check_out` and `competition_participants.check_in/check_out`). Saving a participant fails until it runs. Run `/clear-cache` if date saves return 404.

## [0.9.118] - 2026-10-10

### Added
- **Competition export includes rooms.** XLSX and CSV have a "Room" column (room title or number). The XLSX also gets a "Rooms" sheet (when rooms exist) with one row per room (beds, beds used, occupants with additional people) and room counts per type, total rooms, total beds, beds used and people not in a room. Children don't take a bed; cancelled participants are excluded.

## [0.9.117] - 2026-10-10

### Added
- **Room planner editors per competition.** Staff can tick "Can edit room planner" on a participant. That participant gets a "Trip planner (rooms & fees)" button on their competition card in My Payments, opening a page with totals, people and rooms summary, every participant's room, extras, notes, payment status and payments (read-only), and the full room planner including the "Show room plan to members" switch. Fees and payments stay managed by admins/superusers. Planner actions are authorized per competition (staff or an active participant marked as editor).

### Note
- Requires running `/migrate` after deploy (adds `competition_participants.can_edit_rooms`). Saving a participant fails until it runs. Run `/clear-cache` if the new page returns 404.

## [0.9.116] - 2026-10-10

### Changed
- **My Payments: Room plan moved to the end of the competition card**, after the payment lines.

## [0.9.115] - 2026-10-10

### Changed
- **Member room plan: "Your room" label moved** below the last occupant in the member's own room card.

## [0.9.114] - 2026-10-10

### Added
- **Room plan visible to members (read-only).** The room planner has a "Show room plan to members" switch (off by default). When on, participants see a Room plan on their competition card in My Payments: every room with its badge, bed size and occupants (names and additional people only), with their own room highlighted. No fees, notes or statuses of others are shown.

### Note
- Requires running `/migrate` after deploy (adds `competitions.rooms_visible`). Only the switch fails until it runs.

## [0.9.113] - 2026-10-10

### Changed
- **Rooms line shows real rooms once the planner has rooms.** The competition page and the room planner show the rooms actually created (count per bed size, total, beds used, people not in a room) instead of the preference-based estimate. Before any rooms exist, the line is labelled "Rooms needed (estimate)".
- **Group by room is on by default** and its toggle is a button in the filter row (remembered per browser when turned off).

## [0.9.112] - 2026-10-10

### Added
- **Competition participants: Group by room.** A "Group by room" checkbox (shown once rooms exist) groups the participant list under room headers (room badge, bed size, beds used; red when over capacity), with "Not in a room" last. Filters and search still apply; the setting is remembered in the browser.

## [0.9.111] - 2026-10-10

### Changed
- **Room title shown as a badge.** The assigned room appears as an indigo badge next to the participant's name, and room planner card titles are indigo badges (click to edit).

## [0.9.110] - 2026-10-10

### Changed
- **Room planning: children don't take a bed.** Children no longer count toward a room's beds used or the rooms-needed calculation (they share with their parent). They still appear with the participant and in "People going".

## [0.9.109] - 2026-10-10

### Added
- **Competition Fees: room planner.** "Room planner" on a competition opens a planner with the available room types, numbered room cards and a "Not in a room" list. Rooms can be added (choose bed count), created from the plan, renamed (e.g. hotel room "205"), resized and removed (occupants become unassigned). Participants (with their additional people) are added to or removed from rooms; each card shows beds used and flags over capacity. The participant list shows the assigned room.

### Removed
- The separate "Room types available" window (now part of the room planner).

### Note
- Requires running `/migrate` right after deploy (creates `competition_rooms`, adds `competition_participants.competition_room_id`). The competition page fails to open until it runs.

## [0.9.108] - 2026-10-10

### Changed
- **Accommodation planner: people without a preference are placed in rooms.** They first fill spare beds in rooms already needed, then the largest available room type, with the remainder in the smallest available type that fits. The rooms line shows the total number of rooms; if no room types are set, unplaced people are flagged.

## [0.9.107] - 2026-10-10

### Changed
- **Accommodation planner: room types instead of counts.** "Edit rooms" now has checkboxes for the available room types (1–5 beds). The rooms line shows rooms needed per type and flags preferred types that are not available. The participant "Preferred room" dropdown only offers available types (keeping a participant's current choice).

## [0.9.106] - 2026-10-10

### Added
- **Competition Fees: accommodation planner.** "Edit rooms" on a competition sets how many 1–5 bed rooms are available. Each participant can have a preferred room size (participant window), shown in the list. Below "People going", a rooms line shows rooms needed / available per size (needed = people preferring that size, including their additional people, divided by beds, rounded up), highlights shortages in red, and counts people without a preference.

### Note
- Requires running `/migrate` after deploy (adds `competitions.room_counts` and `competition_participants.preferred_room`). Saving rooms or participants fails until it runs.

## [0.9.105] - 2026-10-10

### Changed
- **Competition participant Notes start one line tall** and grow automatically with multiline content.

## [0.9.104] - 2026-10-10

### Added
- **My Payments: competition role and additional people.** Each competition card shows "Registered as Athlete/Supporter" plus any additional athletes, supporters and children.

### Fixed
- **My Payments: empty status badge** for months that have a payment record without a status now shows "−".

## [0.9.103] - 2026-10-10

### Added
- **Competition Fees: additional people per participant.** The participant window has an "Additional" row (Athletes / Supporters / Children, whole numbers 0–99) above Notes. Extras are shown under the participant's name in the list, and the competition page shows a "People going" headcount (participants by role plus their additional people; cancelled participants excluded). Fees are not affected.

### Note
- Requires running `/migrate` after deploy (adds `extra_athletes`, `extra_supporters`, `extra_children` to `competition_participants`). Saving a participant fails until it runs.

## [0.9.102] - 2026-10-10

### Added
- **Competition Fees: register participants as Athlete or Supporter.** The Add Participants window has an Athlete / Supporter choice (Athlete by default), the participant window has a "Registered as" field, supporters get a "Supporter" badge in the list, and the export has a Role column. Existing participants are Athletes.

### Note
- Requires running `/migrate` after deploy (adds `competition_participants.role`). Adding or editing participants fails until it runs.

## [0.9.101] - 2026-10-10

### Changed
- **Join page: "Back to sign in" renamed to "Go to Sign in".**

## [0.9.100] - 2026-10-10

### Changed
- **Join page: date of birth uses Day / Month / Year dropdowns** instead of the native date picker, which on Android only paged month by month.
- **Join page: "Back to sign in" links go to the site root** (club.motion.rs) instead of /login.

### Removed
- **"Join in" button and info popup removed from the sign-in page.** The Join page is still available at /join.

## [0.9.99] - 2026-10-09

### Added
- **Competition fees on My Payments.** Members now see their competition fees (all years, newest first, cancelled participations hidden) with fee, paid, remaining/overpaid, status and the list of payments. Internal participant and payment notes are not shown.

## [0.9.98] - 2026-10-09

### Added
- **View as member (admin only).** A "View as member" button on a member's page logs the admin in as that member's user to see the app exactly as they do. A banner shows who is being viewed, with "Return to admin". While viewing, all changes are blocked (read-only), push notifications are not registered for the member, and admin accounts cannot be viewed. Start/stop is written to the Laravel log.

### Note
- Run `/clear-cache` after deploy if the new routes are not picked up.

## [0.9.97] - 2026-10-09

### Fixed
- **Competition fee form fields have visible borders.** Inputs, selects and textareas in the competition fee modals now have a light gray border and padding.

## [0.9.96] - 2026-10-09

### Changed
- **Competition participant notes are multiline.** The Notes field in the participant modal is now a textarea, and line breaks in notes are preserved in the participants list.

## [0.9.95] - 2026-10-08

### Changed
- **Competition payments are posted to the Ledger again** (reverts v0.9.94). Cash and bank-transfer payments create a cash-book entry under `kotizacije` (RSD → cash/bank, EUR → cash EUR/EUR) with the same two-way sync as membership fees; "Other" payments are not posted. A migration re-adds `competition_payments.ledger_entry_id` and creates ledger entries for existing competition payments that don't have one.

### Note
- Requires running `/migrate` after deploy.

## [0.9.94] - 2026-10-07

### Removed
- **Competition payments are no longer posted to the Ledger.** The automatic cash-book entries (and the two-way sync) added in v0.9.90 are removed. A cleanup migration deletes the ledger entries that were created for competition payments, drops the `competition_payments.ledger_entry_id` column, and removes the `kotizacije` category if nothing else uses it. Competition payments themselves are kept. Membership-fee ledger posting is unchanged.

### Note
- Requires running `/migrate` after deploy.

## [0.9.93] - 2026-10-07

### Changed
- **Competition Fees list now defaults to "All years"**; pick a specific year from the filter to narrow it down.

## [0.9.92] - 2026-10-07

### Added
- **"All years" option in the Competition Fees year filter**, so competitions in other years (e.g. next year's) can be listed together. The default is still the current year.

## [0.9.91] - 2026-10-07

### Fixed
- **Ledger annual report: membership income per member.** The report looked for a category literally named "membership", but membership fees are posted under "članarina", so they were counted as "Other". It now matches "članarina" (and an English "Membership" category if one exists). Category ids are also compared as integers, since PHP 8.0 can return them as strings from the aggregate query.

## [0.9.90] - 2026-10-07

### Added
- **Competition Fees** (admin/superuser). Payments page now has tabs **Membership Fees | Competition Fees**; Membership Fees is the existing screen, unchanged.
  - **Competitions:** name, location, dates, default fee, currency (EUR/RSD), status (planned/active/closed), notes. List per year with Active/Closed/All filter and summary cards (Expected, Collected, Remaining per currency; competitions; participants). Closed competitions keep their history and still accept late payments. A competition can only be deleted if it has no payments.
  - **Participants:** add club members (active by default, "show inactive" option, search, Select All) with the default fee or a custom fee; no duplicates. Per-participant fee override, Exempt (kept fee, excluded from totals) and Cancelled. Removing a participant with payments marks them Cancelled instead of deleting.
  - **Payments:** unlimited instalments per participant (amount, date, method cash/bank transfer/other, note); edit and delete with confirmation. Paid / Remaining / status (Paid, Partial, Unpaid, Exempt, Overpaid with excess) are calculated, never stored.
  - **Ledger:** cash and bank-transfer payments are posted to the cash book automatically (category `kotizacije`; RSD → cash/bank, EUR → cash EUR/EUR), two-way like membership fees: editing or deleting the ledger entry updates or deletes the payment. "Other" payments are not posted.
  - **Download:** XLSX (Status + Payments sheets) or CSV for a competition.
  - Remaining is the sum of what each active participant still owes, so one member's overpayment never hides another's debt.

### Note
- New tables `competitions`, `competition_participants`, `competition_payments` — requires running `/migrate` after deploy.

## [0.9.89] - 2026-10-05

### Added
- **Achievements export for a year range (CSV, XLSX, PDF).** New "Export" button on the Achievements page (admin/superuser) opens a dialog with From/To year (default: latest year with achievements) and format. Achievements only store a year, so the period is a year range.
  - **Results:** one row per unique result (year, event, class, medal) listing all members who earned it — a crew medal appears once.
  - **XLSX:** sheets "Achievements", "By year" (medal counts per year, crew medals counted once) and "By member" (each member's medals, ranked by gold/silver/bronze).
  - **CSV:** the results list (UTF-8, `;` separator).
  - **PDF:** medal summary by year and by member, then results grouped by year.

### Fixed
- **Attendance XLSX export now shows 0 instead of an empty cell** for zero totals.

## [0.9.88] - 2026-10-05

### Added
- **Attendance export for a chosen period (CSV, XLSX, PDF).** New "Export" button on the Attendance page (admin/superuser) opens a dialog with From/To dates (default: the month shown) and format. Uses the page's current member filter (active/all) and session-type filter. Members are included only if they were members during the period (registered by its end, not deactivated before its start).
  - **XLSX/CSV:** one row per member with a column per session (date + type), Total and %, plus a per-session totals row. CSV is UTF-8 with `;` separator for Excel.
  - **PDF:** summary table (attended / sessions / %) plus a per-session grid when the period has 31 sessions or fewer.

## [0.9.87] - 2026-10-04

### Added
- **Deactivation Date on members.** Set automatically to today when a member is switched to Inactive (unless a date is entered), cleared when they're reactivated. Shown on the member page and editable on Edit while the member is inactive.
- **Admin `/sync-deactivation-dates` page.** For inactive members with no Deactivation Date, previews the last day of their latest paid month; "Apply changes" writes it. Inactive members with no paid month are left empty.

### Changed
- **Payments grid hides members who left before the displayed year.** Members whose Deactivation Date is before 1 January of that year are not listed (relevant with the "All" filter).

### Note
- Requires running `/migrate` after deploy — editing a member fails until the new column exists.

## [0.9.86] - 2026-10-04

### Changed
- **Payments grid hides members registered after the displayed year.** When viewing a year, members whose Registration Date is in a later year are not listed, since they weren't members yet. Members without a Registration Date are still shown.

## [0.9.85] - 2026-10-04

### Changed
- **Payments CSV import disabled (code kept).** The Import button is hidden on the Payments page and `/payments/import` redirects back with "CSV import is disabled." Controlled by `PAYMENTS_CSV_IMPORT` in `.env` (default off); set it to `true` and visit `/clear-cache` to re-enable. The Download (template export) button is unchanged.

## [0.9.84] - 2026-10-04

### Changed
- **Locked payment cells slightly stronger** (between the original solid grey and the v0.9.83 faint style) so they remain clearly visible.

## [0.9.83] - 2026-10-04

### Changed
- **Locked (before registration) payment cells are now lighter and semi-transparent** instead of solid grey, so they recede visually in the Payments grid.

## [0.9.82] - 2026-10-04

### Added
- **Payments before a member's registration month are locked.** In the Payments grid, months before the member's Registration Date are shown greyed out ("Before registration" in the legend) and can't be opened. The server also rejects saving, updating, deleting, bulk-marking or starting an annual payment in such a month, with a message in the page banner. To record an earlier payment, first move the member's Registration Date back.

### Note
- CSV payment import is not restricted.

## [0.9.81] - 2026-10-04

### Changed
- **Registration Date sync ignores same-month differences.** A member is only updated when their earliest paid month is in an earlier *month* than their Registration Date; if both fall in the same month, the existing date (including its day) is kept.

## [0.9.80] - 2026-10-04

### Changed
- **Registration Date sync only moves dates earlier.** `/sync-registration-dates` (and the pending v0.9.77 data migration) now update a member only when their earliest paid month is *before* their current Registration Date, setting it to the 1st of that month. Dates are never moved later, so manual corrections that are already earlier are kept.

## [0.9.79] - 2026-10-04

### Added
- **Admin `/sync-registration-dates` page.** Previews each member's current Registration Date against the 1st of their earliest paid month (status `paid` or a paid amount > 0), highlighting the ones that differ; "Apply changes" (`?apply=1`) writes them. Members with no paid month are left unchanged. Can be re-run at any time.

## [0.9.78] - 2026-10-04

### Added
- **Registration column in the Members list**, right after Category. On mobile cards it appears as "Registered: <date>" under the category badge.

## [0.9.77] - 2026-10-04

### Changed
- **Registration Date now matches each member's earliest paid month.** A one-off data migration sets `registration_date` to the 1st of the member's earliest month with status `paid`. Members with no paid month keep their current date (from `created_at` or a manual edit).

### Note
- Requires running `/migrate` after deploy.

## [0.9.76] - 2026-10-04

### Added
- **Registration Date on members.** New `registration_date` field shown on the member details page and editable on Create/Edit. Existing members are initialised from the date their record was created (`created_at`); correct any that are wrong via Edit. New members default to today.

### Note
- Requires running `/migrate` after deploy.

## [0.9.75] - 2026-09-16

### Added
- **Messages to members are now also pushed.** When an admin sends a message from a member's page, the member also gets a web-push notification (in addition to the email) — if they have a login and have opted in. Best-effort: a push failure never affects the email.
- **All logged-in users are now prompted to opt in to push** (previously staff only), so members can receive club messages.

### Note
- A "welcome push" on join-request approval was considered but not added: members have no login/device until their first sign-in, so there is nothing to push to at approval time. The welcome **email** already covers that moment.

## [0.9.74] - 2026-09-16

### Fixed
- **Push external_id is now prefixed (`motion-user-<id>`).** OneSignal rejects a bare-numeric external id, which was causing the `/users` 400 on `login()`. The frontend `login()` and the backend `toExternalIds()` now both use the `motion-user-` prefix so per-user targeting matches. Join-request and `/test-push` sends target by the `staff` tag and are unaffected.

## [0.9.73] - 2026-09-15

### Fixed
- **Push identify now waits for a real subscription token, not just permission.** Notification permission can be granted while the push token is still empty, which made OneSignal post an empty token and 400. The SDK now calls `login()`/`addTags()` only when `PushSubscription.optedIn` is true and a `token` exists, and re-runs on the `PushSubscription` `change` event (covering the already-subscribed case on load).

## [0.9.72] - 2026-09-15

### Fixed
- **OneSignal identify no longer runs before push permission is granted.** Calling `login()`/tags before a real subscription existed caused a 400 on OneSignal's `/users` endpoint and paused its operation queue. The SDK now identifies the user and applies `role`/`staff` tags only once notification permission is granted (immediately if already granted, otherwise on the `permissionChange` event), and prompts staff who haven't opted in.

## [0.9.71] - 2026-09-15

### Added
- **Web push notifications via OneSignal.** The app now loads the OneSignal Web Push SDK; logged-in users are identified to OneSignal by their id, and admins/superusers are tagged `staff=1` and prompted to opt in. When someone submits the public **Join** form, subscribed staff receive a "New join request" push that deep-links to `/join-requests`. Push failures never affect the form (logged and ignored).
- **`/test-push` route (admin only)** to verify the OneSignal configuration, mirroring the existing `/test-email` route.

### Deploy note
- Set `ONESIGNAL_APP_ID` and `ONESIGNAL_REST_API_KEY` in the server `.env`, then visit `/clear-cache`. Create a OneSignal Web Push app pointed at the site's HTTPS origin first. iOS requires the site be added to the Home Screen (iOS 16.4+) to receive push.

## [0.9.70] - 2026-09-13

### Changed
- **Member photo history capped at 5.** Each upload now prunes older photos beyond the 5 most recent, deleting their files from disk to keep storage in check. The currently-active photo is never pruned (in case it's an older one you reverted to).

## [0.9.69] - 2026-09-13

### Added
- **Members can update their own profile photo, with change history.** On the member page, a member (or an admin/superuser) can change the photo directly — it applies instantly. Every uploaded photo is now kept (unique filenames, old files no longer deleted) and recorded in a new `member_images` history table.
- **Photo history / revert.** Admins & superusers see a "Photo history" panel on the member page with thumbnails, who uploaded each and when, a **Set current** (revert) action, and **Delete** for removing an inappropriate image permanently. The first time a member's existing photo is replaced, that prior photo is backfilled into history so it can be reverted to.

### Deploy note
- Run `/migrate` after deploy (creates the `member_images` table).

## [0.9.68] - 2026-09-13

### Changed
- **Member page — "Send Message" button isolated on the right.** It's now separated from the Edit/Reset/Delete group and aligned to the far right of the actions row (stacks normally on mobile).

## [0.9.67] - 2026-09-13

### Added
- **Send a message to a member.** The member details page now has a "Send Message" button (admin/superuser) that opens a dialog to email the member a custom subject and message. Disabled when the member has no email on file. Uses the same SMTP setup as join-request emails.

## [0.9.66] - 2026-09-13

### Changed
- **Join requests — Reject always rejects, even if the notification email fails.** Previously "Reject & send email" aborted both steps when mail failed, so a misconfigured mailer could block rejection. Now the request is rejected regardless, and a failed email is simply reported ("Request rejected. (Email could not be sent…)"). This matches the approval behavior. The email is only recorded in the tracking counter if it actually sent.

## [0.9.65] - 2026-09-13

### Added
- **Join requests — Create account now sends an editable welcome email.** Clicking "Create account" opens a dialog pre-filled with a welcome message (including how to activate their login: sign in with their email and choose a password). "Create account & send email" creates the member and emails them; "Create without email" creates the account silently. If the welcome email fails, the account is still created and the failure is reported.

## [0.9.64] - 2026-09-13

### Changed
- **Join requests — Reject now prompts with an editable email.** Clicking "Reject" opens a dialog pre-filled with a rejection message you can edit, then rejects and emails the applicant in one step ("Reject & send email"). A "Reject without email" option is available for a silent rejection.
- **Join requests — cleaner actions on resolved requests.** A rejected request no longer shows "Create account" / "Mark processing" (which were misleadingly enabled). Instead it shows a "Reopen" action that returns it to pending, plus Email and Delete.

## [0.9.63] - 2026-09-13

### Added
- **Admin `/test-email` route.** Admins can visit `/test-email` to send a test message and confirm SMTP is configured. It sends to the admin's own email (or `?to=someone@example.com`), shows the current mail config, and displays the exact error if sending fails — handy after editing the server `.env`.

## [0.9.62] - 2026-09-13

### Added
- **Join requests — track sent emails.** Each request now records when an email was last sent, how many have been sent, and the last subject. Shown on the request card ("✉ Emailed N times, last …") and in the email dialog. Requires a new migration (visit `/migrate` after deploy).

## [0.9.61] - 2026-09-13

### Changed
- **Join form — clearer confirmation after submitting.** Previously the form simply cleared itself after a successful submission, which looked like nothing happened. It now shows a dedicated "Request received" confirmation screen (checkmark, thank-you message, "Back to sign in" button, and a "Submit another request" link) in place of the empty form.

## [0.9.60] - 2026-09-13

### Added
- **"Join in" membership requests.** Prospective members can now request to join from the login page.
  - **Login page** — a "Join in" button below "Sign In", with an info (ⓘ) icon that opens a popup explaining the process.
  - **Public join form** (`/join`) — collects name and email (required), date of birth, and an optional message. Duplicate open requests from the same email are ignored.
  - **New `join_requests` table** with statuses: pending, processing, approved, rejected.
  - **Admin resolve page** (`/join-requests`, admin/superuser) — filter by status with counts, and per request: **Create account** (creates a Member with auto membership number and age-derived category, then the applicant activates their login on first sign-in), **Mark processing**, **Reject**, **Email** (send a custom message to the applicant), and **Delete**.
  - **Nav badge** — a red count of open (pending + processing) requests appears on the "Join Requests" menu item for admins/superusers.

### Deploy note
- After deploying, an **admin must visit `/migrate` once** to create the `join_requests` table.

## [0.9.59] - 2026-09-13

### Changed
- **Login — clearer first-time sign-in message.** The info box previously read "Enter your email and choose a password to create your account," which implied open self-registration. It now reads "If your club has registered you, enter your email and choose a password to activate your account," accurately reflecting that accounts are pre-created by the club and the first sign-in just sets the password.

## [0.9.58] - 2026-08-28

### Changed
- **Attendance — Yearly view now available to all users.** The yearly attendance view was previously restricted to admin/superuser. The "Yearly view" button now shows for everyone, and the `/attendance/yearly` route was moved out of the `role:admin,superuser` guard so all authenticated users can access it (same read-only all-members data the monthly view already exposes). Editing actions (import, sessions, marking) remain admin/superuser only.

## [0.9.57] - 2026-08-28

### Changed
- **Attendance — "Monthly view" button made prominent.** The "Monthly view" link on the Yearly attendance page now matches the same solid blue treatment (blue background, white bold text, shadow, calendar icon) as the "Yearly view" button, for consistent, clearly actionable navigation between the two views.

## [0.9.56] - 2026-08-28

### Changed
- **Attendance — "Yearly view" button made prominent.** The link next to the Attendance Tracking heading was a faint light-gray pill that was easy to miss. It now uses the same solid blue treatment as the "Add Session" button (blue background, white bold text, shadow, hover state) with a calendar icon, so it clearly reads as an action.

## [0.9.55] - 2026-08-19

### Fixed
- **Payments — empty cell now pre-fills the default amount for new members.** Clicking an empty month cell filled the amount with the expected/default for older members but not for recently-added ones. New members have no payment records yet (records are only created when a year is initialized), so there was no `expected_amount` to fall back on. The payments page now derives a per-month default from the active rate presets and uses it as the fallback, so an empty cell fills correctly for every member.

## [0.9.54] - 2026-08-19

### Changed
- **dbcrews pull — API key required.** The dbcrews public feeds are now key-protected. The pull integration sends the key as the `X-Api-Key` header on all three endpoints (teams, competitions, results). Key is read from `DBCREWS_API_KEY` in the server `.env` (never hardcoded); falls back to the older `DBCREWS_RESULTS_KEY` name. A 401 now surfaces a clear "dbcrews API key missing or invalid" message.
  - **Set `DBCREWS_API_KEY=<key>` in the server `.env`**, then hit `/clear-cache` (as admin) so config picks it up. Without it, the pull page shows the 401 error.

## [0.9.53] - 2026-08-19

### Changed
- **dbcrews pull — rename-proof dedupe via stable competition id.** Each result row now carries `competitionId` from dbcrews. Achievements gained a nullable `dbcrews_competition_id` column, and the pull dedupe key is now **member + dbcrews_competition_id + competition_class + medal** when a competition id is present (immune to event renames). Rows without a competition id (older CSV imports) still dedupe by event name.
  - **Run the migration after deploy:** visit `/migrate` as admin (adds `dbcrews_competition_id`). Do this **before** the next pull.

## [0.9.52] - 2026-08-19

### Added
- **Achievements — delete an event.** In Club Achievements view, admin/superuser get a "Delete event" button on each event card that removes every member's achievements for that event (with confirm). Handy for clearing a renamed event before re-pulling from dbcrews.

### Changed
- **dbcrews pull — clearer skip breakdown.** The pull/preview report now splits "skipped" into **already recorded** (dedupe hit), **unmatched member** (no local membership number), and **invalid** (missing fields), so it's obvious when existing records are correctly detected. Dedupe key is unchanged (member + event_name + competition_class + medal); note it is sensitive to event renames on the dbcrews side.

## [0.9.51] - 2026-08-19

### Added
- **Achievements — Pull from dbcrews: dry-run + Apply.** The pull page now has a **Preview (dry run)** button that reports exactly what *would* be inserted (a full list of member / race / medal / event rows) plus skipped and unmatched counts, **without writing anything**. A separate **Apply** button (enabled only after a preview that has new rows, showing the count) performs the actual insert-only import.

## [0.9.50] - 2026-08-19

### Added
- **Achievements — Pull from dbcrews.** New admin/superuser page (`/achievements/pull`) that imports competition results from the dbcrews public feed (`https://dbcrews.motion.rs/api/public`). Flow mirrors dbcrews: pick a **Team**, then a **Competition** (or "All competitions"), then pull.
  - Fetches teams (`/teams`) and competitions (`/competitions?team=`) via server-side proxies so the optional API key stays server-side (sent as `X-Api-Key` when `DBCREWS_RESULTS_KEY` is set).
  - Inserts results into `achievements` **insert-only**, keyed by `member_id + event_name + competition_class + medal` — never updates or deletes existing rows. `memberId` from the feed is matched to our `membership_number`; `race`→`competition_class`, `event`→`event_name`, `medal` uppercased.
  - Reports **inserted / skipped / unmatched** counts, listing membership numbers with no local member.
  - Config in `config/services.php` (`services.dbcrews`); optional `.env`: `DBCREWS_BASE_URL`, `DBCREWS_RESULTS_KEY`.

## [0.9.49] - 2026-05-11

### Added
- Home dashboard: **Notes** card (rose tile) linking to `/notes`. Visible only to admin/superuser, placed right after the Ledger card.

## [0.9.48] - 2026-05-11

### Added
- **Notes** — new admin-only section (sibling to Ledger), reachable from the main nav. Records are explicitly **not counted into the official Ledger balance** — this is a simple scratch-pad for amounts the club wants to track per member that should *not* affect cash/bank balances.
  - Entry fields: `entry_date`, `member_id` (required), `note_category_id` (required), `amount` (required, `decimal(12,2)`), `description` (optional).
  - Index page lists all notes with **member** and **category** multi-select filters, plus a total of the currently-filtered set. Add / edit form is in-page; soft-deleted entries can be restored from `/notes/deleted`.
  - Categories live in a **separate `note_categories` table** (no relation to Ledger categories) and are managed at `/notes/categories` with the same name+sort+active shape Ledger uses. No `kind` field — categories here are flat since amounts don't roll up.
  - Routes are gated by `middleware('role:admin,superuser')` same as Ledger.
  - **Run `php artisan migrate` on the server** to create `note_categories` and `notes` tables before the page becomes usable.

## [0.9.47] - 2026-05-10

### Changed
- Payments page: when an admin registers a member's payment, the auto-created Ledger entry is now assigned to category **članarina** (Serbian) instead of **Membership**. Applies to the import flow as well.
- Migration `2026_05_10_120000_rename_membership_category_to_clanarina` renames the existing **Membership** ledger category to **članarina** in place, so historical Ledger entries (which reference the category by id) display the new label automatically. If a **članarina** category already exists, the old row is merged into it (entries + staging rows repointed) and the orphan **Membership** row is deleted. **Run `php artisan migrate` on the server to apply.**

## [0.9.46] - 2026-05-10

### Added
- Tools → Kalkulator vremena: third mode **„Iz brzine i vremena → distanca"**. Given speed (km/h) and time (mm:ss.zzz), computes the distance in meters. Wind correction is intentionally not applied in this mode — distance/wind hidden when the mode is active.

## [0.9.45] - 2026-05-09

### Removed
- "imported" badge no longer shown on Ledger entries — visual clutter, no actionable difference between manual and imported entries day-to-day. The `source` field is still on the model and can be inspected via DB or the Edit form if needed.

## [0.9.44] - 2026-05-09

### Changed
- **Description** column hidden on the Ledger month-view entries table — Member + Category are usually enough context. Imported badge moved to the Date cell so it's still visible.
- **Description** field is no longer required on Add / Edit entry. Validation rule relaxed to nullable; backend coerces to empty string for the NOT NULL DB column. Existing entries are unaffected.
- Delete-confirm modal now hides the dash separator when description is empty and adds Member / Category to the metadata line so the entry is still uniquely identifiable.

### Removed
- **Reset opening balances** link is hidden from the Ledger action bar so it can't be hit by accident. The backend route stays (`POST /ledger/opening-balances/reset`) so the action can be re-enabled later by adding the button back.
- **Import** link is hidden from the Ledger action bar — current-year data is in, no more imports planned for now. Routes (`/ledger/import*`) and controller methods are preserved for future use (e.g. importing prior years' XLSX).

## [0.9.43] - 2026-05-09

### Added
- Second **+ Add entry** button on the Ledger month view, placed below the entries table, so admins on a long list don't need to scroll back to the top to add a new row.

## [0.9.42] - 2026-05-09

### Changed
- Replaced every `window.confirm()` call across the app with a new reusable `ConfirmModal` component (in-page Tailwind modal), so destructive actions don't fall victim to mobile Chrome dialog suppression. Converted:
  - **Ledger:** delete entry, reset opening balances, delete category, wipe import batch, cancel import, restore deleted entry
  - **Payments:** delete payment record, initialize year (12 × N records confirmation), delete rate preset
  - **Attendance:** delete session
- Modal supports `danger` (red confirm) / default (blue confirm), custom `confirmLabel`/`cancelLabel`, and either string or rich-React `message` content. Click on the dim backdrop also cancels.

## [0.9.41] - 2026-05-09

### Fixed
- Ledger entry **Delete** appeared to do nothing on mobile Chrome (especially for superuser sessions). Cause: the action used `window.confirm()`, which mobile Chrome can suppress or render off-screen behind the fixed header. Replaced the native confirm with an in-page Tailwind modal that shows the entry's date, description, type, bucket, amount, and a hint about restoring from the deleted-entries page. Cancel / Delete buttons sit inside the modal so the prompt is always visible regardless of browser behaviour.

## [0.9.40] - 2026-05-09

### Added
- **Petty cash (kusur):** new `Add` and `Sub` buttons next to `Edit` on the Ledger month view. `Add` increments the float, `Sub` decrements it (with a guard against going negative), `Edit` still sets the absolute value as before. Each form takes an optional note.
- **Audit log for petty cash changes:** every Edit / Add / Sub now writes a row to a new `ledger_petty_cash_audits` table (operation, delta, previous_amount, new_amount, note, user_id, created_at). The 20 most recent entries are shown in a collapsible "History" panel under the petty cash card, so admins can see who changed it, when, by how much, and why.

### Migrations
- `2026_05_09_150000_create_ledger_petty_cash_audits_table` — run `php artisan migrate` on the host after pull.

## [0.9.39] - 2026-05-09

### Added
- New ledger bucket **Cash EUR** (`cash_eur`) inserted between Bank RSD and Bank EUR in the display order. Lets admin record physical cash held in euros separately from the EUR-denominated bank/reserve.
- Migration expands the `bucket` ENUM on `ledger_entries` and `ledger_import_staging` from `('cash','bank','eur')` to `('cash','bank','cash_eur','eur')`. Run `php artisan migrate` on the host after pull.

### Changed
- All places that show buckets now show 4 instead of 3: month-view summary cards, entries table balance column, filter dropdowns, add/edit entry form, Annual report year totals, monthly grid (12 numeric columns instead of 9), Excel Summary + Monthly sheets, PDF Blade template (switched to A4 landscape so the wider monthly table fits).
- React pages now derive bucket lists from a single `BUCKETS` constant instead of hardcoded arrays, so future bucket changes are one-line edits.

## [0.9.38] - 2026-05-09

### Fixed
- Kalkulator vremena: na mobilnom (Chrome Android, srpski locale) numerički keyboard nudi samo zarez `,`, koji `<input type="number">` odbija — pa se nije mogla uneti decimalna vrednost. Sva numerička polja na Tools stranici (Custom distanca, GPS brzina, Brzina vetra, koeficijenti vetra) sada koriste `type="text"` + `inputMode="decimal"` i prihvataju kako `,` tako i `.` kao decimalni separator. Parser vremena (`mm:ss.zzz`) takođe prihvata `,` u sekundama (npr. `00:45,500`). Editor koeficijenata sada čuva sirove stringove tokom kucanja, pa se delimični unosi tipa `0,` / `0.` više ne resetuju u `0`.

## [0.9.37] - 2026-05-09

### Changed
- Renamed bucket display labels everywhere they appear: **Cash → Cash RSD**, **Bank → Bank RSD**, **EUR → Bank EUR**. Underlying enum values (`cash`, `bank`, `eur`) are unchanged, so no migration and no data conversion. Updated locations: Ledger month view (summary cards, entries table, filter dropdowns, entry form), Annual Report page + PDF + Excel column headers, Import Review page, Deleted entries page.

## [0.9.36] - 2026-05-09

### Changed
- **Ledger** and **Tools** are now accessible to **superuser** in addition to admin. Route middleware (`role:admin` → `role:admin,superuser`) updated for both `/ledger/*` and `/tools/*`. Home dashboard cards and top-nav menu items (desktop + mobile sidebar) now use `canManage` instead of `isAdmin`.

## [0.9.35] - 2026-05-09

### Added
- **Role** column on Members list (admin-only). Desktop table gets a new column between Category and Active; mobile cards show a role badge alongside the category badge. Color-coded: admin red, superuser purple, user gray. Empty for members without a linked login account. Members list query eager-loads `user.role` to avoid N+1.

## [0.9.34] - 2026-05-09

### Added
- **Login Role** dropdown on Member Edit page (admin-only). Lets admin promote/demote a member's linked login account between admin / superuser / user. Hidden for superusers. Self-demotion blocked (server-side guard + disabled UI). If member has no linked login account, shows hint to create one via password reset on the member page.

## [0.9.33] - 2026-05-09

### Added
- Kalkulator vremena — drugi režim **Iz brzine → vreme**: unesi GPS brzinu (km/h) i dobiješ vreme za odabranu distancu, plus korekciju za vetar.
- Kalkulator vremena — sekcija **Podešavanja koeficijenata vetra po distanci** (collapsible). Tabela 4 distance × 3 faktora (U leđa / U prsa / Bočni). Eksplicitno **Sačuvaj** dugme + indikator nesačuvanih izmena + dugme "Vrati podrazumevano" (0.02 / 0.03 / 0.01 za svaku distancu).
- **Nova tabela `tool_settings`** (key/value), model `App\Models\ToolSetting`, novi `ToolsController` sa `GET /tools` i `PUT /tools/coefs` (admin only). Po-distanca koeficijenti se čuvaju u DB pod ključevima `wind_coef_{200|500|1000|2000}_{tail|head|side}` i važe za sve admine. **Pokrenuti `php artisan migrate` na serveru posle pull-a.**
- Custom distanca koristi koeficijente najbliže predefinisane (200/500/1000/2000), uz vidljiv hint koja je odabrana.
- "Custom" kao poslednja opcija u distance select-u — kad se odabere, ispod se pojavljuje slobodan numerički input za bilo koju distancu.

### Changed
- Distanca je sada select sa standardnim dragon-boat distancama (200 / 500 / 1000 / 2000 m) + Custom, umesto slobodnog unosa.

## [0.9.32] - 2026-05-09

### Added
- New **Tools** page at `/tools` (admin-only) accessible from a Home dashboard card and a top-nav menu item (desktop + mobile sidebar).
- First tool: **Kalkulator vremena** — dragon-boat speed/time calculator. Inputs: distance (m), race time (mm:ss.zzz), wind speed (km/h), wind direction (U leđa / U prsa / Bočni). Live outputs: GPS/average speed, wind-corrected speed, wind-corrected time. Wind correction: tailwind −0.02·v_w, headwind +0.03·v_w, side +0.01·v_w (km/h, floor 0.1 km/h). Ported from the team's Google Sheets calculator.

## [0.9.31] - 2026-05-09

### Added
- New **Yearly attendance grid** at `/attendance/yearly` (admin/superuser only). Members on rows × 12 month columns showing how many sessions each member attended in each month, plus a Total column per member. Header row shows how many sessions were held each month so admin can compare attendance vs. opportunity. Footer row totals attendance across all members per month. Optional filter by session type and active/all members. Year selector mirrors the existing monthly attendance view.
- "Yearly view" link added to the Attendance Tracking page header (admin/superuser only).

## [0.9.30] - 2026-05-09

### Changed
- Moved the Reports button on the Ledger page to the left side, next to the "Ledger" title, so it sits separately from the per-month action group on the right (year/month selectors, Categories, Import, Export).

## [0.9.29] - 2026-05-09

### Fixed
- Annual Ledger Report's bucket totals card was misleading for buckets with carried-forward opening balances but no in-year transactions (e.g. EUR showing all zeros even though the year started with 1,286 RSD-equivalent EUR seeded from the XLSX). The card summed entries only, but opening balances live in `payment_settings`. Cards now show four lines: Opening / Income / Expense / Closing — matching the monthly view's bucket cards. Excel Summary sheet and PDF totals card updated to match.

## [0.9.28] - 2026-05-09

### Added
- Annual Ledger report page at `/ledger/reports/annual` (admin-only). Year selector at top, then four sections:
  - Per-bucket year totals (Income / Expense / Net for Cash / Bank / EUR)
  - Monthly breakdown table (12 rows × 9 columns: income, expense, closing per bucket per month)
  - Per-category totals (Income, Expense, Net for every category that had activity in the year)
  - Per-member contributions (Membership / Registration / Other / Total per member, income only)
- **Download PDF** — server-side render via dompdf, A4 portrait, single-click download.
- **Download Excel** — multi-sheet workbook (Summary / Monthly / Categories / Members) using PhpSpreadsheet.
- "Reports" link added to the Ledger month view next to Categories / Import.

### Changed
- Added composer dependencies: `barryvdh/laravel-dompdf ^2.2` (and its `dompdf/dompdf 2.0.8` engine), both PHP 8.0 compatible. Run `composer install` on the host once after pull.

## [0.9.27] - 2026-05-09

### Fixed
- Reversing payment status from paid → exempt/pending was unintentionally deleting the whole payment row alongside the ledger mirror. Cause: `MembershipPayment::removeLedgerEntry` was force-deleting the linked entry first and clearing `ledger_entry_id` second; the new ledger-side `deleting` hook from v0.9.26 saw the link still set, found the payment, and cascaded the delete back. Now `removeLedgerEntry` clears the link first, so the entry's own delete hook can no longer reach the payment.

## [0.9.26] - 2026-05-09

### Added
- Two-way sync between Membership payments and their linked Ledger entries:
  - **Updating** a payment-linked ledger entry (amount, entry_date, or bucket) writes back to the payment: `paid_amount`, `payment_date`, and `payment_method` are kept in step. Bank bucket maps to whatever the payment already had (`card` or `bank_transfer`); cash bucket → `cash`; EUR bucket leaves the payment_method untouched (no EUR method exists).
  - **Deleting** a payment-linked ledger entry deletes the corresponding payment too (link is broken first to prevent the payment's own delete hook from re-firing on the entry).
  - Description, category, and member are still ledger-only and don't propagate back.

## [0.9.25] - 2026-05-09

### Fixed
- Deleting a Membership Payment was silently re-creating the payment row right after it was deleted. Cause: my Ledger sync hook called `saveQuietly()` to clear `ledger_entry_id`, but on a model with `exists=false` (post-delete) save() flips to INSERT and resurrected the row with the same id. Now the link-clearing save is gated on `$this->exists`, so it runs during normal updates but is skipped during deletion. Linked ledger entry still gets force-deleted as before.

## [0.9.24] - 2026-05-09

### Changed
- Auto-synced payment-derived ledger entries now use a shorter description: "Membership MAY" instead of "Member Name — Membership MAY 2026". Member name is already shown in its own column, year is already implicit in the entry date and selected month.

## [0.9.23] - 2026-05-09

### Added
- Membership payments are now mirrored into the Ledger automatically. When a `MembershipPayment` is saved with status=paid, paid_amount > 0, payment_date, and a payment_method, a `LedgerEntry` is created (or updated, if it already existed) with: type=income, member linked, category="Membership" (auto-created), bucket = cash for `cash` method or bank for `card`/`bank_transfer`, description like "Member Name — Membership APR 2026". Payments and entries have a 1:1 link via `membership_payments.ledger_entry_id`.
- Clearing any of the qualifying fields (status away from paid, amount → 0, date null, method null) deletes the linked ledger entry. Deleting the payment removes the entry too.
- Manual deletion of the ledger entry from the Ledger view nulls out the link on the payment side (FK uses nullOnDelete); the next time the payment is touched, a fresh entry is created.

### Migration
- Adds `ledger_entry_id` (nullable FK to `ledger_entries`, nullOnDelete) on `membership_payments`.

## [0.9.22] - 2026-05-09

### Changed
- Replaced the separate Totals panel with a single footer row inside the entries table itself: "Total" label spanning the descriptive columns, then summed Income and Expense values aligned under their respective columns. Reflects the visible (filtered) rows.

## [0.9.21] - 2026-05-09

### Added
- Totals footer below the Ledger entries table — three bucket cards (Cash / Bank / EUR), each showing Income, Expense, and Net for the currently visible rows. Header reads "Totals (filtered)" when filters are active, otherwise "Totals (this month)". Always reflects exactly what's in the table.

## [0.9.20] - 2026-05-09

### Fixed
- Ledger filter dropdowns closed immediately on every selection because the Inertia navigation was using `preserveState: false`, which tore down React state on each request. Switched filter changes to `preserveState: true` so the open dropdown stays open while the user picks multiple values.

## [0.9.19] - 2026-05-09

### Changed
- Ledger filters revert to a dropdown look but support multi-select via checkboxes inside the dropdown panel. Closed state shows the selected label (or "N selected" when more than one); panel has a "Clear" link when anything is selected. Outside-click closes.

## [0.9.18] - 2026-05-09

### Changed
- Ledger filters (Type / Bucket / Category) are now multi-select. Each value is a clickable pill — click to add to the filter, click again to remove. E.g. select Cash + Bank to see both buckets at once, or Membership + Registration to see both categories. "Clear all filters" link removes everything in one click.

## [0.9.17] - 2026-05-09

### Added
- Three filter dropdowns on the Ledger month view: **Type** (Income / Expenses), **Bucket** (Cash / Bank / EUR), **Category** (any defined category, or Uncategorized). Filters compose, persist across year/month navigation, and a one-click "Clear filters" link removes them all. Summary cards always show the unfiltered month totals so the financial picture stays accurate; only the entries table is filtered.

## [0.9.16] - 2026-05-09

### Fixed
- Ledger import was silently dropping a row when two genuinely identical income/expense rows appeared on the same day (e.g. one member paying two months at once with the same amount, date, bucket, and description). The `source_hash` collided so the second row was skipped as a duplicate. Now the hash includes `tab_gid` and `sort_order` from the source CSV/XLSX, so two rows at different positions are distinct even when their content is byte-identical. Re-imports of the same file remain idempotent because positions are stable.

## [0.9.15] - 2026-05-09

### Fixed
- After wiping the imported Ledger batch, balances were still showing despite zero entries. Cause: opening-balance seeds (e.g. `ledger_opening_balance_cash_2026 = 41550`) live in `payment_settings`, not in the batch, so wipe didn't touch them. Now Wipe also clears all `ledger_opening_balance_*` settings when the last batch is removed, so the next import re-seeds cleanly.

### Added
- **Reset opening balances** action in the ledger Index action bar. Clears all `ledger_opening_balance_*` seeds in one click. Useful if the seed values are stale and a re-import is planned.

## [0.9.14] - 2026-05-09

### Changed
- Wipe button on the Ledger import page now appears for any batch (staging, committed, cancelled) — previously only for committed. Useful for clearing out abandoned import attempts that never got committed. Confirm message reads naturally when the batch created zero entries.

## [0.9.13] - 2026-05-09

### Added
- **Wipe** button on each committed batch in the Ledger import page. Permanently hard-deletes the batch, its staging rows, and every ledger entry it created — so a clean re-import after a parser change actually re-creates the rows instead of being skipped by the source-hash idempotency check. Confirmation prompt shows the entry count.

## [0.9.12] - 2026-05-09

### Added
- Ledger import auto-picks category for income rows linked to a member: description contains "reg" → category **Registration**, otherwise → category **Membership**. Both categories are auto-created on first use. Applies in both auto-suggestion (server-side) and when admin manually changes the member dropdown on the review page (client-side). Skipped for expense rows even if a member is set.

## [0.9.11] - 2026-05-09

### Added
- Optional **member** field on every ledger entry, since income labels in the source sheet (igor, zvonko, Srki, …) are usually members paying their monthly membership.
- Manual entry form: member dropdown alongside the category dropdown.
- Import review: per-group member dropdown with auto-suggest. Match priority: exact full-name, exact first-name match, unique whole-word substring inside the member's name. Suggestion is only made when exactly one active member matches; otherwise admin picks manually.
- Entries table on the month view now shows a Member column.

### Migration
- Adds `member_id` (nullable FK to members) on `ledger_entries`.
- Adds `suggested_member_id`, `mapped_member_id` (nullable FK to members) on `ledger_import_staging`.

## [0.9.10] - 2026-05-09

### Fixed
- Ledger import was reading expense descriptions from the wrong column. In the source sheet the description for both income AND expense rows lives in column 1 (the "prihodi" header column); the "rashodi" header in column 6 only labels the expense AMOUNT columns. Expense rows like `bankarski troskovi` (column 1) with `500` in the bank-expense column were importing with empty descriptions. The parser now reads description from column 1 for both income and expense rows.

## [0.9.9] - 2026-05-09

### Removed
- Google Sheet URL import path. XLSX upload is the only ledger import option now — simpler UI, and the URL flow was unreliable from the host's network anyway. Deleted `GoogleSheetCsvFetcher` and the URL toggle on the import page.

## [0.9.8] - 2026-05-09

### Fixed
- After running `composer install` for the Ledger XLSX deps, the app crashed on every Inertia page with `Class "Inertia\Middleware" not found`. Cause: `inertiajs/inertia-laravel` was previously installed manually on the host but never recorded in composer.json, so composer install removed it as an orphan. Added it explicitly: `inertiajs/inertia-laravel ^1.0` (locked to 1.3.4 — supports PHP 8.0 and is backward-compatible with the 2.x JS client already in use).

## [0.9.7] - 2026-05-09

### Fixed
- `composer install` still failing on the host: prior `composer require` ran with `--ignore-platform-req=php+` against a local PHP 8.5, which let Symfony 6.4/7.x (PHP 8.1+) and other transitive deps slip into the lock file. Added `config.platform.php = "8.0.30"` in composer.json so composer always resolves for the host's PHP version regardless of the developer's local PHP, and re-resolved the lock — Symfony pinned to 6.0.x, all other deps now PHP 8.0-compatible.

## [0.9.6] - 2026-05-09

### Fixed
- `composer install` failed on the host because phpspreadsheet 1.30.x pulled in `maennchen/zipstream-php 3.x` which requires PHP 8.3+ (host runs 8.0). Pinned phpspreadsheet to `1.29.*` and zipstream-php to `^2.1`. Both 2.x lines support PHP 7.4+.

## [0.9.5] - 2026-05-08

### Added
- Ledger import now accepts an XLSX/ODS file upload as the primary path. In Sheets, do **File → Download → Microsoft Excel (.xlsx)** and upload the single file — all 12 tabs are read in one pass with no Sheets API or publishing required. Tab names are used as month labels.
- Toggle on the import page lets admins switch between XLSX upload (recommended) and the Google Sheet URL flow.

### Changed
- Added dependency `phpoffice/phpspreadsheet ^1.29` (PHP 7.4+ compatible). Run `composer install` on the host once after pulling.

## [0.9.4] - 2026-05-08

### Fixed
- Ledger Sheet importer rejected the published-to-web URL (format `/spreadsheets/d/e/<publish_id>/pubhtml`) because the sheet-ID regex was matching the literal letter "e" instead of the publish ID. Now recognizes both the regular `/d/<sheet_id>/edit` shape and the published `/d/e/<publish_id>/pubhtml` shape, and uses the right CSV endpoint for each (`/pub?gid=…` for published, `/export?format=csv` for regular). Added a third HTML pattern for tab discovery on published menus.

## [0.9.3] - 2026-05-08

### Fixed
- Ledger Sheet importer was getting Google's German marketing landing page (HTTP 400) instead of CSV when running from the German-located host with Guzzle's default User-Agent. Added a real browser User-Agent + `Accept: text/csv` headers, removed the auto-throwing `retry()`, and fall back across `/export`, `/gviz/tq`, and `/pub?output=csv` endpoints. Errors now name the actual failure instead of bubbling up the marketing page HTML.

### Changed
- Import page now asks for "Published to web" instead of "Anyone with the link" — the tab-discovery endpoint (`/pubhtml`) only responds for published sheets. Plain link-sharing won't enumerate the 12 monthly tabs.

## [0.9.2] - 2026-05-08

### Fixed
- Ledger migrations failed on the shared MariaDB host because it does not support the `json` column type. Switched `ledger_import_batches.summary_json` and `ledger_import_staging.raw_row_json` to `text`; Eloquent `array` casts already serialize/deserialize JSON transparently.

## [0.9.1] - 2026-05-08

### Added
- Ledger card on the admin dashboard, alongside Members/Attendance/Payments

## [0.9.0] - 2026-05-08

### Added
- New admin-only **Ledger** module — daily cash-book that recreates the club's Google Sheet workflow
  - Tracks income and expenses across 3 separate buckets: cash (keš), bank account (račun), and EUR (evri); buckets never auto-convert
  - Multi-year support; primary view is a month-at-a-time list with year + month selector that mirrors the source sheet
  - Per-month summary card per bucket: opening balance (carried from prior month), income, expenses, closing balance
  - Petty-cash float (kusur) as a single editable setting on the page, stored in `payment_settings`
  - Manual entry CRUD (date, type, bucket, amount, description, category, notes) with soft-delete and restore
  - Editable categories with kind (income/expense/both), normalized-name uniqueness, and entry counts
  - Bulk import from a Google Sheets share URL: app fetches `/pubhtml` to discover all tabs, downloads each as CSV, parses Serbian-locale decimals and dd.mm. dates, and stages everything for review
  - Import review screen groups rows by description+type+bucket; each group can be mapped to an existing category, create a new category, imported uncategorized, or skipped
  - Idempotent re-import via `source_hash` — re-running the import never duplicates rows; manually-edited entries are preserved and reported as skipped
  - Deleted-entries view per month with one-click restore for reconciliation
  - Per-month and per-year CSV export (UTF-8 BOM for Excel)
- New tables: `ledger_categories`, `ledger_entries`, `ledger_import_batches`, `ledger_import_staging`
- New `Ledger` link in the admin nav (desktop + mobile)

## [0.8.19] - 2026-04-14

### Added
- Admin/superuser can reset a member's login password directly from the member detail page. Creates a linked user account if the member did not have one yet.

## [0.8.18] - 2026-04-14

### Added
- Client-side image resizing for member profile photos: oversized images are downscaled to max 1200px and compressed to under 2 MB in the browser before upload, instead of being rejected
- "Image resized from X MB to Y MB" info message shown when resize happens

## [0.8.17] - 2026-04-14

### Removed
- Leftover Calendly-to-Supermove integration from unrelated test project
- `app/Http/Controllers/Api/CalendlyWebhook.php`, `app/Services/CalendlyToSupermoveTransformer.php`
- `/api/calendly-webhook` route and `calendly`/`supermove` config blocks

## [0.8.16] - 2026-04-14

### Changed
- Member create/edit no longer fails the whole save when image upload fails; member data is saved and a warning explains why the image was not stored
- Image upload errors now report the actual cause (exceeds server limit, interrupted, temp dir missing, etc.) instead of the generic "The image failed to upload."
- Member form now shows a 2 MB size hint and blocks oversized images client-side before submit

### Added
- Global flash message display in Layout so success/warning banners appear on every page

## [0.8.15] - 2026-02-19

### Changed
- Member profile now shows all 12 months of payments (January to December) instead of last 6
- Missing months displayed as "Pending" status
- Renamed section from "Recent Payments" to "Payments"

## [0.8.14] - 2026-02-19

### Fixed
- Password reset links now work even if user is already logged in
- Moved forgot/reset password routes out of guest-only middleware

## [0.8.13] - 2025-02-16

### Changed
- Member Rankings now uses consistent blue badges for all ranks

## [0.8.12] - 2025-02-16

### Changed
- Replaced "Top Attendees" (top 5) with full "Member Rankings" showing all members
- Added scrollable list with all members ranked by attendance
- Color-coded attendance rates (green 100%, blue 75%+, yellow 50%+, gray below)
- Improved Session Type Breakdown layout with responsive grid

## [0.8.11] - 2025-02-16

### Changed
- Updated app icon/favicon with new stylized "M" logo

## [0.8.10] - 2025-02-16

### Added
- Favicon support using club logo (32x32 and 16x16 PNG versions)
- Browser tab now displays ClubMotion logo icon

## [0.8.9] - 2025-12-19

### Improved
- Mobile-friendly design improvements across multiple pages
- Payments page: responsive stats grid (2 cols mobile → 5 cols desktop)
- Payments page: new mobile card view with 4x3 month grid for touch-friendly editing
- Payments page: header buttons stack on mobile, hidden admin actions on small screens
- MyPayments page: responsive header layout and mobile card view for payment history
- Members/Show: responsive profile image sizing (smaller on mobile)
- Home page: responsive welcome text sizing

## [0.8.8] - 2025-12-19

### Changed
- Replaced separate Year and Month dropdowns on Attendance page with unified month navigator
- New month selector with left/right arrow buttons for easier navigation
- Automatically handles year rollover when navigating between December/January

## [0.8.7] - 2025-12-19

### Added
- Annual payment feature: members can pay 32,000 RSD for 12 consecutive months
- Annual payments can span across calendar years (e.g., July 2025 - June 2026)
- Purple "A" button in payment grid to initiate annual payment for each member
- Annual payment modal with start month/year selection and coverage preview
- Purple styling for annual payment cells in grid (amount + "A" suffix)
- Annual payment settings page at /payments/annual-settings
- New payment_settings table for configurable annual amount
- Added is_annual_payment and annual_payment_group_id columns to track annual payments

### Technical
- New PaymentSetting model for managing payment configuration
- Database migrations for payment_settings table and annual payment columns
- AnnualPaymentModal component in Payments/Index.jsx
- New AnnualSettings.jsx page for admin configuration

## [0.8.6] - 2025-12-19

### Changed
- Database: payment_status column now allows NULL values
- Migration also updates existing 2026 pending records to NULL

## [0.8.5] - 2025-12-19

### Changed
- Payment initialization now creates records with null status instead of "pending"
- Null status cells appear empty and ready for quick entry
- Clicking unprocessed cell: defaults to "Paid" with expected amount pre-filled
- Clicking existing payment: preserves current status and amount

## [0.8.4] - 2025-12-19

### Improved
- Payment entry workflow: clicking empty cell now defaults status to "Paid" for faster data entry
- Amount field pre-populated with expected value when opening payment modal
- Shows "Expected: X" label in payment modal for reference

### Changed
- Existing payments retain their current status when editing (only empty cells default to Paid)

## [0.8.3] - 2025-12-19

### Added
- Configurable payment rate presets stored in database
- New Rate Presets management page at /payments/presets
- CRUD operations for payment rate presets (add, edit, delete, toggle active)
- Dynamic preset buttons on payment initialization page loaded from database

### Changed
- Payment rate presets are no longer hardcoded in frontend
- Admins can now modify preset values without code changes

## [0.8.2] - 2025-01-24

### Added
- Auto-open attendance modal after creating new session for immediate attendance marking
- Smart modal behavior when deleting sessions: refreshes if other sessions remain, closes if last session deleted

### Improved
- Attendance workflow: create session → immediately mark attendance in one smooth flow
- Payment modal now preserves scroll position using Inertia's preserveScroll option
- Payment date format conversion between backend (d.m.Y) and frontend (Y-m-d) for proper display

## [0.8.1] - 2025-01-23

### Fixed
- Payment date now properly recorded when entering payments
- Payment date field now defaults to today's date for new payment entries
- Payment date automatically populates with today's date when status changes to "Paid"
- Payment date field now always visible and editable for admin and club managers regardless of payment status
- Admin and club managers can now change payment dates to record historical payments or correct dates

## [0.8.0] - 2025-01-06

### Changed
- Combined My Achievements and Club Achievements into single unified page with toggle view
- Added toggle buttons to switch between "My Achievements" and "Club Achievements" views
- Club achievements now highlight with green background and checkmark when user has personally won that achievement
- Simplified navigation with single "Achievements" link in header menu and home page
- Consolidated routes to `/achievements` with legacy redirects from old URLs

### Removed
- Separate Club Achievements page (merged into main Achievements page)

## [0.7.9] - 2025-01-06

### Added
- Club Achievements page showing all unique achievements earned by club members
- Page displays unique event/competition/medal combinations (no duplicates)
- Accessible at /club-achievements for all authenticated users
- "My Achievements" link on Club Achievements page to view personal achievements

## [0.7.8] - 2025-01-06

### Added
- Yearly Attendance Trend chart on Attendance page showing total attendance for all years with data
- Chart displays below Monthly Attendance Trend with green bars
- Only shows years with attendance > 0

## [0.7.7] - 2025-01-06

### Changed
- Attendance year dropdown now includes years from 2020 to current year + 2 (previously only showed current year ± 2)
- Attendance import now redirects to the imported year/month instead of current year

### Fixed
- Fixed issue where imported historical attendance data (e.g., 2022) wasn't visible because year wasn't in dropdown

## [0.7.6] - 2025-01-06

### Added
- Green checkmark (✓) displayed in front of member names in Members table for those who have registered in the app

## [0.7.5] - 2025-01-06

### Fixed
- Payment exemption reason "Other" now displays as "OTH" instead of "SAR" in payments table

## [0.7.4] - 2025-01-06

### Changed
- Payment amounts in Payments page table now display as whole numbers instead of shortened "k" format

## [0.7.3] - 2025-01-05

### Added
- Personal attendance chart now shows ratio format (attended/total sessions) for each month
- Inactive member login prevention with appropriate error message

### Changed
- Dynamic club name (CLUB_NAME) now used on Home page welcome message
- Removed max-width constraint for full-width responsive design

### Fixed
- Personal attendance count now only includes present=true records

## [0.7.2] - 2025-01-05

### Fixed
- Fixed user member relationship in attendance controller to correctly display personal monthly attendance chart

## [0.7.1] - 2025-01-05

### Added
- Personal monthly attendance chart for logged-in users on Attendance page
  - Displays "My Monthly Attendance - {year}" above general attendance chart
  - Green bars with current month highlighted in darker green
  - Shows user's attendance count per month throughout the year
  - Available for all users to track their own attendance

## [0.7.0] - 2025-01-05

### Changed
- Removed "Protected by ClubMotion Security" footer from login page

## [0.6.9] - 2025-01-05

### Added
- Dynamic club name from CLUB_NAME env variable
- Prominent first-time user message on login page with info box

### Changed
- Browser tab title now reads from APP_NAME env (defaults to "Club Management")
- Header logo displays custom club name from CLUB_NAME env
- First-time sign-in instructions now in highlighted blue box with icon

## [0.6.8] - 2025-01-05

### Added
- Category distribution chart on Members page
- List/Stats view toggle with icons on Members page
- Category statistics showing member count per category

### Changed
- Moved category chart from Attendance to Members page (better fit)
- Categories sorted by min_age then max_age (youngest to oldest)
- Category names display correctly on X-axis

### Fixed
- Fixed category name column reference (category_name vs name)
- Category chart now shows all categories with proper labels

## [0.6.7] - 2025-01-05

### Changed
- Improved category chart X-axis labels with larger, clearer text
- Category names now displayed prominently below each bar

## [0.6.6] - 2025-01-05

### Fixed
- Category distribution chart now uses fetched member categories correctly
- Added category data to attendance grid for proper stats calculation
- Chart displays actual category distribution from loaded members

## [0.6.5] - 2025-01-05

### Fixed
- Added missing MembershipCategory import in AttendanceController

## [0.6.4] - 2025-01-05

### Changed
- Category distribution chart now shows ALL categories (not just those with members)
- Categories sorted alphabetically on X-axis
- Y-axis shows member count (0 or more)

## [0.6.3] - 2025-01-05

### Added
- Category distribution bar chart in Attendance Stats view
  - Visual breakdown of active members by category
  - Color-coded bars with member counts
  - Sorted by count (most members first)

## [0.6.2] - 2025-01-05

### Fixed
- Fixed age-based category calculation for members with null category_id
- Categories now auto-assign to members without existing categories
- System properly handles both null categories and age-based category updates

## [0.6.1] - 2025-01-05

### Added
- Age-based category calculation system
  - Member categories now automatically calculated based on age
  - Categories update dynamically as members age without manual edits
  - Support for age ranges (min_age, max_age) in membership_categories table
  - Non-age-based categories (BCP, ACP, Paradragons) remain manual

### Changed
- Categories now recalculate on every member fetch, not just on create/update
- Category matching prioritizes narrowest age ranges first to avoid conflicts
- Category assignment happens automatically for age-based categories

### Technical
- Added is_age_based, min_age, max_age columns to membership_categories table
- Implemented calculateCategory() method in Member model with range size sorting
- Updated MemberController index() and show() methods to recalculate categories on fetch
- Auto-update database category when age-based category changes

## [0.6.0] - 2025-01-05

### Major Features

#### Complete Attendance Tracking System
- **Grid View**: Excel-like spreadsheet interface for marking attendance
  - Spreadsheet-style layout with members in rows and sessions in columns
  - Click checkbox to mark attendance (present/absent)
  - Real-time attendance counting per member and per session
  - Session type editing and deletion directly from grid headers
  - Sticky member name and number columns for easy scrolling
  - Color-coded session columns by type

- **Calendar View**: Monthly calendar visualization
  - Visual calendar grid showing all sessions per day
  - Click on any day to see detailed session information
  - Color-coded session indicators matching session types
  - Attendance count displayed for each day
  - Mobile-optimized with pull-to-refresh

- **Session Management**
  - Create sessions with date, type, and notes
  - Edit session types inline from grid view or calendar modal
  - Delete sessions with confirmation
  - Session types: Training (Blue), Competition (Green), Other (Orange)
  - Color-coding throughout the interface

- **Advanced Filtering**
  - Filter by year (current year ± 2 years)
  - Filter by month (all 12 months)
  - Filter by session type (Training, Competition, Other, or All)
  - Filter by member status (Active or All)
  - Filters persist across view changes

- **CSV Import**
  - Bulk import attendance data from CSV files
  - Auto-detection of members and sessions
  - Import validation and error reporting

- **Role-Based Access**
  - Admin and Superuser: Full edit access
  - Regular Users: View-only access
  - Mobile and desktop responsive design

#### Member Achievements System
- **Achievement Tracking**
  - Record member achievements with title, description, date, and category
  - Categories: Tournament, Competition, Award, Other
  - Display achievements on member profile pages
  - Group achievements by category with color coding
  - Chronological display of achievements

- **Achievement Management**
  - Add achievements to member profiles
  - Edit existing achievements
  - Delete achievements with confirmation
  - Category-based organization and filtering

### Minor Features & Enhancements

- **Session Types**: Simplified from 4 types to 3 (Training, Competition, Other)
- **Database Migration**: Update existing session types automatically
- **Mobile Optimization**: Pull-to-refresh on attendance calendar view
- **UI Improvements**: Enhanced hover effects and visual feedback
- **Performance**: Optimistic UI updates for instant feedback
- **Navigation**: Added Attendance link to main menu (desktop and mobile)

### Technical Improvements

- New database tables: `session_types`, `attendance_sessions`, `attendance_records`, `achievements`
- New models: SessionType, AttendanceSession, AttendanceRecord, Achievement
- New controllers: AttendanceController, AchievementsController
- Session type seeder with color definitions
- Database migrations for attendance and achievements systems
- React components with Inertia.js integration
- Real-time UI updates without page reloads

## [0.5.18] - 2025-01-05

### Added
- Complete attendance tracking system with session types
- Excel-like grid view for marking attendance
- Session types (Training, Match, Event, Tournament) with color coding
- Year and month selection filters for attendance view
- Session type filter to view specific session types
- Quick checkbox toggle for marking attendance
- Automatic counting of attendances per member and per session
- Add/delete session functionality for admin and superuser
- Attendance navigation link in main menu (desktop and mobile)

### Features
- **Attendance Grid**: Spreadsheet-style interface matching existing workflow
- **Session Types**: Color-coded sessions (Training-Blue, Match-Green, Event-Orange, Tournament-Purple)
- **Role-Based Access**: Admin/Superuser can edit, all users can view
- **Filtering**: Filter by year, month, and session type
- **Statistics**: Total attendance per member and per session displayed in grid
- **Responsive Design**: Works on desktop and mobile devices

### Technical
- New database tables: session_types, attendance_sessions, attendance_records
- AttendanceController with grid data, session creation, and attendance marking endpoints
- SessionType, AttendanceSession, AttendanceRecord models with relationships
- SessionTypeSeeder for default session types
- React Attendance/Index component with filtering and editing capabilities

## [0.5.17] - 2025-01-05

### Fixed
- Fixed bug where member image was deleted when updating is_active status

## [0.5.16] - 2025-01-05

### Added
- Added automatic redirect to login page with message when session expires (419 error)

## [0.5.15] - 2025-01-05

### Changed
- Increased session lifetime from 120 minutes (2 hours) to 1440 minutes (24 hours)

## [0.5.14] - 2025-01-05

### Changed
- Changed "All" filter value from empty string to "all" for better clarity

## [0.5.13] - 2025-01-05

### Fixed
- Fixed filter dropdown to correctly display "All" when empty filter is selected

## [0.5.12] - 2025-01-05

### Fixed
- Fixed Members page filter to always send filter parameter (including empty for "All")

## [0.5.11] - 2025-01-05

### Fixed
- Fixed filter not allowing "All" selection - now properly accepts empty filter value

## [0.5.10] - 2025-01-05

### Added
- Added member filter (All/Active) to Payments page with default to 'Active'

### Changed
- Set default filter to 'Active' on Members page
- Filter now persists when changing years in Payments page

### Fixed
- Removed max:50 limit on membership_number validation in member update

## [0.5.9] - 2025-01-05

### Changed
- Increased logo size on login screen (h-20 to h-40)

### Fixed
- Fixed 419 CSRF token error on logout
- Added CSRF token meta tag to app layout
- Excluded logout route from CSRF verification

## [0.5.8] - 2025-01-05

### Changed
- Replaced ClubMotion text title with logo image on login screen

## [0.5.7] - 2025-01-05

### Changed
- Removed "Expected" column from My Payments view for regular users
- Simplified table to show: Month, Amount, Status, Date, Method

## [0.5.6] - 2025-01-05

### Changed
- Moved date formatting to backend using Laravel Carbon (date:Y-m-d cast)
- Removed frontend date parsing logic - cleaner and more maintainable

## [0.5.5] - 2025-01-05

### Fixed
- Fixed ISO date parsing to correctly extract date from timestamp (split by 'T' instead of space)

## [0.5.4] - 2025-01-05

### Fixed
- Payment dates now display only date without time (YYYY-MM-DD format)
- Applied to My Payments, Member History, and Member Details pages

## [0.5.3] - 2025-01-05

### Fixed
- Fixed My Payments dashboard card link for regular users (was /payments, now /my-payments)

## [0.5.2] - 2025-01-05

### Fixed
- Fixed regular user redirect to /my-payments page
- Fixed year dropdown in My Payments to show only user's payment years
- Improved route handling to use plain paths instead of route() helper

## [0.5.1] - 2025-01-05

### Added
- Complete payment management system with Excel-like grid interface
- Payment tracking by year and month for all members
- Multi-year CSV import with auto-detection of year/month from column headers
- Support for exempt members (pocasni, saradnik) with exemption tracking
- Payment initialization wizard for new years
- CSV export template generation
- Role-based payment access (admin/superuser manage all, users view own)
- Payment statistics dashboard (total collected, paid, pending, overdue, exempt)
- Click-to-edit modal for individual payment records
- Member payment history view
- Recent payments section on member detail page

### Changed
- Updated members table to include exemption_status field
- Removed Ziggy route() helper dependency, using plain URL paths
- Enhanced member matching in CSV import (membership_number first, then email)
- Improved migration system with browser-accessible /migrate route for shared hosting

### Fixed
- Resolved route() helper JavaScript errors by using plain paths
- Fixed eager loading issues with payment relationships
- Corrected database column mapping in payment queries
- Added Serbian month name support in CSV import (MAJ→MAY, OKT→OCT)

### Technical
- New MembershipPayment model with relationships and helper methods
- PaymentController with full CRUD and bulk operations
- Multi-year import parser supporting various date formats
- Migration system compatible with shared hosting (no SSH)

## [0.5.0] - 2025-01-04

### Added
- Complete migration from Laravel Blade to React with Inertia.js
- Mobile-friendly responsive UI with hamburger menu
- Role-based access control (Admin, Superuser, User)
- Authentication system with login, password reset, and logout
- First-time user registration with automatic account creation
- Member management CRUD operations
- Dashboard with active members statistics
- User profile view for regular members
- Payment section access for all users

### Features
- **Authentication**
  - Login with email and password
  - Forgot password functionality
  - Auto-create user accounts for members on first login
  - Session-based authentication with Laravel Sanctum

- **Role-Based Access**
  - Admin: Full system access
  - Superuser: Club management access
  - User: Personal profile and payment access only

- **Member Management**
  - View all members (Admin/Superuser)
  - Create new members (Admin/Superuser)
  - Edit member details (Admin/Superuser)
  - Delete members (Admin/Superuser)
  - View own profile (All users)

- **User Interface**
  - Responsive design for mobile and desktop
  - Hamburger menu for mobile navigation
  - Role-specific menu items and dashboard cards
  - Clean profile view without admin controls for regular users

- **Dashboard**
  - Active members count visible to all users
  - Role-specific cards (Members/Payments for admin, My Profile/My Payments for users)

### Technical
- React 18 with Inertia.js for SPA experience
- Tailwind CSS v3 for styling
- Vite for asset building
- Laravel 9.x backend
- Git-based deployment workflow
