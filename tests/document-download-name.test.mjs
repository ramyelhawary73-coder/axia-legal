import assert from "node:assert/strict";
import test from "node:test";
import { documentDownloadName } from "../src/lib/document-download-name.ts";

test("document download uses the stored format and a browser-safe filename", () => {
  const id = "12345678-9012-1234-1234-abcdefabcdef";
  assert.equal(documentDownloadName(id, "AXIA UAT — مستند وهمي", "office/case/file.txt", "text/plain"), "AXIA-document-12345678.txt");
  assert.equal(documentDownloadName(id, "Letter.PDF", "office/case/file.pdf", "application/pdf"), "Letter.pdf");
  assert.equal(documentDownloadName(id, "Photo", "office/case/file.jpeg", "image/jpeg"), "Photo.jpeg");
  assert.equal(documentDownloadName(id, "Memo", "office/case/file", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"), "Memo.docx");
  assert.equal(documentDownloadName(id, "../bad%20name", "office/case/file.html", "text/plain"), "AXIA-document-12345678.txt");
});
