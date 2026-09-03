/**
 * 飼主主訴 → 臨床檢索詞（移植自 scripts/06_rag_query.py 的 expand_complaint_to_clinical）。
 */

import { COMPLAINT_CLINICAL_PATTERNS } from './complaintClinicalPatterns.ts';
import { normalizeCjkVariants } from '../redLight/normalizeCjk.ts';

const CJK_RANGE = /[\u4e00-\u9fff]/;
const EAR_TERMS = new Set(['otitis', 'otorrhea', 'ear infection']);
const EAR_ALLOWED = new Set([...EAR_TERMS, 'yeast', 'yeast infection']);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function expandComplaintToClinical(
  text: string,
  limit = 8,
): string[] {
  const original = (text ?? '').trim();
  if (!original) return [];

  const blob = normalizeCjkVariants(original);
  const blobL = blob.toLowerCase();
  const terms: string[] = [];
  const seen = new Set<string>();

  for (const [phrase, phraseNormRaw, clinicalTerms] of COMPLAINT_CLINICAL_PATTERNS) {
    const phraseNorm = (phraseNormRaw || phrase).toLowerCase();
    if (phraseNorm.length < 2) continue;

    let matched = false;
    if (CJK_RANGE.test(phrase)) {
      matched = blob.includes(phrase) || blobL.includes(phraseNorm);
    } else if (phraseNorm.includes(' ') || phraseNorm.length >= 6) {
      matched = blobL.includes(phraseNorm);
    } else {
      matched = new RegExp(
        `(?<![a-z0-9])${escapeRegExp(phraseNorm)}(?![a-z0-9])`,
      ).test(blobL);
    }
    if (!matched) continue;

    for (const term of clinicalTerms) {
      const key = term.toLowerCase().trim();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      terms.push(term.trim());
      if (terms.length >= limit) break;
    }
    if (terms.length >= limit) break;
  }

  const earCue =
    /耳/.test(blob) || /(?<![a-z])ears?(?![a-z])/.test(blobL);
  const hasEar = terms.some((term) => EAR_TERMS.has(term.toLowerCase().trim()));
  if (earCue && hasEar) {
    return terms.filter((term) => EAR_ALLOWED.has(term.toLowerCase().trim()));
  }

  return terms;
}

/** 嵌入用查詢：原文 + 展開後的臨床詞，讓向量檢索對準 Merck 術語。 */
export function buildRetrievalQuery(text: string): string {
  const terms = expandComplaintToClinical(text);
  if (terms.length === 0) return text.trim();
  return `${text.trim()}\n${terms.join(' ')}`;
}
