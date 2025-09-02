/**
 * 数据绑定系统 - 处理模板数据绑定和动态内容
 */

import { EventSystem } from './EventSystem';
import { DataSource, DataBinding, DataContext } from '../types';

/**
 * 数据绑定系统类
 * 负责管理数据源和元素之间的绑定关系
 */
export class DataBindingSystem {
  /** 事件系统引用 */
  private _eventSystem: EventSystem;

  /** 数据源存储 */
  private _dataSources: Map<string, DataSource> = new Map();

  /** 数据绑定规则 */
  private _bindings: Map<string, DataBinding[]> = new Map();

  /** 当前数据上下文 */
  private _context: DataContext = {};

  /**
   * 构造函数
   * @param eventSystem 事件系统实例
   */
  constructor(eventSystem: EventSystem) {
    this._eventSystem = eventSystem;
  }

  /**
   * 初始化数据绑定系统
   */
  async initialize(): Promise<void> {
    // 初始化逻辑（如果需要）
    this._eventSystem.emit('data:binding:initialized');
  }

  /**
   * 设置数据源
   * @param id 数据源ID
   * @param dataSource 数据源
   */
  setDataSource(id: string, dataSource: DataSource): void {
    this._dataSources.set(id, dataSource);

    // 触发数据源更新事件
    this._eventSystem.emit('data:source-updated', {
      id,
      dataSource,
    });

    // 重新计算相关绑定
    this._updateBindings(id);
  }

  /**
   * 获取数据源
   * @param id 数据源ID
   */
  getDataSource(id: string): DataSource | undefined {
    return this._dataSources.get(id);
  }

  /**
   * 获取所有数据源
   */
  getAllDataSources(): Map<string, DataSource> {
    return new Map(this._dataSources);
  }

  /**
   * 删除数据源
   * @param id 数据源ID
   */
  removeDataSource(id: string): boolean {
    const removed = this._dataSources.delete(id);

    if (removed) {
      // 清理相关绑定
      this._clearBindingsForDataSource(id);

      // 触发数据源删除事件
      this._eventSystem.emit('data:source-removed', { id });
    }

    return removed;
  }

  /**
   * 绑定元素到数据
   * @param elementId 元素ID
   * @param binding 绑定配置
   */
  bindElement(elementId: string, binding: DataBinding): void {
    if (!this._bindings.has(elementId)) {
      this._bindings.set(elementId, []);
    }

    const bindings = this._bindings.get(elementId)!;

    // 检查是否已存在相同属性的绑定
    const existingIndex = bindings.findIndex(
      (b) => b.property === binding.property
    );
    if (existingIndex >= 0) {
      bindings[existingIndex] = binding;
    } else {
      bindings.push(binding);
    }

    // 触发绑定创建事件
    this._eventSystem.emit('data:binding-created', {
      elementId,
      binding,
    });

    // 立即应用绑定
    this._applyBinding(elementId, binding);
  }

  /**
   * 解除元素绑定
   * @param elementId 元素ID
   * @param property 属性名（可选，不指定则解除所有绑定）
   */
  unbindElement(elementId: string, property?: string): void {
    const bindings = this._bindings.get(elementId);
    if (!bindings) return;

    if (property) {
      // 解除特定属性的绑定
      const index = bindings.findIndex((b) => b.property === property);
      if (index >= 0) {
        const binding = bindings.splice(index, 1)[0];

        // 触发绑定删除事件
        this._eventSystem.emit('data:binding-removed', {
          elementId,
          binding,
        });
      }
    } else {
      // 解除所有绑定
      const removedBindings = bindings.splice(0);
      this._bindings.delete(elementId);

      // 触发绑定删除事件
      removedBindings.forEach((binding) => {
        this._eventSystem.emit('data:binding-removed', {
          elementId,
          binding,
        });
      });
    }
  }

  /**
   * 获取元素的绑定
   * @param elementId 元素ID
   */
  getElementBindings(elementId: string): DataBinding[] {
    return this._bindings.get(elementId)?.slice() || [];
  }

  /**
   * 设置数据上下文
   * @param context 数据上下文
   */
  setContext(context: DataContext): void {
    this._context = { ...context };

    // 触发上下文更新事件
    this._eventSystem.emit('data:context-updated', { context: this._context });

    // 重新应用所有绑定
    this._updateAllBindings();
  }

