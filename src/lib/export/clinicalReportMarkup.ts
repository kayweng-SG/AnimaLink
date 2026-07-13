import {

  buildAssessmentSectionHtml,

  buildAlertsSectionHtml,

  buildBehaviorSectionHtml,

  buildBenchmarkSectionHtml,

  buildExternalEventsSectionHtml,

} from '@/lib/export/clinicalReportCharts';

import { buildReportSummarySectionHtml } from '@/lib/export/buildReportSummarySectionHtml';

import { VET_DISCLAIMER_ZH } from '@/lib/rag/ragTypes';

import type { ShareSnapshotPayload } from '@/lib/share/shareTypes';



export const CLINICAL_REPORT_WIDTH_PX = 720;



export const CLINICAL_REPORT_STYLES = `

  .clinical-report-root {

    font-family: -apple-system, "PingFang TC", "Microsoft JhengHei", sans-serif;

    color: #1f2937;

    padding: 32px;

    width: ${CLINICAL_REPORT_WIDTH_PX}px;

    box-sizing: border-box;

    background: #ffffff;

  }

  .clinical-report-root h1 { font-size: 22px; margin: 0 0 4px; }

  .clinical-report-root .meta { font-size: 12px; color: #6b7280; margin: 0 0 24px; }

  .clinical-report-root h2 {

    font-size: 14px;

    color: #ea580c;

    margin: 20px 0 8px;

    border-bottom: 1px solid #fed7aa;

    padding-bottom: 4px;

  }

  .clinical-report-root ul { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.6; }

  .clinical-report-root .disclaimer {

    margin-top: 32px;

    padding: 12px;

    background: #fffbeb;

    border: 1px solid #fde68a;

    font-size: 11px;

    color: #92400e;

    border-radius: 8px;

  }

  .clinical-report-root .tags { font-size: 12px; color: #6b7280; }

  .clinical-report-root .muted { color: #9ca3af; font-size: 12px; }

  .clinical-report-root .section-summary {

    font-size: 12px;

    line-height: 1.6;

    color: #374151;

  }

  .clinical-report-root .section-summary-top {

    margin: 0 0 14px;

    padding: 10px 12px;

    background: #fff7ed;

    border: 1px solid #fed7aa;

    border-radius: 10px;

  }

  .clinical-report-root .legend-hint {

    margin: 8px 0 0;

    font-size: 10px;

    color: #9ca3af;

  }

  .clinical-report-root .report-summary {

    margin-top: 4px;

  }

  .clinical-report-root .summary-headline {

    margin: 0 0 12px;

    padding: 10px 12px;

    font-size: 14px;

    font-weight: 800;

    line-height: 1.5;

    color: #9a3412;

    background: #fff7ed;

    border: 1px solid #fed7aa;

    border-radius: 10px;

  }

  .clinical-report-root .summary-paragraphs {

    display: flex;

    flex-direction: column;

    gap: 10px;

  }

  .clinical-report-root .summary-item {

    padding: 10px 12px;

    background: #f9fafb;

    border: 1px solid #e5e7eb;

    border-radius: 10px;

  }

  .clinical-report-root .summary-label {

    margin: 0 0 4px;

    font-size: 11px;

    font-weight: 800;

    color: #ea580c;

    letter-spacing: 0.02em;

  }

  .clinical-report-root .summary-text {

    margin: 0;

    font-size: 12px;

    line-height: 1.65;

    color: #374151;

  }

  .clinical-report-root .summary-tags {

    display: flex;

    flex-wrap: wrap;

    gap: 6px;

    margin-top: 12px;

  }

  .clinical-report-root .summary-tag {

    display: inline-block;

    padding: 3px 8px;

    font-size: 10px;

    font-weight: 700;

    color: #c2410c;

    background: #fff;

    border: 1px solid #fed7aa;

    border-radius: 999px;

  }

  .clinical-report-root .subheading {

    margin: 0 0 8px;

    font-size: 12px;

    font-weight: 700;

    color: #4b5563;

  }



  .assessment-visual .info-row {

    display: flex;

    flex-wrap: wrap;

    gap: 12px 20px;

    font-size: 12px;

    margin-bottom: 12px;

  }

  .assessment-visual .chart-row {

    display: flex;

    gap: 16px;

    align-items: flex-start;

    flex-wrap: wrap;

  }

  .assessment-visual .radar-wrap {

    flex: 0 0 340px;

    background: #fafafa;

    border: 1px solid #f3f4f6;

    border-radius: 12px;

    padding: 8px;

  }

  .assessment-visual .score-chip-grid {

    flex: 1;

    min-width: 200px;

    display: grid;

    grid-template-columns: 1fr;

    gap: 8px;

  }

  .assessment-visual .index-row {

    display: flex;

    flex-wrap: wrap;

    gap: 8px;

    margin-top: 12px;

  }

  .clinical-report-root .score-chip {

    border: 1px solid;

    border-radius: 10px;

    padding: 8px 10px;

    font-size: 11px;

    line-height: 1.4;

  }

  .clinical-report-root .score-chip-label {

    display: block;

    font-weight: 700;

    margin-bottom: 2px;

  }

  .clinical-report-root .score-chip-value {

    display: block;

    font-size: 11px;

  }



  .behavior-visual .stat-cards {

    display: grid;

    grid-template-columns: repeat(3, 1fr);

    gap: 8px;

    margin-bottom: 14px;

  }

  .behavior-visual .stat-card {

    border: 1px solid #e5e7eb;

    border-radius: 10px;

    padding: 10px;

    text-align: center;

    background: #f9fafb;

  }

  .behavior-visual .stat-card-value {

    display: block;

    font-size: 22px;

    font-weight: 800;

    color: #ea580c;

    line-height: 1.2;

  }

  .behavior-visual .stat-card-value-sm {

    font-size: 11px;

    font-weight: 700;

    color: #374151;

  }

  .behavior-visual .stat-card-label {

    display: block;

    margin-top: 4px;

    font-size: 10px;

    color: #6b7280;

  }

  .behavior-visual .metric-bars,

  .behavior-visual .category-bars {

    margin-top: 8px;

  }

  .behavior-visual .category-bars {

    margin-top: 16px;

    padding-top: 12px;

    border-top: 1px dashed #e5e7eb;

  }

  .metric-bar-block { margin-bottom: 12px; }

  .metric-bar-head {

    display: flex;

    justify-content: space-between;

    align-items: center;

    margin-bottom: 4px;

    font-size: 12px;

  }

  .metric-bar-label { font-weight: 700; color: #374151; }

  .metric-bar-value { font-weight: 800; }

  .metric-bar-track {

    position: relative;

    height: 12px;

    border-radius: 999px;

    background: #f3f4f6;

    overflow: visible;

  }

  .metric-bar-fill {

    height: 100%;

    border-radius: 999px;

    min-width: 4px;

  }

  .metric-bar-baseline {

    position: absolute;

    top: -3px;

    width: 2px;

    height: 18px;

    background: #6b7280;

    transform: translateX(-1px);

  }

  .metric-bar-note {

    margin: 4px 0 0;

    font-size: 10px;

    color: #9ca3af;

  }

  .daily-trend-table { margin-top: 16px; }

  .trend-table {

    width: 100%;

    border-collapse: collapse;

    font-size: 11px;

  }

  .trend-table th,

  .trend-table td {

    border: 1px solid #e5e7eb;

    padding: 6px 8px;

    text-align: center;

  }

  .trend-table th {

    background: #f9fafb;

    font-weight: 700;

    color: #4b5563;

  }

  .benchmark-visual .benchmark-meta {

    font-size: 11px;

    color: #6b7280;

    margin: 0 0 12px;

  }

  .benchmark-metric { margin-bottom: 14px; }

  .benchmark-note,

  .benchmark-reassurance {

    margin: 4px 0 0;

    font-size: 10px;

    color: #6b7280;

    line-height: 1.5;

  }

  .event-list {

    list-style: none;

    margin: 0;

    padding: 0;

  }

  .event-item {

    padding: 8px 10px;

    margin-bottom: 6px;

    border: 1px solid #ede9fe;

    border-radius: 8px;

    background: #faf5ff;

    font-size: 12px;

  }

  .event-date {

    display: inline-block;

    min-width: 88px;

    font-weight: 700;

    color: #7c3aed;

    margin-right: 8px;

  }

  .event-note { color: #6b7280; }

  .alert-list { display: flex; flex-direction: column; gap: 10px; }

  .alert-card {

    border-radius: 10px;

    padding: 10px 12px;

    font-size: 12px;

    line-height: 1.55;

  }

  .alert-warning { background: #fffbeb; border: 1px solid #fde68a; }

  .alert-critical { background: #fef2f2; border: 1px solid #fecaca; }

  .alert-info { background: #f0f9ff; border: 1px solid #bae6fd; }

  .alert-head { margin: 0 0 4px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

  .alert-severity {

    font-size: 10px;

    font-weight: 800;

    padding: 2px 6px;

    border-radius: 999px;

    background: rgba(0,0,0,0.06);

  }

  .alert-time { font-size: 10px; color: #9ca3af; margin-left: auto; }

  .alert-delta { margin: 0; color: #b45309; font-weight: 700; }

  .alert-guidance-title { margin: 6px 0 0; font-weight: 800; color: #1f2937; }

  .alert-guidance-body { margin: 4px 0 0; color: #374151; white-space: pre-wrap; }

`;



