import type { ShareSnapshotStatus } from '@/lib/share/shareTypes';
import { normalizeStatusParagraphs } from '@/lib/share/composeShareStatusDescription';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function paragraphTextToHtml(text: string): string {
  return escapeHtml(text).replace(/\n/g, '<br/>');
}

export function buildReportSummarySectionHtml(
  status: ShareSnapshotStatus | null | undefined,
): string {
  const headline = status?.headline ?? 'AnimaLink 臨床摘要';
  const paragraphs = status ? normalizeStatusParagraphs(status) : [];

  const paragraphBlocks =
    paragraphs.length > 0
      ? `<div class="summary-paragraphs">
          ${paragraphs
            .map(
              (p) => `
            <div class="summary-item">
              <p class="summary-label">${escapeHtml(p.label)}</p>
              <p class="summary-text">${paragraphTextToHtml(p.text)}</p>
            </div>`,
            )
            .join('')}
        </div>`
      : '<p class="muted">（尚無摘要資料）</p>';

  const tagsBlock = status?.tags?.length
    ? `<div class="summary-tags">${status.tags.map((tag) => `<span class="summary-tag">${escapeHtml(tag)}</span>`).join('')}</div>`
    : '';

  return `
    <div class="report-summary">
      <p class="summary-headline">${escapeHtml(headline)}</p>
      ${paragraphBlocks}
      ${tagsBlock}
    </div>
  `;
}
