// Build only the inline logo module for the Supabase function. The server key
// digest must be set in the deployment copy, never the plaintext secret.
import fs from "node:fs";
const png = fs.readFileSync(new URL("../public/pwa/axia-onyx-180.png", import.meta.url));
process.stdout.write('export const logo="' + png.toString("base64") + '";\n');