function escapeHtml(text: string): string {

  return text

    .replace(/&/g, '&amp;')

    .replace(/</g, '&lt;')

    .replace(/>/g, '&gt;')

    .replace(/"/g, '&quot;');

}



function section(title: string, body: string): string {

  return `<section class="block"><h2>${escapeHtml(title)}</h2>${body}</section>`;

}



function list(items: string[]): string {

  if (items.length === 0) return '<p class="muted">（無資料）</p>';

  return `<ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`;

}



/** 報告主體 HTML（供 DOM 渲染與 html2canvas 擷取） */

export function buildClinicalReportBodyHtml(payload: ShareSnapshotPayload): string {

  const generated = new Date(payload.generatedAt).toLocaleString('zh-TW');

  const blocks: string[] = [];



  blocks.push(

    section('報告摘要', buildReportSummarySectionHtml(payload.statusDescription)),

  );



  if (payload.pet) {

    blocks.push(

      section(

        '寵物基本資料',

        list([

          `名稱：${payload.pet.name}`,

          `品種：${payload.pet.breedLabel ?? '—'}`,

          `生命階段：${payload.pet.lifeStage}`,

          `出生：${payload.pet.birthDate ?? '—'}`,

          `體重：${payload.pet.currentWeightKg != null ? `${payload.pet.currentWeightKg} kg` : '—'}`,

        ]),

      ),

    );

  }



  if (payload.assessment) {

    blocks.push(section('行為測驗摘要', buildAssessmentSectionHtml(payload.assessment)));

  }



  if (payload.behaviorSummary) {

    blocks.push(section('行為紀錄摘要', buildBehaviorSectionHtml(payload.behaviorSummary)));

  }

  if (payload.benchmark) {

    blocks.push(section('常模對比', buildBenchmarkSectionHtml(payload.benchmark)));

  }

  if (payload.externalEvents && payload.externalEvents.length > 0) {

    blocks.push(

      section('外部事件標註', buildExternalEventsSectionHtml(payload.externalEvents)),

    );

  }

  if (payload.alerts && payload.alerts.length > 0) {

    blocks.push(

      section('異常預警紀錄', buildAlertsSectionHtml(payload.alerts)),

    );

  }



  return `

    <h1>AnimaLink 臨床行為報告</h1>

    <p class="meta">產生時間：${escapeHtml(generated)}</p>

    ${blocks.join('\n')}

    <p class="disclaimer">${escapeHtml(VET_DISCLAIMER_ZH)}</p>

  `;

}



export function buildClinicalReportHtml(payload: ShareSnapshotPayload): string {

  return `<!DOCTYPE html>

<html lang="zh-TW">

<head>

  <meta charset="utf-8" />

  <title>AnimaLink 臨床報告</title>

  <style>${CLINICAL_REPORT_STYLES}</style>

</head>

<body>

  <div class="clinical-report-root">

    ${buildClinicalReportBodyHtml(payload)}

  </div>

</body>

</html>`;

}


