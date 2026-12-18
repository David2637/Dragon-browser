# Dragon Browser

Cross-platform desktop build of Dragon Browser for Windows, macOS and Linux. It uses Electron's bundled Chromium runtime and includes the red/black interface, tabs, address/search bar, bookmarks/history, Customise Studio, compatible Chromium extension loading and the optional community theme marketplace client/server.

## Requirements

- Windows 10 or Windows 11, 64-bit
- Node.js 20 or newer
- Internet connection

## Run from source

1. Install Node.js from https://nodejs.org/
2. Extract this ZIP.
3. Open the extracted `dragon-browser-windows` folder.
4. In File Explorer, click the address bar, type `cmd`, and press Enter.
5. Run:

```bat
npm install
npm start
```

## Build a Windows installer

In the same Command Prompt window, run:

```bat
npm run dist
```

When the build completes, find the installer in the `release` folder. It will be named similar to `Dragon-Browser-Setup-1.1.0.exe`.

You need to build on Windows for the most reliable Windows installer output. This ZIP is source code, not a precompiled EXE installer.

## Browser extensions\n\nOpen **Extensions** in the sidebar and choose **Add extension folder**. Select an extracted extension directory containing `manifest.json`. Dragon Browser remembers the folder and loads the extension on future launches. Packed `.crx` files and direct Chrome Web Store installation are not supported. Electron supports only a subset of Chrome extension APIs, so many extensions may not work; only install extensions from sources you trust.\n\n## Community theme sharing

To test a local marketplace server, open a second Command Prompt in the project folder and run:

```bat
npm run server
```

Then in Dragon Browser, open **Community** and connect to `http://localhost:3030`.

For sharing between other people's PCs over the internet, deploy the server to an HTTPS host with persistent storage. Before public launch, add account authentication, moderation/reporting, upload scanning, rate limits, quotas, backups and a takedown process.

## Prototype limitations

This is an early development build, not a production-hardened browser. Private browsing, robust downloads, password management, sync, extension support, safe browsing, secure permission management, crash recovery and automatic updates are not implemented yet. Review Electron security guidance and thoroughly test before using it for sensitive browsing.


## Automated Windows build

GitHub Actions builds the Windows installer automatically whenever a commit is pushed to `main`. Open the repository's **Actions** tab, select **Build Dragon Browser for Windows**, open the latest successful run, and download the `Dragon-Browser-Windows-Installer` artifact. Extract the ZIP to get the `.exe` installer. Build artifacts are retained for 14 days.

## macOS build

The macOS build produces a `.dmg` installer and a `.zip` app archive for both Intel (x64) and Apple silicon (arm64) Macs. On a Mac, install Node.js 20 or newer, then run `npm install` and `npm run dist:mac`. The generated files are in `release/`. Open the DMG and drag Dragon Browser into Applications. The in-app uninstall option moves the app bundle to the Trash.

The automated macOS workflow builds both architectures. These builds are not signed or notarised by Apple; macOS may display a security warning until the app is signed and notarised.

## Automated macOS build

GitHub Actions builds the macOS DMG and ZIP on pushes to `main`. Open the Actions tab, select **Build Dragon Browser for macOS**, open the latest successful run, and download the `Dragon-Browser-macOS` artifact. Artifacts are retained for 14 days.


## Official website

Visit the Dragon Browser website: https://david2637.github.io/Dragon-browser/ . The site is published from the `docs/` folder using GitHub Pages.


## Automatic update notifications

Packaged desktop builds check GitHub for the latest successful build for the same operating system when the browser starts and every six hours. If a newer successful build is available, Dragon Browser shows a desktop notification that opens the matching GitHub Actions run, where you can download the installer. Updates are detected and announced; they are not silently installed. GitHub Actions artifacts are temporary and currently expire after 14 days.

Desktop update checks compare the installed source commit with the latest successful operating-system build on the repository's `main` branch.


## Automatic in-app updates

New desktop builds are published as a rolling GitHub Release after all three desktop build jobs succeed. Dragon Browser checks the release on startup and every six hours. When an update is available, it asks before downloading. Choosing **Update later** downloads nothing and asks again after 24 hours. Choosing **Download update** downloads it; when ready, the browser asks to restart and install. The installer updates the existing app and is configured to preserve the user's browser profile. Linux automatic updates are enabled for the AppImage build; the Debian package must be updated through its package installer. macOS automatic updates require a properly signed app build.
