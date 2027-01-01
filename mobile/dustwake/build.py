"""Fill www/ with the files the phone app carries, and nothing else. No network is needed to play."""
import pathlib
import shutil
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parent.parent / "tools"))
www = HERE / "www"
shutil.rmtree(www, ignore_errors=True)
www.mkdir()
print("lib:", ", ".join(__import__("bundle-dustwake").bundle(www)))
# the app opens www/index.html; the game keeps its own folder so its imports still work
(www / "index.html").write_text('<!doctype html><meta charset="utf-8"><title>Dustwake</title><style>html{background:#160b06}</style>'
    '<script>location.replace("dustwake/index.html")</script>\n', encoding="utf-8")
