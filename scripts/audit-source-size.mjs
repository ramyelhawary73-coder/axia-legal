/**
 * Read-only repository inventory (except --write, which refreshes the generated CSV).
 * Counts physical lines, not complexity or bundle size. Never reads untracked ignored
 * secrets, node_modules, build output or the Git database.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const output = "docs/AXIA_SOURCE_INVENTORY.csv";
const list = execFileSync("git", ["-C", root, "ls-files", "--cached", "--others", "--exclude-standard", "-z"], { encoding: "utf8" });
const textType = /\.(?:tsx?|mts|mjs|jsx?|css|sql|kt|kts|json|ya?ml|md|xml|toml|properties|py|sh|html|txt|svg|csv)$/i;
const sourceType = /\.(?:tsx?|mts|mjs|jsx?|css|sql|kt|kts|py|sh)$/i;
function kind(file) {
  if (file.endsWith("package-lock.json") || file.endsWith(".lock")) return "generated-lock";
  if (file.startsWith("supabase/migrations/")) return "migration-history";
  if (file.startsWith("supabase/review/")) return "sql-review";
  if (file.startsWith("supabase/functions/axia-auth-mail-commercial/")) return "auth-mail-commercial";
  if (file.startsWith("supabase/functions/axia-auth-mail-pilot/")) return "auth-mail-pilot";
  if (file.startsWith("supabase/functions/")) return "push-shared";
  if (file.startsWith("workers/")) return "notification-worker";
  if (file.startsWith("src/app/api/")) return "web-api";
  if (file.startsWith("src/app/")) return "web-route";
  if (file.startsWith("src/components/")) return "web-component";
  if (file.startsWith("src/hooks/")) return "web-hook";
  if (file.startsWith("src/pwa/")) return "pwa-worker";
  if (file.startsWith("src/lib/mock") || file.includes("/mock-db")) return "demo-fixture";
  if (file.startsWith("src/lib/rajih/")) return "rajih";
  if (file.startsWith("src/lib/")) return "web-domain";
  if (file.startsWith("src/types/")) return "web-type";
  if (file.startsWith("android/")) return "native-foundation";
  if (file.startsWith("tests/")) return "test";
  if (file.startsWith("scripts/")) return "maintenance-script";
  if (file.startsWith("docs/")) return "documentation";
  if (file.startsWith("public/")) return "public-asset";
  return "configuration";
}
function physicalLines(buffer) {
  if (!buffer.length) return 0;
  const value = buffer.toString("utf8");
  return value.split("\n").length - Number(value.endsWith("\n"));
}
const files = [...new Set(list.split("\0").filter(Boolean))].sort();
const rows = files.flatMap(file => {
  if (file === output) return [];
  const absolute = path.join(root, file);
  if (!fs.existsSync(absolute) || !fs.lstatSync(absolute).isFile()) return [];
  const bytes = fs.readFileSync(absolute);
  const lines = textType.test(file) ? physicalLines(bytes) : null;
  const category = kind(file);
  const over = sourceType.test(file) && lines > 500;
  return [{ file, category, lines, bytes: bytes.length, review: over ? "over-500" : "" }];
});
const grouped = Object.fromEntries([...new Set(rows.map(row => row.category))].sort().map(category => {
  const group = rows.filter(row => row.category === category);
  return [category, { files: group.length, lines: group.reduce((n, row) => n + (row.lines ?? 0), 0), over500: group.filter(row => row.review).length }];
}));
const report = {
  inventoryFiles: rows.length,
  categories: grouped,
  largestSourceFiles: rows.filter(row => sourceType.test(row.file)).sort((a, b) => b.lines - a.lines).slice(0, 30),
  sourceFilesOver500: rows.filter(row => row.review).sort((a, b) => b.lines - a.lines),
};
if (process.argv.includes("--write")) {
  const csv = value => '"' + String(value ?? "").replaceAll('"', '""') + '"';
  fs.writeFileSync(path.join(root, output), [
    "path,category,physical_lines,bytes,review",
    ...rows.map(row => [row.file, row.category, row.lines, row.bytes, row.review].map(csv).join(",")),
  ].join("\n") + "\n");
}
console.log(JSON.stringify(report, null, 2));
