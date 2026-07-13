import {
  buildClinicalReportBodyHtml,
  CLINICAL_REPORT_STYLES,
  CLINICAL_REPORT_WIDTH_PX,
} from '@/lib/export/clinicalReportMarkup';
import { downloadBlobFile } from '@/lib/export/downloadExportFile';
import type { ShareSnapshotPayload } from '@/lib/share/shareTypes';

async function loadExportLibs() {
  const [html2canvasModule, jspdfModule] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);
  return {
    html2canvas: html2canvasModule.default,
    jsPDF: jspdfModule.jsPDF,
  };
}

async function waitForFonts(): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
}

async function captureClinicalReportCanvas(
  payload: ShareSnapshotPayload,
): Promise<HTMLCanvasElement> {
  const { html2canvas } = await loadExportLibs();

  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText =
    'position:fixed;left:-10000px;top:0;z-index:-1;pointer-events:none;opacity:1';

  const root = document.createElement('div');
  root.className = 'clinical-report-root';
  root.style.width = `${CLINICAL_REPORT_WIDTH_PX}px`;

  const style = document.createElement('style');
  style.textContent = CLINICAL_REPORT_STYLES;
  root.innerHTML = buildClinicalReportBodyHtml(payload);

  host.appendChild(style);
  host.appendChild(root);
  document.body.appendChild(host);

  try {
    await waitForFonts();
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

    return await html2canvas(root, {
      backgroundColor: '#ffffff',
      scale: 2,
      useCORS: true,
      logging: false,
      width: CLINICAL_REPORT_WIDTH_PX,
      windowWidth: CLINICAL_REPORT_WIDTH_PX,
    });
  } finally {
    document.body.removeChild(host);
  }
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('無法產生 PNG 圖檔'));
          return;
        }
        resolve(blob);
      },
      'image/png',
      1,
    );
  });
}

export async function downloadClinicalReportPng(
  payload: ShareSnapshotPayload,
  filename: string,
): Promise<void> {
  const canvas = await captureClinicalReportCanvas(payload);
  const blob = await canvasToPngBlob(canvas);
  downloadBlobFile(filename.endsWith('.png') ? filename : `${filename}.png`, blob);
}

export async function downloadClinicalReportPdf(
  payload: ShareSnapshotPayload,
  filename: string,
): Promise<void> {
  const { jsPDF } = await loadExportLibs();
  const canvas = await captureClinicalReportCanvas(payload);
  const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imgData = canvas.toDataURL('image/png');
  const imgHeight = (canvas.height * pageWidth) / canvas.width;

  let heightLeft = imgHeight;
  let position = 0;

  pdf.addImage(imgData, 'PNG', 0, position, pageWidth, imgHeight);
  heightLeft -= pageHeight;

  while (heightLeft > 0) {
    position = heightLeft - imgHeight;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', 0, position, pageWidth, imgHeight);
    heightLeft -= pageHeight;
  }

  const safeName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  pdf.save(safeName);
}
