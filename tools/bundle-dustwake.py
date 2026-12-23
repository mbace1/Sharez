"""Copy the parts of Dustwake that run into a folder, for the desktop and phone builds.

The game is dustwake/ plus the three files it borrows from lib/. Both keep their
places next to each other, so every relative import still works. The launcher button
(hub/shell.js) stays behind: a packaged game has no launcher to go back to.
"""
import pathlib
import re
import shutil

HERE = pathlib.Path(__file__).resolve().parent.parent
GAME, LIB = HERE / "dustwake", HERE / "lib"
HUB = '<script type="module" src="../hub/shell.js"></script>'

def bundle(dest):
    dest = pathlib.Path(dest)
    out = dest / "dustwake"
    out.mkdir(parents=True)
    html = (GAME / "index.html").read_text(encoding="utf-8")
    if html.count(HUB) != 1:
        raise SystemExit("Expected one Sharez hub loader in dustwake/index.html")
    (out / "index.html").write_text(html.replace(HUB, ""), encoding="utf-8")
    for name in ("style.css", "app.webmanifest", "icon.png", "icon-192.png"):
        shutil.copyfile(GAME / name, out / name)
    for name in ("js", "vendor", "fonts"):
        shutil.copytree(GAME / name, out / name)
    (out / "models").mkdir()
    for f in sorted((GAME / "models").glob("*.glb")):
        shutil.copyfile(f, out / "models" / f.name)
    # only what the game imports from lib/, and what those import
    todo, done = set(), set()
    for f in (GAME / "js").rglob("*.js"):
        todo |= set(re.findall(r"from '(?:\.\./)+lib/([\w.-]+)'", f.read_text(encoding="utf-8")))
    (dest / "lib").mkdir()
    while todo:
        n = todo.pop()
        done.add(n)
        text = (LIB / n).read_text(encoding="utf-8")
        (dest / "lib" / n).write_text(text, encoding="utf-8")
        todo |= set(re.findall(r"from '\./([\w.-]+)'", text)) - done
    return sorted(done)

if __name__ == "__main__":
    import sys
    print("lib:", ", ".join(bundle(sys.argv[1])))
