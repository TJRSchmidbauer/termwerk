#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Baut aus docs/anleitung.md die gestaltete PDF-Fassung der Termwerk-Anleitung.

Aufruf im Repo-Wurzelordner:  python3 docs/design/build-design-pdf.py
Voraussetzungen: pandoc, poppler-utils, Node mit playwright (Chromium).
Die Schriften werden aus index.html uebernommen (SIL Open Font License, siehe THIRD_PARTY_NOTICES.md).
"""
import base64, html, json, pathlib, re, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
DOCS = ROOT / 'docs'
OUT = DOCS / 'anleitung.pdf'
TMP = pathlib.Path(tempfile.mkdtemp())

faces = ''.join(re.findall(r"@font-face\{[^}]*\}", (ROOT / 'index.html').read_text(encoding='utf-8')))
md = (DOCS / 'anleitung.md').read_text(encoding='utf-8').split('\n---\n', 1)[1]
frag = subprocess.run(['pandoc', '-f', 'gfm', '-t', 'html5', '--wrap=none'], input=md, capture_output=True, text=True, check=True).stdout
frag = frag.replace('src="images/', f'src="file://{DOCS}/images/')
frag = re.sub(r'<p><img src="([^"]+)" alt="([^"]*)" ?/?></p>',
              lambda m: f'<figure class="{"hoch" if m[1].endswith("handy.png") else ""}"><img src="{m[1]}" alt=""><figcaption>{m[2]}</figcaption></figure>', frag)
frag = re.sub(r'<blockquote>(.*?)</blockquote>', r'<aside>\1</aside>', frag, flags=re.S)

chapters, toc = [], []
for part in re.split(r'(?=<h2 id=)', frag)[1:]:
    m = re.match(r'<h2 id="([^"]*)">(.*?)</h2>', part, flags=re.S)
    cid, title = m[1], re.sub(r'<[^>]+>', '', m[2])
    n = re.match(r'^(\d+|Anhang [A-Z]:?)\s+(.*)$', title)
    num, name = (n[1].rstrip(':'), n[2]) if n else ('', title)
    label = num if num.startswith('Anhang') else f'Kapitel {num}'
    toc.append((label, name, cid))
    chapters.append(f'<section class="chapter" id="{cid}"><div class="kicker">{label}</div><h2>{name}</h2>{part[m.end():]}</section>')

pf = pathlib.Path(__file__).parent / 'pages.json'
pages = json.loads(pf.read_text()) if pf.exists() else {}
toc_html = ''.join(f'<li><a href="#{i}"><span class="tk">{k}</span><span>{t}</span><span class="tp">{pages.get(i, "")}</span></a></li>' for k, t, i in toc)

css = '''
@page{size:A4;margin:20mm 18mm;@bottom-left{content:"Termwerk · Anleitung";font:8pt "Atkinson Hyperlegible Next";color:#6a625b}
@bottom-right{content:counter(page);font:8pt "Atkinson Hyperlegible Next";color:#6a625b}}
@page cover{margin:0;@bottom-left{content:none}@bottom-right{content:none}}
*{box-sizing:border-box}html{font:10.5pt/1.5 "Atkinson Hyperlegible Next",sans-serif;color:#2E2A28;-webkit-print-color-adjust:exact}body{margin:0}
h1,h2,h3{font-family:"Space Grotesk",sans-serif;line-height:1.2;break-after:avoid}a{color:#A0502C;text-decoration:none}
code{background:#f5ece1;padding:0 4px;border-radius:3px;font-size:9.5pt}
.cover{page:cover;break-after:page;height:297mm;padding:28mm 22mm;background:#FBF4EC;position:relative}
.mark{display:flex;align-items:center;gap:10px;font:600 18pt "Space Grotesk"}
.mark b{background:#2E2A28;color:#FBF4EC;border-radius:8px;padding:4px 9px}
.mark b i{color:#F6B48F;font-style:normal}
.cover h1{font-size:60pt;margin:48mm 0 6mm;letter-spacing:-.02em}
.sub{font-size:15pt;max-width:135mm;margin:0 0 14mm}
.cover img{width:100%;border:1px solid #d9d0c4;border-radius:10px}
.meta{position:absolute;left:22mm;bottom:30mm;font-size:10pt}
.bar{position:absolute;left:0;right:0;bottom:0;height:16mm;display:flex}.bar i{flex:1}
.front{break-after:page}.front h2{font-size:24pt;margin:0 0 8mm}
.toc{list-style:none;padding:0;margin:0}.toc li{border-top:1px solid #d9d0c4}
.toc a{display:flex;gap:12px;padding:6px 0;color:#2E2A28}.tk{width:26mm;flex:none;color:#A0502C;font:600 9pt "Space Grotesk"}.tp{margin-left:auto;color:#6a625b}
.chapter{break-before:page}.kicker{color:#A0502C;font:600 10pt "Space Grotesk"}
.chapter h2{font-size:22pt;margin:1mm 0 6mm;padding-bottom:3mm;border-bottom:3px solid #F6B48F}
.chapter h3{font-size:13pt;margin:7mm 0 2mm}p{margin:0 0 3mm}li{margin-bottom:1mm}
table{width:100%;border-collapse:collapse;font-size:9.3pt;margin:3mm 0 5mm}
th{background:#2E2A28;color:#FBF4EC;text-align:left;padding:5px 7px}td{padding:5px 7px;border-bottom:1px solid #d9d0c4;vertical-align:top}tr{break-inside:avoid}
aside{border-left:4px solid #E8836B;padding:1mm 0 1mm 5mm;margin:4mm 0;break-inside:avoid}aside p{margin:0}
figure{margin:4mm 0 5mm;text-align:center;break-inside:avoid}figure img{max-width:100%;max-height:92mm;border:1px solid #d9d0c4;border-radius:8px}
figure.hoch img{max-height:52mm}figcaption{font-size:8.5pt;color:#6a625b;margin-top:2mm}
ul li input{margin-right:2mm}
.back{margin-top:14mm;border-top:3px solid #F6B48F;padding-top:4mm;font-size:9pt;color:#6a625b}
'''

doc = f'''<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Termwerk – Anleitung</title><style>{faces}{css}</style></head><body>
<section class="cover"><div class="mark"><b>ts<i>.</i></b> Termwerk</div><h1>Anleitung</h1>
<p class="sub">Algebra zum Anfassen: Bedienung, Üben, Textaufgaben, QR-Codes und Beamer-Ansicht für den Mathematikunterricht.</p>
<img src="file://{DOCS}/images/blatt.png" alt="">
<div class="meta">Stand: 23.12.2026 · Tobias Schmidbauer · tjrschmidbauer.github.io/termwerk</div>
<div class="bar"><i style="background:#FBF4EC"></i><i style="background:#F6B48F"></i><i style="background:#E8836B"></i><i style="background:#2E2A28"></i></div></section>
<section class="front"><h2>Inhalt</h2><ol class="toc">{toc_html}</ol></section>
{''.join(chapters)}
<p class="back">Termwerk ist ein privates Projekt von Tobias Schmidbauer (MIT-Lizenz). Code und Teile der Texte, auch diese Anleitung, entstanden mit Unterstützung von KI-Assistenten. Die Seite ist ein privates Angebot und steht in keinem Zusammenhang mit einem Dienstherrn oder einer Schule. Die Bilder sind Bildschirmfotos der laufenden Anwendung. Schriften: Space Grotesk und Atkinson Hyperlegible Next (SIL Open Font License 1.1).</p>
</body></html>'''
src = TMP / 'anleitung.html'
src.write_text(doc, encoding='utf-8')
js = f'''const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://{src}');await p.evaluate(()=>document.fonts.ready);
await p.pdf({{path:'{OUT}',preferCSSPageSize:true,printBackground:true}});await b.close()}})();'''
subprocess.run(['node', '-e', js], check=True, cwd=ROOT)

found = {}
n = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', str(OUT)], capture_output=True, text=True).stdout)[1])
for pg in range(3, n + 1):
    lines = [l.strip() for l in subprocess.run(['pdftotext', '-f', str(pg), '-l', str(pg), str(OUT), '-'], capture_output=True, text=True).stdout.splitlines()]
    for label, name, cid in toc:
        if label in lines and cid not in found:
            found[cid] = pg
if found != pages:
    pf.write_text(json.dumps(found))
    if '--second' not in sys.argv:
        subprocess.run([sys.executable, __file__, '--second'], check=True)
        sys.exit()
print('ok', OUT, n, 'Seiten', len(found), 'von', len(toc), 'im Inhalt')
