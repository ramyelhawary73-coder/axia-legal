import path from "node:path";
const root=path.resolve(import.meta.dirname,"../../..");
const config = {
  devIndicators: false,
  poweredByHeader: false,
  outputFileTracingRoot:root,
  turbopack:{root},
};
export default config;
