# StockMeta — Adobe Stock CSV Metadata Automation

Desktop application (Electron + React + TypeScript) that analyzes images locally with Ollama and generates Adobe Stock metadata.

## Features

- Import individual images or whole folders (`.jpg`, `.jpeg`, `.png`, `.tif`, `.tiff`)
- Local scanning with Sharp: dimensions, thumbnails, and SHA-256 duplicate detection
- Local AI analysis with Ollama (default model `qwen2.5vl:7b`)
- Adobe Stock metadata generation:
  - **Filename** (original, never modified)
  - **Title** (max 200 chars, no dashes)
  - **Keywords** (26–49 single-word, lowercase keywords)
  - **Category** (numeric Adobe Stock category ID)
- Review/edit/approve workflow with validation
- Remove individual images, clear the library, or remove exported images after saving a CSV
  (removal only clears the app session; original files are never deleted)
- Validated Adobe Stock CSV export with exactly 4 columns:
  `Filename,Title,Keywords,Category`

## Requirements

- Node.js 22.12+
- Ollama running locally (`http://localhost:11434` by default)
- Ollama vision model installed locally: `qwen2.5vl:7b`

## Platform support

The app runs on both macOS and Windows:

| Platform | Minimum | Package output |
| --- | --- | --- |
| macOS | macOS 13 Ventura+ (Apple Silicon or Intel) | `.dmg` and `.zip` |
| Windows | Windows 10/11 x64 | NSIS installer and portable `.exe` |

Ollama must also be installed and running on the same machine. On Windows, install
Ollama for Windows and pull the model with `ollama pull qwen2.5vl:7b`.

## Development

```bash
npm install
npm run dev            # Electron + Vite (desktop app)
npm run dev:renderer   # Browser-only UI preview with mock data
```

On Windows, run the same commands from PowerShell or Command Prompt. If Electron
was installed before Windows long-path support was enabled, enable long paths or
keep the project at a short path such as `C:\dev\StockMeta`.

## Build and package

```bash
npm run build          # renderer (dist/) + electron (dist-electron/)
npm run dist:mac       # macOS .dmg + .zip for the current Mac architecture
npm run dist:win       # Windows NSIS installer + portable .exe (x64)
npm run pack:mac       # unpacked macOS app (quick smoke test)
npm run pack:win       # unpacked Windows app (quick smoke test)
npm run icon           # regenerate build/icon.png from build/icon.svg
```

Packaged artifacts are written to `release/`. Both platform builds are unsigned by
default, so macOS Gatekeeper and Windows SmartScreen may warn on first launch.
Distributing to other people requires an Apple Developer ID certificate (macOS)
or a Windows code-signing certificate.

### Building for Windows

The most reliable way to produce a Windows build is to run `npm run dist:win` on
Windows (or a `windows-latest` CI runner). Sharp ships platform-specific native
binaries, so the Windows build must include the Windows x64 `@img/sharp-*`
packages. A normal `npm install` on Windows installs them automatically.

Building the Windows installer from macOS is not recommended. On Apple Silicon
the bundled NSIS compiler requires Rosetta 2, and switching Sharp to Windows
binaries removes the macOS Rollup/esbuild binaries needed by `npm run build`.

If you only need an unpacked Windows app for a smoke test, build first, then
switch Sharp, package a directory, and restore the macOS dependencies:

```bash
npm run build
npm install --no-package-lock --cpu=x64 --os=win32 sharp
npx electron-builder --win --x64 --dir
npm ci                                 # restore macOS binaries
```

### Application data

Settings are stored in Electron's per-user data directory:

- macOS: `~/Library/Application Support/StockMeta/settings.json`
- Windows: `%APPDATA%\\StockMeta\\settings.json`

Existing settings from earlier builds (`adobe-stock-metadata-automation`) are
copied over automatically on first launch. Set `STOCKMETA_USER_DATA_DIR` to
override the location (used by the automated tests).

## Tests

```bash
npm run test:ui        # Browser UI tests (Playwright + mock data)
npm run test:electron  # Build + Electron end-to-end tests
npm run test:all       # Both suites
```

Electron tests cover:
- App launch and navigation across all screens
- Import (with mocked native dialog) → edit metadata → validate → approve
- Exact Adobe Stock CSV output, including quote/comma escaping
- Remove exported images after export so later CSVs start clean
- Ollama connection failure messaging and blocked export for invalid metadata

Tests isolate persisted settings via `STOCKMETA_USER_DATA_DIR`.

## Privacy

- All AI processing is local through Ollama.
- No paid AI APIs or external image uploads.
- Images, metadata, and exported CSVs stay on your machine.
- Removing an image only removes it from the current app session; the source file is never modified.

## Project structure

```
electron/            Electron main process, preload, services (images, ollama, metadata, csv, settings)
src/                 React renderer (pages, components, mock data, typed IPC client)
tests/               Playwright browser UI tests
tests-electron/      Playwright Electron end-to-end tests
scripts/             Electron bundling and icon generation scripts
build/               Packaged app icon source (icon.svg) and generated icon.png
```
