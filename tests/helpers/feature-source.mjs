import fs from "node:fs";
import path from "node:path";

// Static architecture assertions follow the feature across extracted modules.
// Keep all positive and negative assertions intact; do not scan unrelated features.
const modules = {
  "src/components/views/hearings-view.tsx": "src/components/views/hearings",
  "src/components/views/matters-view.tsx": "src/components/views/matters",
  "src/components/views/tasks-view.tsx": "src/components/views/tasks",
  "src/components/views/clients-view.tsx": "src/components/views/clients",
  "src/components/views/documents-view.tsx": "src/components/views/documents",
  "src/components/client-detail-dashboard.tsx": "src/components/client-detail",
  "src/components/global-search-bar.tsx": "src/components/global-search",
  "src/components/legal-rich-text-editor.tsx": "src/components/legal-editor",
  "src/components/legal-pdf-report-modal.tsx": "src/components/legal-pdf-report",
  "src/components/legal-template-generator-modal.tsx": "src/components/template-generator",
  "src/components/daily-snapshot-manager.tsx": "src/components/daily-snapshot",
  "src/components/app-shell.tsx": "src/components/app-shell",
  "src/components/office-workspace.tsx": "src/components/office-workspace",
};

function filesIn(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? filesIn(file) : /\.tsx?$/.test(file) ? [file] : [];
  });
}
export function readFeatureSource(entry, encoding = "utf8") {
  const directory = modules[entry];
  return [entry, ...(directory ? filesIn(directory) : [])].map(file => fs.readFileSync(file, encoding)).join("\n");
}
