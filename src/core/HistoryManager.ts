/**
 * 历史管理器 - 处理撤销/重做功能
 */

import { EventSystem } from './EventSystem';
import { HistoryEntry, HistoryAction, HistoryState, Element } from '../types';
import { createId } from '../lib/utils';

/**
 * 历史管理器类
 * 负责管理操作历史，提供撤销和重做功能
 */
export class HistoryManager {
  /** 事件系统引用 */
  private _eventSystem: EventSystem;

  /** 历史记录栈 */
  private _history: HistoryEntry[] = [];

  /** 当前历史位置 */
  private _currentIndex = -1;

  /** 最大历史记录数 */
  private _maxHistorySize = 50;

  /** 是否启用历史记录 */
  private _enabled = true;

  /** 是否正在执行撤销/重做操作 */
  private _isUndoRedoing = false;

  /**
   * 构造函数
   * @param eventSystem 事件系统实例
   */
  constructor(eventSystem: EventSystem) {
    this._eventSystem = eventSystem;
    this._bindEvents();
  }

  /**
   * 初始化历史管理器
   */
  async initialize(): Promise<void> {
    // 初始化逻辑（如果需要）
    this._eventSystem.emit('history:initialized');
  }

  /**
   * 添加历史记录
   * @param action 操作类型
   * @param data 操作数据
   * @param description 操作描述
   */
  addEntry(action: HistoryAction, data: any, description?: string): void {
    if (!this._enabled || this._isUndoRedoing) {
      return;
    }

    const entry: HistoryEntry = {
      id: createId(),
      action,
      data: this._cloneData(data),
      description: description || this._getDefaultDescription(action),
      timestamp: Date.now(),
    };

    // 如果当前不在历史记录的末尾，删除后面的记录
    if (this._currentIndex < this._history.length - 1) {
      this._history.splice(this._currentIndex + 1);
    }

    // 添加新记录
    this._history.push(entry);
    this._currentIndex = this._history.length - 1;

    // 限制历史记录数量
    if (this._history.length > this._maxHistorySize) {
      this._history.shift();
      this._currentIndex--;
    }

    // 触发历史记录添加事件
    this._eventSystem.emit('history:entry-added', { entry });
  }

  /**
   * 撤销操作
   */
  async undo(): Promise<boolean> {
    if (!this.canUndo()) {
      return false;
    }

    this._isUndoRedoing = true;

    try {
      const entry = this._history[this._currentIndex];

      // 执行撤销操作
      await this._executeUndo(entry);

      this._currentIndex--;

      // 触发撤销事件
      this._eventSystem.emit('history:undo', { entry });

      return true;
    } catch (error) {
      // 触发撤销失败事件
      this._eventSystem.emit('history:undo-failed', { error });
      return false;
    } finally {
      this._isUndoRedoing = false;
    }
  }

  /**
   * 重做操作
   */
  async redo(): Promise<boolean> {
    if (!this.canRedo()) {
      return false;
    }

    this._isUndoRedoing = true;

    try {
      this._currentIndex++;
      const entry = this._history[this._currentIndex];

      // 执行重做操作
      await this._executeRedo(entry);

      // 触发重做事件
      this._eventSystem.emit('history:redo', { entry });

      return true;
    } catch (error) {
      this._currentIndex--; // 回滚索引

      // 触发重做失败事件
      this._eventSystem.emit('history:redo-failed', { error });
      return false;
    } finally {
      this._isUndoRedoing = false;
    }
  }

  /**
   * 检查是否可以撤销
   */
  canUndo(): boolean {
    return this._enabled && this._currentIndex >= 0;
  }

  /**
   * 检查是否可以重做
   */
  canRedo(): boolean {
    return this._enabled && this._currentIndex < this._history.length - 1;
  }

  /**
   * 获取历史状态
   */
  getState(): HistoryState {
    return {
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
      currentIndex: this._currentIndex,
      totalEntries: this._history.length,
      enabled: this._enabled,
    };
  }

  /**
   * 获取历史记录列表
   * @param limit 限制数量
   */
  getHistory(limit?: number): HistoryEntry[] {
    const history = this._history.slice();

    if (limit && limit > 0) {
      return history.slice(-limit);
    }

    return history;
  }

  /**
   * 获取当前历史记录
   */
  getCurrentEntry(): HistoryEntry | null {
    if (this._currentIndex >= 0 && this._currentIndex < this._history.length) {
      return this._history[this._currentIndex];
    }
    return null;
  }

  /**
   * 清空历史记录
   */
  clear(): void {
    const oldHistory = this._history.slice();

    this._history = [];
    this._currentIndex = -1;

    // 触发历史清空事件
    this._eventSystem.emit('history:cleared', { oldHistory });
  }

