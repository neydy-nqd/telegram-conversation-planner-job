/**
 * Delay execution for a specified duration
 * @param ms - Milliseconds to delay
 */
export const delay = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

/**
 * Generate random delay between min and max milliseconds
 * @param min - Minimum delay in milliseconds
 * @param max - Maximum delay in milliseconds
 */
export const randomDelay = (min: number, max: number): Promise<void> => {
  console.log(`🔍 DEBUG: min=${min}, max=${max}`);
  const ms = Math.floor(Math.random() * (max - min + 1)) + min;
  console.log(`⏱️  Random delay: ${(ms / 1000).toFixed(1)}s (${ms}ms)`);
  return delay(ms);
};

