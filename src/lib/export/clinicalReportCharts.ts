import { formatRadarScoreExport } from '@/lib/export/formatExportMetricValue';
import {
  RADAR_LABELS,
  RADAR_LABEL_ZH,
  type RadarDimensions,
} from '@/lib/mapCBarqToRadar';
import type {
  ShareSnapshotAssessment,
  ShareSnapshotAssessmentDimension,
  ShareSnapshotAlert,
  ShareSnapshotBenchmark,
  ShareSnapshotBehavior,
  ShareSnapshotExternalEvent,
} from '@/lib/share/shareTypes';
import { getAlertMetricLabel, ALERT_SEVERITY_LABELS } from '@/lib/alerts/describeAlert';

export type ScoreTone = 'good' | 'neutral' | 'bad';

const TONE_COLORS: Record<ScoreTone, { text: string; fill: string; stroke: string }> = {
  good: { text: '#15803d', fill: '#dcfce7', stroke: '#86efac' },
  neutral: { text: '#b45309', fill: '#fef3c7', stroke: '#fcd34d' },
  bad: { text: '#b91c1c', fill: '#fee2e2', stroke: '#fca5a5' },
};

/** 雷達軸分數語意：親人／服從／活力越高越好；警惕／焦慮越高越需留意 */
export function classifyRadarScoreTone(
  key: keyof RadarDimensions,
  score: number,
): ScoreTone {
  const inverted = key === 'anxiety' || key === 'alertness';
  if (inverted) {
    if (score <= 3) return 'good';
    if (score <= 6) return 'neutral';
    return 'bad';
  }
  if (score >= 7) return 'good';
  if (score >= 4) return 'neutral';
  return 'bad';
}

/** 打卡 1–5 分語意 */
export function classifyBehaviorScoreTone(score: number): ScoreTone {
  if (score >= 4) return 'good';
  if (score >= 2.5) return 'neutral';
  return 'bad';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function dimensionsToRadar(
  dimensions: ShareSnapshotAssessmentDimension[],
): RadarDimensions {
  const map = new Map(dimensions.map((d) => [d.key, d.score]));
  return {
    sociability: map.get('sociability') ?? 5,
    trainability: map.get('trainability') ?? 5,
    energy: map.get('energy') ?? 5,
    alertness: map.get('alertness') ?? 5,
    anxiety: map.get('anxiety') ?? 5,
  };
}

function polarPoint(
  cx: number,
  cy: number,
  radius: number,
  index: number,
  total: number,
): { x: number; y: number } {
  const angle = -Math.PI / 2 + (2 * Math.PI * index) / total;
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  };
}

