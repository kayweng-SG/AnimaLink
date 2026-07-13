import {
  formatActivityScoreExport,
  formatAnxietyIndexExport,
  formatCategoryRatingExport,
  formatEmotionScoreExport,
  formatExportMetricValue,
  formatRadarScoreExport,
  formatVitalityIndexExport,
} from '@/lib/export/formatExportMetricValue';
import type { RadarDimensions } from '@/lib/mapCBarqToRadar';
import { normalizeStatusParagraphs } from '@/lib/share/composeShareStatusDescription';
import type { ShareSnapshotPayload } from '@/lib/share/shareTypes';

export type SpreadsheetRow = [label: string, value: string];

function formatValue(value: string | number | null | undefined): string {
  return formatExportMetricValue(value);
}

function escapeTsv(cell: string): string {
  return cell.replace(/\t/g, ' ').replace(/\r?\n/g, ' ');
}

function row(label: string, value: string | number | null | undefined): SpreadsheetRow {
  return [label, formatValue(value)];
}

/**
 * 兩欄 TSV（項目／值），避免 Excel／Numbers 將第三欄混合日期與數字導致顯示空白。
 */
export function buildClinicalTsv(payload: ShareSnapshotPayload): string {
  const rows: SpreadsheetRow[] = [row('項目', '值')];

  rows.push(row('報告產生時間', payload.generatedAt));
  rows.push(row('快照版本', payload.version));

  if (payload.pet) {
    const p = payload.pet;
    rows.push(row('寵物／名稱', p.name));
    rows.push(row('寵物／品種', p.breedLabel));
    rows.push(row('寵物／生命階段', p.lifeStage));
    rows.push(row('寵物／物種', p.species));
    rows.push(row('寵物／出生日期', p.birthDate));
    rows.push(row('寵物／體重 kg', p.currentWeightKg));
  }

  if (payload.assessment) {
    const a = payload.assessment;
    rows.push(row('測驗／框架', a.framework));
    rows.push(row('測驗／MBTI 類型', a.mbtiType));
    rows.push(row('測驗／完成時間', a.completedAt));
    rows.push(row('測驗／活力指數', formatVitalityIndexExport(a.vitalityIndex)));
    rows.push(row('測驗／焦慮指數', formatAnxietyIndexExport(a.anxietyScore)));
    rows.push(row('測驗／摘要', a.summaryText));
    for (const dim of a.dimensions) {
      rows.push(
        row(
          `測驗／${dim.label}`,
          formatRadarScoreExport(dim.key as keyof RadarDimensions, dim.score),
        ),
      );
    }
  }

  if (payload.behaviorSummary) {
    const b = payload.behaviorSummary;
    rows.push(row('行為／區間起始', b.dateRangeStart));
    rows.push(row('行為／區間結束', b.dateRangeEnd));
    rows.push(row('行為／打卡天數', b.checkInDays));
    rows.push(row('行為／平均活動量', formatActivityScoreExport(b.avgActivityLevel)));
    rows.push(row('行為／平均情緒', formatEmotionScoreExport(b.avgEmotionLevel)));
    rows.push(row('行為／活動基準', formatActivityScoreExport(b.activityBaseline)));
    rows.push(row('行為／情緒基準', formatEmotionScoreExport(b.emotionBaseline)));
    rows.push(row('行為／摘要', b.summaryText));
    for (const cat of b.categories) {
      rows.push(
        row(
          `行為／${cat.label}`,
          formatCategoryRatingExport(cat.subCategory, cat.avgRating, cat.recordCount),
        ),
      );
    }
    for (const point of b.dailySeries ?? []) {
      rows.push(
        row(
          `行為／每日／${point.date}／活動量`,
          formatActivityScoreExport(point.activityLevel),
        ),
      );
      rows.push(
        row(
          `行為／每日／${point.date}／情緒`,
          formatEmotionScoreExport(point.emotionLevel),
        ),
      );
    }
  }

  if (payload.benchmark) {
    const bench = payload.benchmark;
    rows.push(row('常模／生命階段', bench.lifeStage));
    rows.push(row('常模／體重帶', bench.weightBandLabel ?? bench.weightBand ?? '—'));
    rows.push(row('常模／摘要', bench.summaryText));
    for (const metric of bench.metrics) {
      rows.push(row(`常模／${metric.metricLabel}／個人值`, formatActivityScoreExport(metric.petValue)));
      rows.push(row(`常模／${metric.metricLabel}／P50`, metric.normP50.toFixed(1)));
      rows.push(
        row(
          `常模／${metric.metricLabel}／差異`,
          metric.deltaFromNorm != null ? metric.deltaFromNorm.toFixed(2) : '—',
        ),
      );
      rows.push(row(`常模／${metric.metricLabel}／說明`, metric.reassurance));
    }
  }

  if (payload.externalEvents) {
    for (const event of payload.externalEvents) {
      rows.push(
        row(
          `外部事件／${event.eventDate}`,
          `${event.eventTypeLabel}${event.note ? ` · ${event.note}` : ''}`,
        ),
      );
    }
  }

  if (payload.alerts) {
    for (const alert of payload.alerts) {
      const metricLabel = alert.metricKey;
      rows.push(row(`預警／${metricLabel}／時間`, alert.triggeredAt));
      rows.push(row(`預警／${metricLabel}／嚴重度`, alert.severity));
      if (alert.deltaPercent != null) {
        rows.push(row(`預警／${metricLabel}／降幅`, `${alert.deltaPercent}%`));
      }
      if (alert.baselineValue != null && alert.currentValue != null) {
        rows.push(
          row(
            `預警／${metricLabel}／數值`,
            `${alert.baselineValue} → ${alert.currentValue}`,
          ),
        );
      }
      if (alert.guidanceTitle) {
        rows.push(row(`預警／${metricLabel}／指引標題`, alert.guidanceTitle));
      }
      if (alert.guidanceBody) {
        rows.push(row(`預警／${metricLabel}／指引全文`, alert.guidanceBody.replace(/\n/g, ' ')));
      }
    }
  }

  if (payload.statusDescription) {
    const status = payload.statusDescription;
    rows.push(row('狀態／標題', status.headline));
    for (const paragraph of normalizeStatusParagraphs(status)) {
      rows.push(row(`狀態／${paragraph.label}`, paragraph.text.replace(/\n/g, ' ')));
    }
    rows.push(row('狀態／標籤', status.tags.join(' / ')));
  }

  if (payload.owner) {
    rows.push(row('飼主／顯示名稱', payload.owner.displayName));
  }

  return rows.map(([label, value]) => `${escapeTsv(label)}\t${escapeTsv(value)}`).join('\n');
}

/** @deprecated 請改用 buildClinicalTsv；保留相容舊測試 */
export function buildClinicalCsv(payload: ShareSnapshotPayload): string {
  return buildClinicalTsv(payload);
}
