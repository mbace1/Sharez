"""Put the Dustwake icon into the Android project that `npx cap add android` made. Needs Pillow."""
import pathlib
from PIL import Image, ImageDraw

HERE = pathlib.Path(__file__).resolve().parent
art = Image.open(HERE.parent.parent / "dustwake/icon.png").convert("RGBA")
n = 0
for f in (HERE / "android/app/src/main/res").glob("mipmap-*/ic_launcher*.png"):
    size = Image.open(f).size
    im = art.resize(size, Image.LANCZOS)
    if f.stem.endswith("round"):
        mask = Image.new("L", (size[0] * 4, size[1] * 4), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, *mask.size), fill=255)
        im.putalpha(mask.resize(size, Image.LANCZOS))
    im.save(f)
    n += 1
print(f"{n} icons")
