# Escale

![Escale logo](assets/escale.svg)

Escale helps families in France plan a year of time off. Compare public holidays with school breaks, find long weekends that fit each parent’s leave balance, and keep trips, budgets and family events on one calendar.

**[Open Escale](https://escale.alaeddinenajjar.com/)** · [Downloads](https://escale.alaeddinenajjar.com/#downloads) · [Native builds 3.3.0](https://github.com/alain-cloud/escale-vacances/releases/tag/v3.3.0)

French planning guides · [School holidays by zone and academy](https://escale.alaeddinenajjar.com/#vacances-scolaires-2026-2027) · [Public holidays and long weekends in 2027](https://escale.alaeddinenajjar.com/#ponts-jours-feries-2027)

**Escale web 3.6.0** runs on one static page. Open the tools below the banner to review time off, explore destinations and manage travel spending. The guides and downloads remain on the same page. Plans stay on the device with no account or automatic sync. Export an encrypted backup before upgrading or switching devices.

**Published mobile apps · 3.3.0 (build 12).** Use the web app or install the PWA for all features through 3.6. The native source projects target 3.6.0 (build 13). The Android debug APK and the arm64 iOS Simulator app include Leave review, Escale Explorer and Escale Wallet. [Download the packages](#installation) or [view the release](https://github.com/alain-cloud/escale-vacances/releases/tag/v3.3.0). Export an encrypted backup before upgrading. On Android, install the APK over the previous version to retain the local workspace. Uninstalling first can erase local plans.

Escale uses French, English or Spanish based on your browser language, with French as the fallback. Your selection is saved on this device. Choose **EN** to follow the English instructions below. Escale saves your plans on the device you use. Export a JSON backup before changing devices or clearing browser data.

[Compare years](#compare-two-years) · [Heatmap](#leave-heatmap) · [Installation](#installation) · [Planning](#plan-your-year) · [Search](#global-search-and-filters) · [Rescheduling](#move-leave-and-trips) · [Calendars](#google-calendar-and-outlook) · [Notifications](#browser-reminders) · [Travel](#travel-planning) · [Sharing](#share-a-plan-with-family) · [Dashboard](#dashboard) · [Annual planner](#annual-planner) · [Leave calculations](#how-leave-is-counted) · [Calendar data](#calendar-data) · [Backups](#backups-and-exports) · [Architecture](#architecture) · [Development](#local-development) · [Mobile builds](#mobile-builds) · [Deployment](#github-pages-deployment) · [Troubleshooting](#troubleshooting)

## Web 3.4 · My space and performance

Use **My space** below the banner to choose compact, comfortable or panoramic spacing. Select widgets for the next departure, first parent's CP and RTT balance, upcoming holiday, annual trip budget, savings, next suggested long weekend, last viewed weather and packing progress. Check **Wide** for extra room. Move a row with the arrows or drag it, select favorite tools and save. These display settings apply in this browser. The weather widget uses the last forecast viewed in the trip map and shows its date.

- Open **Commands** with **Ctrl + K** or **Command + K**. Filter by tool name, then use the arrow keys and Enter. Press **/** outside an input to search calendar entries.
- Swipe horizontally to change the year, month or week. The floating **+** menu offers a shortcut based on the visible section. After deleting an entry, use **Undo** in the confirmation message or the toolbar.
- The annual view retains unchanged months. Background workers rank long weekends and calculate scenario, family and multi-year results. Offscreen panels can defer painting. Sky animation pauses when the banner is offscreen or the device reports limited resources. The browser can select AVIF or WebP for the coast image.
- Browsers with gzip stream support compress larger workspaces before optional encryption when doing so saves space. Existing uncompressed workspaces still load. Export a separate backup before opening a plan in an older client. The service worker retires obsolete app and OCR caches after a successful update.

## Web 3.5 · Smart calendar

Open **Smart calendar** and select a tab.

| Tab | How to use it |
| --- | --- |
| Scenarios | Start with **Current** and create up to four variants. Adjust weekday schedules, the reserve per parent, dates, participants and costs. Recalculate before comparing charged days, calendar days covered by leave, budget, score, uncovered care and remaining balance. Existing shift cycles take precedence over weekday settings. |
| Multi-year | Pick a starting month and a 12, 18, 24 or 36 month window. The blue grid shows leave, school breaks, public holidays and weekends. Select a date to start a leave draft. Check partial school coverage before committing. |
| Balances | Choose a parent and a projection date. Select CP, RTT, REC (time off in lieu) or CET (time savings). Set the year's entitlement, monthly accrual, carry, expiry and hours per day. A blank accrual grants the full amount immediately. |
| Import | Open an ICS export from Google Calendar, Outlook or Apple Calendar, or a CSV with a header. Verify title and date columns, review each row, deselect anything unwanted and apply. The original filename is visible in the event editor. |
| Request | Choose an existing leave period or enter dates. Generate a formal or short draft in English, French or Spanish. Edit it and copy it to your email client. Escale sends no email. |

**Scenario scope.** Variants exist only in the open comparison. Confirming replaces the leave list, weekday schedules and selected year's reserve. Moving a trip also shifts its recorded stops and bookings. Escale does not change external reservations. Leave the comparison without confirming to discard the drafts.

**Balances.** Rules apply to one year and take precedence over member defaults. Enter carry manually. Scheduled CP, trips and RTT already count, including half-days. Additional hourly debits are separate ledger entries with a custom status label. For example, 3.5 hours on a seven-hour day uses half a day. Avoid entering the same period twice. REC and CET are tracked separately from the CP and RTT optimizer. Check expiry warnings and projections against your employer's rules.

**Import limits.** Import reads up to 2 MB and 2,500 entries locally. CSV supports comma, semicolon or tab separators and ISO or day-first dates. ICS uses event dates, treats all-day end dates as exclusive and does not expand recurrence rules or convert time zones. Matching titles and date ranges are marked as duplicates. Imports add events without changing leave balances or subscribing to a calendar.

## Web 3.6 · Family Hub

1. Open **Family Hub → Profiles**. Choose an avatar and color, and record a school, school zone, work hours, constraints and travel preferences. Use **Members and leave** for member settings and **Shifts, custody and helpers** for rotations, custody and care arrangements. Free-text notes describe preferences. Calculations use the configured schedules.
2. Add extracurricular activities or exceptional school closures in **Activities**. Choose a child or the whole family, a date range and an optional time.
3. In **Schedule**, compare 7, 14 or 31 days. Review uncovered dates, common days off, helpers and costs. The planner assigns full days to an available parent with the fewest assignments in the displayed year segment. Complementary half-days can cover a day together. Suggestions do not change custody. Use **Print** for a paper copy or the browser's PDF option.

### Encrypted family exchange

- In **Sharing**, enter the author's name and a passphrase of at least 12 characters. Choose read-only preview or editable exchange, then encrypt. Download the file or scan the QR code for small exchanges. Communicate the passphrase separately.
- A full exchange includes calendar titles, identifiers, dates and repeat flags for events, non-rejected leave and activities. It excludes budgets, document images, booking references and profile notes. A recipient imports shared periods as events, so the transfer cannot charge leave to a parent.
- After sending a file, save a checkpoint. Select **Changes since the last checkpoint** next time to include additions, edits and deletions. The checkpoint belongs to this plan. Keep a separate backup before merging.
- The recipient opens the file or QR link and enters the passphrase locally. The QR carries encrypted data in a URL fragment which the page removes on opening. Compare local and incoming entries. Conflicts and deletions require explicit selection. Review the latest 100 recorded changes in **History by author**. Names are self-reported.
- Read-only mode disables merging in the interface. A recipient who knows the passphrase can still copy what they read. This is manual exchange without a relay server, account or live synchronization. A new device needs an initial online visit to load Escale.


## Web 3.1 · Leave review and Escale AI

- Open **Leave review** for the selected year. The score out of 100 averages the available indicators for days off per day charged, childcare coverage, balance between parents and budget fit. Two calendar days off per charged day reach the efficiency ceiling. Check the breakdown and calendar coverage before acting on a score.
- Review overlaps, outstanding payments and booking references. Escale checks nearby dates up to three days either side for eligible full-day leave. It skips approved leave and trips with bookings or itineraries. Open a suggestion in the editor and review it before saving.
- Compare windows of 3 to 31 days within each parent’s allowance. Prioritize rest per charged day, family time during school breaks or estimated savings. The economy ranking uses childcare and estimated daily costs. The optional preference setting gives more weight to months used in your plan. It is off by default and calculated locally.
- Ask **Escale AI** for a leave window, then refine it with “What about September?” in the same dialog. Clear the conversation to start over. Suggestions never change the calendar automatically.

## Web 3.2 · Escale Explorer

1. Rotate the globe by dragging or using the arrow keys. Inspect visited countries, planned destinations and saved pins. Prioritize a wish list or add a custom destination. Detailed comparisons cover the 20 cities bundled in [the local catalog](data/destinations.json).
2. Choose an origin, date, duration, party size, budget and style. Compare matching cities or try a surprise pick. Change the departure month to compare climate and time differences. Monthly mean temperature (°C) and precipitation (mm/day) use [NASA POWER](https://power.larc.nasa.gov/docs/services/api/temporal/) T2M and PRECTOTCORR for 2001–2025. These averages describe historical conditions.
3. Edit the illustrative daily prices, fares and fuel assumptions in your planning currency. Ground distance uses twice the straight-line distance times a detour factor unless you supply round-trip kilometres. Flight estimates use straight-line return distance. Carbon estimates use editable grams per vehicle-km for a car and per passenger-km for train and air. The car and high-speed train defaults draw on [ADEME Impact CO₂](https://impactco2.fr/outils/transport). The flight factor is illustrative. Check routes, fares and emissions before booking.
4. Create a trip draft and review its dates and budget. Generate a packing list for the destination, season, length of stay and travellers. Check items as you pack. Generating a replacement list requires confirmation when prompted.

## Web 3.3 · Escale Wallet

- Set a savings goal and record deposits to track monthly progress. The spending forecast uses the daily average across earlier completed trips with recorded spending, preferring the same destination. It remains unavailable until there is history.
- Review the daily allowance and pace warnings. Escale divides the unspent budget by remaining days including today. A populated journal takes precedence over the actual total, then recorded payments, to avoid double counting. Annual summaries group trips by departure year and show destinations and categories.
- In the travel journal, scan a receipt or enter an expense manually. Check the merchant, date, amount, category and currency. Verify the exchange rate before saving. Cached rates can be used offline or replaced manually. Receipt recognition can misread dates and symbols.
- Group settlements minimize the number of transfers for up to 12 nonzero balances. Larger groups use a faster greedy calculation. Payments are suggestions only.
- Record holiday voucher values and expiry dates. Track partial uses, undo entries and check remaining balances and expiry warnings within 90 days. This is a local record. Escale does not redeem vouchers.

### Offline use and performance

Open the site online first and allow the service worker to finish installing. The browser caches the tools, globe and city data for offline use. The interface loads each tool on demand. A background worker computes planning hints when appropriate, and low-power mode skips background hints. Check estimated site storage in the performance panel. Browser storage can be cleared, so keep a separate backup. Optional weather, fresh exchange rates and the first OCR download require connectivity.

Run `npm test` for the calculation and offline checks. Run `node scripts/browser.cjs` with Chrome and Playwright installed for desktop and mobile workflows, including a reload offline.

## Release 3.0 · Escale AI and Escale Wrapped

Use the [web planner](https://escale.alaeddinenajjar.com/), the installed PWA or either [mobile build](https://github.com/alain-cloud/escale-vacances/releases/tag/v3.3.0). **Animate sky** is on by default. Escale respects a saved opt-out, low-power mode and reduced-motion preferences. The optional on-device AI model depends on browser or WebView support. The built-in assistant works offline. No sign-in, API key or application server is required.

### Escale AI

Select **Escale AI** below the banner. Use a suggestion or type a question in English, French or Spanish. The selected year is the default. Specify another year to inspect it. You can refine a leave search in the same dialog on web and mobile.

| Example | What Escale does |
| --- | --- |
| 10 days using 4 days in August | Ranks up to three non-overlapping date ranges within the per-parent limit. If needed, offers a shorter duration explicitly. |
| Family holidays in August | Checks child presence and school breaks on weekdays in addition to parent schedules. |
| Leave balance | Shows each parent's remaining CP, RTT and RTT expiry date. |
| Childcare days in July | Counts unresolved dates, including remote work to confirm, and estimates care costs. |
| Save 500 € | Lists possible care savings from available leave. The target may be unreachable. |
| Compare 2026 and 2027 | Compares calendar leave days, distinct destinations and forecast spending. |
| Add a trip to Djerba from July 10 to 24 | Prepares an editable trip. Choose **Review draft**, verify dates, people and balances, then save or cancel. |
| Wrapped 2027 | Opens the selected year's recap. |

The default assistant uses a multilingual command parser and local calendar calculations. It is designed for planning requests rather than open-ended conversation. Date searches consider future windows within the selected year, up to 31 days, and exclude occupied dates and periods away from home. The planner checks accrued credits and can combine CP and RTT when estimating feasibility. The trip editor needs a final review of the leave type. Check school coverage, custom schedules and rates before booking. Future years use bundled or saved calendar data where available.

**Optional on-device model.** Browsers exposing a compatible LanguageModel API may show an enable button. The browser may need to download the model. Once enabled, only unrecognized questions are passed to that local model to classify the request. The model cannot create records or supply calculated totals. Unsupported devices keep the built-in parser. Escale sends no chat messages to an AI service and does not save conversations in the planner. Close the dialog or use **Clear** to discard the conversation.

### Escale Wrapped

Select **Escale Wrapped**, choose a year and step through six animated cards. Reduced motion and low-power preferences apply. The recap includes pending requests and future dates in that year. It describes the calendar, not confirmed travel attendance.

- **Leave** combines overlapping dates and half days without double counting. Rejected requests are excluded.
- **Family time** counts days when all parents are available, children are present and there is no exclusion. It includes ordinary rest days.
- **Destinations** uses distinct destination labels on trips and leave entries.
- **Best long weekend** ranks consecutive runs of at least three calendar days by their length divided by the number of dates charged to at least one parent.
- **Budget** shows the planned amount minus actual spending for entries with both values starting in that year. A negative result indicates overspending. Missing comparisons display a dash.
- **Memories** uses photos already stored in the relevant travel journals. Select a photo to advance.

**Download my PNG card** creates a 1080 × 1350 image on your device. It contains the year, calendar leave days, shared days and destination count. Names, exact dates, photos, destination labels and financial details are omitted. In the mobile apps, use the system share sheet to save or send the image. Nothing is posted automatically.

### Testing 3.0

Run `npm test` for the planner, multilingual parsing, constraints, recap calculations and offline resource checks. With Chrome and Playwright installed, run `node scripts/browser.cjs` to exercise the draft editor, recap navigation and PNG download alongside the existing travel and privacy checks. The [web workflow](.github/workflows/web-checks.yml) also runs these checks after deployment to the main branch.

## Releases 2.7 to 2.9

**Available on the web, Android and iOS Simulator in 2.9.0 (build 9).** Install the new version over the previous one to keep your local workspace. Export an encrypted backup before upgrading. Keep that file when moving to an older client because older editors can drop new fields.

### 2.7 · Simulate leave

Choose **Simulate leave** near the banner. Enter the annual trip cap, daily trip cost, minimum reserve, maximum days per parent and one to three years. Choose **Compare** to explore alternatives without changing the calendar.

| Strategy | What the planner prioritizes |
| --- | --- |
| More rest | The longest total rest time found across several rankings, breaking ties by fewer charged days and lower net cost |
| Economy | Lower net costs and up to 60% of the entered per-parent day limit |
| Family first | School breaks and estimated childcare savings |
| Long trips | Continuous periods of up to 21 days |

Each result shows shared calendar days divided by total leave charged across parents. Two parents taking Friday off for a three-day weekend use two days in total, so the ratio is 1.5. Expand **Calendar** to inspect each interval. Review the CP and RTT split, remaining RTT and expiry. The planner uses early-expiring RTT first when available, checks accrual and reserves for each parent, and excludes existing commitments, excluded periods and dates when a child is away. An alternate date indicates possible childcare savings for the same duration. Check individual balances before moving a trip.

The annual cap includes existing and proposed trip amounts. The combined estimate adds remaining childcare costs. Estimates use the rates you enter. Each year uses its own available calendar data and leave balances. Check warnings about missing school dates, work-country exceptions and future holiday changes. The search uses ranked candidates and can miss the mathematical optimum. **Apply plan** adds only that card's requests for the indicated year. Use **Undo** to reverse the addition. The existing annual planner remains available for mandatory summer and care constraints.

### 2.8 · Appearance and calendars

- Open **Customize** for seven palettes, compact, comfort or immersive layout, navigation visibility, sky effects (on by default), low-power mode and a private banner photo. The banner varies with the local hour, season and destination. The time-of-day effect is illustrative. Add a trip savings balance and target to see progress. The next family event appears under the headline.
- Expand **Dashboard** to load charts. Drag cards or use the dotted handle to reorder them. The double arrow toggles a wider card on larger screens. Select a monthly bar to see its figures. Use the calendar zoom buttons for 80–140%, focus mode for a larger calendar, or Gantt for a horizontal timeline.
- **Calendars and copies** compares parents by date. Select one or several leave periods and paste them relative to a new date. Alternatively, select all and duplicate into a target year. Escale aligns each start to a nearby matching weekday, including leap years. Stops move with the trip. Payments, due dates and bookings are omitted and packing checks reset. Inspect conflicts, local holidays and balances before saving.
- **Customize → Print** requests A4 or A3 landscape. Check the paper size in the system print dialog. Some browsers override page settings.

### 2.9 · Travel and documents

Open **Travel and documents** and choose a tab.

**Destinations** compares your estimates. Enter base transport excluding fuel, tolls and parking, then fill in the remaining categories. Coordinates give a one-way straight-line estimate. Replace that with actual driving distance when available. Fuel is kilometers × liters per 100 km × unit price / 100. Mark favorites and visited countries or start a trip with the estimated budget. The offline overview map uses simplified boundaries. Very small countries may appear only in the list. There are no live fares or automatic bookings.

**Travel journal** connects photos, day-by-day tasks, luggage and a ledger to a saved period. Choose the destination type and season or use automatic suggestions based on saved destinations, keywords and month. Adjust the season for local conditions. Photos are resized to at most 1,280 pixels and compressed in the browser. The printable journal includes photos and tasks.

- Enter payments by payer. The journal divides expenses equally among distinct participant and additional payer names. Use a single representative name per family for equal family shares. Use the existing weighted budget calculator for unequal shares. Deposits from that calculator are separate. Check transfers and the monthly savings estimate before choosing **Replace actual total with journal total**.
- Import up to 2,000 CSV rows and 500 KB. Accepts comma or semicolon separators, an optional header, quoted fields and decimal commas with a semicolon separator. Import appends records. Repeated imports duplicate entries.

~~~csv
payer;label;amount
Alex;Train;125.90
Sam;Parking;18.50
~~~

- **Read a receipt locally** runs Tesseract on the device. On the web, first use needs connectivity to load about 7 MB of static resources from the site. Subsequent use can work offline while the cache is retained. The model uses English text. Escale 3.3 also suggests a merchant, date and currency when recognizable. Review each field before saving. The receipt image is not uploaded or added to the journal.

**Documents** accepts a PDF, PNG or JPEG up to 3 MB each. Use a separate password of at least 12 characters. File contents are encrypted before storage. Names and expiry dates are visible in the planner, so use a neutral label. In-app warnings begin 90 days before expiry. Browser reminders require an open app and the appropriate permissions. Losing the document password makes the file inaccessible. On mobile, unlocking a document opens the system share sheet. A decrypted copy is written to the private app cache for sharing. Protect any copies you save or share.

### Storage, offline use and checks

The site remains static. Household data stays in IndexedDB. Photos, journal entries and labels are included in plain planner exports. Enable the workspace lock to encrypt them at rest. The five local snapshots use differences between successive plans. The stored workspace includes a SHA-256 checksum for accidental corruption. A failed validation stops startup without replacing the stored record. Encrypted downloads contain complete independent plans and require the backup password. Keep them outside the browser. Large photo collections can exhaust local storage. Keep JSON imports below 100 MiB.

The [planner](js/modules/routes.js) runs in a worker with a local fallback. Charts load when opened. Search displays up to 60 hits per page and large ledgers render a scrolling window of rows. Low-power mode suppresses animations. The [web workflow](.github/workflows/web-checks.yml) runs unit tests, checks published links, captures desktop and mobile layouts, exercises encrypted files and OCR, and uploads a Lighthouse report. Run the [Android emulator check](.github/workflows/android-smoke.yml) and [iPhone simulator check](.github/workflows/ios-simulator.yml) manually before packaging mobile releases.

For local verification use Node 22 or later, Chrome and the following commands. The browser test requires Playwright on the Node module path. Live link checks require network access.

~~~sh
npm test
CHECK_RELEASE_LINKS=1 node scripts/test-29.mjs
node scripts/browser.cjs
~~~

Third-party resources are served from the repository. The [OCR directory](assets/ocr/) includes Tesseract.js 6.0.1, Tesseract.js Core 6.0.0, their license notices and the English 4.0.0_best_int model from @tesseract.js-data/eng 1.0.0. The [map](data/world.json) was generated from world-atlas 2 at 1:110m using topojson-client and ISO country codes. See the [map license](data/world-atlas.LICENSE) and [country-code license](data/country-codes.LICENSE).

## Web releases 2.4 to 2.6

These features run on GitHub Pages with no application server. Android and iOS Simulator 3.3.0 include the features through 2.6 below. Device credential support depends on the WebView and operating system. Keep your passphrase available. Keep the original encrypted backup if transferring a plan to an older client.

### 2.6 · Family schedules and care

1. Open **Privacy and households → Manage households**. Name a new household to start a separate plan, or select an existing one and switch. Each has its own people, calendar, history and copies. Switching reloads the app. A single device lock covers all households.
2. Open **Care simulator → Schedules and care**. Choose each person's cycle start. A parent working two days, two nights and three days off can enter `DDNN---`. A child staying three days and leaving for two can use `11100`. Patterns repeat in both directions for up to 56 positions. Blank patterns use the existing schedule.
3. A work country overrides the household holiday calendar. Enter that parent's holidays manually as comma-separated ISO dates. A child can use the household zone, separate A/B/C data for bundled years, or custom school breaks such as `2027-02-13/2027-02-28`. Check missing school dates before relying on estimates.
4. Add relatives or camps with inclusive dates, weekdays and a daily fee per child. Review the monthly or annual table and filter unresolved dates. The cheapest available provider is selected automatically. An uncovered day uses the fallback rate. Confirm arrangements with the provider yourself.
5. Check the six indicators. Shared days and the longest run count days together outside exclusions. Fairness compares days used, while balance compares fractions used. Coverage counts days covered by parents or a provider. Budget fit compares the annual limit with estimated care and trip costs, capped at 100%. A dash means information is missing or the comparison does not apply.

Night shifts count as unavailable for that date. Complementary half-days can cover a day. Remote work alone needs confirmation. Select a suggested saving to review a prefilled leave request before saving. Suggestions are independent estimates and do not reserve leave or book care.

### 2.5 · Privacy and recovery

- On first launch the site migrates the previous plan and copies to IndexedDB, then removes their old local storage entries after a successful write. Browser preferences and public calendar caches stay separate. Use one editing tab at a time. If a stale tab cannot save, export its changes before reloading.
- In **Privacy and households**, review local size, copy count and last snapshot. Copies aged seven days or more trigger a reminder. A local copy can disappear with browser data. Store an encrypted download separately.
- Under **Auto-lock**, choose a long passphrase (minimum eight characters) and 1–120 idle minutes. The app encrypts the workspace with AES-GCM using PBKDF2-SHA-256 and a random salt. Until enabled, local storage is unencrypted. Changing or removing protection requires the current code. There is no recovery service.
- Compatible HTTPS browsers can enroll a platform credential with WebAuthn PRF. The device may request biometrics or its own PIN. Keep your passphrase. Re-enroll after changing it. Lock before handing over the device. Guest view shows dates and titles from the protected plan. The discreet view hides amounts and titles. These are display modes within a local browser session.
- **Download all households** creates an encrypted JSON file with a separate password of at least 12 characters. It includes plans, snapshots, trash and history, excluding device settings and unlock credentials. **Restore all households** replaces the entire workspace after validation and confirmation, keeping the receiving device's lock settings. Ordinary single-plan exports remain readable without a password.
- Review up to 200 recent changes per household. Restore deleted calendar entries from **Trash** within 30 days. Expired entries are cleared on load or change. Family members require a previous snapshot. Check existing entries before restoring.

### 2.4 · Calendar and performance

Use **Week** for daily schedules or **Gantt** for periods across the year. Navigate with the mini calendar, resize the desktop divider with the pointer or arrow keys, and use the floating plus for quick entry. Press Ctrl+K or Cmd+K to search. The seasonal illustration adapts to your next trip, with dates, countdown and remaining budget when available. Opening the map requests weather for the destination and adds the first forecast high to the banner.

The interface supports system theme and reduced motion. The care simulator loads on demand. Annual scenarios run in a module worker with a main-thread fallback. The service worker caches versioned assets for offline use. **Performance** reports elapsed startup time including unlock, recent render time, worker support and estimated workspace size. Run `npm test` for regression checks including offline resources, schedule rules, costs, trash and encrypted backup round trips.

## Mobile startup fix in 2.3.1

If Android only shows the banner and empty panels, install the new APK over the previous official test build. Keep the existing app and its storage in place. The package ID and signing certificate are unchanged from 2.0.0. If installation fails, avoid uninstalling or clearing storage until you have a backup.

The native app now opens the planner independently of the export plugins. A startup recovery panel offers a retry and a link to the web version. Browser and app storage are separate. A browser session does not automatically recover a native plan.

Use **Export** for JSON, CSV, ICS or Excel files through the system share interface. Trip journals are shared as standalone HTML in the native apps. The website supports print to PDF. Review personal information before sharing.

### Verification

The 2.0.0 banner-only issue was reproduced on an Android 36 emulator. Installing build 7 over the old APK restored the calendar. A new offline entry survived a cold restart and appeared in the exported workbook. The iOS workflow checks the arm64 simulator platform, version, application ID and bundled assets. To check a new build, launch it with networking disabled, open Calendar, save a test entry, restart and verify the exported data.

## Releases 2.1 to 2.3

The static website runs the new tools in your browser. Android and iOS Simulator 3.3.0 include the features through 2.3 described in this section. Keep a JSON backup before moving data between versions. Older editors can discard fields introduced by a newer version.

### 2.1 · Personal workspace

- On the first visit, choose **Set up Escale** to select a year, school zone, theme and currency. Finish the family profiles in Settings. Reopen the wizard from **Help and updates**, which also has guided shortcuts and a release history.
- Expand or collapse the left navigation on desktop. Use **Full screen** inside Calendar to focus on the grid, then select **Exit full screen** or press Escape. The page stays in the same browser tab.
- In **Dashboard**, drag the five indicators to change their order, or tap the dotted handle to move a card. **Customize widgets** shows or hides individual indicators. Widget layout and sidebar state belong to this browser.
- In Settings, choose Compact, Comfort, Standard or Large text. Pick an accent and customize school break, holiday, leave and event backgrounds. The banner changes its label and tint by northern hemisphere season. The countdown uses Paris dates and the next active leave or trip, including one in a later year. Motion effects respect reduced-motion preferences.

### 2.2 · Leave planning

**Settings → Family** lets each parent enter a monthly accrual amount. A blank field credits the entire allowance in January. Otherwise Escale credits each month at its start, up to the annual allowance. Carryover is additional. Enter it for the displayed year or select **Use previous balance** to copy the positive balance calculated from the prior year's calendar and saved plans. Review it before saving. Changing a past year later does not rewrite an approved carryover. The RTT deadline is inclusive and defaults to December 31. These are configurable planning assumptions. Check them against your workplace rules.

Choose **Morning**, **Afternoon** or **Full day** in the leave editor. This applies to every eligible day of the range. Duplicate slots count once. Complementary half days cover a school day even when different parents take them. Balance warnings flag leave taken too early or RTT used too late. CSV distinguishes AM and PM. Calendar links and ICS keep all-day dates with an AM or PM title suffix.

**Schedule conflicts** lists overlapping commitments for the same participant, blackouts and custody conflicts. Edit an affected entry to preview the next conflict-free date range within the year. Review the shifted itinerary and booking dates before saving. Payment deadlines stay fixed.

In **Dashboard → Annual planner**, expand **Customize all three strategies**. Set a maximum number of new days per parent, annual budget and daily cost independently for each strategy. Blank overrides inherit the shared values. **Preview without saving** calculates alternatives in memory. **Save and compare** stores targets. Only **Apply plan** adds leave. The heuristic tests full-day windows against workdays, available credit, expiry, custody, existing entries and the reserve. It may miss feasible alternatives.

The annual score uses 60% leave efficiency and 40% school break coverage when school dates are available. Efficiency reaches full marks at three calendar days per charged date. Without school dates the score uses efficiency alone. Without charged leave it shows a dash. Partial school calendars yield provisional scores.

### 2.3 · Budget and expenses

1. Edit a trip or leave entry. Enter planned transport, lodging, activities, meals and other expenses. An optional actual total replaces the estimate in the forecast.
2. Open **Budget, savings and payments**. Set a spending limit, available savings and a monthly savings goal. The editor shows the remaining cost, savings gap and whole months needed. A warning appears if the forecast or payments exceed the trip limit.
3. Add participants or one row per family. Enter deposits and subsequent payments separately. The app divides money already paid by the number of shares, allocates residual cents and proposes reimbursements. For example, two equal participants who paid 200 and 100 each owe 150, so the second reimburses 50 to the first. Escale never transfers money.
4. Open **Budget and expenses** below the banner. Compare the annual forecast against your cap, view planned spending by category and compare saved destinations by cost. Enter up to three additional quotes for an unsaved comparison. Estimate fuel cost as total kilometres × litres per 100 km × price per litre ÷ 100.
5. The converter fetches [Frankfurter reference rates](https://frankfurter.dev/) when you change the currency pair or request a refresh. Only the currency codes are in the request. Entered amounts and the planner stay local. Check the displayed rate date. Offline, the converter can reuse a previously fetched pair. Conversion is a calculator and never rewrites the ledger.
6. Select **Excel expenses (.xlsx)** here or in Export. The workbook includes non-rejected leave and trip entries starting in the selected year and their payment breakdown. Save it privately because it can contain names, costs and destinations.

## New in Escale 2.0.0

### 1.8 · Destination map, weather and travel journal

In **Travel**, save a trip with a city as its destination. Select **Map and weather** to choose among matching locations. The [Open-Meteo location search](https://open-meteo.com/en/docs/geocoding-api) receives the destination. [Open-Meteo forecasts](https://open-meteo.com/en/docs) and the [OpenStreetMap](https://www.openstreetmap.org/copyright) map use the selected coordinates. These services require a connection. Daily lows, highs and precipitation probabilities cover the next seven days in local time, regardless of the trip dates.

On the website, choose **Travel journal PDF** on a trip card, then **Save as PDF** in the print dialog. Review the participants, itinerary, booking references, packing list and notes before sharing. Printing also works offline.

### 1.9 · Family schedules, backups and sharing

In **Settings → Family**, select each parent’s working weekdays and enter the first day of a week at home for each child with alternating custody. The cycle repeats seven days at home and seven away, including across year boundaries. Leave the date blank for full-time care. The calendar marks both patterns. Trip and leave forms warn about dates outside a participating child’s home weeks. A school break day needs coverage when a schoolchild is at home and every parent works without leave.

Open **Export → Backups and sharing**. Create a snapshot immediately or enable backups before changes, at most once per 24 hours. Five snapshots fit in the rotating history, subject to browser storage limits. Restore a snapshot to replace the current planner. Undo is available in the same session. Clearing site data deletes these copies too. **Share full planner** uses the device share sheet when supported and otherwise downloads JSON. The recipient imports a separate copy. The file includes private details, including custody dates and booking references. It excludes the backup history.

### 2.0 · International settings and customization

Switch languages with **FR**, **EN** or **ES**. In Settings, enter a country or region outside France to start a separate manual calendar. Use **Manage dates** to enter public holidays and school breaks for each year. Clear the place name to return to the French calendar and choose Internet mode for automatic French updates. Reminders still use Paris dates.

Choose a banner title, accent, display size, visible sections, theme, first weekday and date format. Calendar layer visibility is remembered locally. Choose EUR, USD, CAD, GBP, CHF, MAD, TND, JPY or AUD for the whole plan. Changing currency relabels existing amounts without exchange-rate conversion.

## Installation

| Platform | How to get started |
| --- | --- |
| Desktop or mobile browser | Open [Escale](https://escale.alaeddinenajjar.com/) and let the first online load finish so the browser can cache the app for offline use. |
| Android 7 or later | Download the [Android test APK](https://github.com/alain-cloud/escale-vacances/releases/download/v3.3.0/Escale-Android.apk), open it and follow the Android installation prompts. This build uses a debug signature. If you grant temporary installation permission to your browser or file manager, revoke it afterward. |
| iPhone or iPad | Open [Escale in Safari](https://escale.alaeddinenajjar.com/), tap **Share → Add to Home Screen**, enable **Open as Web App** if offered, then tap **Add**. Launch the home-screen app once while online. |
| iOS Simulator on an Apple Silicon Mac | Download the [arm64 simulator ZIP](https://github.com/alain-cloud/escale-vacances/releases/download/v3.3.0/Escale-iOS-Simulator-arm64.zip), unzip it, start an iPhone simulator in Xcode 26 or later and drag `App.app` onto the simulator. |

**Physical iPhones and iPads** can use the home-screen web app. The ZIP runs only in the simulator. A native device release requires Apple signing and a distribution channel such as TestFlight or the App Store.

## Plan your year

1. Open **Settings**. Select the calendar year, public holiday region and school zone. For an overseas department or region (DROM), select the territory too. The public holiday region determines working days. The school zone determines school breaks.
2. Add parents and children, assign colors, and set each parent’s annual leave and RTT allowances. Indicate which children attend school so Escale can flag potential missed classes.
3. Switch between **Year** and **Month**. Toggle calendar layers to compare holidays, leave, events, weekends and unavailable dates. Choose a theme, week start and date format in Settings.
4. Click a date for details, drag across a range or choose **Plan time off**. Select the participants and entry type. Enter transport, accommodation and activity costs to see the total and cost per person.
5. In **Family agenda**, add events or mark unavailable periods as **Blackouts**. Events can repeat weekly or yearly. Reminders appear in the planner and are included in calendar exports.
6. Review **Best long weekends**. Open a suggestion, check the participants and dates, then save it. Review leave balances and any warnings before booking.

Escale flags overlapping blackouts, events during trips and potential school absences. For children who attend school, weekdays outside known breaks can trigger a warning unless the entry is remote work. Dates awaiting publication appear separately.

### Keyboard controls

| With focus on a calendar date | Action |
| --- | --- |
| Left / Right | Move one day |
| Up / Down | Move one week |
| Home / End | Move to the first or last day of the week |
| Shift + arrow | Extend the selected range |
| Shift + Enter | Open the selected range for planning |

Use **Ctrl + Z** (macOS **Command + Z**) to undo and add **Shift** to redo. These shortcuts apply outside form fields and dialogs. Escale keeps up to 40 changes in the current session.

## Mobile navigation

On screens up to 900 pixels wide, use the fixed bottom bar to reach **Calendar**, **Overview**, **Search**, **Travel** or **Agenda**. Overview opens the dashboard. Long weekends and downloads remain in the header alongside language, export and settings. The bottom bar respects the device’s safe area.

## Global search and filters

Open **Search** using the magnifying glass or the bottom bar. Press **/** outside a text field. On web 3.6, **Ctrl + K** or **Command + K** opens the command palette. Search runs locally and works offline after the first successful load.

- Combine words from titles, family member names, notes, dates, destinations, itinerary stops, booking references and packing items. Matching ignores case and accents. For example, entering `evian hotel` can find a trip to Évian with a Hôtel booking.
- Select the active year or **All saved years**. Public and school holidays come from the loaded calendar. Religious observances appear when their layer is enabled. The year view lists recurring occurrences. All saved years lists each series once unless you specify a bounded range of up to 366 days.
- Open **Advanced filters** to combine date range, participant, leave type, approval status and minimum or maximum cost. Dates match any overlap. Cost uses actual spending when entered, otherwise the planned amount. Sort by date or highest cost. **Reset** clears all filters and restores the active year.
- Select a result to edit its original record or inspect an official date. Editing a recurring event updates the series. Search filters only affect the results list. They leave the calendar and balances unchanged.

## Move leave and trips

On desktop, drag a highlighted leave day to its new date. On a touchscreen, enable **Move leave** above the calendar first. Dragging from the middle of a trip moves that specific day to the drop target and keeps the original duration. If several plans share the same date, choose the one to move.

Review the new dates and conflict warnings, then **Save** or **Cancel**. Itinerary stops and booking dates move by the same number of days. Payment deadlines stay fixed. Escale only updates your planner. Confirm any real booking changes with the provider and update calendar copies separately.

Use **Undo** to reverse the saved move. To create a new range on desktop starting on an occupied date, hold **Shift** while dragging with move mode off. To change dates without dragging, edit the entry in **Family agenda** and review the dates of each travel item. These controls are available on the static website, in the home-screen web app and in both native builds.

## Google Calendar and Outlook

Open [Family agenda](https://escale.alaeddinenajjar.com/#agenda) in the web app. Choose **Add to calendar** beside a trip, leave entry, event or blackout. Rejected requests stay out of calendar exports.

1. Choose **Google Calendar**, **Outlook.com** for personal accounts or **Microsoft 365** for work and school accounts.
2. Sign in with the provider if prompted. The draft contains the title and all-day dates for the selected occurrence. Review the destination calendar, dates and alerts before saving.
3. Edit or delete the saved copy in the destination calendar. Changes do not sync in either direction. Saving again can create a duplicate.

Opening a provider link puts the title and dates in the URL, which may remain in browser history. The link excludes notes, participants, costs, itinerary details and booking references. Avoid putting private information in titles. Escale stores no provider passwords or tokens.

### Calendar files

Use **Download event (.ics)** in the same dialog to transfer a complete recurring series or a reminder. This file excludes notes. Use **Export → ICS** for the selected year's calendar, including notes, holidays and blackouts. A recurring series can continue beyond that year. Review the file before sharing.

Import the file through the calendar provider's import controls. If a browser or organization blocks event links, ICS also works as a fallback. Check the imported notification settings because providers can handle alarms differently.

## Browser reminders

In **Family agenda → Reminder settings**, choose how many days in advance to show leave, trips and payment deadlines. The default is three days. **Off** disables these categories. Family events use their individual reminder field, where zero disables the reminder.

- Reminders appear from the lead date through the due date across all planning years, using Paris time. The app checks at startup, after edits, every minute and when the page becomes visible.
- Enable browser notifications and allow the permission request to receive a count without trip names or payment details. Select the notification to return to the agenda. Each due item is counted at most once per Paris day in the same browser storage.
- The planner stays fully static. There is no scheduled push service. Browser alerts require an open, running page, HTTPS or localhost, and browser support. Sleeping devices and suspended tabs can delay delivery. In-app reminders still work without permission.
- For alerts when the planner is closed, add the event to your calendar and confirm a reminder there. To stop browser alerts, clear the checkbox. To restore blocked permissions, change the browser's site settings.

The Android and iOS simulator builds include calendar links, single-event ICS sharing and in-app reminders. Browser alerts require a supported web browser. For notifications after closing the app, import the event into your calendar and confirm its alert settings.

## Share a plan with family

Use **Export → JSON** and send the file privately. It can contain names, notes, costs and reservation references. On the other device, back up the existing plan first, then import the file through **Export**. This replaces the destination plan. Edits made on different devices do not merge. To share only calendar entries, use ICS instead.

## Travel planning

Select **Travel → New trip**. Set the title, dates and participants. Trip entries count against annual leave. To attach travel details to another type of entry, open **Travel** in its editor.

- **Destination** displays a link to OpenStreetMap. Selecting the link sends the destination to that service.
- **Itinerary** accepts multiple dated stops with an optional local time. Stops are sorted by date and time when saved.
- **Bookings** records a date, optional local time, description and reservation reference. Keep dates inside the trip range. Use the existing budget and payment deadline for trip-level costs.
- **Packing checklist** lets you add items and check them off directly on the travel card. Completion counts update with each change. Undo and redo apply to checklist edits.

The travel board shows active trips in the selected year. Rejected entries remain in Family agenda. Travel data is included in JSON backups. ICS and CSV retain their existing calendar and leave formats.

## Compare two years

Open [Compare two years](https://escale.alaeddinenajjar.com/#compare) just below the dashboard on the website. Select two different calendar years from 1900 to 2199 and press **Compare**. The first column defaults to the preceding year and the second to the active year, except at the lower boundary. Comparing dates does not change the active year, leave records or allowances.

The table reports **B − A**. Positive values mean the second year has more of the indicated quantity. Coverage changes use percentage points. A dash indicates missing data, an unset budget or an undefined ratio.

| Measure | Calculation |
| --- | --- |
| Working days and weekday public holidays | Monday through Friday, with each public holiday date counted once in its own year |
| Leave days across parents | Sum of distinct charged working days per parent. Two parents on leave on the same day contribute two days. The final rows separate annual leave and RTT for each parent. |
| Shared days off and longest shared break | Count and longest consecutive run of weekends, public holidays and dates when all parents are on leave. Blackouts interrupt the run. |
| Dates giving 3+ days off | Number of individual leave dates that would yield at least three consecutive days off. These alternatives can overlap. |
| School break coverage | Share of school break working days covered by at least one parent. Missing or pending calendars suppress the annual totals and percentage. |
| Leave efficiency | Parent break calendar dates divided by distinct charged household dates, using the dashboard calculation |
| Trips and costs | Trips beginning in the year, planned and recorded actual amounts, forecast and remaining annual budget. Costs are assigned to the start month. |

Select the monthly chart metric to compare the two series for leave usage, forecast spending, shared days off or dates giving at least three days off. Both years use the current family, region and school zone. Requested and approved leave count. Rejected requests do not. Past years reflect the records saved on this device and current settings, including any later changes to allowances.

Each year displays its calendar sources. Internet mode uses the same official sources, local cache and offline fallbacks as the planner. Manual and file modes use the saved calendar for the matching year and area when available, then bundled or computed dates. A missing school calendar does not stop public holiday calculations. Check manually entered calendars for completeness.

## Leave heatmap

Use the year buttons above the twelve months to switch between the two reports. Select a date or move with the arrow keys to see the continuous break, participants who still need leave and school break status. The shortcut buttons jump to up to four of the longest options, with earlier dates first for ties.

The heatmap asks how much shared time off one additional leave date would create. Each parent who still works that day needs one available annual leave or RTT day. The calculation joins adjacent shared days off, stops at blackouts and stays inside the selected year. For example, with Thursday 6 May 2027 off for Ascension, taking Friday 7 May connects the holiday and weekend into a four-day break.

- Blue shades represent 1–2, 3, 4 or 5+ consecutive days, from light to dark.
- Grey marks dates already free. Pink marks blackouts. Stripes indicate insufficient allowance or no parent.
- Each date is evaluated independently, including past dates for comparison. The map does not book leave or apply the annual planner’s optional budget and reserve targets.

The comparison runs in the browser and works with cached or bundled data offline. Both v3.3.0 apps include year comparison and the heatmap.

## Dashboard

Open **Dashboard** above the calendar. The dashboard follows the year selected in the header. Choose a month in the chart for amounts in the selected currency.

| Indicator | How to read it |
| --- | --- |
| Next break | Days until the next annual leave, RTT or trip in this year. A break already underway appears as in progress. |
| Leave balances | Annual leave and RTT left for each parent after existing requests and approved leave. |
| Monthly spending | Blue bars show planned costs and orange bars show actual totals. Compare this year with the previous year using entries saved on this device. |
| Forecast | Each entry uses the actual total if supplied, including zero. Otherwise it uses the sum of transport, lodging, activities, meals and other expenses. Costs belong to the start month, even across New Year. Event budgets are separate. |
| Bookings and payments | Select an upcoming entry or payment deadline to edit it. These dates are entered manually and stay in the app. |
| School break coverage | Share of known school break working days with at least one parent on leave. Expand the uncovered count for exact date ranges. Weekends, public holidays and remote work do not count as leave. |
| Leave efficiency | Distinct calendar dates in parent breaks divided by distinct charged dates across the household. Overlapping parents count once. A dash means no dates were charged. |

### Track a request

Open **Plan time off** or edit an item in **Family agenda**. Choose **Requested**, **Approved** or **Rejected**. New entries start as requested. Older records without a status count as approved. Requested and approved entries reserve leave and count toward coverage. Rejected entries remain editable in the agenda and are excluded from the calendar, balances, spending, ICS and CSV. Status changes are local and do not send a request to an employer.

Enter a planned budget first. When the total is known, fill in **Actual total (€)**. Leave that field empty to keep using the estimate. Set **Payment due** to surface a deadline on the dashboard.

## Annual planner

1. Set each parent’s allowances and record blackouts. Review the school calendar for the selected year.
2. Open **Dashboard → Annual planner**. Enter an optional annual spending limit, the household cost per calendar day away and the combined number of annual leave and RTT days to keep per parent. A blank limit allows unlimited spending. A zero limit permits only zero-cost plans.
3. Choose whether to prioritize school breaks, require two consecutive weeks in July–August or require a parent on leave every remaining school break working day.
4. Choose **Save and compare** to store the targets for this year. Select **Review dates** to inspect the assignments for each parent before choosing **Apply plan**. Applying adds requested entries in one change. Undo removes the batch.

| Strategy | Optional spending and leave target |
| --- | --- |
| Maximum time off | Up to 100% of remaining capacity. Compares several rankings and keeps the longest combined break duration found. |
| Balanced | Up to 80%, weighting both break duration and days off per leave day. |
| Save leave | Up to 55%, selecting optional breaks with at least 2.5 days off per leave day. |

The [annual planner](js/modules/annual.js) uses a heuristic. It compares eligible windows starting today or later within the selected year, skipping blackouts and existing active plans. It can return similar results under tight constraints and does not guarantee a global optimum. The separate **Best long weekends** panel still suggests individual breaks.

A required summer break takes priority. The planner reserves capacity for childcare and assigns any remaining uncovered weekdays to the parent with the most available days. Home childcare costs €0 in this model. Required assignments can exceed a strategy’s optional target while respecting the annual cap and reserve. Full coverage is unavailable if the calendar is missing or marked pending. Check requested leave with each parent before relying on coverage.

The comparison shows additional break days, cost, leave used and remaining balances. Childcare-only days count toward leave usage separately from shared break duration. A 14-day break at €85 per day adds €1,190 for the household. The planner records the estimate once under activities on the first parent’s entry. Adjust the breakdown after applying. Annual leave is used before RTT, with separate records when a break spans both.

## How leave is counted

Escale counts each parent’s selected working weekdays (Monday through Friday by default), excluding public holidays in the selected region. School breaks alone do not reduce the number of working days. Each person’s balance counts distinct half-day slots within the active calendar year.

| Entry | Effect on a participating parent’s balance |
| --- | --- |
| Annual leave (`cp`) or trip (`trip`) | Deducts annual leave for working days |
| RTT (`rtt`), time off earned through reduced working hours | Deducts RTT and takes precedence over annual leave on overlapping half-day slots |
| Remote work (`remote`) or activity (`activity`) | Leaves both balances unchanged |

### How long weekends are ranked

Suppose Thursday is a public holiday and both parents normally work Friday. Taking Friday off gives the family four consecutive days through Sunday. Each parent needs one day of leave, so the score is **4 ÷ 1 = 4**. If one parent already booked Friday, only the other needs an additional day.

The [optimizer](js/modules/optimizer.js) applies these rules to the active year.

- Consider breaks of 4–16 consecutive days that avoid blackouts. A break must include a weekday public holiday or have every working day fall within a school break.
- Subtract each parent’s existing leave. Use the largest additional requirement among parents as the cost. Keep positive costs up to 5 days.
- Check whether every parent can cover their own cost with annual leave. If that fails, try RTT for everyone. A single suggestion uses one allowance type.
- Divide the length of the break by the cost. For equal scores, prefer school breaks, then longer breaks, then earlier dates. Show up to 12 non-overlapping suggestions.

Each suggestion uses the balances available when calculated. Save a choice and review the updated balances before selecting another.

## Calendar data

| Mode | When to use it |
| --- | --- |
| Internet | Fetch official calendars and cache the responses. Use the refresh control to request fresh data. For Corsica and DROM in 2027, Escale uses the regional publications bundled with the app. |
| Manual | Add or correct public holidays and school breaks. The editor checks date order and overlapping periods. |
| JSON file | Restore a saved planner through **Export**. A validated import replaces the current plan. |

Online sources include the [French public holiday API](https://calendrier.api.gouv.fr/jours-feries/) and the [Ministry of Education school calendar](https://data.education.gouv.fr/explore/dataset/fr-en-calendrier-scolaire/). A calendar year spans two school years. Escale reads both and treats the day before classes resume as the last holiday date.

When a source is unavailable, Escale can use cached responses, bundled JSON files and local public holiday calculations. School coverage depends on the year and territory. A cached app can open offline even when a particular year’s calendar is incomplete.

### Bundled school calendars for 2027

The following sources document the bundled snapshot dated **13 December 2026**. For Corsica and French Guiana, the snapshot confirms the summer break starts on **3 July 2027**. The return to school, autumn half-term and Christmas dates are marked as pending in that snapshot.

| Area | Source publications |
| --- | --- |
| Corsica | [Corsica education authority](https://www.ac-corse.fr/calendrier-scolaire-122048) |
| Guadeloupe | [School calendars for 2026–27 and 2027–28](https://www.ac-guadeloupe.fr/calendriers/calendrier_vacances_scolaires) |
| French Guiana | [School calendar for 2026–27](https://www.ac-guyane.fr/media/30267/download) |
| Martinique | [Public service calendar for 2026–27](https://www.service-public.gouv.fr/simulateur/calcul/Dates_Vacances_Scolaires) · [Regional order for 2027–28, page 29](https://www.martinique.gouv.fr/system/files/2026-12/recueil-r02-2026-440-recueil-des-actes-administratifs.pdf#page=29) |
| Mayotte | [Mayotte education authority](https://www.ac-mayotte.fr/calendriers-scolaires-121778) |
| Réunion | [School calendar and multi-year order](https://www.ac-reunion.fr/le-calendrier-scolaire) |
| Zones A, B and C | [Ministry of Education](https://www.education.gouv.fr/calendrier-scolaire-toutes-les-dates-des-cours-et-des-vacances-100148) · [National order for 2027–28](https://www.legifrance.gouv.fr/eli/arrete/2026/7/21/MENE2618978A/jo/texte) |

### Languages and religious observances

**FR / EN** changes the controls, forms and date display. Imported and user-entered titles keep their original wording. Escale remembers your language and layer choices on this device.

Three optional layers start disabled. Combine them freely without changing school breaks or leave deductions.

- **Christian** dates include fixed observances and those tied to Western Easter.
- **Muslim** dates use the browser’s Umm al-Qura calendar and may vary with local moon sightings.
- **Jewish** dates follow the diaspora calendar. Escale queries [Hebcal](https://www.hebcal.com/home/195/jewish-calendar-rest-api) when you enable the layer or change years. It caches results and can calculate major observances offline. Refreshing observances requests fresh Hebcal data when this layer is active.

## Backups and exports

The web and native apps in 3.0 store households in IndexedDB (`escale-vault`). On upgrade, the app imports the previous `escale-planner-v1` plan and local snapshots. Back up before upgrading and install over the existing app to preserve local data. Each browser, site address and native installation has separate storage. Refreshing official calendars does not sync your plans across devices.

| Format | Use |
| --- | --- |
| Encrypted JSON | Download and restore all households via **Privacy and households** in 2.6. |
| Plain JSON | Back up or transfer the active plan. Keep this file private because it may contain names, travel dates, costs and notes. |
| ICS | Add events and reminders to a calendar app. All-day entries use an exclusive end date in ICS. |
| CSV | Review the individual dates deducted from leave balances, with duplicate charges removed. |
| XLSX | Download expense details and reimbursement shares for the active year. |
| PDF | Use the web version’s print dialog and select **Save as PDF**. |

To transfer a plan, select **Export** on the original device and save the JSON file. Back up any existing plan on the destination, then import the file there through **Export**. Check the year, family and balances. You can undo an import during the same session. Native builds use the system share sheet for JSON, ICS and CSV.

### JSON format

Start with an exported file to preserve optional settings. The [validator](js/modules/storage.js) checks the following required fields. Dates use `YYYY-MM-DD` and both ends of a range are inclusive.

| Field | Expected value |
| --- | --- |
| `version` | String `"1.0"` |
| `year` | Integer from 1900 through 2199. Coverage varies by year. |
| `zone` | `A`, `B`, `C`, `Corse` or `DROM`. The optional `territory` identifies the overseas area. |
| `family` | Members with an ID, name, role (`parent` or `child`) and hex color such as `#347268`. Optional fields include `cp`, `rtt`, `schooled`, `workdays` (1–5) and `custody` (anchor date). |
| `holidays` | Public holidays with a name and date |
| `schoolHolidays` | Named periods with start and end dates |
| `vacations` | Entries with an ID, title, start, end, type and a nonempty `members` list of distinct family IDs |
| `events` | Entries with an ID, title, start and end. Optional `repeat` values are `none`, `weekly` and `yearly`. |
| `exclusions` | Blackouts with an ID, title, start and end |

The optional vacation object field `travel` contains `destination`, `stops`, `bookings` and `packing`. Stops and bookings have `when`, `hour` and `description`. Bookings also have `reference`. Packing rows have `description` and a boolean `done`.

Optional vacation fields include `status` (requested, approved or rejected), `actual` (nonnegative total in the selected currency) and `due` (payment date). The optional `annual` object maps year strings to `cap` (amount or null), `daily`, `reserve` and three booleans named `priority`, `summer` and `care`. Optional `variants` store the three strategy overrides. Vacation records can also hold `slot` and `finance`. Parent records can specify `accrual`, `carry` and `expiry`. Existing version 1.0 files remain readable.

All six collections are arrays. IDs must be unique within each collection that uses them. Allowances and budget amounts must be nonnegative. The validator reports the first invalid section.

## Architecture

Escale runs as a single page in the browser. GitHub Pages serves the same static files to everyone. Each browser profile keeps its own workspace, so opening the same URL on a second device starts a separate plan. To move a plan, [export and import a backup](#backups-and-exports).

[![Escale web architecture. GitHub Pages delivers the app to the browser. The browser manages the interface, calculations, local storage and direct requests to external providers.](docs/architecture.svg)](docs/architecture.svg)

[Open the full-size diagram](docs/architecture.svg) · [Browse the source files](#repository-guide)

### How the parts fit together

| Responsibility | Implementation | Design choice |
| --- | --- | --- |
| Delivery | [GitHub Pages](#github-pages-deployment), [index.html](index.html), [styles](css/styles.css) | A push to `main` publishes HTML, CSS, JavaScript and data from the repository root. No web build or application server is required. |
| Interaction | [App controller](js/app.js), [components](js/components/), [translations](js/i18n/) | The controller coordinates the active plan, navigation and undo history. Panels open on the same page. [Leave review, Explorer and Wallet](js/components/hub33.js) load on demand. |
| Calculations | [Planning rules](js/modules/planner33.js), [optimizer](js/modules/optimizer.js), [finance](js/modules/finance.js) | Browser modules calculate results locally. Web Workers handle [optimization](js/modules/worker.js), [route scenarios](js/modules/routesWorker.js) and [planning hints](js/modules/worker33.js) away from the interface thread. |
| Offline delivery | [Service worker](service-worker.js), [bundled datasets](data/) | The service worker caches release files and serves them offline. It downloads the larger receipt recognition files on the first scan. |
| Native packaging | [Capacitor](capacitor.config.json), [mobile preparation](scripts/prepare-mobile.mjs) | Android and iOS Simulator builds bundle a copy of the web files. Publishing the website does not replace an installed native build. |

### What happens when you edit a plan

The interface can display a change while the local write is still pending. If a save fails, Escale warns the user and defers automatic reloads to protect the open session.

```mermaid
sequenceDiagram
    actor User
    participant UI as Calendar
    participant App as js/app.js
    participant Vault as Local vault
    participant DB as IndexedDB
    User->>UI: Save a leave period
    UI->>App: Submit the proposed plan
    App->>App: Validate and update undo history
    App->>Vault: Queue a workspace snapshot
    App-->>UI: Render the updated calendar
    Vault->>Vault: Compact and optionally encrypt
    Vault->>DB: Check revision and write in one transaction
    alt Write committed
        DB-->>Vault: Confirm new revision
        Vault-->>App: Save complete
    else Revision conflict or storage error
        DB-->>Vault: Abort transaction
        Vault-->>App: Report failure
        App-->>User: Show save warning
    end
```

### Data boundaries and offline behavior

| Browser storage | Contents | What to keep in mind |
| --- | --- | --- |
| IndexedDB | [Local vault](js/modules/vault.js) with household plans and recovery snapshots | Enabling protection encrypts the workspace with AES-GCM. A revision check prevents a stale tab from silently overwriting a newer save. |
| localStorage | [Preferences](js/app.js) and [cached calendar responses](js/modules/storage.js) | These entries are outside the encrypted workspace. |
| Cache Storage | Versioned site files, bundled data and a separate OCR cache | Updating the site replaces old release caches independently of the vault. Clearing all site data can erase every local copy of a plan. |

On a new release, the service worker checks the entry point and fills the new cache before activation. The [update handler](js/app.js) waits for open editors and pending saves before reloading. An interrupted installation leaves the previous cached release available. A local snapshot shares the same device as the plan, so keep an exported backup elsewhere.

### What leaves the device

There is no Escale account server or automatic upload of the workspace. The browser can still contact external services directly.

- **Calendar refresh** requests [school dates](js/modules/school.js), [public holidays](js/modules/holidays.js) and [religious dates](js/modules/religious.js) using the relevant calendar parameters. Offline coverage depends on the selected year, territory and available cached or bundled data.
- **Travel and currency tools** can send a place name or coordinates to [geocoding, weather and map providers](js/components/travel.js) and a currency pair to [Frankfurter](js/components/finance.js). The Explorer globe and monthly climate comparisons use bundled data.
- **Calendar handoff** opens [Google Calendar or Outlook](js/modules/integrations.js) with the selected event details in the link. The user completes the action at the provider. Receipt images are processed [locally](js/components/kit.js).

## Local development

The website uses HTML, CSS and native JavaScript modules. Serve it over HTTP so the browser can load modules and JSON files. The website needs no npm installation or build step.

```sh
git clone https://github.com/alain-cloud/escale-vacances.git
cd escale-vacances
python3 -m http.server 8765 --bind 127.0.0.1
```

Open the [local planner](http://127.0.0.1:8765/) and run `npm test` in a separate terminal. Press **Ctrl + C** in the terminal to stop the server.

### Static asset preparation

The committed files work directly on GitHub Pages. After editing [js/app.js](js/app.js) or [css/styles.css](css/styles.css), run `npm ci` and `npm run optimize` to refresh the minified entries. This also bundles the [QR generator](docs/qr-license.txt) locally. Commit the generated files with the sources. The web workflow checks them with `node scripts/optimize.mjs --check`. The [smart calendar](js/modules/smart36.js) runs [worker tasks](js/modules/worker36.js) on demand, while a [separate worker](js/modules/suggestions36.js) computes bridge suggestions. [My space](js/components/deck36.js), [Smart calendar](js/components/panels36.js) and [Family Hub](js/components/family36.js) share the same page and local vault.

### Tests

With Node.js 22 or later, run these commands from the repository root in another terminal.

```sh
npm ci
npm test
```

The test command runs planner regression tests and checks that the service worker caches the imported modules. To test offline startup, load the planner online, wait for the service worker to activate, switch the browser to offline mode and reload. Check the calendar and switch languages. Reconnect before refreshing online data.

### Repository guide

| Path | Responsibility |
| --- | --- |
| [index.html](index.html), [CSS](css/styles.css), [assets](assets/) | Layout, themes, print styles, logo and icons |
| [App](js/app.js), [UI helpers](js/ui.js), [components](js/components/) | State, history, navigation, forms and calendar rendering |
| [Modules](js/modules/) | Dates, calendar providers, optimization, validation, exports and native integration |
| [Translations](js/i18n/) | French, English and Spanish dictionaries. Update all three when adding interface text. |
| [Data](data/) | Bundled calendars and fallback data |
| [Manifest](manifest.webmanifest), [service worker](service-worker.js) | Installation and offline cache |
| [Tests](js/tests.js), [scripts](scripts/) | Regression checks, offline checks and mobile preparation |
| [Capacitor configuration](capacitor.config.json), [Android](android/), [iOS](ios/) | App identity, web assets and platform projects |

### Update regional school dates

1. Check the regional education authority’s publication against the sources above.
2. Update the year and territory in [vacances-regionales.json](data/vacances-regionales.json). Add the official URL to `sources` and use the day before classes resume as the inclusive end date.
3. Narrow or remove the `pending` period as dates become available. Update the coverage notes in this README.
4. Run `npm test` and check the first day off, last day off and first day back. Update the offline cache and rebuild native packages to distribute the revised data.

## Mobile builds

The Capacitor projects bundle the planner, translations and fallback calendars for offline startup. Run `npm ci` and `npm test` from the repository root first.

| Command | Result |
| --- | --- |
| `npm run mobile:prepare` | Regenerates `mobile-web/` from web source files. Regeneration overwrites edits inside that directory. |
| `npm run mobile:sync` | Prepares web files and synchronizes both native projects. Repeat after web changes before building. |
| `npm run android:open` | Prepares and syncs Android, then opens Android Studio. |
| `npm run ios:open` | Prepares and syncs iOS, then opens Xcode. |

### Android

Use Android Studio 2025.2.1 or later, Android SDK 36 and JDK 21. After synchronization, build the test APK from the repository root.

```sh
cd android
./gradlew :app:assembleDebug
```

On Windows use `gradlew.bat :app:assembleDebug`. The output is `android/app/build/outputs/apk/debug/app-debug.apk` relative to the repository root. Google Play distribution requires a signed release bundle and a Play Console account.

### iOS

On macOS with Xcode 26 or later, run `npm run ios:open`. Let Swift Package Manager resolve dependencies, choose the **App** scheme and select a simulator. For a physical device or distribution archive, select an Apple team in **Signing & Capabilities** and verify that the team can use `fr.escale.vacances`.

For a downloadable simulator build, open **Actions → Build iOS Simulator app → Run workflow** on GitHub. The [workflow](.github/workflows/ios-simulator.yml) builds an unsigned arm64 simulator app, checks the bundle identifier, platform and embedded assets, launches the app twice on an iPhone simulator and captures two screenshots one second apart on each launch to check sky motion, then uploads an artifact containing `Escale-iOS-Simulator-arm64.zip`.

### Publish a mobile release

1. Build both packages from the same commit. Check the bundled calendar, translations and offline startup on each platform.
2. Create a GitHub release for the version tag. Attach the debug APK as `Escale-Android.apk` and the simulator archive as `Escale-iOS-Simulator-arm64.zip`. Extract the inner ZIP from the Actions artifact if needed.
3. Update the release tag in [js/app.js](js/app.js) and the installation links in this README.
4. After deployment, open [Downloads](https://escale.alaeddinenajjar.com/#downloads) in a signed-out browser and download both files.

## GitHub Pages deployment

The live site publishes static files from the root of `main`. In **Settings → Pages**, select **Deploy from a branch**, **main** and **/(root)**. The [.nojekyll](.nojekyll) file enables direct static publishing. Keep internal asset paths relative so forks can run under a repository path.

The production [CNAME](CNAME) is `escale.alaeddinenajjar.com`. In Cloudflare, the `escale` CNAME points to `alain-cloud.github.io` in DNS-only mode. Enable **Enforce HTTPS** after GitHub validates DNS and issues the certificate. For a fork, replace or remove the production CNAME before enabling Pages.

The browser checks for updates on registration, when returning to the tab, on reconnection and every five minutes while visible. The [service worker](service-worker.js) activates after caching the complete release and checking its HTML entry point. Open tabs reload automatically once edits are finished. A failed download leaves the previous offline release usable.

For every site release, increment `VERSION` in the worker and set the matching `js/app.min.js?v=` number in `index.html`. Keep other versioned asset URLs in sync with their imports. Run the tests, push the changes and check the Pages deployment in Actions. Verify HTTPS, calendar rendering, language switching, offline reload and downloads on the public domain.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The calendar is blank locally | Start the HTTP server from the repository root and use the localhost URL. Check the browser console for missing modules or JSON files. |
| A plan appears empty after a move | Open the original browser, address or app. Export its JSON and import it at the destination. |
| No long weekends appear | Check that at least one parent exists. Review remaining allowances, blackouts, school coverage and weekday public holidays. |
| School dates look incomplete | Confirm year, zone, territory and data mode. Refresh online data and check the pending dates in the regional snapshot. |
| The site still shows an older version | Reconnect, finish any edits and return to the tab. Tabs opened before automatic updates were introduced may need to be reopened once. Keep site data to preserve your planner. |
| The ZIP will not install on an iPhone | Use the Safari home-screen installation above. The archive targets Apple Silicon simulators. |
