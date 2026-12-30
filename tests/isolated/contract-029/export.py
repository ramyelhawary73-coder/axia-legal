"""Build both review artifacts from the same stored, validated revision on loopback."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Mm, Pt, RGBColor


def line(text, size=13, color="19293D", bold=False, paragraph=None):
    p = paragraph if paragraph is not None else doc.add_paragraph()
    p._p.get_or_add_pPr().append(OxmlElement("w:bidi"))
    p.paragraph_format.line_spacing = 1.18
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.keep_with_next = bold
    r = p.add_run(text)
    r.font.name, r.font.size, r.bold = "Arial", Pt(size), bold
    r.font.color.rgb = RGBColor.from_string(color)
    props = r._r.get_or_add_rPr()
    props.rFonts.set(qn("w:cs"), "Arial")
    for name, value in (("rtl", "1"), ("bCs", str(int(bold))), ("szCs", str(size * 2))):
        element = OxmlElement("w:" + name)
        element.set(qn("w:val"), value)
        props.append(element)


data = json.load(sys.stdin)
doc = Document()
doc.core_properties.author = "AXIA Legal"
sec = doc.sections[0]
sec.page_width, sec.page_height = Mm(210), Mm(297)
sec.left_margin = sec.right_margin = Mm(20)
sec.top_margin = sec.bottom_margin = Mm(23)
line(data["warning"], 11, "953F28", True, sec.header.paragraphs[0])
line("AXIA LEGAL    /    AX-DOC-029    /    v0.1    /    R" + str(data["revision"]),
     10, "815C18", False, sec.footer.paragraphs[0])
line("مسودة عقد خدمات تقنية", 21, bold=True)
line("ملف " + data["number"] + "     |     مراجعة " + str(data["revision"]), 11)
for section in data["sections"]:
    line(section["title"], 14, "795519", True)
    line(section["text"])
line("المصدر والسريان والحقوق بانتظار مراجعة محامٍ مصري مختص.", 11, "953F28")
with tempfile.TemporaryDirectory() as directory:
    folder = Path(directory)
    doc.save(folder / "review.docx")
    subprocess.run(["soffice", "-env:UserInstallation=" + (folder / "profile").as_uri(),
                    "--headless", "--convert-to", "pdf", "--outdir", directory,
                    str(folder / "review.docx")], check=True, capture_output=True, timeout=60)
    import base64
    print(json.dumps({ext: base64.b64encode((folder / ("review." + ext)).read_bytes()).decode("ascii")
                      for ext in ("docx", "pdf")}))
