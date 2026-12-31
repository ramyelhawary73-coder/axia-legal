import path from "node:path";
const root=path.resolve(import.meta.dirname,"../../..");
const config = {
  ...(process.env.AXIA_COLD_029==="1"?{output:"standalone",experimental:{preloadEntriesOnStart:false}}:{}),
  devIndicators: false,
  poweredByHeader: false,
  outputFileTracingRoot:root,
  turbopack:{root},
};
export default config;
