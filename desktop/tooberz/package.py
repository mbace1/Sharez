"""Build the portable desktop payload using the pinned official Electron archive."""
import argparse
import hashlib
import pathlib
import shutil
import struct
import urllib.request
import zipfile
import zlib

VERSION = "45.7.0"
HASH = {
    "win32": "911cf1d9f6f0af55971f53a3e316b5c22706eaba6c54095f976446932c3cfd82",
    "linux": "12d485d751fd7b301898d7186704f8826e639d9d246be12edc7f3bb0090e768d",
}
HERE = pathlib.Path(__file__).resolve().parent
SOURCE = HERE.parent.parent / "tooberz"

def icon(dest):
    # A life ring over deep river blue; generated PNG avoids a build dependency.
    n = 96
    def rgb(x, y):
        dx, dy = x-47.5, (y-47.5)*1.12
        r = (dx*dx+dy*dy)**.5
        if 21 < r < 39:
            return (250, 230, 196) if abs(dx)<7 or abs(dy)<7 else (242, 105, 78)
        return (21, 64, 77) if y<53 else (19, 84, 89)
    raw = b"".join(b"\0"+b"".join(bytes(rgb(x,y)) for x in range(n)) for y in range(n))
    def chunk(tag, data):
        return struct.pack(">I", len(data))+tag+data+struct.pack(">I", zlib.crc32(tag+data))
    dest.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">2I5B",n,n,8,2,0,0,0)) +
                     chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))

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
    launch = out / ("Tooberz" + ext)
    (out / ("electron" + ext)).rename(launch)
    (out / "resources/default_app.asar").unlink(missing_ok=True)
    app = out / "resources/app"
    game = app / "game"
    game.mkdir(parents=True)
    for name in ("package.json", "main.cjs"):
        shutil.copyfile(HERE / name, app / name)
    icon(app / "icon.png")
    html = (SOURCE / "index.html").read_text(encoding="utf-8")
    hub = '<script type="module" src="../hub/shell.js"></script>'
    if html.count(hub) != 1:
        parser.error("Expected one Sharez hub loader")
    (game / "index.html").write_text(html.replace(hub, ""), encoding="utf-8")
    for name in ("style.css", "front.css", "LICENSE"):
        if (SOURCE / name).is_file():
            shutil.copyfile(SOURCE / name, game / name)
    for name in ("js", "vendor", "font"):
        shutil.copytree(SOURCE / name, game / name)
    (out / "PLAY.txt").write_text("TOOBERZ | LAST CALL FLOAT CLUB\nRun Tooberz" + ext +
        " from this folder. Keep the whole folder together.\nF11 or Alt+Enter: fullscreen. Use Escape to pause a race.\n"
        "Local couch racing and Daily Rush work offline. No online matchmaking.\nLaunch with --compatible-3d if your PC has trouble with WebGL.\n", encoding="utf-8")
    print(f"Packaged {launch} (Electron {VERSION}, {args.target} x64)")
if __name__ == "__main__":
    main()
