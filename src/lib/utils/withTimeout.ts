export function withTimeout<T>(
  promise: PromiseLike<T>,
  ms: number,
  timeoutMessage = '連線逾時，請稍後再試',
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, ms);

    Promise.resolve(promise)
      .then((value) => {
        window.clearTimeout(timer);
        resolve(value);
      })
      .catch((error: unknown) => {
        window.clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(timeoutMessage));
      });
  });
}
