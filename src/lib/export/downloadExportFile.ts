export function downloadBlobFile(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType = 'text/plain;charset=utf-8',
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

/** TSV 下載（含 UTF-8 BOM，Excel／Numbers 友善） */
export function downloadTsvFile(filename: string, tsv: string): void {
  downloadTextFile(filename, `\uFEFF${tsv}`, 'text/tab-separated-values;charset=utf-8');
}

/** @deprecated 請改用 downloadTsvFile */
export function downloadCsvFile(filename: string, csv: string): void {
  downloadTsvFile(filename.replace(/\.csv$/i, '.tsv'), csv);
}
