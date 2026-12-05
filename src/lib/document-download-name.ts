const extensionsByMime: Record<string, readonly string[]> = {
  "application/pdf": ["pdf"],
  "application/msword": ["doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
  "application/rtf": ["rtf"],
  "text/plain": ["txt"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
};

export function documentDownloadName(id: string, title: string, storagePath: string, mimeType: string) {
  const extensions = Object.hasOwn(extensionsByMime, mimeType) ? extensionsByMime[mimeType] : [];
  const stored = /\.([a-z0-9]+)$/i.exec(storagePath)?.[1].toLowerCase();
  const extension = stored && extensions.includes(stored) ? stored : (extensions[0] ?? "bin");
  const trimmed = title.trim().replace(new RegExp(`\\.${extension}$`, "i"), "");
  // Storage uses this value in Content-Disposition. Keep it ASCII-safe for direct browser downloads.
  const base = /^[a-z0-9 _-]+$/i.test(trimmed) ? trimmed.slice(0, 100).trim() : `AXIA-document-${id.slice(0, 8)}`;
  return `${base}.${extension}`;
}
