# LAPTOP X-RAY (v0.1)

## Architecture
React UI -> Tauri commands (`scan`, `save_report`) -> Rust -> read-only WMI queries.
Verdicts live in `src/rules.ts`; queries in `src-tauri/src/scan.rs`; manual tests in `src/ManualTests.tsx`.
Dependencies: Tauri 2, React 18, TypeScript, Tailwind 4, Vite, Vitest, Rust `wmi`, `serde`.

## Build (developer only, not the buyer)
Option A: push this folder to GitHub, open Actions, download the LAPTOP-XRAY artifact.
Option B: on Windows with Node, Rust (MSVC) and C++ Build Tools: `npm install`, `npm test`, `npm run tauri build -- --no-bundle`.
Rename the exe to LAPTOP-XRAY.exe and copy it to the USB drive.

## Limits
- Needs Microsoft WebView2 Runtime (standard on Windows 11, most Windows 10). Test on a clean Windows 10 PC.
- "Run as administrator" may unlock SMART and temperature data.
- VRAM (AdapterRAM) cannot report more than 4 GB. RAM type is the raw SMBIOS code (26=DDR4, 34=DDR5).
- CPU generation is read from the model name shown; it is not decoded separately.
- The app writes only beside the exe, but Windows itself keeps normal traces of launched programs.
- The exe is unsigned, so SmartScreen may warn.

## Plan
1. (this version) Scan, verdicts, manual tests, HTML report, PDF via print.
2. Friendly formatting (GB, RAM type, CPU generation), display panel info, more battery and SMART sources.
3. Listing-vs-detected mismatch check, direct PDF export, bundled WebView2, tests on real laptops.
