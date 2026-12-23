# Dustwake on a phone

Two ways, from the same files.

**From the web.** Open the page, add it to the home screen. It starts full screen from its own icon, and after the first visit it starts with no signal.

**As an app** (Capacitor 9). Needs Node 24, JDK 21 and Android Studio 2026.1.4 or later; for iPhone a Mac with Xcode.

```sh
cd mobile/dustwake
npm install
python3 build.py                 # fills www/ from dustwake/ and lib/
npx cap add android              # once; makes android/ (not committed)
python3 icons.py                 # its icon (pip install pillow)
npx cap open android             # or: cd android && ./gradlew assembleDebug
npx cap add ios && npx cap open ios
```

The workflow *Dustwake Android candidate* builds a test APK on every pull request and keeps it for 30 days. It is a debug build: fine to put on your own phone, not for a store.

Before a store release: the `appId` in `capacitor.config.json` is a placeholder and can never be changed after the first upload, so choose it first. Then a signing key, a signed release bundle (`./gradlew bundleRelease`), store pictures, a privacy page (the game collects and sends nothing), the age questionnaire, and an iPhone build made on a Mac.
