# Bikergram LGD Explorer

Read-only directory of India's State/UT, District, Sub-District and Village records with LGD codes.
Source: Ministry of Panchayati Raj – Local Government Directory, via Dataful. Reference date: 12 October 2026.

The dataset is in `public/data` (35 State/UT files, 677,673 records), generated from the supplied State/UT CSV files.
Re-run `npm run data` only to replace it; it accepts the original ZIP, a CSV, or a folder of State/UT CSVs.

## Run locally (Node 22.18 or newer)

    npm install
    npm run data -- "/path/to/21838- Dataful.zip"
    npm run verify-data
    npm test
    npm run dev

`npm run data` stops without writing if the header differs or if counts differ from
35 States/UTs, 781 districts, 7,081 Sub-Districts and 677,673 records.

## Deploy to GitHub Pages

1. Commit the whole project, including `public/data`, to the `main` branch.
2. In the repository, open Settings → Pages and set Source to **GitHub Actions**.
3. Push. The workflow tests, verifies the data, builds and publishes.

Asset and data paths are relative, so any repository subpath works.
After the first `npm install`, commit `package-lock.json` to pin versions.

## How it works

- `states.json` (statistics and State/UT list) loads first. A State/UT CSV loads only when selected.
- A Web Worker parses, sorts and filters it, and sends back one page at a time.
- `index.json` (districts and Sub-Districts) loads on the first national search.
- National search covers States/UTs, Districts and Sub-Districts. Village search works inside a selected State/UT.
- Filters match on LGD codes, never on names.
- The CSV parser is in `src/utils/csv.ts` (no third-party dependency).
- Rows are copied into the State/UT files unchanged; nothing is renamed, merged or removed.
