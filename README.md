# Tutoring Salary Dashboard

Desktop tutoring salary tracker built with Electron, React, TypeScript, and SQLite.

It gives you a monthly calendar view, lets you save multiple classes per day, calculates pay automatically using your HKD rate rules, persists data locally between launches, and exports monthly summaries to CSV.

## Key Features

- Monthly calendar with clickable days and clear indicators for saved records
- Multiple class records per day
- Live totals for monthly salary, class count, hours, averages, and top earning day
- Full CRUD workflow with duplicate action and delete confirmation
- SQLite persistence in the local app data directory
- CSV import for moving class records between machines
- CSV export for the selected month
- Search and filters for title, remarks, date range, and student count
- Light and dark mode
- Desktop-style feedback with toasts, loading states, and inline validation

## Salary Calculation

Exact hourly rules:

- `1` student: `250 HKD/hour`
- `2` students: `300 HKD/hour`
- `3` students: `350 HKD/hour`
- `4 or more` students: `400 HKD/hour`

Formula:

```text
calculated_pay = hourly_rate × hours_taught
```

Examples:

- `1 student × 2 hours = 500 HKD`
- `2 students × 1.5 hours = 450 HKD`
- `4 students × 2 hours = 800 HKD`

Hours support positive decimals, with validation limited to at most 2 decimal places.

## Database

The app stores data in a local SQLite database file created on first launch:

- File name: `salary-calculator.db`
- Location: Electron `userData` directory

Typical locations:

- macOS: `~/Library/Application Support/salary-calculator/salary-calculator.db`
- Windows: `%APPDATA%/salary-calculator/salary-calculator.db`
- Linux: `~/.config/salary-calculator/salary-calculator.db`

Main table:

```text
class_records
- id
- date
- class_title
- student_count
- hours_taught
- remarks
- calculated_pay
- created_at
- updated_at
```

The SQLite layer includes schema migration handling, prepared statements, input validation before writes, and database-level constraints for key fields.

## CSV Export

Export works from the selected month in the UI and includes:

- Monthly summary totals
- Daily totals
- Full class record breakdown

CSV values are safely escaped for commas, quotes, and line breaks.

## CSV Import

Import works from the month breakdown panel in the UI.

Supported CSV formats:

- This app's exported CSV format
- A simple records-only CSV with these headers:

```text
Date, Class Title, Students, Hours, Remarks
```

Import behavior:

- each row is validated before writing to SQLite
- exact duplicates already in the database are skipped
- invalid rows are skipped and counted in the import result

## Development

### Standard setup

```bash
npm install
npm run dev
```

### Local cache-safe wrapper scripts

If your machine has `npm` or Electron cache permission issues, use:

```bash
./scripts/setup-local.sh
./scripts/dev-local.sh
```

### Build

```bash
npm run build
```

Or with the local cache-safe wrapper:

```bash
./scripts/build-local.sh
```

### Tests

```bash
npm test
```

## Available Commands

- `npm run dev`
- `npm run build`
- `npm run preview`
- `npm test`
- `./scripts/setup-local.sh`
- `./scripts/dev-local.sh`
- `./scripts/build-local.sh`

## Verification Coverage

The automated tests cover:

- Salary rate calculation
- Decimal hour handling
- Monthly aggregation logic
- Leap year and February date handling
- Calendar grid alignment across different month starts
- SQLite CRUD flow and persistence
- Invalid record rejection before database writes

## Project Structure

```text
.
├── electron
│   ├── __tests__
│   ├── database.ts
│   ├── main.ts
│   ├── preload.ts
│   └── repository.ts
├── scripts
│   ├── build-local.sh
│   ├── dev-local.sh
│   └── setup-local.sh
├── src
│   ├── components
│   ├── shared
│   ├── utils
│   ├── App.tsx
│   ├── main.tsx
│   └── styles.css
├── package.json
└── vite.config.ts
```

## Notes

- Data persists between app launches through SQLite in the app data directory.
- Deleting a class updates monthly totals immediately after confirmation.
- Editing student count or hours recalculates pay automatically.
- Multiple classes on the same date aggregate correctly in both the calendar and monthly analytics.
