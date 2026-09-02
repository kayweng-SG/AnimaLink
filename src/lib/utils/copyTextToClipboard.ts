import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { logger } from '@/lib/logger';

export async function copyTextToClipboard(text: string): Promise<void> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  } catch (error) {
    logger.error('copyTextToClipboard failed', error);
    throw new Error(getErrorMessage(error, '無法複製到剪貼簿'));
  }
}