  /**
   * 设置是否启用历史记录
   * @param enabled 是否启用
   */
  setEnabled(enabled: boolean): void {
    this._enabled = enabled;

    // 触发启用状态变化事件
    this._eventSystem.emit('history:enabled-changed', { enabled });
  }

  /**
   * 设置最大历史记录数
   * @param maxSize 最大数量
   */
  setMaxHistorySize(maxSize: number): void {
    if (maxSize <= 0) {
      throw new Error('最大历史记录数必须大于0');
    }

    this._maxHistorySize = maxSize;

    // 如果当前历史记录超过限制，删除旧记录
    if (this._history.length > maxSize) {
      const removeCount = this._history.length - maxSize;
      this._history.splice(0, removeCount);
      this._currentIndex = Math.max(-1, this._currentIndex - removeCount);
    }
  }

  /**
   * 绑定事件监听器
   */
  private _bindEvents(): void {
    // 监听元素操作事件，自动记录历史
    this._eventSystem.on('element:created', (data) => {
      // 只有在非撤销/重做状态下才记录历史
      if (!this._isUndoRedoing) {
        this.addEntry(
          'create',
          {
            elementId: data.element.id,
            element: data.element,
          },
          `创建${data.element.type}元素`
        );
      }
    });

    // 监听元素属性更新事件
    this._eventSystem.on('element:updated', (data) => {
      // 只有在非撤销/重做状态下才记录历史
      if (!this._isUndoRedoing) {
        this.addEntry(
          'update',
          {
            elementId: data.element.id,
            oldElement: data.oldElement,
            newElement: data.element,
            updateData: data.updateData,
          },
          `更新${data.element.type}元素`
        );
      }
    });

    // 监听元素删除事件
    this._eventSystem.on('element:deleted', (data) => {
      // 只有在非撤销/重做状态下才记录历史
      if (!this._isUndoRedoing) {
        this.addEntry(
          'delete',
          {
            elementId: data.element.id,
            element: data.element,
          },
          `删除${data.element.type}元素`
        );
      }
    });
  }

  /**
   * 执行撤销操作
   * @param entry 历史记录
   */
  private async _executeUndo(entry: HistoryEntry): Promise<void> {
    switch (entry.action) {
      case 'create':
        // 撤销创建 = 删除元素
        this._eventSystem.emit('history:undo-create', {
          elementId: entry.data.elementId,
        });
        break;

      case 'update':
        // 撤销更新 = 恢复旧状态
        this._eventSystem.emit('history:undo-update', {
          elementId: entry.data.elementId,
          element: entry.data.oldElement,
        });
        break;

      case 'delete':
        // 撤销删除 = 重新创建元素
        this._eventSystem.emit('history:undo-delete', {
          element: entry.data.element,
        });
        break;

      case 'move':
        // 撤销移动 = 恢复原位置
        this._eventSystem.emit('history:undo-move', {
          elementId: entry.data.elementId,
          oldPosition: entry.data.oldPosition,
        });
        break;

      default:
        throw new Error(`不支持的撤销操作: ${entry.action}`);
    }
  }

  /**
   * 执行重做操作
   * @param entry 历史记录
   */
  private async _executeRedo(entry: HistoryEntry): Promise<void> {
    switch (entry.action) {
      case 'create':
        // 重做创建 = 重新创建元素
        this._eventSystem.emit('history:redo-create', {
          element: entry.data.element,
        });
        break;

      case 'update':
        // 重做更新 = 应用新状态
        this._eventSystem.emit('history:redo-update', {
          elementId: entry.data.elementId,
          element: entry.data.newElement,
        });
        break;

      case 'delete':
        // 重做删除 = 再次删除元素
        this._eventSystem.emit('history:redo-delete', {
          elementId: entry.data.elementId,
        });
        break;

      case 'move':
        // 重做移动 = 应用新位置
        this._eventSystem.emit('history:redo-move', {
          elementId: entry.data.elementId,
          newPosition: entry.data.newPosition,
        });
        break;

      default:
        throw new Error(`不支持的重做操作: ${entry.action}`);
    }
  }

  /**
   * 获取默认操作描述
   * @param action 操作类型
   */
  private _getDefaultDescription(action: HistoryAction): string {
    const descriptions = {
      create: '创建元素',
      update: '更新元素',
      delete: '删除元素',
      move: '移动元素',
      resize: '调整大小',
      rotate: '旋转元素',
      group: '组合元素',
      ungroup: '取消组合',
      copy: '复制元素',
      paste: '粘贴元素',
    };

    return descriptions[action] || '未知操作';
  }

  /**
   * 深度克隆数据
   * @param data 要克隆的数据
   */
  private _cloneData(data: any): any {
    try {
      return JSON.parse(JSON.stringify(data));
    } catch (error) {
      // 如果无法序列化，返回原数据
      return data;
    }
  }

  /**
   * 销毁管理器
   */
  destroy(): void {
    this.clear();
    this._enabled = false;
  }
}
