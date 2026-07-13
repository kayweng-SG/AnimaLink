import { describe, expect, it } from 'vitest';
import {
  buildAlertChatPrompt,
  getAlertHeadline,
  isCriticalAlert,
} from '@/lib/alerts/describeAlert';

describe('describeAlert', () => {
  it('builds headline and chat prompt from alert metrics', () => {
    const alert = {
      metric_key: 'activity_level',
      delta_percent: 18,
      baseline_value: 4.2,
      current_value: 3.4,
      guidance_title: '活動量下降處置',
    };

    expect(getAlertHeadline(alert)).toBe('活動量較個人基準下降 18%');

    const prompt = buildAlertChatPrompt(alert, 'Mega');
    expect(prompt).toContain('Mega');
    expect(prompt).toContain('活動量');
    expect(prompt).toContain('18%');
    expect(prompt).toContain('活動量下降處置');
  });

  it('detects critical severity', () => {
    expect(isCriticalAlert('critical')).toBe(true);
    expect(isCriticalAlert('warning')).toBe(false);
  });
});
