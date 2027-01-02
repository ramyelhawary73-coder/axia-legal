"""Inspect files received by Chromium from the fixture, independent of the renderer."""
from pathlib import Path
from zipfile import ZipFile
import os
from docx import Document
from pypdf import PdfReader
import subprocess
import re
import unicodedata

out = Path(os.environ["AXIA_029_OUTPUT"])
revision = int(os.getenv("AXIA_SAMPLE_REVISION", "4"))
word = out / f"AX-DOC-029-R{revision}-TEST.docx"
pdf = word.with_suffix(".pdf")
with ZipFile(word) as z:
    assert z.testzip() is None
    assert not any("vbaProject" in p for p in z.namelist())
    for p in z.namelist():
        if p.endswith(".rels"):
            assert b'TargetMode="External"' not in z.read(p)
doc = Document(word)
assert all("w:bidi" in p._p.xml for p in doc.paragraphs if p.text)
assert "غير معتمدة" in doc.sections[0].header.paragraphs[0].text
assert f"R{revision}" in doc.sections[0].footer.paragraphs[0].text
word_text = "\n".join(p.text for p in doc.paragraphs)
print("PASS DOCX RTL, no macros or external relationships, header warning and revision", revision)
def normalized(text):
    return re.sub(r"[\s\u200e\u200f\u202a-\u202e\u0640]", "", unicodedata.normalize("NFKC",text))
for path in [pdf,out/"print-test.pdf"]:
    pages=PdfReader(path).pages
    assert len(pages)==1, (path.name,len(pages))
    for page in pages:
        assert abs(float(page.mediabox.width)-595.3)<2
        assert abs(float(page.mediabox.height)-841.9)<2
    result = subprocess.check_output(["pdftotext","-layout",str(path),"-"]).decode()
    for item in ["شركة المثال","نسخ الدليل","ترجمة الدليل","25000","القاهرة","بالتفاوض","ملحق المواصفات"]:
        assert normalized(item) in normalized(word_text),item
        assert normalized(item) in normalized(result),(path.name,item)
    for item in ["حفظ مراجعة","أرشفة","مراجعة راجح","{{","الإسكندرية","الجيزة"]:
        assert normalized(item) not in normalized(result+word_text),item
    for page_text in result.strip().strip("\f").split("\f"):
        assert normalized("غير معتمدة") in normalized(page_text),path.name
    print("PASS",path.name,len(pages),"A4, searchable Arabic, two rights, warning, amount, no editor controls")
