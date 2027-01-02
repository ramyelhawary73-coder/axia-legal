// Offline packaging only. Inputs and the persistent key never belong in git.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, sep } from "node:path";
import { brotliCompressSync, constants } from "node:zlib";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import assert from "node:assert/strict";

const [root, keyFile, ...indices] = process.argv.slice(2);
const key = Buffer.from(readFileSync(keyFile,"utf8").trim(),"base64");
assert.equal(key.length,32);
const catalog = Object.create(null);
const chunks = [];
let length = 4;
function seal(id, raw) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm",key,nonce);
  cipher.setAAD(Buffer.from(id));
  const data = brotliCompressSync(raw,{params:{[constants.BROTLI_PARAM_QUALITY]:4}});
  const enc = Buffer.concat([cipher.update(data),cipher.final()]);
  const tag = cipher.getAuthTag();
  const check = createDecipheriv("aes-256-gcm",key,nonce);
  check.setAAD(Buffer.from(id));
  check.setAuthTag(tag);
  assert(Buffer.concat([check.update(enc),check.final()]).equals(data));
  return Buffer.concat([nonce,tag,enc]);
}
let batch = [];
function flush() {
  const id = String(length);
  const sealed=seal(id,Buffer.concat(batch.map(item=>item.raw)));
  let offset=0;
  for (const {code, raw, entry} of batch) {
    catalog[code]={entry,at:length,size:sealed.length,offset,bytes:raw.length};
    offset+=raw.length;
  }
  chunks.push(sealed);
  length+=sealed.length;
  batch=[];
}
for (const file of indices) {
  for(const [code,row] of Object.entries(JSON.parse(readFileSync(file,"utf8")))){
    assert(/^AX-[A-Z0-9-]+$/.test(code),code);
    const path=resolve(root,decodeURIComponent(row.files.docx));
    assert(path.startsWith(resolve(root)+sep)&&path.endsWith(".docx"));
    const raw=readFileSync(path);
    assert.equal(raw.readUInt16BE(0),0x504b);
    const entry={...row,paragraphs:[row.paragraphs[0]],files:{docx:code}};
    assert(!Object.hasOwn(catalog,code) && !batch.some(row=>row.code===code),code);
    batch.push({code,raw,entry});
    if(batch.length===64)flush();
  }
}
if(batch.length)flush();
assert.equal(Object.keys(catalog).length,2594);
const header=Buffer.alloc(4);
header.writeUInt32BE(length);
writeFileSync('private-assets/forms.axia',Buffer.concat([header,...chunks,seal("index",Buffer.from(JSON.stringify(catalog)))]));
console.log(Object.keys(catalog).length,length);
