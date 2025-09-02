/**
 * 合并CSS类名（简化版本，不依赖外部库）
 * @param inputs 类名输入
 * @returns 合并后的类名
 */
export function cn(...inputs: (string | undefined | null | false)[]): string {
  return inputs.filter(Boolean).join(' ');
}

/**
 * 生成唯一ID
 * @param prefix 前缀
 * @returns 唯一ID
 */
export function createId(prefix = 'id'): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `${prefix}_${timestamp}_${random}`;
}

/**
 * 统一错误处理工具函数
 * @param error 错误对象
 * @returns 错误消息字符串
 */
export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * 创建统一的错误对象
 * @param code 错误代码
 * @param message 错误消息或消息前缀
 * @param originalError 原始错误（可选）
 * @returns 错误对象
 */
export function createError(
  code: string,
  message: string,
  originalError?: Error | unknown
): import('../types').EngineError {
  // 如果originalError不是Error类型，将其转换为错误消息
  let finalMessage = message;
  let errorDetails: Error | undefined;

  if (originalError) {
    if (originalError instanceof Error) {
      // 如果message看起来像前缀（以冒号结尾或不包含具体错误信息），则组合消息
      if (message.endsWith(':') || message.endsWith('：')) {
        finalMessage = `${message} ${originalError.message}`;
      } else if (!message.includes(originalError.message)) {
        finalMessage = `${message}: ${originalError.message}`;
      }
      errorDetails = originalError;
    } else {
      // 处理非Error类型的原始错误
      const errorMessage = getErrorMessage(originalError);
      if (message.endsWith(':') || message.endsWith('：')) {
        finalMessage = `${message} ${errorMessage}`;
      } else if (!message.includes(errorMessage)) {
        finalMessage = `${message}: ${errorMessage}`;
      }
    }
  }

  // 安全地获取stack trace
  const stack = errorDetails?.stack || 'No stack trace available';

  return {
    code,
    message: finalMessage,
    details: errorDetails,
    timestamp: new Date().toISOString(),
    stack,
  };
}

/**
 * @deprecated 使用 createError 代替
 * 创建带统一错误处理的错误对象
 */
export function createEngineError(
  code: string,
  prefix: string,
  error: unknown
): import('../types').EngineError {
  return createError(code, prefix, error);
}

/**
 * 深度克隆对象
 * @param obj 要克隆的对象
 * @returns 克隆后的对象
 */
export function deepClone<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }

  if (obj instanceof Date) {
    return new Date(obj.getTime()) as T;
  }

  if (obj instanceof Array) {
    return obj.map((item) => deepClone(item)) as T;
  }

  if (typeof obj === 'object') {
    const cloned = {} as T;
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        cloned[key] = deepClone(obj[key]);
      }
    }
    return cloned;
  }

  return obj;
}

/**
 * 防抖函数
 * @param func 要防抖的函数
 * @param delay 延迟时间（毫秒）
 * @returns 防抖后的函数
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout;

  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
}

/**
 * 节流函数
 * @param func 要节流的函数
 * @param delay 延迟时间（毫秒）
 * @returns 节流后的函数
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let lastCall = 0;

  return (...args: Parameters<T>) => {
    const now = Date.now();
    if (now - lastCall >= delay) {
      lastCall = now;
      func(...args);
    }
  };
}
