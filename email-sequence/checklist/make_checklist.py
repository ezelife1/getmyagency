from pathlib import Path
import subprocess, html

root=Path(__file__).resolve().parent.parent
A="/workspace/getmyagency/shop/assets/"
groups=[
 ("Before you build",[
  "Skip the business if it already has a live website.",
  "Check for duplicates before you build.",
  "Make sure you have photos of at least 7 distinct finished jobs.",
  "Skip businesses with tracking-only phone numbers.",
 ]),
 ("Build and layout",[
  "Start from a finished master template, not from scratch.",
  "Check the single page has every section: header and logo, hero, about, services, gallery, reviews, areas covered, contact and footer.",
  "Give the hero a strong headline and a contact button.",
  "Check each service and photo matches the trade and the business name is right.",
  "Check the photos and service wording before the owner sees the demo.",
 ]),
 ("Photos, reviews and privacy",[
  "Use 4 or 6 distinct finished-work photos in the gallery. Never leave one photo on its own.",
  "Make sure the About photo isn't oversized.",
  "Use only genuine, verified customer reviews.",
  "Never show a private home address.",
  "Never guess social media links.",
 ]),
 ("Phone and final checks",[
  "Check the site is mobile-friendly.",
  "Scroll past the main image. The logo should stay visible and the floating contact buttons should appear.",
  "Check all contact links.",
  "Tap Call and WhatsApp on mobile. Check the number before you dial or send anything.",
  "Check the link preview uses the business's own 1200 × 630 image.",
  "Repeat these checks on the published address before you share the demo.",
 ]),
]
svg=Path(A+"logo.svg").read_text()
n=0
blocks=[]
for title,items in groups:
 rows=""
 for it in items:
  n+=1
  rows+=f'<li><span class="box"></span><span class="num">{n:02d}</span><span>{html.escape(it)}</span></li>'
 blocks.append(f'<section><h2>{title}</h2><ol>{rows}</ol></section>')
assert n==20

doc=f"""<!doctype html><html lang="en-GB"><head><meta charset="utf-8">
<title>The 20-point Demo Checklist | GetMyAgency</title>
<style>
@font-face{{font-family:I;src:url('file://{A}regular.ttf');font-weight:400}}
@font-face{{font-family:I;src:url('file://{A}bold.ttf');font-weight:700}}
@page{{size:A4;margin:0}}
*{{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
html,body{{width:210mm;height:297mm;font-family:I,Arial,sans-serif;color:#0d0e10;background:#f7f5ef}}
.page{{width:210mm;height:297mm;display:flex;flex-direction:column;overflow:hidden}}
header{{background:#0d0e10;color:white;padding:9mm 12mm 7mm;border-bottom:2mm solid #ffda17}}
.brand{{display:flex;align-items:center;gap:3mm;font-weight:700;font-size:13pt;letter-spacing:-.2px;justify-content:space-between}}
.left{{display:flex;align-items:center;gap:2.5mm}}
.brand svg{{width:9mm;height:9mm}}
.brand em,h1 em{{font-style:normal;color:#ffda17}}
.tag{{font-size:8pt;letter-spacing:1.5px;text-transform:uppercase;color:#ffda17;font-weight:700}}
h1{{font-size:31pt;line-height:1.02;letter-spacing:-1.3px;margin-top:6mm;font-weight:700}}
.sub{{margin-top:2mm;font-size:11pt;line-height:1.45;color:#e6e4dc}}
main{{padding:6mm 12mm 0;display:flex;flex-direction:column;justify-content:space-between;gap:3mm;flex:1}}
section{{background:#fff;border:0.3mm solid #e3e0d5;border-radius:2.5mm;padding:3.3mm 4.5mm 1.2mm}}
h2{{font-size:10.5pt;letter-spacing:-.1px;margin-bottom:2mm;display:flex;align-items:center;gap:2mm}}
h2:before{{content:"";display:inline-block;width:3mm;height:3mm;background:#ffda17;border-radius:.6mm}}
ol{{list-style:none}}
li{{display:flex;gap:2.5mm;align-items:flex-start;font-size:9.6pt;line-height:1.3;margin-bottom:2.8mm}}
.box{{flex:none;width:3.5mm;height:3.5mm;border:0.35mm solid #0d0e10;border-radius:.7mm;margin-top:.1mm;background:#fff}}
.num{{flex:none;font-size:7.8pt;font-weight:700;color:#77756d;width:4.5mm;padding-top:.3mm}}
footer{{margin:5mm 12mm 8mm;display:flex;justify-content:space-between;align-items:center;background:#0d0e10;color:#fff;padding:4mm 5mm;border-radius:2.5mm;font-size:8.5pt}}
footer b{{letter-spacing:.2px}}footer em{{font-style:normal;color:#ffda17}}
footer a{{color:#ffda17;text-decoration:none}}
</style></head><body><div class="page">
<header><div class="brand"><div class="left">{svg}<span>GETMY<em>AGENCY</em></span></div><div class="tag">Free checklist</div></div>
<h1>The 20-point <em>Demo Checklist</em></h1>
<p class="sub">What I check before a demo goes to an owner.</p></header>
<main>{"".join(blocks)}</main>
<footer><span><b>GETMY<em>AGENCY</em></b></span><span>Kieran from GetMyAgency</span><a href="https://getmyagency.co.uk/shop/">getmyagency.co.uk</a></footer>
</div></body></html>"""
p=root/"checklist"/"demo-checklist.html"
p.write_text(doc)
out=root/"repo"/"free"/"demo-checklist.pdf"
subprocess.run(["google-chrome","--headless=new","--no-sandbox","--disable-gpu","--allow-file-access-from-files","--no-pdf-header-footer","--print-to-pdf="+str(out),p.as_uri()],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=60)
subprocess.run(["pdftoppm","-png","-r","130",str(out),str(root/"preview"/"demo-checklist")],check=True)
print(out,out.stat().st_size)
