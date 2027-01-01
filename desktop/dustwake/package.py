"""Build the portable Dustwake folder for Steam from the pinned official Electron archive."""
import argparse
import hashlib
import pathlib
import shutil
import sys
import urllib.request
import zipfile

VERSION = "45.7.0"
HASH = {
    "win32": "911cf1d9f6f0af55971f53a3e316b5c22706eaba6c54095f976446932c3cfd82",
    "linux": "12d485d751fd7b301898d7186704f8826e639d9d246be12edc7f3bb0090e768d",
}
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / "tools"))
bundle = __import__("bundle-dustwake").bundle

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--target", choices=HASH, default="win32")
    parser.add_argument("--output", type=pathlib.Path, required=True, help="New or empty destination directory")
    parser.add_argument("--archive", type=pathlib.Path, help="Use a previously downloaded official ZIP")
    args = parser.parse_args()
    file = f"electron-v{VERSION}-{args.target}-x64.zip"
    out = args.output.resolve()
    out.mkdir(parents=True, exist_ok=True)
    if any(out.iterdir()):
        parser.error(f"{out} must be empty")
    archive = args.archive or (out.parent / file)
    if not archive.exists():
        with urllib.request.urlopen(f"https://github.com/electron/electron/releases/download/v{VERSION}/{file}", timeout=90) as src:
            with archive.with_suffix(".partial").open("wb") as target:
                shutil.copyfileobj(src, target)
        archive.with_suffix(".partial").replace(archive)
    with archive.open("rb") as src:
        actual = hashlib.file_digest(src, "sha256").hexdigest()
    if actual != HASH[args.target]:
        parser.error(f"Runtime archive SHA-256 mismatch: {actual}")
    with zipfile.ZipFile(archive) as source:
        for entry in source.infolist():
            entry_path = out / entry.filename
            if out not in entry_path.resolve().parents:
                parser.error(f"Invalid runtime ZIP entry {entry.filename}")
            source.extract(entry, path=out)
            if args.target == "linux":
                mode = (entry.external_attr >> 16) & 0o777
                if mode:
                    entry_path.chmod(mode)
    ext = ".exe" if args.target == "win32" else ""
    launch = out / ("Dustwake" + ext)
    (out / ("electron" + ext)).rename(launch)
    (out / "resources/default_app.asar").unlink(missing_ok=True)
    app = out / "resources/app"
    app.mkdir(parents=True)
    for name in ("package.json", "main.cjs"):
        shutil.copyfile(HERE / name, app / name)
    shutil.copyfile(ROOT / "dustwake/icon.png", app / "icon.png")
    bundle(app / "game")
    (out / "PLAY.txt").write_text("DUSTWAKE\nRun Dustwake" + ext + " from this folder. Keep the whole folder together.\n"
        "F11 or Alt+Enter: window or full screen. Escape or START: pause.\n"
        "--windowed starts in a window. --low starts on the lowest picture setting.\n"
        "It needs no network. Best times are kept on this computer.\n", encoding="utf-8")
    print(f"Packaged {launch} (Electron {VERSION}, {args.target} x64)")
if __name__ == "__main__":
    main()
