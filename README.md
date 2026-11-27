# AGL Smart Finance — Ayam Gunting Ledang

A private, offline Progressive Web App (PWA) that manages AGL's sales, capital, expenses and three funds (Tabung Subuh, Tabung Salam, Tabung AGL).
The interface is in Bahasa Melayu, and all records stay **on your phone** (IndexedDB). Nothing is uploaded, and there are no analytics or AI calls.

**Daily use:** Open app → type today's sales → **Simpan**. On closed days, press **Cuti**. Everything else is calculated automatically.

---

## 1. What's in this folder

| File | Purpose |
|---|---|
| `index.html` | App shell |
| `css/style.css` | Design (deep red / golden yellow / cream, light & dark mode) |
| `js/finance.js` | Finance engine: pure, deterministic, all money in integer sen |
| `js/app.js` | User interface, backup/restore, PIN, exports |
| `js/db.js` | Local IndexedDB storage |
| `js/charts.js` | Offline charts (no internet libraries) |
| `sw.js` | Service worker (offline use + safe updates) |
| `manifest.webmanifest`, `icons/` | Home-screen installation and AGL icon |
| `.nojekyll` | Tells GitHub Pages to serve files as-is |
| `tests/finance.test.mjs` | 103 automated finance tests (`node tests/finance.test.mjs`) |

---

## 2. Deploy (free HTTPS hosting) — Option A: GitHub Pages (recommended)

You only need a web browser. A computer is easiest, but a phone works too.

1. Go to **https://github.com** and create a free account (or sign in).
2. Click **+ → New repository**.
   - Repository name: `agl` (you can use any name, but avoid spaces).
   - Choose **Public**. Free GitHub Pages requires a public repository. Only the app *code* is public. Your financial records are never uploaded; they live only on the phone.
   - Click **Create repository**.
3. On the new repository page, click **uploading an existing file**.
4. Unzip `AGL-Smart-Finance.zip` on your computer. Open the unzipped folder and **drag everything inside it** (`index.html`, `sw.js`, `manifest.webmanifest`, `.nojekyll`, and the folders `css`, `js`, `icons`, `tests`) into the upload box.
   - `index.html` must be at the top level of the repository, not inside another folder.
   - `.nojekyll` is a hidden file. If your computer hides it, the app still works without it.
5. Click **Commit changes**.
6. Go to **Settings → Pages**. Under *Build and deployment*, set **Source: Deploy from a branch**, **Branch: main**, **Folder: / (root)**, then click **Save**.
7. Wait 1–3 minutes, then refresh the page. GitHub shows your address, for example:
   **`https://YOUR-USERNAME.github.io/agl/`**

### Option B: Cloudflare Pages (no repository needed)
1. Create a free account at **https://dash.cloudflare.com**, then go to **Workers & Pages → Create → Pages → Upload assets**.
2. Name the project (for example `agl-kewangan`) and drag in the **unzipped folder**, then click **Deploy**.
3. Your address will be `https://agl-kewangan.pages.dev`.

> ⚠️ **Pick one address and keep it forever.** The phone stores data per web address. If you later move to a different URL, the records will not appear there. Use **Backup → Restore** to move them (see §6).

---

## 3. Open and install on the Android phone

1. On the phone, open **Google Chrome** and go to your app address.
2. Chrome shows **"Install app"** or **"Add to Home screen"**. If it doesn't, tap **⋮ (menu) → Install app / Add to Home screen**.
3. Tap **Install**. The red **AGL** icon appears on the home screen.
4. Open it from the icon. It runs full-screen without opening Chrome or Claude, and it works **without internet** after the first open.
5. The first time, open it once while online so it can save itself for offline use.

---

## 4. Start entering real records

1. **First open → Persediaan (setup):** enter
   - *Modal perniagaan permulaan*: business cash for operating.
   - *Baki Tabung AGL / Subuh / Salam sedia ada*: what each fund holds today.
   - *Modal minimum untuk minggu depan*: for example, roughly one week's stock purchase.
   - *Sasaran Tabung Salam* (optional).

   *Modal permulaan* and *Baki Tabung AGL* are **both added** to Tabung AGL, so don't enter the same money twice.
2. *(Optional)* Try **"Cuba dahulu dengan data demo"** first to explore. Then go to **Tetapan → Kosongkan data demo** before real use.
3. **Every business day:** Utama → type sales → **Simpan**. **Closed day:** **Cuti**.
4. **When buying supplies:** **+ Rekod Modal/Kos** → amount → optional category (Ayam, Tepung…) → **Simpan**. Purchases are paid from Tabung AGL.
5. **Adding your own money to the business:** **+ Rekod Modal/Kos → Tambah Modal**. This is never counted as sales or profit.
6. **Taking money out of Tabung Subuh:** **Pengeluaran**. Tabung Salam is locked; emergency withdrawal must be enabled in Tetapan and needs a reason plus a typed confirmation.
7. **Every Sunday (or after):** **Tabung → Semak & Sahkan Agihan**. The app:
   1. recovers the capital used that week, plus any capital still unrecovered from earlier weeks, back to Tabung AGL;
   2. tops Tabung AGL up to the minimum capital;
   3. splits only the remaining positive cash: **50% Subuh / 30% Salam / 20% AGL** (changeable in Tetapan; must total 100%).

   After confirming, **move the real money yourself**. The app never touches bank accounts. Each week can only be confirmed once.
