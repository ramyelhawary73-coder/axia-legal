"""Build both review artifacts from the same stored, validated revision on loopback."""
import json
import base64
import os
from pathlib import Path
import select
import shutil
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


def render(data, profile, renderer=None):
    global doc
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
        if renderer:
            renderer.convert(folder)
        else:
            subprocess.run(["soffice", "-env:UserInstallation=" + profile.as_uri(),
                            "--headless", "--convert-to", "pdf", "--outdir", directory,
                            str(folder / "review.docx")], check=True, capture_output=True, timeout=60)
        return {ext: base64.b64encode((folder / ("review." + ext)).read_bytes()).decode("ascii")
                          for ext in ("docx", "pdf")}


def serve():
    global doc
    # Keep the rendering engine warm, never reuse document handles or file paths.
    with tempfile.TemporaryDirectory() as directory:
        profile = Path(directory) / "profile"
        home = Path.home()
        if home.name in {".axia-029-fonts-3149", ".axia-029-fonts-3150"}:
            # Copy only fontconfig indexes. Keep all files and writable state process-local.
            target = Path(directory) / ".cache" / "fontconfig"
            target.mkdir(parents=True, mode=0o700)
            for index in (home / ".cache" / "fontconfig").glob("*-*.cache-[0-9]*"):
                if index.is_file() and not index.is_symlink():
                    shutil.copyfile(index, target / index.name)
        os.environ["HOME"] = directory
        renderer = None
        if os.environ.get("LIBREOFFICE_PROGRAM"):
            from officekit import Renderer
            renderer = Renderer(os.environ["LIBREOFFICE_PROGRAM"], profile)
        try:
            # Prime the DOCX import and PDF filters only on an idle local test worker.
            # A request already in the pipe always takes precedence.
            if (renderer and home.name in {".axia-029-fonts-3149", ".axia-029-fonts-3150"}
                    and not select.select([sys.stdin], [], [], 4)[0]):
                render({"warning": "اختبار محلي", "number": "0", "revision": 0, "sections": []},
                       profile, renderer)
            for raw in sys.stdin:
                try:
                    print(json.dumps(render(json.loads(raw), profile, renderer)), flush=True)
                except Exception:
                    print("null", flush=True)
                    break
                finally:
                    doc = None
                    raw = None
        finally:
            if renderer:
                renderer.close()


if __name__ == "__main__":
    if "--worker" in sys.argv:
        serve()
        # The dedicated child has already closed the kit and temporary profile.
        # Avoid running LibreOffice native static destructors again at Python exit.
        os._exit(0)
    else:
        with tempfile.TemporaryDirectory() as directory:
            print(json.dumps(render(json.load(sys.stdin), Path(directory) / "profile")))
