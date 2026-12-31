"""Package only the ten original review copies. Never put the resulting file in public or git."""
from base64 import b64encode
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import json
import os
import sys
from xml.etree import ElementTree as ET
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
delivery, output = (Path(arg).resolve() for arg in sys.argv[1:])
if output.is_relative_to(root):
    raise ValueError("Use a private output directory outside the repository")
os.umask(0o077)
output.mkdir(exist_ok=True)
checks = dict(line.split("  ", 1)[::-1] for line in (delivery/"SHA256SUMS").read_text().splitlines())


def verified(name):
    data = (delivery/name).read_bytes()
    if sha256(data).hexdigest() != checks[name]:
        raise ValueError(name)
    return data


def rows(book, n):
    sheet = ET.fromstring(book.read(f"xl/worksheets/sheet{n}.xml"))
    for row in sheet.findall(".//{*}row"):
        yield [cell.findtext("{*}v", "") for cell in row]


register = verified("AXIA-Legal-Document-Register.xlsx")
if sha256(register).hexdigest() != "564562414e68385dfc3e5d57f9721529a30503e8593f8304b3cfe35f85e11ffd":
    raise ValueError("Unexpected register version")
with ZipFile(BytesIO(register)) as book:
    records = [dict(id=r[1], group=r[2], title=r[3], priority=r[4], sources=r[5].split("; "))
               for r in rows(book, 1) if len(r)>5 and r[1].startswith("AX-DOC-")]
    sources = {r[1]:r[2] for r in rows(book, 2) if len(r)>2 and r[1] in {f"S{i:02}" for i in range(1,11)}}

cards = json.loads(verified("cards.json"))
drafts = {}
for row in records:
    key = row["id"]
    if row["priority"] != "دفعة 1":
        continue
    files = {fmt:verified(f"drafts/{key}.{fmt}") for fmt in ("docx","pdf")}
    with ZipFile(BytesIO(files["docx"])) as word:
        doc = ET.fromstring(word.read("word/document.xml"))
        paragraphs = ["".join(p.itertext()) for p in doc.findall(".//{*}p")]
    card = cards[key]
    if not (paragraphs[0] == card["title"] == row["title"] and not card["import_ready"]
            and card["status"] == "draft" and files["pdf"].startswith(b"%PDF-")):
        raise ValueError(key)
    drafts[key] = dict(version=card["version"], paragraphs=paragraphs,
                       files={fmt:b64encode(b).decode() for fmt,b in files.items()})

if len(records)!=72 or len(sources)!=10 or len(drafts)!=10 or set(drafts)!=set(cards):
    raise ValueError("Incomplete review pack")
payload = json.dumps(drafts, ensure_ascii=False, separators=(",",":")).encode()
(output/"review.json").write_bytes(payload)
index = dict(sha256=sha256(payload).hexdigest(), sources=sources, records=records)
(root/"src/lib/legal-templates/register.json").write_text(json.dumps(index,ensure_ascii=False,indent=2)+"\n")
