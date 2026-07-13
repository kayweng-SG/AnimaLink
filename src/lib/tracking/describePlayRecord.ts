import {
  PLAY_INTENSITY_LEVELS,
  PLAY_RELEASE_LEVELS,
} from '@/data/trackingFormOptions';
import type { DailyBehaviorRecordRow } from '@/types/database';

export function parsePlayReleaseLevel(
  emotionTag: string | null | undefined,
): number | null {
  if (!emotionTag?.startsWith('release:')) return null;
  const level = Number(emotionTag.slice('release:'.length));
  return Number.isFinite(level) ? level : null;
}

export function describePlayRecord(
  record: Pick<
    DailyBehaviorRecordRow,
    'value_numeric' | 'value_rating' | 'emotion_tag'
  >,
): string {
  const parts: string[] = [];
  const releaseLevel = parsePlayReleaseLevel(record.emotion_tag);
  const isNewFormat =
    (record.value_numeric != null && Number.isFinite(record.value_numeric)) ||
    releaseLevel != null;

  if (record.value_numeric != null && Number.isFinite(record.value_numeric)) {
    parts.push(`${record.value_numeric} 分鐘`);
  }

  if (isNewFormat && record.value_rating != null && Number.isFinite(record.value_rating)) {
    const intensity = PLAY_INTENSITY_LEVELS.find(
      (level) => level.value === record.value_rating,
    );
    parts.push(intensity ? `激烈：${intensity.label}` : `激烈 ${record.value_rating}/5`);
  }

  if (releaseLevel != null) {
    const release = PLAY_RELEASE_LEVELS.find((level) => level.value === releaseLevel);
    parts.push(release ? `釋放：${release.label}` : `釋放 ${releaseLevel}/5`);
  } else if (
    !isNewFormat &&
    record.value_rating != null &&
    Number.isFinite(record.value_rating)
  ) {
    const release = PLAY_RELEASE_LEVELS.find(
      (level) => level.value === record.value_rating,
    );
    parts.push(release ? `釋放：${release.label}` : `釋放 ${record.value_rating}/5`);
  }

  return parts.join(' · ') || '已紀錄';
}
