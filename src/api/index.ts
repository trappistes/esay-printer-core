/**
 * 可视化打印模板设计器工具 - API接口层
 * 提供标准化的编程接口，作为外部应用与核心引擎的桥梁
 */

import { PrinterEngine, createPrinterEngine } from '../core/PrinterEngine';
import {
  EngineConfig,
  EngineInstance,
  EngineState,
  EngineError,
  ElementType,
  ElementProperties,
  Element,
  CanvasState,
  DataSource,
  ExportOptions,
  TemplateData,
  Plugin,
  EventCallbacks,
  ErrorCodes,
} from '../types';

/**
 * API版本信息
 */
export const API_VERSION = '1.0.0';

/**
 * 引擎实例管理器
 * 负责管理多个引擎实例
 */
class EngineManager {
  /** 引擎实例映射 */
  private _engines = new Map<string, PrinterEngine>();

  /** 默认引擎实例 */
  private _defaultEngine: PrinterEngine | null = null;

  /**
   * 创建新的引擎实例
   * @param config 引擎配置
   * @param isDefault 是否设为默认实例
   * @returns 引擎实例
   */
  async createEngine(
    config: EngineConfig,
    isDefault = false
  ): Promise<EngineInstance> {
    const engine = createPrinterEngine();
    const instance = await engine.initialize(config);

    this._engines.set(instance.id, engine);

    if (isDefault || this._defaultEngine === null) {
      this._defaultEngine = engine;
    }

    return instance;
  }

  /**
   * 获取引擎实例
   * @param id 引擎ID，如果不提供则返回默认实例
   * @returns 引擎实例或null
   */
  getEngine(id?: string): PrinterEngine | null {
    if (!id) {
      return this._defaultEngine;
    }

    return this._engines.get(id) || null;
  }

  /**
   * 销毁引擎实例
   * @param id 引擎ID
   * @returns 是否销毁成功
   */
  async destroyEngine(id: string): Promise<boolean> {
    const engine = this._engines.get(id);
    if (!engine) {
      return false;
    }

    await engine.destroy();
    this._engines.delete(id);

    if (this._defaultEngine === engine) {
      this._defaultEngine =
        this._engines.size > 0 ? Array.from(this._engines.values())[0] : null;
    }

    return true;
  }

  /**
   * 销毁所有引擎实例
   */
  async destroyAllEngines(): Promise<void> {
    const destroyPromises = Array.from(this._engines.values()).map((engine) =>
      engine.destroy()
    );
    await Promise.all(destroyPromises);

    this._engines.clear();
    this._defaultEngine = null;
  }
}

/**
 * 全局引擎管理器实例
 */
const engineManager = new EngineManager();

// ============================================================================
// 引擎管理API
// ============================================================================

/**
 * 创建引擎实例
 * @param config 引擎配置
 * @param isDefault 是否设为默认实例
 * @returns 引擎实例
 */
export async function createEngine(
  config: EngineConfig,
  isDefault = false
): Promise<EngineInstance> {
  return engineManager.createEngine(config, isDefault);
}

/**
 * 获取引擎实例
 * @param id 引擎ID，如果不提供则返回默认实例
 * @returns 引擎实例或null
 */
export function getEngine(id?: string): PrinterEngine | null {
  return engineManager.getEngine(id);
}

/**
 * 销毁引擎实例
 * @param id 引擎ID
 * @returns 是否销毁成功
 */
export async function destroyEngine(id: string): Promise<boolean> {
  return engineManager.destroyEngine(id);
}

/**
 * 销毁所有引擎实例
 */
export async function destroyAllEngines(): Promise<void> {
  return engineManager.destroyAllEngines();
}

// ============================================================================
// 元素操作API
// ============================================================================

/**
 * 创建元素
 * @param type 元素类型
 * @param properties 元素属性
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns 创建的元素
 */
export async function createElement(
  type: ElementType,
  properties: ElementProperties,
  engineId?: string
): Promise<Element> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.createElement(type, properties);
}

/**
 * 更新元素
 * @param id 元素ID
 * @param properties 要更新的属性
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns 更新后的元素
 */
export async function updateElement(
  id: string,
  properties: Partial<ElementProperties>,
  engineId?: string
): Promise<Element> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.updateElement(id, properties);
}

/**
 * 删除元素
 * @param id 元素ID
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns 是否删除成功
 */
export async function deleteElement(
  id: string,
  engineId?: string
): Promise<boolean> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.deleteElement(id);
}

/**
 * 根据ID获取元素
 * @param id 元素ID
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns 元素实例或null
 */
export async function getElementById(
  id: string,
  engineId?: string
): Promise<Element | null> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.getElementById(id);
}

/**
 * 获取所有元素
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns 所有元素列表
 */
export async function getAllElements(engineId?: string): Promise<Element[]> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.getAllElements();
}

// ============================================================================
// 画布操作API
// ============================================================================

/**
 * 设置画布尺寸
 * @param width 宽度
 * @param height 高度
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 */
export async function setCanvasSize(
  width: number,
  height: number,
  engineId?: string
): Promise<void> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.setCanvasSize(width, height);
}

/**
 * 获取画布状态
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns 画布状态
 */
export async function getCanvasState(engineId?: string): Promise<CanvasState> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.getCanvasState();
}

/**
 * 设置画布背景色
 * @param color 背景颜色
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 */
export async function setCanvasBackground(
  color: string,
  engineId?: string
): Promise<void> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.setCanvasBackground(color);
}

// ============================================================================
// 选择操作API
// ============================================================================

