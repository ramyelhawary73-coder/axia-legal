import test from "node:test";
import assert from "node:assert/strict";
import { normalizeArabic, extractLawReference, extractSearchTerms, scoreDocument, selectBestChunks } from "../src/lib/rajih/retrieval-ranking.ts";

test("ranking normalizes Arabic digits, diacritics and orthography without changing the source", () => {
  assert.equal(normalizeArabic("إجْرَاءَات ١٧٤/۲۰۲۵"), "اجراءات 174 2025");
  assert.deepEqual(extractLawReference("القانون رقم ١٧٤ لسنة ٢٠٢٥"), {number:"174",year:"2025"});
  assert.deepEqual(extractSearchTerms("ما هو القانون رقم 174 لسنة 2025 بشأن التلبس"), ["التلبس","بشأن"]);
});
test("ranking respects named law and does not substitute another year", () => {
  const document = {title:"القانون رقم 174 لسنة 2025",version:"نسخة منشورة"};
  const prompt = "القانون رقم 174 لسنة 2025";
  assert.ok(scoreDocument(document,prompt,extractLawReference(prompt))>=20);
  assert.equal(scoreDocument({...document,title:"القانون رقم 174 لسنة 2024"},prompt,extractLawReference(prompt)),0);
});
test("ranking preserves matching, stable order and explicit fallback rules", () => {
  const chunks = [
    {id:"b",chunk_index:2,content:"نص بشأن التلبس"},
    {id:"a",chunk_index:1,content:"نص بشأن التلبس"},
    {id:"c",chunk_index:3,content:"نص آخر"},
  ];
  assert.deepEqual(selectBestChunks(chunks,"التلبس",false).map(c=>c.id),["a","b"]);
  assert.deepEqual(selectBestChunks(chunks,"اختبارغيرموجود",false),[]);
  assert.deepEqual(selectBestChunks(chunks,"اختبارغيرموجود",true).map(c=>c.id),["a","b","c"]);
});
