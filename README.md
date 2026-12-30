# PityParty

Tracks current game versions, daily resets, endgame cycles, banners, and events for live-service games — currently live for **Genshin Impact** and **Wuthering Waves**, with **Neverness to Everness**, **Where Winds Meet**, **Silver Palace**, **Ananta**, and **Duet Night Abyss** listed as Coming Soon.

## 1. Updating Game Data (Python)

Create or use the local virtual environment (`.venv` is gitignored and never deployed):

```powershell
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\python.exe scripts\update_all.py
```

Data sources:
- **Genshin Impact (`src/data/genshin.json`):** `MadeBaruna/paimon-moe` GitHub (`src/data/timeline.js` + `src/data/bannersDual.js`)
- **Wuthering Waves (`src/data/wuwa.json`):** `https://wuwatracker.com/timeline` (embedded Next.js RSC timeline JSON)

Each script validates the output and writes atomically so a failed fetch never corrupts existing JSON data.

## 2. Automatic 6-Hour Updates

### Cloud / Production (GitHub Actions)
[`.github/workflows/update-data.yml`](.github/workflows/update-data.yml) runs automatically every 6 hours (`cron: "0 */6 * * *"`) and commits updated `src/data/genshin.json` and `src/data/wuwa.json` — even when your PC is off.

### Local PC (Optional — Windows Task Scheduler)
- Run manually (logged to `logs/auto_update.log`):
  ```powershell
  .\scripts\auto_update.ps1
  ```
- Register a silent 6-hour scheduled task (`PityPartyAutoUpdate`):
  ```powershell
  .\scripts\setup_6hr_schedule.ps1
  ```
- Remove the scheduled task anytime:
  ```powershell
  .\scripts\remove_6hr_schedule.ps1
  ```

## 3. Running the Frontend (React + Vite)

Requires **Node.js** (LTS):

```powershell
npm install
npm run dev
```

For production build:

```powershell
npm run build
```
