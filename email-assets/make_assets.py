# Builds the optimised images used in the GetMyAgency email template.
# Demo screenshots are Kieran's own Elm Lite demos only.
import os, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = "/workspace/getmyagency/graphics/demos/"
A = "/workspace/getmyagency/shop/assets/"

def out(n): return os.path.join(HERE, n)

# Full logo lockup: the shop's SVG mark plus the GETMYAGENCY wordmark, on the dark brand background.
svg = open(os.path.join(A, "logo.svg")).read()
html = f"""<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:I;src:url('file://{A}bold.ttf');font-weight:700}}
html,body{{margin:0;padding:0;background:#0d0e10}}
.l{{width:220px;height:44px;display:flex;align-items:center;gap:10px;font:700 21px/1 I,Arial,sans-serif;letter-spacing:-.3px;color:#fff}}
svg{{width:40px;height:40px;flex:none}} em{{font-style:normal;color:#ffda17}}
</style></head><body><div class="l">{svg}<span>GETMY<em>AGENCY</em></span></div></body></html>"""
with tempfile.TemporaryDirectory() as d:
    p = os.path.join(d, "logo.html"); open(p, "w").write(html)
    png = os.path.join(d, "logo.png")
    subprocess.run(["google-chrome","--headless=new","--no-sandbox","--disable-gpu","--hide-scrollbars",
                    "--allow-file-access-from-files","--force-device-scale-factor=2","--window-size=220,44",
                    f"--screenshot={png}", "file://"+p], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60)
    im = Image.open(png).convert("RGB")
    im.quantize(colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(out("getmyagency-logo.png"), optimize=True)

def rounded(im, r):
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0,0,im.size[0]-1,im.size[1]-1), radius=r, fill=255)
    return m

def browser(name, dest, mobile=None):
    # Canvas 1200 wide, cream backdrop, desktop browser window and optional phone.
    W, H = 1200, 790
    c = Image.new("RGB", (W, H), (247,245,239))
    d = ImageDraw.Draw(c)
    # yellow accent panel behind the window
    d.rectangle((0, 520, W, H), fill=(255,218,23))

    desk = Image.open(SRC + name + "-d.png").convert("RGB")
    dw = 1056 if mobile else 1104
    dh = round(dw * 900 / 1440)
    bar = 42
    x = 48 if mobile else 48
    y = 44
    win = Image.new("RGB", (dw, dh + bar), (13,14,16))
    wd = ImageDraw.Draw(win)
    for i, col in enumerate([(255,218,23),(247,245,239),(110,110,112)]):
        wd.ellipse((20+i*24, 15, 32+i*24, 27), fill=col)
    win.paste(desk.resize((dw, dh), Image.Resampling.LANCZOS), (0, bar))

    sh = Image.new("RGBA", c.size, (0,0,0,0))
    ImageDraw.Draw(sh).rounded_rectangle((x, y+12, x+dw, y+dh+bar+12), radius=16, fill=(0,0,0,90))
    sh = sh.filter(ImageFilter.GaussianBlur(14))
    c = Image.alpha_composite(c.convert("RGBA"), sh)
    c.paste(win, (x,y), rounded(win, 14))

    if mobile:
        ph = Image.open(SRC + name + "-m.png").convert("RGB")
        # top portion of the mobile screenshot
        mh = 540
        mw = round(mh * ph.width / ph.height)
        phone = Image.new("RGB", (mw+14, mh+14), (13,14,16))
        phone.paste(ph.resize((mw,mh), Image.Resampling.LANCZOS), (7,7))
        px, py = W - (mw+14) - 28, H - (mh+14) - 28
        sh = Image.new("RGBA", c.size, (0,0,0,0))
        ImageDraw.Draw(sh).rounded_rectangle((px,py+10,px+phone.width,py+phone.height+10), radius=26, fill=(0,0,0,130))
        c = Image.alpha_composite(c, sh.filter(ImageFilter.GaussianBlur(12)))
        c.paste(phone, (px,py), rounded(phone,24))
    c = c.convert("RGB").resize((1040, 685), Image.Resampling.LANCZOS)
    c.save(out(dest), "JPEG", quality=72, optimize=True, progressive=False, subsampling=2)

browser("white-rose-repointing-dewsbury", "demo-white-rose-repointing.jpg", True)
browser("cm-fencing-landscaping-launceston", "demo-cm-fencing.jpg")
browser("mb-carpentry-interiors-sandy", "demo-mb-carpentry.jpg", True)
browser("church-plumbing-heating-wallington", "demo-church-plumbing.jpg")
browser("lcs-driveways-garden-services-daventry", "demo-lcs-driveways.jpg")

# Product cover
p = Image.open(os.path.join(A,"blueprint.png")).convert("RGB")
p.save(out("blueprint-cover.jpg"), "JPEG", quality=82, optimize=True)

for f in sorted(os.listdir(HERE)):
    if f.endswith((".png",".jpg")):
        im=Image.open(out(f)); print(f, im.size, os.path.getsize(out(f)))