/**
 * 选择元素
 * @param elementIds 要选择的元素ID列表
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 */
export async function selectElements(
  elementIds: string[],
  engineId?: string
): Promise<void> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.selectElements(elementIds);
}

/**
 * 获取当前选中的元素
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns 选中的元素ID列表
 */
export async function getSelectedElements(
  engineId?: string
): Promise<string[]> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.getSelectedElements();
}

/**
 * 清除选择
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 */
export async function clearSelection(engineId?: string): Promise<void> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.clearSelection();
}

// ============================================================================
// 数据绑定API
// ============================================================================

/**
 * 绑定数据
 * @param elementId 元素ID
 * @param dataPath 数据路径
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 */
export async function bindData(
  elementId: string,
  dataPath: string,
  engineId?: string
): Promise<void> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.bindData(elementId, dataPath);
}

/**
 * 设置数据源
 * @param dataSource 数据源
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 */
export async function setDataSource(
  dataSource: DataSource,
  engineId?: string
): Promise<void> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.setDataSource(dataSource);
}

/**
 * 获取数据源
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns 当前数据源或null
 */
export async function getDataSource(
  engineId?: string
): Promise<DataSource | null> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.getDataSource();
}

// ============================================================================
// 导出API
// ============================================================================

/**
 * 导出为PDF
 * @param options 导出选项
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns PDF Blob
 */
export async function exportToPDF(
  options?: ExportOptions,
  engineId?: string
): Promise<Blob> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.exportToPDF(options);
}

/**
 * 导出为PNG
 * @param options 导出选项
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns PNG Blob
 */
export async function exportToPNG(
  options?: ExportOptions,
  engineId?: string
): Promise<Blob> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.exportToPNG(options);
}

/**
 * 导出为SVG
 * @param options 导出选项
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns SVG字符串
 */
export async function exportToSVG(
  options?: ExportOptions,
  engineId?: string
): Promise<string> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.exportToSVG(options);
}

/**
 * 导出为JSON
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns 模板数据
 */
export async function exportToJSON(engineId?: string): Promise<TemplateData> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.exportToJSON();
}

// ============================================================================
// 导入API
// ============================================================================

/**
 * 从JSON导入
 * @param data 模板数据
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 */
export async function importFromJSON(
  data: TemplateData,
  engineId?: string
): Promise<void> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.importFromJSON(data);
}

// ============================================================================
// 历史操作API
// ============================================================================

/**
 * 撤销操作
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns 是否撤销成功
 */
export async function undo(engineId?: string): Promise<boolean> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.undo();
}

/**
 * 重做操作
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns 是否重做成功
 */
export async function redo(engineId?: string): Promise<boolean> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.redo();
}

/**
 * 是否可以撤销
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns 是否可以撤销
 */
export async function canUndo(engineId?: string): Promise<boolean> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.canUndo();
}

/**
 * 是否可以重做
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns 是否可以重做
 */
export async function canRedo(engineId?: string): Promise<boolean> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.canRedo();
}

// ============================================================================
// 插件API
// ============================================================================

/**
 * 加载插件
 * @param plugin 插件实例
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 */
export async function loadPlugin(
  plugin: Plugin,
  engineId?: string
): Promise<void> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.loadPlugin(plugin);
}

/**
 * 卸载插件
 * @param name 插件名称
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 */
export async function unloadPlugin(
  name: string,
  engineId?: string
): Promise<void> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return await engine.unloadPlugin(name);
}

/**
 * 获取已加载的插件
 * @param engineId 引擎ID，如果不提供则使用默认引擎
 * @returns 插件列表
 */
export async function getLoadedPlugins(engineId?: string): Promise<Plugin[]> {
  const engine = getEngine(engineId);
  if (!engine) {
    throw new Error(`引擎实例不存在: ${engineId || 'default'}`);
  }

  return engine.getLoadedPlugins();
}

// ============================================================================
// 工具函数API
// ============================================================================

/**
 * 获取API版本
 * @returns API版本号
 */
export function getVersion(): string {
  return API_VERSION;
}

/**
 * 检查引擎是否存在
 * @param id 引擎ID，如果不提供则检查默认引擎
 * @returns 是否存在
 */
export function hasEngine(id?: string): boolean {
  return getEngine(id) !== null;
}

// ============================================================================
// 类型导出
// ============================================================================

export {
  // 核心类型
  EngineConfig,
  EngineInstance,
  EngineState,
  ElementType,
  ElementProperties,
  Element,
  CanvasState,
  DataSource,
  ExportOptions,
  TemplateData,
  Plugin,
  EventCallbacks,
  EngineError,
  ErrorCodes,

  // 核心类
  PrinterEngine,
  createPrinterEngine,
};

/**
 * 默认导出 - 包含所有API函数的对象
 */
export default {
  // 版本信息
  version: API_VERSION,

  // 引擎管理
  createEngine,
  getEngine,
  destroyEngine,
  destroyAllEngines,
  hasEngine,

  // 元素操作
  createElement,
  updateElement,
  deleteElement,
  getElementById,
  getAllElements,

  // 画布操作
  setCanvasSize,
  getCanvasState,
  setCanvasBackground,

  // 选择操作
  selectElements,
  getSelectedElements,
  clearSelection,

  // 数据绑定
  bindData,
  setDataSource,
  getDataSource,

  // 导出
  exportToPDF,
  exportToPNG,
  exportToSVG,
  exportToJSON,

  // 导入
  importFromJSON,

  // 历史操作
  undo,
  redo,
  canUndo,
  canRedo,

  // 插件
  loadPlugin,
  unloadPlugin,
  getLoadedPlugins,

  // 工具函数
  getVersion,
};
