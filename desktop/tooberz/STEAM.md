# Tooberz: Last Call Float Club | Steam candidate

**Short description (draft):** Grab a tube and make a mess of someone else's float trip. Race up to three friends down the rapids, slingshot out of their wake, and try to reach the finish with your dignity mostly intact.

**About (draft):** Eight floppy regulars. Two bad decisions for rivers. On Original River, read the current and steal speed by slipping into a rival's wake. At Dam Break, time the spillway or take the slow way around. Couch races support one to four local players and CPU rivals. Grab a rival, paddle away for leverage, then let go to toss them overboard. Hop free if they grab you first. Float Cup keeps the same crew for three heats and crowns the points leader, with joint winners on ties. Daily Rush is a solo run on a shared UTC schedule with local personal bests. Keyboard and gamepad supported. There is no online matchmaking or online leaderboard.

## Build and smoke-test

1. Build on Windows with Python 3.12: `python desktop/tooberz/package.py --target win32 --output dist/Tooberz`. The output is portable. Keep the whole directory together. The release commit pins and checks the official Electron ZIP.
2. Run `dist/Tooberz/Tooberz.exe`. The game runs offline without the Sharez site; F11 or Alt+Enter toggles fullscreen. Native Steamworks features are not required for this local game and are not currently integrated.
3. Check clean Windows 10/11 installs, including a lower-spec iGPU, 720p/1080p/high-DPI, fullscreen transitions, a full four-player session with physical gamepads, reconnect during a race, and personal-best persistence across relaunch. Check silent cold launch with no network. Do not list a hardware minimum or Steam Deck compatibility until measured, and do not claim Steam Input or Remote Play Together until verified on Steam.

## Depot and store

- Use the real Steam AppID and Windows depot ID to generate VDFs: `python desktop/tooberz/steampipe.py --appid YOUR_APP_ID --depot YOUR_WINDOWS_DEPOT_ID --content dist/Tooberz --scripts steam-scripts --preview`. Configure the Windows x64 launch option as `Tooberz.exe`, and preview the file mapping with SteamCMD using the generated app VDF. Remove `--preview` when authorized to upload, then assign the build to a private passworded test branch in Steamworks. The generator never sets a branch live.
- Store draft: Racing, Local Multiplayer, Party Game, Physics, Split/shared input accurately described as shared screen, not split-screen. Do not claim online features or Steam-specific controller certification. Complete the content survey accurately: slapstick paddle hits and giant soda cans (no alcohol since v20); confirm all other disclosures and rights for final shipping assets before signing. Keep publisher name, price, release date and territories unset until approved.
- Prepare the four store capsules (920×430, 462×174, 1232×706, 748×896), the required library assets and client icons, at least five genuine gameplay captures at 1920×1080+, and a gameplay-first trailer. Capsule artwork shows the game logo and art only.
- Submit store presence before submitting the build. After Valve approval, the Coming Soon page must be public at least two weeks before release. Nothing in this repo workflow submits, uploads to Steam, changes a listing, or releases a build.

References: [Steam release process](https://partner.steamgames.com/doc/store/releasing), [artwork requirements](https://partner.steamgames.com/doc/store/assets), [SteamPipe](https://partner.steamgames.com/doc/sdk/uploading).