8. **More tabung (Tetapan → Senarai Tabung → + Tambah Tabung):** give it a name, purpose, colour, optional opening balance and savings target, and optionally lock it like Tabung Salam. A new tabung starts at 0%, so adjust **Peratus agihan tabung** to total 100% again. You can rename, recolour, lock/unlock, add money manually (**+ Tambah Simpanan**) or archive a tabung (its balance must be RM0 first). Tabung AGL is the business capital fund and cannot be locked or archived.
9. **Calendar (Rekod tab):** green = Berniaga, grey = Cuti, orange = Belum direkod, blue = Pembelian stok. Tap any date to enter, edit or view.

**Spec example check:** sales RM2,000 and expenses RM800 → Subuh RM600, Salam RM360, extra AGL RM240, capital recovery RM800, total to AGL RM1,040, total RM2,000 ✔ (automated test).

---

## 5. Back up your records (do this weekly)

Tetapan → **💾 Buat sandaran** → choose **Kongsi** and save the `.json` file to **Google Drive** or send it to yourself on **WhatsApp**/email. The app reminds you after 7 days.

- **Why:** records live in Chrome's storage on this phone. They are **lost** if you *Clear storage/data* for Chrome or the site, uninstall Chrome, reset the phone, or lose it.
- **Restore / change phone:** install the app on the new phone (same address) → finish setup (any numbers) → Tetapan → **📂 Pulihkan** → pick the `.json` file → type `PULIH`. The file is checked (checksum + structure) before anything is replaced.
- **Exports:** Laporan → CSV files (open directly in Excel or Google Sheets). Laporan → **Cetak** gives a printable monthly summary (save it as PDF from the print screen).

### About the PIN (please read)
The PIN only **hides the app screen** from other people. It does **not encrypt** the data. Someone with full access to an unlocked phone, or to Chrome developer tools, could still read the records. Your phone's own screen lock is the real protection. The PIN is not stored in backups. If you forget it, the only way back in is to clear the site's data and restore from a backup.

---

## 6. Update the app without losing records

Records are stored separately from the app files, so updates never delete them.

1. **Make a backup first** (just in case).
2. In the new version, open `sw.js` and change `const CACHE_VERSION = 'agl-v1.0.0';` to a new value (for example `'agl-v1.0.1'`). Also change `APP_VERSION` in `js/app.js`.
3. Upload the changed files to the **same** repository (GitHub: **Add file → Upload files → Commit**) or redeploy the same Cloudflare project.
4. Next time the app is opened online, a gold bar appears: **"Versi baharu tersedia"**. Tap it to switch to the new version. Your data stays.
5. **Never** change the website address and never delete the repository. If you must move, back up first and restore at the new address.

Developers: database schema changes must only *add* stores, inside a new `if (e.oldVersion < N)` block in `js/db.js`.

---

## 7. How the numbers work (for reference)

- **Lebihan Tunai** = sales − business cash expenses. It is labelled this way because it is not always the exact accounting profit (stock can carry over between weeks).
- **Optional inventory** (Tetapan → Inventori): enter the stock value at month end. Laporan then shows the cost of goods sold (COGS) and an *estimated* real profit. Equipment is excluded as an asset, and uncategorised purchases count as stock.
- All money is calculated in whole sen, so there are no rounding errors. Percentage splits use largest-remainder rounding and always add up exactly.
- If a week makes a loss, nothing is distributed and the unrecovered capital is carried into the next week. Tabung Salam is **never** used automatically to cover losses.
- Editing a week that was already confirmed shows a warning in Tabung. You can **Batal** (undo) the latest allocation and confirm it again.
- Changes to the percentages apply only to future allocations. Confirmed weeks keep their original split.
- Week = Monday–Sunday, time zone Asia/Kuala_Lumpur. Missing days count as "Belum direkod", not as holidays, and are excluded from the daily average.
- Days before the setup date are not counted as "Belum direkod".

## 8. Testing that was done

- `tests/finance.test.mjs`: **114 finance checks**, including custom tabung. These cover the spec example, losses, insufficient capital, carry-forward of unrecovered capital, zero sales, holidays and flexible days, editing and deleting, duplicate allocation prevention, percentage changes, withdrawals, owner capital, fixed monthly expenses, inventory, backup validation and back-dated records.
- An automated browser test on an Android-size screen (412×915 and 360px): **43 checks**. These cover setup, sales entry, purchases, duplicate warning, withdrawals, Salam lock, calendar, allocation confirm/undo, persistence after reopening, **offline use**, CSV export, backup → wipe → restore, a tampered backup being rejected, PIN lock, the demo load/clear, dark mode and no JavaScript errors.
