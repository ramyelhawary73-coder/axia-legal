import jsPDF from "jspdf";
import html2canvas from "html2canvas-pro";

export interface ExportPdfOptions {
  filename?: string;
  quality?: number;
  scale?: number;
  layoutWidth?: number;
}

/**
 * Exports an HTML element directly to a downloadable multi-page A4 PDF file.
 */
export async function createPdfBlob(
  element: HTMLElement,
  options: ExportPdfOptions = {}
): Promise<Blob> {
  const {
    quality = 0.98,
    scale = 2, // 2x resolution ensures sharp text and fine borders
  } = options;

  let rows: { top: number; bottom: number }[] = [];
  const canvas = await html2canvas(element, {
    scale,
    useCORS: true,
    logging: false,
    backgroundColor: "#ffffff",
    windowWidth: options.layoutWidth ? Math.max(1024, options.layoutWidth) : element.scrollWidth,
    onclone: (_document, cloned) => {
      if (options.layoutWidth) {
        cloned.style.width = `${options.layoutWidth}px`;
        cloned.style.maxWidth = "none";
      }
      const textNodes = cloned.querySelectorAll<HTMLElement>("*");
      for (const node of textNodes) node.style.letterSpacing = "normal";
      const origin = cloned.getBoundingClientRect().top;
      rows = Array.from(cloned.querySelectorAll("tr"), row => {
        const { top, bottom } = row.getBoundingClientRect();
        return { top: Math.floor((top - origin) * scale), bottom: Math.ceil((bottom - origin) * scale) };
      }).sort((a, b) => a.top - b.top);
    },
  });

  if (!canvas.width || !canvas.height) throw new Error("Report image unavailable");
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const width = pdf.internal.pageSize.getWidth();
  const pagePixels = Math.floor(pdf.internal.pageSize.getHeight() * canvas.width / width);
  const page = document.createElement("canvas");
  page.width = canvas.width;
  const context = page.getContext("2d");
  if (!context || pagePixels < 1) throw new Error("Report page unavailable");

  for (let start = 0; start < canvas.height;) {
    let end = Math.min(canvas.height, start + pagePixels);
    const splitRow = rows.find(row => row.top > start && row.top < end && row.bottom > end);
    if (splitRow) end = splitRow.top;
    const height = end - start;
    page.height = height;
    context.drawImage(canvas, 0, start, canvas.width, height, 0, 0, canvas.width, height);
    const image = page.toDataURL("image/jpeg", quality);
    if (!image.startsWith("data:image/jpeg")) throw new Error("Report image unavailable");
    if (start > 0) pdf.addPage();
    pdf.addImage(image, "JPEG", 0, 0, width, height * width / canvas.width, undefined, "FAST");
    start = end;
  }

  return pdf.output("blob");
}

export async function exportElementToPdf(
  element: HTMLElement,
  options: ExportPdfOptions = {},
): Promise<boolean> {
  try {
    const blob = await createPdfBlob(element, options);
    const url = URL.createObjectURL(blob);
    const filename = options.filename ?? "axia-legal-report.pdf";
    downloadPdfUrl(url, filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return true;
  } catch {
    return false;
  }
}

export function downloadPdfUrl(url: string, filename: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
}

/**
 * Triggers native browser print with a clean dedicated print window or element print
 */
export function printReportElement(element: HTMLElement): boolean {
  try {
    const printWindow = window.open("", "_blank", "width=900,height=750");
    if (!printWindow) {
      // Fallback to window.print if popup blocked
      window.print();
      return true;
    }

    const htmlContent = element.innerHTML;
    const doc = printWindow.document;

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
        <head>
          <meta charset="utf-8" />
          <title>تقرير قانوني معتمد - أكسيا للمحاماة</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 10mm;
            }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Arabic", sans-serif;
              background: #ffffff !important;
              color: #111827 !important;
              margin: 0;
              padding: 0;
              direction: rtl;
            }
            table {
              border-collapse: collapse;
              width: 100%;
            }
            th, td {
              border: 1px solid #e5e7eb;
              padding: 6px 8px;
            }
            .page-break-avoid {
              page-break-inside: avoid;
              break-inside: avoid;
            }
          </style>
        </head>
        <body>
          <div style="background: #ffffff; padding: 12px;">
            ${htmlContent}
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.focus();
                window.print();
                window.close();
              }, 300);
            };
          </script>
        </body>
      </html>
    `);
    doc.close();
    return true;
  } catch (err) {
    console.error("Print error:", err);
    window.print();
    return true;
  }
}

/**
 * Generates an official unique reference code for legal reports
 */
export function generateReportRef(prefix = "AX-REP"): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${year}-${rand}`;
}
