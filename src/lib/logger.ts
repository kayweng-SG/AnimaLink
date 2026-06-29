type LogContext = Record<string, unknown>;

function formatError(error: unknown): { message: string; stack?: string } {
  if (error instanceof Error) {
    return { message: error.message, stack: error.stack };
  }
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  ) {
    return { message: (error as { message: string }).message };
  }
  return { message: String(error) };
}

export const logger = {
  error(message: string, error?: unknown, context?: LogContext): void {
    const payload = { ...formatError(error), ...context };
    if (import.meta.env.DEV) {
      console.error(`[AnimaLink] ${message}`, payload);
    }
  },

  info(message: string, context?: LogContext): void {
    if (import.meta.env.DEV) {
      console.info(`[AnimaLink] ${message}`, context ?? {});
    }
  },

  warn(message: string, context?: LogContext): void {
    if (import.meta.env.DEV) {
      console.warn(`[AnimaLink] ${message}`, context ?? {});
    }
  },
};
