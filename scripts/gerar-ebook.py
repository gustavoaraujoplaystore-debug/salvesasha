"""Gera o PDF do ebook «21 Dias com Deus» a partir de src/content/dias21.ts.

Uso:
  bun -e 'import {dias21} from "./src/content/dias21.ts"; console.log(JSON.stringify(dias21))' > /tmp/ebook/dias.json
  python3 scripts/gerar-ebook.py /tmp/ebook/dias.json ebook/21-dias-com-deus.pdf
Depois, volte a carregar o ficheiro no armazenamento privado «ebooks».
"""
import json, sys
from reportlab.lib.pagesizes import A5
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, PageBreak, NextPageTemplate, KeepTogether

D = "/usr/share/fonts/truetype/dejavu/"
pdfmetrics.registerFont(TTFont("Serif", D + "DejaVuSerif.ttf"))
pdfmetrics.registerFont(TTFont("Serif-Bold", D + "DejaVuSerif-Bold.ttf"))
pdfmetrics.registerFont(TTFont("Serif-Italic", D + "DejaVuSerif-Italic.ttf"))
pdfmetrics.registerFont(TTFont("Sans", D + "DejaVuSans.ttf"))
pdfmetrics.registerFont(TTFont("Sans-Bold", D + "DejaVuSans-Bold.ttf"))

TINTA = HexColor("#1E2F4A"); OURO = HexColor("#A9772B"); SUAVE = HexColor("#7A6F63")
CREME = HexColor("#FBF6EC"); CAIXA = HexColor("#F3E9D6")
W, H = A5

def fundo(c, d):
    c.saveState(); c.setFillColor(CREME); c.rect(0, 0, W, H, fill=1, stroke=0); c.restoreState()

def capa(c, d):
    fundo(c, d)
    c.saveState(); c.setStrokeColor(OURO); c.setLineWidth(1)
    c.rect(10 * mm, 10 * mm, W - 20 * mm, H - 20 * mm, fill=0, stroke=1); c.restoreState()

def pagina(c, d):
    fundo(c, d)
    c.saveState(); c.setFont("Sans", 7.5); c.setFillColor(SUAVE)
    c.drawString(16 * mm, 9 * mm, "21 Dias com Deus")
    c.drawRightString(W - 16 * mm, 9 * mm, str(d.page)); c.restoreState()

def st(name, **k):
    base = dict(fontName="Serif", fontSize=9.6, leading=14, textColor=TINTA)
    base.update(k); return ParagraphStyle(name, **base)

corpo = st("corpo", spaceAfter=4.5)
oracao = st("oracao", fontName="Serif-Italic", leading=14, spaceAfter=2.5)
rotulo = st("rotulo", fontName="Sans-Bold", fontSize=7.5, leading=10, textColor=OURO, spaceBefore=7, spaceAfter=3)
dia_n = st("dia", fontName="Sans-Bold", fontSize=8, leading=10, textColor=OURO)
tema = st("tema", fontName="Serif-Bold", fontSize=20, leading=25, spaceBefore=3)
sub = st("sub", fontName="Serif-Italic", fontSize=11, leading=15, textColor=SUAVE, spaceAfter=4)
ref = st("ref", fontName="Sans", fontSize=8.5, leading=12, textColor=SUAVE, spaceAfter=6)
caixa = st("caixa", backColor=CAIXA, borderPadding=(7, 8, 8, 8), leftIndent=8, rightIndent=8, spaceBefore=6, spaceAfter=10)

def esc(t): return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

def main(src, out):
    dias = json.load(open(src, encoding="utf-8"))
    doc = BaseDocTemplate(out, pagesize=A5, title="21 Dias com Deus", author="21 Dias com Deus",
                          leftMargin=16 * mm, rightMargin=16 * mm, topMargin=13 * mm, bottomMargin=15 * mm)
    f = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="f", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    doc.addPageTemplates([PageTemplate("capa", [f], onPage=capa), PageTemplate("pagina", [f], onPage=pagina)])
    c = lambda n, **k: st(n, alignment=TA_CENTER, **k)
    s = [NextPageTemplate("pagina"), Spacer(1, 45 * mm),
         Paragraph("DEVOCIONAL", c("c0", fontName="Sans-Bold", fontSize=8.5, textColor=OURO)),
         Spacer(1, 8 * mm),
         Paragraph("21 Dias<br/>com Deus", c("c1", fontName="Serif-Bold", fontSize=34, leading=41)),
         Spacer(1, 8 * mm),
         Paragraph("Leitura, oração e reflexão<br/>para cada dia da sua caminhada", c("c2", fontName="Serif-Italic", fontSize=11.5, leading=17, textColor=SUAVE)),
         PageBreak(),
         Paragraph("Como usar este devocional", tema), Spacer(1, 4 * mm),
         Paragraph("Este é um caminho de 21 dias. Cada dia traz um tema, uma passagem bíblica para ler na sua Bíblia, uma reflexão, uma oração e uma pequena prática.", corpo),
         Paragraph("Reserve alguns minutos, de preferência sempre no mesmo horário. Leia sem pressa. Se perder um dia, não desista: retome de onde parou.", corpo),
         Paragraph("Você não precisa começar perfeito. Precisa apenas começar.", oracao),
         Paragraph("OS 21 DIAS", rotulo)]
    for d in dias:
        s.append(Paragraph(f'<font name="Sans-Bold" color="#A9772B">{d["numero"]:02d}</font>&nbsp;&nbsp;{esc(d["tema"])}', st("idx", fontSize=9.5, leading=14.5)))
    for d in dias:
        s.append(PageBreak())
        s += [Paragraph(f'DIA {d["numero"]}', dia_n), Paragraph(esc(d["tema"]), tema), Paragraph(esc(d["subtitulo"]), sub),
              Paragraph("Leitura: " + esc(d["referencia"]), ref)]
        s.append(Paragraph("REFLEXÃO", rotulo))
        s += [Paragraph(esc(p), corpo) for p in d["reflexao"]]
        s.append(KeepTogether([Paragraph("ORAÇÃO", rotulo)] + [Paragraph(esc(p), oracao) for p in d["oracao"]]))
        if d.get("pergunta"):
            s.append(KeepTogether([Paragraph("PARA PENSAR", rotulo), Paragraph(esc(d["pergunta"]), corpo)]))
        s.append(KeepTogether([Paragraph("PRÁTICA DE HOJE", rotulo), Paragraph(esc(d["pratica"]), caixa)]))
    doc.build(s)

main(sys.argv[1], sys.argv[2])
