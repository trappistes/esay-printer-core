/**
 * 事件系统 - 处理内部事件和与宿主应用的通信
 */

export type EventListener = (
  data?: any,
  eventType?: string,
  source?: string
) => void | Promise<void>;

/**
 * 事件系统类
 */
export class EventSystem {
  private _listeners = new Map<string, Set<EventListener>>();
  private _onceListeners = new Map<string, Set<EventListener>>();

  constructor() {
    // 简化构造函数，移除配置参数
  }

  /**
   * 添加事件监听器
   */
  on(eventType: string, listener: EventListener): void {
    if (!this._listeners.has(eventType)) {
      this._listeners.set(eventType, new Set());
    }
    this._listeners.get(eventType)!.add(listener);
  }

  /**
   * 添加一次性事件监听器
   */
  once(eventType: string, listener: EventListener): void {
    if (!this._onceListeners.has(eventType)) {
      this._onceListeners.set(eventType, new Set());
    }
    this._onceListeners.get(eventType)!.add(listener);
  }

  /**
   * 移除事件监听器
   */
  off(eventType: string, listener: EventListener): void {
    const listeners = this._listeners.get(eventType);
    if (listeners) {
      listeners.delete(listener);
      if (listeners.size === 0) {
        this._listeners.delete(eventType);
      }
    }

    const onceListeners = this._onceListeners.get(eventType);
    if (onceListeners) {
      onceListeners.delete(listener);
      if (onceListeners.size === 0) {
        this._onceListeners.delete(eventType);
      }
    }
  }

  /**
   * 发射事件
   */
  async emit(eventType: string, data?: any, source?: string): Promise<boolean> {
    let hasListeners = false;

    // 处理普通监听器
    const listeners = this._listeners.get(eventType);
    if (listeners && listeners.size > 0) {
      hasListeners = true;
      const listenersCopy = Array.from(listeners);

      for (const listener of listenersCopy) {
        try {
          await listener(data, eventType, source);
        } catch (error) {
          // 监听器执行错误
        }
      }
    }

    // 处理一次性监听器
    const onceListeners = this._onceListeners.get(eventType);
    if (onceListeners && onceListeners.size > 0) {
      hasListeners = true;
      const onceListenersCopy = Array.from(onceListeners);
      onceListeners.clear();

      if (onceListeners.size === 0) {
        this._onceListeners.delete(eventType);
      }

      for (const listener of onceListenersCopy) {
        try {
          await listener(data, eventType, source);
        } catch (error) {
          // 一次性监听器执行错误
        }
      }
    }

    return hasListeners;
  }

  /**
   * 同步发射事件
   */
  emitSync(eventType: string, data?: any, source?: string): boolean {
    let hasListeners = false;

    // 处理普通监听器
    const listeners = this._listeners.get(eventType);
    if (listeners && listeners.size > 0) {
      hasListeners = true;
      const listenersCopy = Array.from(listeners);

      for (const listener of listenersCopy) {
        try {
          listener(data, eventType, source);
        } catch (error) {
          // 同步监听器执行错误
        }
      }
    }

    // 处理一次性监听器
    const onceListeners = this._onceListeners.get(eventType);
    if (onceListeners && onceListeners.size > 0) {
      hasListeners = true;
      const onceListenersCopy = Array.from(onceListeners);
      onceListeners.clear();

      for (const listener of onceListenersCopy) {
        try {
          listener(data, eventType, source);
        } catch (error) {
          // 同步一次性监听器执行错误
        }
      }
    }

    return hasListeners;
  }

  /**
   * 移除指定事件的所有监听器
   */
  removeAllListeners(eventType: string): void {
    this._listeners.delete(eventType);
    this._onceListeners.delete(eventType);
  }

  /**
   * 获取指定事件的监听器数量
   */
  listenerCount(eventType: string): number {
    const regularListeners = this._listeners.get(eventType)?.size || 0;
    const onceListeners = this._onceListeners.get(eventType)?.size || 0;
    return regularListeners + onceListeners;
  }

  /**
   * 销毁事件系统
   */
  destroy(): void {
    this._listeners.clear();
    this._onceListeners.clear();
  }
}
