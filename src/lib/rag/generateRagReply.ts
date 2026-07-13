import type { PetRagContext, RagCitation, RagReply } from '@/lib/rag/ragTypes';
import { RAG_DEFENSIVE_BOUNDARY, VET_DISCLAIMER_ZH } from '@/lib/rag/ragTypes';

function formatScore(score: number | null): string {
  if (score == null) return '尚無資料';
  return `${score.toFixed(1)} / 5`;
}

/**
 * 規則引擎生成雙軌 RAG 回覆（Phase 3 MVP）。
 * 正式環境可替換為 Step 2 結構化 + Step 3 SSE 旗艦模型，邊界條件已預留。
 */
export function generateRagReply(
  userMessage: string,
  context: PetRagContext,
  citations: RagCitation[],
): RagReply {
  void RAG_DEFENSIVE_BOUNDARY;

  const firstPartyCitation: RagCitation = {
    source: 'first_party',
    title: `${context.petName} 的一方數據摘要`,
    excerpt: `生命階段 ${context.lifeStage}；今日生理 ${formatScore(context.todayPhysioScore)}、情緒 ${formatScore(context.todayEmotionScore)}；連續打卡 ${context.streakDays} 天。`,
    locale: 'zh-TW',
  };

  const allCitations = [firstPartyCitation, ...citations];

  const lines: string[] = [];
  lines.push(
    `關於 ${context.petName}，我理解您想更清楚該怎麼照護。以下結合您們的歷史紀錄與專業語料，整理幾點具體建議：`,
  );
  lines.push('');

  if (context.mbtiType) {
    lines.push(
      `• 依性格標籤 PET-MBTI ${context.mbtiType}，您可以配合牠的能量與社交需求調整互動節奏。`,
    );
  }

  if (context.openAlertCount > 0) {
    lines.push(
      `• 目前有 ${context.openAlertCount} 則開啟中的異常預警${context.recentAlertTitles.length ? `（${context.recentAlertTitles.join('、')}）` : ''}，建議您先觀察並持續記錄變化。`,
    );
  } else if (context.activityBaseline != null || context.emotionBaseline != null) {
    lines.push(
      `• 個人基準：活動 ${formatScore(context.activityBaseline)}、情緒 ${formatScore(context.emotionBaseline)}。若今日分數明顯偏低，您可以留意休息與飲食狀況。`,
    );
  } else {
    lines.push(
      '• 再累積幾天打卡後，系統會建立個人基準，屆時能提供更精準的建議。',
    );
  }

  if (citations.length > 0) {
    lines.push('');
    lines.push('參考專業語料重點：');
    for (const cite of citations.slice(0, 2)) {
      lines.push(`— ${cite.title}：${cite.excerpt}`);
    }
  }

  const normalized = userMessage.toLowerCase();
  if (normalized.includes('焦慮') || normalized.includes('anxiety')) {
    lines.push('');
    lines.push(
      '針對焦慮相關問題：您可以先減少刺激源、提供安全窩點，並避免在壓力高峰強迫互動。',
    );
  }
  if (normalized.includes('散步') || normalized.includes('walk') || normalized.includes('活動')) {
    lines.push('');
    lines.push(
      '活動量建議：您可以依個人基準循序調整；高齡犬避免劇烈運動，幼犬則以短次數遊戲為主。',
    );
  }

  lines.push('');
  lines.push(`_${VET_DISCLAIMER_ZH}_`);

  return {
    content: lines.join('\n'),
    citations: allCitations,
    locale: 'zh-TW',
  };
}
