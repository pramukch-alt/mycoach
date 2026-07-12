# MyCoach - PWA Fitness & Nutrition Tracker

MyCoach is a mobile-first, local-first Progressive Web Application (PWA) designed to track weight, lifting workouts, cardio sessions, and daily nutrition. It is built to operate entirely offline, securely storing all personal logs inside the user's browser using IndexedDB.

---

## Key Features

- **📱 Mobile-First Design**: Optimized viewport height (`dvh`) supporting Apple Safari, iOS "Add to Home Screen" standalone PWA frames, and Android Chrome. Uses a premium, strict palette (Background: `#EDE9E1`, Cards: `#e6d6cd`, Primary Text: `#041e3e`, Accents: `#7cacc0`).
- **🗄️ Local-First Architecture**: Built using **Dexie.js** (IndexedDB). No personal log data is sent to external servers or GitHub; it stays entirely sandboxed on the user's device.
- **📊 Custom Vector Charts**: Renders weight history dynamically using custom SVG vector curves (no bulky charting library) with interactive hover tooltips and gridlines.
- **💪 Lifting Set Logger (with Smart Defaults)**: Integrated searchable selector featuring 537 weight training exercises. When adding sets, it uses a multi-stage default algorithm to copy weight and reps from the previous set or most recent history.
- **🏃 Cardio Logger (with Auto-Calculators)**: Includes 12 default cardio exercises with toggling layouts (Distance-based vs. Time/Reps-based). Features auto-calculators for Pace (MM:SS) and Speed (km/h) based on duration and distance.
- **🍎 Diet & Meal Builder**: Supports dynamic creation of unlimited meals, custom meal renaming, nested food item additions, and real-time protein and calorie subtotals.
- **📥 CSV Data Exporter**: Persistent header action to download three separate CSV logs directly from IndexedDB:
  1. `weight_history.csv`
  2. `workout_logs.csv`
  3. `nutrition_logs.csv`

---

## Technology Stack

- **Framework**: React 19 + TypeScript + Vite
- **Database**: Dexie.js (IndexedDB wrapper)
- **Styling**: Vanilla CSS (CSS variables, dynamic viewports)
- **Icons**: Lucide React
- **PWA**: Custom service worker (`sw.js`) with precaching and stale-while-revalidate fetching.

---

## Repository Directory Structure

```
.
├── Fitness Management Platform/ # Original project folders
│   ├── 03_Database/
│   │   ├── Database.xlsx        # Master Excel spreadsheet
│   │   ├── exercises_master.csv # Extracted weight exercises
│   │   └── cardio_master.csv    # Extracted cardio exercises
│   └── ...
├── scripts/
│   └── extract_data.py          # Python data extraction utility
├── public/
│   ├── manifest.json            # PWA Web App Manifest
│   ├── sw.js                    # PWA Service Worker
│   └── logo.svg                 # Vector app logo and PWA icon
├── src/
│   ├── assets/                  # Reference CSV copies for bundle raw imports
│   ├── components/              # Tab view UI components
│   ├── App.tsx                  # Main layout and CSV Export Manager
│   ├── db.ts                    # Dexie database definitions & seed logic
│   ├── types.ts                 # TypeScript type definitions
│   └── index.css                # Custom CSS design system
├── package.json
├── vite.config.ts
└── tsconfig.json
```

---

## Local Setup & Installation

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [Python 3.x](https://www.python.org/) (with `openpyxl` installed, required only if you modify the master spreadsheet)

### 1. Extract Spreadsheet Data (Optional)
If you update the master exercise database in `Fitness Management Platform/03_Database/Database.xlsx`, run the extraction utility:
```bash
# Install spreadsheet parser dependency
pip install openpyxl

# Run the extraction script
python scripts/extract_data.py
```
This script will split the exercises and update the CSV files in `03_Database` and copy them to `src/assets`.

### 2. Install Web Dependencies
Clone the repository and install the Node packages:
```bash
npm install
```

### 3. Start Development Server
Launch the development server. By default, it binds to all local network ports:
```bash
npm run dev
```
In your terminal, copy the **Network URL** (e.g. `http://192.168.1.50:5173`) to test the application on your mobile device.

### 4. Build for Production
To build the static HTML/JS/CSS assets ready for hosting:
```bash
npm run build
```
The compiled output will be generated inside the `dist/` directory, which can be deployed to static hosting providers (such as GitHub Pages, Netlify, or Vercel).
