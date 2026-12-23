# Dustwake | Steam candidate

**Short description (draft):** Something under the sand is listening. Cross six chapters of desert by staying on the rock and making the noise somewhere else, in a creature feature where every board, boulder and stick of dynamite is physics.

**About (draft):** The truck is dead and Kelso Wells is five hundred metres away over open sand. The things under it cannot see you, but they hear everything. Vault the gaps. Throw a radio the wrong way. Hold a town on stilts for as long as the stilts hold. Build bridges out of scrap with a tool that lifts engines, and raft a lake of quicksand on whatever floats. Drop a water tower on one, a boulder on two, and outrun three in an ore cart with a rifle in your hands. Then there is Old Mother, who has heard dynamite before and spits it back. Third person or first, whenever you like. Plus Holdout: the town after dark, in waves.

## Build and test

1. On Windows with Python 3.12: `python desktop/dustwake/package.py --target win32 --output dist/Dustwake`. The folder is portable; keep it together. The runtime is the official Electron archive, pinned and checked by SHA-256.
2. `dist/Dustwake/Dustwake.exe`. It starts full screen and needs no network. F11 or Alt+Enter: window. `--windowed`, `--low`.
3. `node desktop/dustwake/smoke.cjs dist/Dustwake/Dustwake.exe` starts the packaged program and plays a few seconds of it. The workflow *Dustwake desktop candidate* does both on every pull request and keeps the folder as a download for 30 days.
4. By hand, before anything goes to Steam: a clean Windows 10 and 11, a laptop with no graphics card, 1080p, 1440p and an ultrawide, a real pad (plugged in late, pulled out in the middle), Alt+Tab, a cold start with the network off, and best times still there after a restart.

## Depot and store

- `python desktop/dustwake/steampipe.py --appid YOUR_APP_ID --depot YOUR_WINDOWS_DEPOT_ID --content dist/Dustwake --scripts steam-scripts --preview` writes the SteamPipe scripts. Launch option: `Dustwake.exe`. Remove `--preview` when the upload is wanted; it never sets a branch live.
- Store tags to consider: Action, Survival, Physics, Puzzle, First-Person, Third Person, Creature. Single player; full controller support only once it has been checked with a real pad. No achievements, cloud saves or Steam Input are wired up. Do not claim Steam Deck or a minimum spec before measuring.
- Content survey: people are swallowed whole and thrown about, creatures burst, no human gore.
- The name: search the store and trademark registers for DUSTWAKE before paying for the app. The creatures are ours and are called dredgers; keep the film that everybody will think of out of the store text and tags.
- `Dustwake.exe` still carries Electron's own file icon (the window and taskbar have ours): set it with `rcedit` on Windows before the upload.
- Pictures: `node desktop/dustwake/store.cjs <folder>` takes eight 1920×1080 captures of play, the four store capsules, the library capsule and hero, and the logo on nothing, all from the game itself and at the sizes Steam lists. Look at each one before it goes up; a person who draws key art will do the capsules better.
- Trailer: `node desktop/dustwake/trailer.cjs <folder>` films and mixes it, 41 seconds, the game's own sound. It is slow without a graphics card; with one, ask for `--size 1920x1080 --quality high`.
- The client icon still has to be made. Price, date and publisher are the owner's.
- The store page has to be public as Coming Soon for at least two weeks before release, and the build is reviewed separately.

References: [release process](https://partner.steamgames.com/doc/store/releasing), [artwork](https://partner.steamgames.com/doc/store/assets), [SteamPipe](https://partner.steamgames.com/doc/sdk/uploading).
