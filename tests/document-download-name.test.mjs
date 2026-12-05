import assert from "node:assert/strict";
import test from "node:test";
import { documentContentDisposition, documentDownloadName } from "../src/lib/document-download-name.ts";

test("document download uses the stored format and a browser-safe filename", () => {
  const id = "12345678-9012-1234-1234-abcdefabcdef";
  assert.equal(documentDownloadName(id, "AXIA UAT — مستند وهمي", "office/case/file.txt", "text/plain"), "AXIA UAT — مستند وهمي.txt");
  assert.equal(documentDownloadName(id, "Letter.PDF", "office/case/file.pdf", "application/pdf"), "Letter.pdf");
  assert.equal(documentDownloadName(id, "Photo", "office/case/file.jpeg", "image/jpeg"), "Photo.jpeg");
  assert.equal(documentDownloadName(id, "Memo", "office/case/file", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"), "Memo.docx");
  assert.equal(documentDownloadName(id, "../bad%20name", "office/case/file.html", "text/plain"), ".._bad%20name.txt");
});


test("Unicode attachment headers round-trip Arabic, spaces and literal percent signs", () => {
  const filename = "مذكرة 50% (نسخة).pdf";
  const attachment = documentContentDisposition(filename, false);
  assert.match(attachment, /^attachment; filename\*=UTF-8''/);
  assert.equal(decodeURIComponent(attachment.split("''")[1]), filename);
  assert.match(documentContentDisposition(filename, true), /^inline;/);
});
