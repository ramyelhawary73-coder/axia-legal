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
from collections import namedtuple
from functools import lru_cache
from io import BytesIO
from zipfile import ZipFile, ZIP_DEFLATED


Row = namedtuple("Row", "text size color bold", defaults=(13, "19293D", False))


def layout(data):
    yield Row(data["warning"], 11, "953F28", True)
    yield Row("AXIA LEGAL    /    AX-DOC-029    /    v0.1    /    R" + str(data["revision"]), 10, "815C18")
    yield Row("مسودة عقد خدمات تقنية", 21, bold=True)
    yield Row("ملف " + data["number"] + "     |     مراجعة " + str(data["revision"]), 11)
    for section in data["sections"]:
        yield Row(section["title"], 14, "795519", True)
        yield Row(section["text"])
    yield Row("المصدر والسريان والحقوق بانتظار مراجعة محامٍ مصري مختص.", 11, "953F28")


def line(doc, row, paragraph=None):
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn
    from docx.shared import Pt, RGBColor
    text, size, color, bold = row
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


def write_word(path, rows):
    from docx import Document
    from docx.shared import Mm
    doc = Document()
    doc.core_properties.author = "AXIA Legal"
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Mm(210), Mm(297)
    sec.left_margin = sec.right_margin = Mm(20)
    sec.top_margin = sec.bottom_margin = Mm(23)
    line(doc, rows[0], sec.header.paragraphs[0])
    line(doc, rows[1], sec.footer.paragraphs[0])
    for row in rows[2:]:
        line(doc, row)
    doc.save(path)


def prepare_styles(target):
    # Only fixed styles and numbered XML text runs. No saved case or document.
    for count in (0, 6):
        rows = layout(dict(warning="", revision=0, number="", sections=[dict(title="", text="")] * count))
        slots = [row._replace(text=f"AXIA_SLOT_{i}_END") for i, row in enumerate(rows)]
        write_word(target / f"styles-{len(slots)}.docx", slots)


@lru_cache(maxsize=2)
def style_package(source):
    # Cache only build-time styles. Never pass document rows or output bytes here.
    static = BytesIO()
    slots = []
    with ZipFile(source) as template, ZipFile(static, "w", ZIP_DEFLATED, compresslevel=1) as fixed:
        order = template.namelist()
        for name in order:
            data = template.read(name)
            if name in ("word/document.xml", "word/header1.xml", "word/footer1.xml"):
                slots.append((name, data))
            else:
                fixed.writestr(name, data)
    return static.getvalue(), tuple(slots), tuple(order)


def fill_word(path, rows):
    import re
    source = Path(__file__).with_name(f"styles-{len(rows)}.docx")
    if not source.is_file():
        return write_word(path, rows)
    seen = []

    def fill(match):
        pos = int(match[1])
        seen.append(pos)
        value = rows[pos].text
        if any(ord(c) < 32 or ord(c) in (65534, 65535) for c in value):
            raise ValueError("Invalid XML text")
        # Match python-docx's handling of leading and trailing spaces.
        tag = b'<w:t xml:space="preserve">' if value.strip() != value else b"<w:t>"
        text = value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        return tag + text.encode("utf-8") + b"</w:t>"

    # A single substitution pass prevents user text from being interpreted as a slot.
    static, slots, order = style_package(source)
    path.write_bytes(static)
    with ZipFile(path, "a", ZIP_DEFLATED, compresslevel=1) as output:
        for name, part in slots:
            output.writestr(name, re.sub(rb"<w:t>AXIA_SLOT_([0-9]+)_END</w:t>", fill, part))
        # Keep the source central directory order and one copy of every part.
        output.filelist.sort(key=lambda entry: order.index(entry.filename))
    if sorted(seen) != list(range(len(rows))):
        raise ValueError("Unexpected review template")


def render(data, profile, renderer=None):
    rows = list(layout(data))
    with tempfile.TemporaryDirectory() as directory:
        folder = Path(directory)
        direct = renderer and os.getenv("AXIA_PDF_029") == "pango"
        (fill_word if direct else write_word)(folder / "review.docx", rows)
        if direct:
            renderer.convert(folder, rows)
        elif renderer:
            renderer.convert(folder)
        else:
            subprocess.run(["soffice", "-env:UserInstallation=" + profile.as_uri(),
                            "--headless", "--convert-to", "pdf", "--outdir", directory,
                            str(folder / "review.docx")], check=True, capture_output=True, timeout=60)
        return {ext: base64.b64encode((folder / ("review." + ext)).read_bytes()).decode("ascii")
                          for ext in ("docx", "pdf")}


def serve():
    # Keep the rendering engine warm, never reuse document handles or file paths.
    with tempfile.TemporaryDirectory() as directory:
        profile = Path(directory) / "profile"
        home = Path.home()
        if os.getenv("AXIA_PDF_029") != "pango" and home.name in {".axia-029-fonts-3149", ".axia-029-fonts-3150"}:
            # Copy only fontconfig indexes. Keep all files and writable state process-local.
            target = Path(directory) / ".cache" / "fontconfig"
            target.mkdir(parents=True, mode=0o700)
            for index in (home / ".cache" / "fontconfig").glob("*-*.cache-[0-9]*"):
                if index.is_file() and not index.is_symlink():
                    shutil.copyfile(index, target / index.name)
        os.environ["HOME"] = directory
        renderer = None
        if os.getenv("AXIA_PDF_029") == "pango":
            config = Path(__file__).with_name("review-fonts.conf")
            if config.is_file():
                os.environ["FONTCONFIG_FILE"] = str(config)
            from review_pdf import ReviewPDF
            renderer = ReviewPDF()
        elif os.environ.get("LIBREOFFICE_PROGRAM"):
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
