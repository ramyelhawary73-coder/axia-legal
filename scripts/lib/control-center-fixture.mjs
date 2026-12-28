import fs from "node:fs/promises";
const parts = ["schema.sql", "authorization-functions.sql", "policies.sql"];
// Preserve the original statement order and single exec boundary on both backends.
export async function readControlCenterFixture() {
  return (await Promise.all(parts.map(part => fs.readFile(new URL("../../tests/sql/control-center-fixture/" + part, import.meta.url), "utf8")))).join("");
}
