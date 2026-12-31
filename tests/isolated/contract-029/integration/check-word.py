"""Check the real downloaded DOCX against the stored stress revision and Word whitespace rules."""
from base64 import b64decode
from io import BytesIO
import json
import sys
from xml.etree import ElementTree as ET
from zipfile import ZipFile

sample = json.load(sys.stdin)
ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
space = "{http://www.w3.org/XML/1998/namespace}space"
with ZipFile(BytesIO(b64decode(sample["docx"], validate=True))) as doc:
    assert doc.testzip() is None
    body = ET.fromstring(doc.read("word/document.xml"))
    footer = ET.fromstring(doc.read("word/footer1.xml"))
    header = ET.fromstring(doc.read("word/header1.xml"))
    assert "".join(footer.itertext()).endswith("R" + str(sample["revision"]))
    assert "غير معتمدة" in "".join(header.itertext())
    lines = body.findall(".//" + ns + "t")
    assert sample["number"] in lines[1].text
    expected = [s[key] for s in sample["sections"] for key in ("title", "text")]
    assert [line.text for line in lines[2:-1]] == expected
    # Stress data deliberately ends with a space. An empty check cannot pass.
    assert expected[-1].endswith(" ")
    assert all(line.get(space) == "preserve" for line in lines if line.text != line.text.strip())
