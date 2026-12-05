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
  const safeTitle = title
    .replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g, "_")
    .trim()
    .replace(/[. ]+$/, "");
  const base = safeTitle.replace(new RegExp(`\\.${extension}$`, "i"), "");
  return `${base || `AXIA-document-${id.slice(0, 8)}`}.${extension}`;
}

export function documentContentDisposition(name: string, inline: boolean) {
  const encoded = encodeURIComponent(name.toWellFormed()).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encoded}`;
}

export function canPreviewDocument(mimeType?: string) {
  return mimeType === "application/pdf" || mimeType === "text/plain"
    || mimeType === "image/jpeg" || mimeType === "image/png" || mimeType === "image/webp";
}