  /**
   * 获取数据上下文
   */
  getContext(): DataContext {
    return { ...this._context };
  }

  /**
   * 导入绑定配置
   * @param binding 绑定配置
   */
  async importBinding(binding: DataBinding): Promise<void> {
    this.bindElement(binding.elementId, binding);
  }

  /**
   * 更新上下文中的特定值
   * @param key 键名
   * @param value 值
   */
  updateContextValue(key: string, value: any): void {
    this._context[key] = value;

    // 触发上下文值更新事件
    this._eventSystem.emit('data:context-value-updated', {
      key,
      value,
      context: this._context,
    });

    // 重新应用相关绑定
    this._updateBindingsForContextKey(key);
  }

  /**
   * 解析数据路径
   * @param path 数据路径（如 "dataSource.field" 或 "context.variable"）
   */
  resolvePath(path: string): any {
    const parts = path.split('.');

    if (parts.length < 2) {
      return undefined;
    }

    const [source, ...fieldParts] = parts;
    const fieldPath = fieldParts.join('.');

    if (source === 'context') {
      // 从上下文获取数据
      return this._getNestedValue(this._context, fieldPath);
    } else {
      // 从数据源获取数据
      const dataSource = this._dataSources.get(source);
      if (!dataSource) {
        return undefined;
      }

      return this._getNestedValue(dataSource.data, fieldPath);
    }
  }

  /**
   * 应用绑定到元素
   * @param elementId 元素ID
   * @param binding 绑定配置
   */
  private _applyBinding(elementId: string, binding: DataBinding): void {
    const value = this.resolvePath(binding.dataPath);

    if (value !== undefined) {
      // 应用转换函数（如果有）
      const finalValue = binding.transform ? binding.transform(value) : value;

      // 触发绑定应用事件
      this._eventSystem.emit('data:binding-applied', {
        elementId,
        binding,
        value: finalValue,
      });
    }
  }

  /**
   * 更新特定数据源的所有绑定
   * @param dataSourceId 数据源ID
   */
  private _updateBindings(dataSourceId: string): void {
    for (const [elementId, bindings] of this._bindings) {
      for (const binding of bindings) {
        if (binding.dataPath.startsWith(`${dataSourceId}.`)) {
          this._applyBinding(elementId, binding);
        }
      }
    }
  }

  /**
   * 更新所有绑定
   */
  private _updateAllBindings(): void {
    for (const [elementId, bindings] of this._bindings) {
      for (const binding of bindings) {
        this._applyBinding(elementId, binding);
      }
    }
  }

  /**
   * 更新特定上下文键相关的绑定
   * @param contextKey 上下文键名
   */
  private _updateBindingsForContextKey(contextKey: string): void {
    const contextPath = `context.${contextKey}`;

    for (const [elementId, bindings] of this._bindings) {
      for (const binding of bindings) {
        if (binding.dataPath.startsWith(contextPath)) {
          this._applyBinding(elementId, binding);
        }
      }
    }
  }

  /**
   * 清理特定数据源的绑定
   * @param dataSourceId 数据源ID
   */
  private _clearBindingsForDataSource(dataSourceId: string): void {
    for (const [elementId, bindings] of this._bindings) {
      const filteredBindings = bindings.filter(
        (binding) => !binding.dataPath.startsWith(`${dataSourceId}.`)
      );

      if (filteredBindings.length !== bindings.length) {
        if (filteredBindings.length === 0) {
          this._bindings.delete(elementId);
        } else {
          this._bindings.set(elementId, filteredBindings);
        }
      }
    }
  }

  /**
   * 获取嵌套对象的值
   * @param obj 对象
   * @param path 路径
   */
  private _getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => {
      return current && current[key] !== undefined ? current[key] : undefined;
    }, obj);
  }

  /**
   * 清空所有数据
   */
  clear(): void {
    this._dataSources.clear();
    this._bindings.clear();
    this._context = {};

    // 触发清空事件
    this._eventSystem.emit('data:cleared');
  }

  /**
   * 销毁系统
   */
  destroy(): void {
    this.clear();
  }
}
