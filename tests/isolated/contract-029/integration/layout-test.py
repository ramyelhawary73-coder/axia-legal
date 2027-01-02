"""Local style templates must preserve every paragraph and never retain prior inputs."""
import importlib.util
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from docx import Document

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
from review_pdf import ReviewPDF

spec = importlib.util.spec_from_file_location("review_export", root / "export.py")
export = importlib.util.module_from_spec(spec)
spec.loader.exec_module(export)


def check(folder):
    # Test literal slot-like values and escaping, including adjacent punctuation.
    for n, tag in [(0, "عينة"), (6, "اختبار & AXIA_SLOT_3_END <نص> "), (6, "اختبار & AXIA_SLOT_4_END <نص>"), (6, "تمويل & AXIA_SLOT_0_END")]:
        rows = list(export.layout(dict(
            revision=n + 1, number=tag, warning="مسودة غير معتمدة",
            sections=[dict(title="العنوان", text=f"{i} < > & {tag}") for i in range(n)])))
        path = folder / "result.docx"
        export.fill_word(path, rows)
        export.write_word(folder / "plain.docx", rows)
        with ZipFile(path) as fast, ZipFile(folder / "plain.docx") as original:
            assert fast.namelist() == original.namelist()
            for key in original.namelist():
                assert fast.read(key) == original.read(key), key
        doc = Document(path)
        assert [p.text for p in doc.paragraphs] == [r.text for r in rows[2:]]
        assert doc.sections[0].header.paragraphs[0].text == rows[0].text
        assert doc.sections[0].footer.paragraphs[0].text == rows[1].text
    assert "اختبار" not in doc.paragraphs[1].text
    print("PASS empty and six-section Word, all ZIP parts match, literal placeholders and XML escaping")


with TemporaryDirectory() as work:
    folder = Path(work)
    export.prepare_styles(folder)
    export.__file__ = str(folder / "export.py")
    check(folder)

# The direct PDF path must not drop the middle of a paragraph at a page break.
with TemporaryDirectory() as work:
    folder = Path(work)
    marker = [f"AX{i:04d}" for i in range(210)]
    text = " ".join(f"بند اختبار بالعربية {s}" for s in marker)
    rows = list(export.layout(dict(warning="مسودة تجريبية", number="123", revision=8,
                                  sections=[dict(title="بنود اختبار", text=text)])))
    pdf = ReviewPDF()
    pdf.convert(folder, rows)
    result = subprocess.check_output(["pdftotext", "-layout", str(folder / "review.pdf"), "-"]).decode()
    pages = [p for p in result.split("\f") if p.strip()]
    assert len(pages) >= 2
    assert all("تجريبية" in p and "R8" in p for p in pages)
    assert all(result.count(s) == 1 for s in marker)
    try:
        pdf.convert(folder, [*rows, export.Row(chr(0x10fffd))])
    except ValueError as error:
        assert "Unrepresentable" in str(error)
    else:
        raise AssertionError("Missing glyph accepted")
    print("PASS PDF page breaks,", len(marker), "unique markers, repeated warning, unsupported glyph rejected")

# Negative control: keep identical paragraph text while stripping only the Word
# whitespace metadata. Download validation must detect the damaged XML.
with TemporaryDirectory() as work:
    import json
    from base64 import b64encode
    from io import BytesIO

    model = dict(number="TEST-029", revision=8, warning="نسخة غير معتمدة",
                 sections=[dict(title=f"البند {i}", text="فقرة اختبار") for i in range(6)])
    model["sections"][-1]["text"] += " "
    folder = Path(work)
    export.prepare_styles(folder)
    export.__file__ = str(folder / "export.py")
    original = folder / "stress.docx"
    export.fill_word(original, list(export.layout(model)))
    damaged = BytesIO()
    with ZipFile(original) as source, ZipFile(damaged, "w") as target:
        for key in source.namelist():
            data = source.read(key)
            if key == "word/document.xml":
                assert data.count(b' xml:space="preserve"') == 1
                data = data.replace(b' xml:space="preserve"', b'')
            target.writestr(key, data)
    for content, valid in [(original.read_bytes(), True), (damaged.getvalue(), False)]:
        payload = json.dumps({**model, "docx": b64encode(content).decode()})
        run = subprocess.run([sys.executable, str(root / "integration/check-word.py")],
                             input=payload, text=True, capture_output=True, check=False)
        assert (run.returncode == 0) is valid, run.stderr
        if not valid:
            assert "AssertionError" in run.stderr
    print("PASS intact downloaded Word accepted, missing xml:space rejected with identical text")

# The reusable ZIP contains no mutable runs or output from earlier revisions.
with TemporaryDirectory() as work:
    folder = Path(work)
    export.prepare_styles(folder)
    export.__file__ = str(folder / "export.py")
    export.style_package.cache_clear()
    rows = list(export.layout(dict(number="CASE-99", revision=7, warning="اختبار",
                    sections=[dict(title="قالب", text="PRIVATE-MARK-"+str(i)) for i in range(6)])))
    source = folder/f"styles-{len(rows)}.docx"
    static, slots, _ = export.style_package(source)
    with ZipFile(BytesIO(static)) as archive:
        assert not set(archive.namelist()).intersection(name for name, _ in slots)
    assert len(slots) == 3
    export.fill_word(folder/"a.docx", rows)
    export.fill_word(folder/"b.docx", [r._replace(text="طلب مستقل") for r in rows])
    with ZipFile(folder/"b.docx") as result:
        assert not result.testzip()
        assert len(set(result.namelist())) == len(result.namelist())
        assert all(b"PRIVATE-MARK" not in result.read(name) for name in result.namelist())
    assert export.style_package.cache_info().hits == 2
    assert export.style_package.cache_info().currsize == 1
    print("PASS shared styles exclude mutable XML, no retained case markers or duplicate ZIP entries")
