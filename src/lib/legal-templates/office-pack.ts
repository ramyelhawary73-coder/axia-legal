import { createDecipheriv } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { brotliDecompressSync } from "node:zlib";
import type { ReviewCopies } from "@/components/contract-register";

type Entry = { entry: ReviewCopies[string]; at: number; size: number; offset: number; bytes: number };

export async function openOfficePack(key: Buffer) {
  const pack = await readFile(join(process.cwd(), "private-assets", "forms.axia"));
  function unseal(id: string, block: Buffer) {
    const cipher = createDecipheriv("aes-256-gcm", key, block.subarray(0, 12));
    cipher.setAAD(Buffer.from(id));
    cipher.setAuthTag(block.subarray(12, 28));
    return brotliDecompressSync(Buffer.concat([cipher.update(block.subarray(28)), cipher.final()]), {
      maxOutputLength: 16 * 1024 * 1024,
    });
  }
  const table: Record<string, Entry> = JSON.parse(unseal("index", pack.subarray(pack.readUInt32BE(0))).toString());
  const index = Object.fromEntries(Object.entries(table).map(([id, row]) => [id, row.entry]));
  function word(id: string) {
    if (!Object.hasOwn(table, id)) return null;
    const { at, size, offset, bytes } = table[id];
    const content = unseal(String(at), pack.subarray(at, at + size));
    return new Uint8Array(content.subarray(offset, offset + bytes));
  }
  return { index, word };
}
