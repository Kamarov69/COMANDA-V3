# Gera os ícones do Android (mipmap-*) a partir de icon.png (na mesma pasta deste arquivo).
# Uso: python3 gerar_icones.py <pasta res do Android>   (precisa de: pip install pillow)
# O workflow do GitHub chama: python3 gerar_icones.py android/app/src/main/res
from PIL import Image, ImageDraw
import os, sys

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "icon.png")
OUT = sys.argv[1] if len(sys.argv) > 1 else "android-res"
art = Image.open(SRC).convert("RGB")

LEGACY = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
ADAPT = {k: round(v * 108 / 48) for k, v in LEGACY.items()}  # 108dp

def rounded(img, radius_frac):
    s = img.size[0]
    m = Image.new("L", (s * 4, s * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, s * 4 - 1, s * 4 - 1], radius=int(s * 4 * radius_frac), fill=255)
    out = img.convert("RGBA")
    out.putalpha(m.resize((s, s), Image.LANCZOS))
    return out

def circle(img):
    s = img.size[0]
    m = Image.new("L", (s * 4, s * 4), 0)
    ImageDraw.Draw(m).ellipse([0, 0, s * 4 - 1, s * 4 - 1], fill=255)
    out = img.convert("RGBA")
    out.putalpha(m.resize((s, s), Image.LANCZOS))
    return out

for d, px in LEGACY.items():
    folder = os.path.join(OUT, f"mipmap-{d}")
    os.makedirs(folder, exist_ok=True)
    a = art.resize((px, px), Image.LANCZOS)
    rounded(a, 0.22).save(os.path.join(folder, "ic_launcher.png"))
    # redondo: arte reduzida sobre fundo preto, recortada em círculo
    base = Image.new("RGB", (px, px), (0, 0, 0))
    inner = round(px * 0.84)
    base.paste(art.resize((inner, inner), Image.LANCZOS), ((px - inner) // 2, (px - inner) // 2))
    circle(base).save(os.path.join(folder, "ic_launcher_round.png"))

for d, px in ADAPT.items():
    folder = os.path.join(OUT, f"mipmap-{d}")
    # ícone adaptativo: a arte ocupa 60% do quadro (zona segura) sobre fundo preto
    fg = Image.new("RGBA", (px, px), (0, 0, 0, 0))
    inner = round(px * 0.60)
    fg.paste(art.resize((inner, inner), Image.LANCZOS), ((px - inner) // 2, (px - inner) // 2))
    fg.save(os.path.join(folder, "ic_launcher_foreground.png"))

v26 = os.path.join(OUT, "mipmap-anydpi-v26")
os.makedirs(v26, exist_ok=True)
xml = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
'''
for n in ("ic_launcher.xml", "ic_launcher_round.xml"):
    open(os.path.join(v26, n), "w").write(xml)

vals = os.path.join(OUT, "values")
os.makedirs(vals, exist_ok=True)
open(os.path.join(vals, "ic_launcher_background.xml"), "w").write(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#000000</color>\n</resources>\n')
print("ícones gerados em", os.path.abspath(OUT))