export function buildAssessmentRadarSvg(radar: RadarDimensions): string {
  const cx = 170;
  const cy = 170;
  const maxR = 108;
  const total = RADAR_LABELS.length;
  const rings = [2, 4, 6, 8, 10];

  const gridLines = rings
    .map((level) => {
      const r = (level / 10) * maxR;
      const points = RADAR_LABELS.map((_, i) => {
        const p = polarPoint(cx, cy, r, i, total);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      }).join(' ');
      return `<polygon points="${points}" fill="none" stroke="#e5e7eb" stroke-width="1"/>`;
    })
    .join('');

  const spokes = RADAR_LABELS.map((_, i) => {
    const p = polarPoint(cx, cy, maxR, i, total);
    return `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="#e5e7eb" stroke-width="1"/>`;
  }).join('');

  const dataPoints = RADAR_LABELS.map((key, i) => {
    const score = radar[key];
    const r = (score / 10) * maxR;
    return polarPoint(cx, cy, r, i, total);
  });
  const polygonPoints = dataPoints
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');

  const vertexDots = RADAR_LABELS.map((key, i) => {
    const p = dataPoints[i];
    const tone = classifyRadarScoreTone(key, radar[key]);
    const color = TONE_COLORS[tone].text;
    return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="${color}" stroke="#fff" stroke-width="2"/>`;
  }).join('');

  const labels = RADAR_LABELS.map((key, i) => {
    const p = polarPoint(cx, cy, maxR + 28, i, total);
    const tone = classifyRadarScoreTone(key, radar[key]);
    const color = TONE_COLORS[tone].text;
    const score = radar[key];
    return `<text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="12" font-weight="700" fill="${color}">${escapeHtml(RADAR_LABEL_ZH[key])} ${score}</text>`;
  }).join('');

  return `
    <svg class="radar-chart" viewBox="0 0 340 340" width="340" height="340" role="img" aria-label="行為測驗五軸雷達圖">
      ${gridLines}
      ${spokes}
      <polygon points="${polygonPoints}" fill="rgba(249,115,22,0.22)" stroke="#f97316" stroke-width="2"/>
      ${vertexDots}
      ${labels}
    </svg>
  `;
}

function scoreChip(
  label: string,
  valueText: string,
  tone: ScoreTone,
): string {
  const colors = TONE_COLORS[tone];
  return `
    <div class="score-chip" style="border-color:${colors.stroke};background:${colors.fill};color:${colors.text}">
      <span class="score-chip-label">${escapeHtml(label)}</span>
      <span class="score-chip-value">${escapeHtml(valueText)}</span>
    </div>
  `;
}

export function buildAssessmentSectionHtml(assessment: ShareSnapshotAssessment): string {
  const radar = dimensionsToRadar(assessment.dimensions);

  const dimensionChips = RADAR_LABELS.map((key) => {
    const score = radar[key];
    const tone = classifyRadarScoreTone(key, score);
    const valueText = `${formatRadarScoreExport(key, score)} / 10`;
    return scoreChip(RADAR_LABEL_ZH[key], valueText, tone);
  }).join('');

  const vitalityTone = classifyRadarScoreTone('energy', assessment.vitalityIndex ?? 5);
  const anxietyTone = classifyRadarScoreTone(
    'anxiety',
    assessment.anxietyScore ?? 5,
  );

  return `
    <div class="assessment-visual">
      <div class="info-row">
        <span><strong>框架</strong> ${escapeHtml(assessment.framework)}</span>
        <span><strong>PET-MBTI</strong> ${escapeHtml(assessment.mbtiType ?? '—')}</span>
        <span><strong>完成</strong> ${escapeHtml(assessment.completedAt ?? '—')}</span>
      </div>
      <p class="section-summary section-summary-top">${escapeHtml(assessment.summaryText)}</p>
      <div class="chart-row">
        <div class="radar-wrap">${buildAssessmentRadarSvg(radar)}</div>
        <div class="score-chip-grid">${dimensionChips}</div>
      </div>
      <div class="index-row">
        ${assessment.vitalityIndex != null ? scoreChip('活力指數', `${assessment.vitalityIndex} / 10`, vitalityTone) : ''}
        ${assessment.anxietyScore != null ? scoreChip('焦慮指數', `${assessment.anxietyScore} / 10`, anxietyTone) : ''}
      </div>
      <p class="legend-hint">綠色＝表現佳 · 黃色＝中等 · 紅色＝建議留意（焦慮／警惕為越低越好）</p>
    </div>
  `;
}

function metricBar(
  label: string,
  score: number,
  max: number,
  baseline: number | null,
): string {
  const tone = classifyBehaviorScoreTone(score);
  const colors = TONE_COLORS[tone];
  const pct = Math.min(100, Math.max(0, (score / max) * 100));
  const baselinePct =
    baseline != null ? Math.min(100, Math.max(0, (baseline / max) * 100)) : null;

  return `
    <div class="metric-bar-block">
      <div class="metric-bar-head">
        <span class="metric-bar-label">${escapeHtml(label)}</span>
        <span class="metric-bar-value" style="color:${colors.text}">${score.toFixed(1)} / ${max}</span>
      </div>
      <div class="metric-bar-track">
        <div class="metric-bar-fill" style="width:${pct.toFixed(1)}%;background:${colors.text}"></div>
        ${
          baselinePct != null
            ? `<div class="metric-bar-baseline" style="left:${baselinePct.toFixed(1)}%" title="個人基準 ${baseline!.toFixed(1)}"></div>`
            : ''
        }
      </div>
      ${
        baseline != null
          ? `<p class="metric-bar-note">個人基準 ${baseline.toFixed(1)}（虛線標記）</p>`
          : ''
      }
    </div>
  `;
}

export function buildBehaviorSectionHtml(behavior: ShareSnapshotBehavior): string {
  const categories = behavior.categories.filter((c) => c.avgRating != null);
  const dailySeries = behavior.dailySeries ?? [];

  const categoryBars =
    categories.length > 0
      ? `
        <div class="category-bars">
          <p class="subheading">各類別平均評分</p>
          ${categories
            .map((c) => metricBar(c.label, c.avgRating!, 5, null))
            .join('')}
        </div>
      `
      : '<p class="muted">此區間尚無分類打卡明細。</p>';

  const dailyTrendTable =
    dailySeries.length > 0
      ? `
        <div class="daily-trend-table">
          <p class="subheading">每日活動量／情緒曲線</p>
          <table class="trend-table">
            <thead>
              <tr>
                <th>日期</th>
                <th>活動量</th>
                <th>情緒</th>
              </tr>
            </thead>
            <tbody>
              ${dailySeries
                .map(
                  (point) => `
                <tr>
                  <td>${escapeHtml(point.date)}</td>
                  <td>${point.activityLevel != null ? point.activityLevel.toFixed(1) : '—'}</td>
                  <td>${point.emotionLevel != null ? point.emotionLevel.toFixed(1) : '—'}</td>
                </tr>
              `,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `
      : '';

  return `
    <div class="behavior-visual">
      <p class="section-summary section-summary-top">${escapeHtml(behavior.summaryText)}</p>
      <div class="stat-cards">
        <div class="stat-card">
          <span class="stat-card-value">${behavior.checkInDays}</span>
          <span class="stat-card-label">打卡天數</span>
        </div>
        <div class="stat-card">
          <span class="stat-card-value stat-card-value-sm">${escapeHtml(behavior.dateRangeStart)}</span>
          <span class="stat-card-label">區間起始</span>
        </div>
        <div class="stat-card">
          <span class="stat-card-value stat-card-value-sm">${escapeHtml(behavior.dateRangeEnd)}</span>
          <span class="stat-card-label">區間結束</span>
        </div>
      </div>
      <div class="metric-bars">
        ${
          behavior.avgActivityLevel != null
            ? metricBar(
                '平均活動量',
                behavior.avgActivityLevel,
                5,
                behavior.activityBaseline,
              )
            : ''
        }
        ${
          behavior.avgEmotionLevel != null
            ? metricBar(
                '平均情緒',
                behavior.avgEmotionLevel,
                5,
                behavior.emotionBaseline,
              )
            : ''
        }
      </div>
      ${dailyTrendTable}
      ${categoryBars}
    </div>
  `;
}

export function buildBenchmarkSectionHtml(benchmark: ShareSnapshotBenchmark): string {
  const lifeZh =
    benchmark.lifeStage === 'PUPPY'
      ? '幼犬'
      : benchmark.lifeStage === 'SENIOR'
        ? '高齡'
        : benchmark.lifeStage === 'ADULT'
          ? '成犬'
          : benchmark.lifeStage;

  const metricBlocks = benchmark.metrics
    .map((metric) => {
      const normScore = metric.normP50;
      const displayScore = metric.petValue ?? normScore;
      return `
        <div class="benchmark-metric">
          ${metricBar(metric.metricLabel, displayScore, 5, normScore)}
          <p class="benchmark-note">
            常模 P50 ${normScore.toFixed(1)}
            ${metric.normP25 != null && metric.normP75 != null ? `（P25–P75：${metric.normP25.toFixed(1)}–${metric.normP75.toFixed(1)}）` : ''}
            ${metric.deltaFromNorm != null ? ` · 差異 ${metric.deltaFromNorm > 0 ? '+' : ''}${metric.deltaFromNorm.toFixed(1)}` : ''}
          </p>
          <p class="benchmark-reassurance">${escapeHtml(metric.reassurance)}</p>
        </div>
      `;
    })
    .join('');

  return `
    <div class="benchmark-visual">
      <p class="section-summary section-summary-top">${escapeHtml(benchmark.summaryText)}</p>
      <p class="benchmark-meta">
        對比基準：${escapeHtml(lifeZh)}
        ${benchmark.weightBandLabel ? ` · ${escapeHtml(benchmark.weightBandLabel)}` : ''}
      </p>
      ${metricBlocks}
    </div>
  `;
}

export function buildExternalEventsSectionHtml(
  events: ShareSnapshotExternalEvent[],
): string {
  if (events.length === 0) {
    return '<p class="muted">此區間尚無外部事件標註。</p>';
  }

  return `
    <ul class="event-list">
      ${events
        .map(
          (event) => `
        <li class="event-item">
          <span class="event-date">${escapeHtml(event.eventDate)}</span>
          <strong>${escapeHtml(event.eventTypeLabel)}</strong>
          ${event.note ? `<span class="event-note"> — ${escapeHtml(event.note)}</span>` : ''}
        </li>
      `,
        )
        .join('')}
    </ul>
  `;
}

export function buildAlertsSectionHtml(alerts: ShareSnapshotAlert[]): string {
  if (alerts.length === 0) {
    return '<p class="muted">此區間尚無異常預警紀錄。</p>';
  }

  return `
    <div class="alert-list">
      ${alerts
        .map((alert) => {
          const metricLabel = getAlertMetricLabel(alert.metricKey);
          const severityLabel = ALERT_SEVERITY_LABELS[alert.severity] ?? alert.severity;
          const deltaText =
            alert.deltaPercent != null
              ? `較個人基準下降 ${alert.deltaPercent}%`
              : '';
          const valueText =
            alert.baselineValue != null && alert.currentValue != null
              ? `（基準 ${alert.baselineValue} → 觸發 ${alert.currentValue}）`
              : '';

          return `
            <article class="alert-card alert-${escapeHtml(alert.severity)}">
              <p class="alert-head">
                <strong>${escapeHtml(metricLabel)}</strong>
                <span class="alert-severity">${escapeHtml(severityLabel)}</span>
                <span class="alert-time">${escapeHtml(alert.triggeredAt)}</span>
              </p>
              ${deltaText ? `<p class="alert-delta">${escapeHtml(deltaText)}${escapeHtml(valueText)}</p>` : ''}
              ${alert.guidanceTitle ? `<p class="alert-guidance-title">${escapeHtml(alert.guidanceTitle)}</p>` : ''}
              ${alert.guidanceBody ? `<p class="alert-guidance-body">${escapeHtml(alert.guidanceBody)}</p>` : ''}
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}
