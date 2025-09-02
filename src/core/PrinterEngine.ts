/**
 * 可视化打印模板设计器工具 - 核心引擎控制器
 * 基于无头设计模式的主入口和协调器
 */

import {
  EngineConfig,
  EngineInstance,
  EngineState,
  PrinterEngineAPI,
  ElementType,
  ElementProperties,
  Element,
  CanvasState,
  DataSource,
  DataBinding,
  ExportOptions,
  TemplateData,
  Plugin,
  EngineError,
  ErrorCodes,
} from '../types';
import { EventSystem } from './EventSystem';
import { ElementManager } from './ElementManager';
import { CanvasEngine } from './CanvasEngine';
import { DataBindingSystem } from './DataBindingSystem';
import { ExportManager } from './ExportManager';
import { HistoryManager } from './HistoryManager';
import { PluginManager } from './PluginManager';

import { createId, createError } from '../lib/utils';

/**
 * 核心引擎控制器类
 * 负责协调各个子系统，提供统一的API接口
 */
export class PrinterEngine implements PrinterEngineAPI {
  /** 引擎实例ID */
  private readonly _id: string;

  /** 引擎配置 */
  private _config: EngineConfig;

  /** 引擎状态 */
  private _state: EngineState = EngineState.UNINITIALIZED;

  /** 事件系统 */
  private _eventSystem?: EventSystem;

  /** 元素管理器 */
  private _elementManager?: ElementManager;

  /** 画布引擎 */
  private _canvasEngine?: CanvasEngine;

  /** 数据绑定系统 */
  private _dataBindingSystem?: DataBindingSystem;

  /** 导出管理器 */
  private _exportManager?: ExportManager;

  /** 历史管理器 */
  private _historyManager?: HistoryManager;

  /** 插件管理器 */
  private _pluginManager?: PluginManager;

  /**
   * 构造函数
   * @param config 引擎配置
   */
  constructor(config?: EngineConfig) {
    this._id = createId();
    this._config = config || { width: 800, height: 600 };
    this._state = EngineState.UNINITIALIZED;
  }

  /**
   * 获取引擎实例ID
   */
  get id(): string {
    return this._id;
  }

  /**
   * 获取引擎配置
   */
  get config(): EngineConfig {
    return { ...this._config };
  }

  /**
   * 获取引擎状态
   */
  get state(): EngineState {
    return this._state;
  }

  /**
   * 获取事件系统
   */
  get eventSystem(): EventSystem {
    if (!this._eventSystem) {
      throw createError(ErrorCodes.INITIALIZATION_FAILED, '事件系统尚未初始化');
    }
    return this._eventSystem;
  }

  // ============================================================================
  // 初始化和生命周期管理
  // ============================================================================

  /**
   * 初始化引擎
   * @param config 引擎配置
   * @returns 引擎实例
   */
  async initialize(config: EngineConfig): Promise<EngineInstance> {
    if (this._state !== EngineState.UNINITIALIZED) {
      throw createError(
        ErrorCodes.INITIALIZATION_FAILED,
        `引擎状态为${this._state}，无法初始化`
      );
    }

    try {
      this._setState(EngineState.INITIALIZING);

      // 保存配置
      this._config = { ...config };

      // 初始化各个子系统（包括事件绑定）
      await this._initializeSubSystems();

      // 注册事件回调
      this._registerEventCallbacks();

      // 加载插件
      if (config.plugins && config.plugins.length > 0) {
        await this._loadPlugins(config.plugins);
      }

      this._setState(EngineState.READY);

      return {
        id: this._id,
        config: this.config,
        state: this._state,
        destroy: this.destroy.bind(this),
      };
    } catch (error) {
      this._setState(EngineState.ERROR);
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw createError(
        ErrorCodes.INITIALIZATION_FAILED,
        `引擎初始化失败: ${errorMessage}`
      );
    }
  }

  /**
   * 销毁引擎
   */
  async destroy(): Promise<void> {
    if (this._state === EngineState.DESTROYED) {
      return;
    }

    try {
      // 卸载所有插件 - 需要逐个卸载
      if (this._pluginManager) {
        const loadedPlugins = await this._pluginManager.getLoadedPlugins();
        for (const plugin of loadedPlugins) {
          await this._pluginManager.unload(plugin.info.name);
        }
      }

      // 清理内部事件监听器
      this._unbindInternalEvents();

      // 销毁各个子系统
      await this._destroySubSystems();

      this._setState(EngineState.DESTROYED);
    } catch (error) {
      // 如果_eventSystem还存在，使用它来处理错误
      if (this._eventSystem) {
        this._handleError(
          createError(
            ErrorCodes.INITIALIZATION_FAILED,
            `引擎销毁失败: ${error instanceof Error ? error.message : String(error)}`
          )
        );
      } else {
        // 如果_eventSystem已经被销毁，直接抛出错误
        console.error('引擎销毁失败:', error);
      }
      this._setState(EngineState.DESTROYED);
    }
  }

  // ============================================================================
  // 元素操作接口
  // ============================================================================

  /**
   * 创建元素
   * @param type 元素类型
   * @param properties 元素属性
   * @returns 创建的元素
   */
  async createElement(
    type: ElementType,
    properties: ElementProperties
  ): Promise<Element> {
    this._ensureInitialized();
    this._ensureSubSystems();

    try {
      // ElementManager已经处理了Element到fabric.Object的转换和画布添加
      const element = await this._elementManager!.createElement(
        type,
        properties
      );

      // 记录历史
      this._historyManager!.addEntry(
        'create',
        {
          elementId: element.id,
          elementData: element,
        },
        `创建${type}元素`
      );

      return element;
    } catch (error) {
      throw createError(
        ErrorCodes.INVALID_ELEMENT_TYPE,
        `创建元素失败: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * 更新元素
   * @param id 元素ID
   * @param properties 要更新的属性
   * @returns 更新后的元素
   */
  async updateElement(
    id: string,
    properties: Partial<ElementProperties>
  ): Promise<Element> {
    this._ensureInitialized();
    this._ensureSubSystems();

    const element = this._elementManager!.getElement(id);
    if (!element) {
      throw createError(
        ErrorCodes.ELEMENT_NOT_FOUND,
        `未找到ID为 ${id} 的元素`
      );
    }

    try {
      // 使用ElementManager的updateElement方法，它会自动处理fabric对象的更新
      const updatedElement = await this._elementManager!.updateElement(id, {
        properties,
      });

      // 记录历史
      this._historyManager!.addEntry(
        'update',
        {
          elementId: id,
          elementData: updatedElement,
        },
        `更新元素${id}`
      );

      return updatedElement;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw createError(
        ErrorCodes.INVALID_PROPERTIES,
        `更新元素失败: ${errorMessage}`
      );
    }
  }

  /**
   * 删除元素
   * @param id 元素ID
   * @returns 是否删除成功
   */
  async deleteElement(id: string): Promise<boolean> {
    this._ensureInitialized();
    this._ensureSubSystems();

    const element = await this._elementManager!.getElement(id);
    if (!element) {
      return false;
    }

    try {
      // 记录删除前的状态
      const elementData = { ...element };

      // 从画布移除（由ElementManager处理）

      // 从管理器移除
      await this._elementManager!.deleteElement(id);

      // 记录历史
      this._historyManager!.addEntry(
        'delete',
        {
          elementId: id,
          elementData: elementData,
        },
        `删除元素${id}`
      );

      return true;
    } catch (error) {
      throw createError(ErrorCodes.ELEMENT_NOT_FOUND, '删除元素失败', error);
    }
  }

  /**
   * 根据ID获取元素
   * @param id 元素ID
   * @returns 元素实例或null
   */
  async getElementById(id: string): Promise<Element | null> {
    this._ensureInitialized();
    this._ensureSubSystems();
    return this._elementManager!.getElement(id) || null;
  }

  /**
   * 获取所有元素
   * @returns 所有元素列表
   */
  async getAllElements(): Promise<Element[]> {
    this._ensureInitialized();
    this._ensureSubSystems();
    return this._elementManager!.getAllElements();
  }

  // ============================================================================
  // 画布操作接口
  // ============================================================================

  /**
   * 设置画布尺寸
   * @param width 宽度
   * @param height 高度
   */
  async setCanvasSize(width: number, height: number): Promise<void> {
    this._ensureInitialized();
    this._ensureSubSystems();

    try {
      await this._canvasEngine!.setSize({ width, height });
      this._config.width = width;
      this._config.height = height;
    } catch (error) {
      throw createError(
        ErrorCodes.CANVAS_OPERATION_FAILED,
        '设置画布尺寸失败',
        error
      );
    }
  }

  /**
   * 获取画布状态
   * @returns 画布状态
   */
  async getCanvasState(): Promise<CanvasState> {
    this._ensureInitialized();
    this._ensureSubSystems();
    return this._canvasEngine!.getState();
  }

  /**
   * 设置画布背景色
   * @param color 背景颜色
   */
  async setCanvasBackground(color: string): Promise<void> {
    this._ensureInitialized();
    this._ensureSubSystems();

    try {
      await this._canvasEngine!.setBackground({ color });
      this._config.backgroundColor = color;
    } catch (error) {
      throw createError(
        ErrorCodes.CANVAS_OPERATION_FAILED,
        '设置画布背景失败',
        error
      );
    }
  }

  /**
   * 适应画布到容器
   */
  fitToContainer(): void {
    this._ensureInitialized();
    this._ensureSubSystems();
    this._canvasEngine!.fitToContainer();
  }

  // ============================================================================
  // 选择操作接口
  // ============================================================================

  /**
   * 选择元素
   * @param elementIds 要选择的元素ID列表
   */
  async selectElements(elementIds: string[]): Promise<void> {
    this._ensureInitialized();
    this._ensureSubSystems();
    await this._canvasEngine!.selectElements(elementIds);
  }

  /**
   * 获取当前选中的元素
   * @returns 选中的元素ID列表
   */
  async getSelectedElements(): Promise<string[]> {
    this._ensureInitialized();
    this._ensureSubSystems();
    return this._canvasEngine!.getSelectedElements();
  }

  /**
   * 清除选择
   */
  async clearSelection(): Promise<void> {
    this._ensureInitialized();
    this._ensureSubSystems();
    await this._canvasEngine!.clearSelection();
  }

  /**
   * 清空画布所有内容
   */
  async clear(): Promise<void> {
    this._ensureInitialized();
    this._ensureSubSystems();

    // 获取当前所有元素用于历史记录
    const allElements = this._elementManager!.getAllElements();

    // 直接调用ElementManager的clear方法，彻底清空画布和数据
    this._elementManager!.clear();

    // 记录清空操作到历史 - 使用delete操作类型
    this._historyManager!.addEntry(
      'delete',
      {
        elements: allElements,
        isClearAll: true,
      },
      '清空画布'
    );
  }

  // ============================================================================
  // 数据绑定接口
  // ============================================================================

  /**
   * 绑定数据
   * @param elementId 元素ID
   * @param dataPath 数据路径
   */
  async bindData(elementId: string, dataPath: string): Promise<void> {
    this._ensureInitialized();
    this._ensureSubSystems();

    try {
      // 创建数据绑定配置
      const binding: DataBinding = {
        elementId,
        property: 'text', // 默认绑定到text属性
        dataPath,
        bindingType: 'text',
      };

      // 调用数据绑定系统进行绑定
      this._dataBindingSystem!.bindElement(elementId, binding);
    } catch (error) {
      throw createError(ErrorCodes.DATA_BINDING_FAILED, '数据绑定失败', error);
    }
  }

  /**
   * 设置数据源
   * @param dataSource 数据源
   */
  async setDataSource(dataSource: DataSource): Promise<void> {
    this._ensureInitialized();
    this._ensureSubSystems();

    try {
      await this._dataBindingSystem!.setDataSource(dataSource.id, dataSource);
    } catch (error) {
      throw createError(
        ErrorCodes.DATA_BINDING_FAILED,
        '设置数据源失败',
        error
      );
    }
  }

  /**
   * 获取数据源
   * @returns 当前数据源或null
   */
  async getDataSource(id?: string): Promise<DataSource | null> {
    this._ensureInitialized();
    this._ensureSubSystems();
    if (id) {
      return this._dataBindingSystem!.getDataSource(id) || null;
    }
    // 如果没有提供ID，返回第一个数据源或null
    const dataSources = this._dataBindingSystem!.getAllDataSources
      ? this._dataBindingSystem!.getAllDataSources()
      : [];
    return Array.isArray(dataSources) && dataSources.length > 0
      ? dataSources[0]
      : null;
  }

  // ============================================================================
  // 导出接口
  // ============================================================================

  /**
   * 导出为PDF
   * @param options 导出选项
   * @returns PDF Blob
   */
  async exportToPDF(options?: ExportOptions): Promise<Blob> {
    this._ensureInitialized();
    this._ensureSubSystems();

    try {
      const canvasState = await this.getCanvasState();
      return await this._exportManager!.exportToPDF(canvasState, options);
    } catch (error) {
      throw createError(ErrorCodes.EXPORT_FAILED, '导出PDF失败', error);
    }
  }

  /**
   * 导出为PNG
   * @param options 导出选项
   * @returns PNG Blob
   */
  async exportToPNG(options?: ExportOptions): Promise<Blob> {
    this._ensureInitialized();
    this._ensureSubSystems();

    try {
      const canvasState = await this.getCanvasState();
      return this._exportManager!.exportToPNG(canvasState, options);
    } catch (error) {
      throw createError(ErrorCodes.EXPORT_FAILED, '导出PNG失败', error);
    }
  }

  /**
   * 导出为SVG
   * @param options 导出选项
   * @returns SVG字符串
   */
  async exportToSVG(options?: ExportOptions): Promise<string> {
    this._ensureInitialized();
    this._ensureSubSystems();

    try {
      const canvasState = await this.getCanvasState();
      return this._exportManager!.exportToSVG(canvasState, options);
    } catch (error) {
      throw createError(ErrorCodes.EXPORT_FAILED, '导出SVG失败', error);
    }
  }

  /**
   * 导出为JSON
   * @returns 模板数据
   */
  async exportToJSON(): Promise<TemplateData> {
    this._ensureInitialized();
    this._ensureSubSystems();

    try {
      const canvasState = await this.getCanvasState();
      // 获取数据绑定信息（暂时返回空数组）
      const dataBindings: any[] = [];
      const elements = this._elementManager!.getAllElements();

      const canvas = this._canvasEngine!.getCanvas();
      if (!canvas) {
        throw new Error('画布未初始化');
      }

      return this._exportManager!.exportToJSON(canvas, elements, canvasState, {
        dataBindings,
        config: this._config,
      });
    } catch (error) {
      throw createError(ErrorCodes.EXPORT_FAILED, '导出JSON失败', error);
    }
  }

  // ============================================================================
  // 导入接口
  // ============================================================================

  /**
   * 从JSON导入
   * @param data 模板数据
   */
  async importFromJSON(data: TemplateData): Promise<void> {
    this._ensureInitialized();

    try {
      // 清空当前内容
      await this._clearAll();

      // 设置画布配置
      await this.setCanvasSize(data.canvas.width, data.canvas.height);
      await this.setCanvasBackground(data.canvas.backgroundColor);

      // 导入元素
      for (const elementData of data.elements) {
        // 将ElementData转换为Element
        const elementProperties: ElementProperties = {
          x: elementData.properties?.x || 0,
          y: elementData.properties?.y || 0,
          width: elementData.properties?.width || 100,
          height: elementData.properties?.height || 100,
          ...elementData.properties,
        };
        await this._elementManager!.createElement(
          elementData.type as ElementType,
          elementProperties
        );
      }

      // 导入数据绑定
      for (const binding of data.dataBindings) {
        this._dataBindingSystem!.importBinding(binding);
      }

      // 清空历史记录
      this._historyManager!.clear();
    } catch (error) {
      throw createError(ErrorCodes.EXPORT_FAILED, '导入JSON失败', error);
    }
  }

  // ============================================================================
  // 历史操作接口
  // ============================================================================

  /**
   * 撤销操作
   * @returns 是否撤销成功
   */
  async undo(): Promise<boolean> {
    this._ensureInitialized();
    this._ensureSubSystems();
    return this._historyManager!.undo();
  }

  /**
   * 重做操作
   * @returns 是否重做成功
   */
  async redo(): Promise<boolean> {
    this._ensureInitialized();
    this._ensureSubSystems();
    return this._historyManager!.redo();
  }

  /**
   * 是否可以撤销
   * @returns 是否可以撤销
   */
  async canUndo(): Promise<boolean> {
    this._ensureInitialized();
    this._ensureSubSystems();
    return this._historyManager!.canUndo();
  }

  /**
   * 是否可以重做
   * @returns 是否可以重做
   */
  async canRedo(): Promise<boolean> {
    this._ensureInitialized();
    this._ensureSubSystems();
    return this._historyManager!.canRedo();
  }

  // ============================================================================
  // 插件接口
  // ============================================================================

  /**
   * 加载插件
   * @param plugin 插件实例
   */
  async loadPlugin(plugin: Plugin): Promise<void> {
    this._ensureInitialized();
    this._ensureSubSystems();

    try {
      await this._pluginManager!.load(plugin.name);
    } catch (error) {
      throw createError(ErrorCodes.PLUGIN_LOAD_FAILED, '加载插件失败', error);
    }
  }

  /**
   * 卸载插件
   * @param name 插件名称
   */
  async unloadPlugin(name: string): Promise<void> {
    this._ensureInitialized();
    this._ensureSubSystems();

    try {
      await this._pluginManager!.unload(name);
    } catch (error) {
      throw createError(ErrorCodes.PLUGIN_LOAD_FAILED, '卸载插件失败', error);
    }
  }

  /**
   * 获取已加载的插件
   * @returns 插件列表
   */
  async getLoadedPlugins(): Promise<Plugin[]> {
    this._ensureInitialized();
    this._ensureSubSystems();
    return this._pluginManager!.getLoadedPlugins();
  }

  // ============================================================================
  // 私有方法
  // ============================================================================

  /**
   * 初始化子系统
   */
  private async _initializeSubSystems(): Promise<void> {
    // 创建事件系统
    this._eventSystem = new EventSystem();

    // 创建各个子系统
    this._elementManager = new ElementManager(this._eventSystem);
    this._canvasEngine = new CanvasEngine(this._eventSystem);
    this._dataBindingSystem = new DataBindingSystem(this._eventSystem);
    this._exportManager = new ExportManager(
      this._eventSystem,
      this._canvasEngine
    );
    this._historyManager = new HistoryManager(this._eventSystem);
    this._pluginManager = new PluginManager(this._eventSystem, {
      engine: this as any,
      eventSystem: this._eventSystem,
      utils: {
        createId: () => createId(),
        deepClone: (obj: any) => JSON.parse(JSON.stringify(obj)),
        merge: (...objects: any[]) => Object.assign({}, ...objects),
      },
    });

    // 绑定内部事件处理
    this._bindInternalEvents();

    // 初始化CanvasEngine
    if (this._config.container) {
      // 有DOM容器的情况下，使用正常初始化
      await this._canvasEngine.initialize(this._config.container, {
        width: this._config.width,
        height: this._config.height,
        backgroundColor: this._config.backgroundColor,
        dpi: this._config.dpi || 72,
        selection: true,
        fabricOptions: {
          preserveObjectStacking: true,
          enableRetinaScaling: false,
          allowTouchScrolling: false,
        },
      });
    } else {
      // 无头模式下，使用无头初始化
      await this._canvasEngine.initializeHeadless({
        width: this._config.width,
        height: this._config.height,
        backgroundColor: this._config.backgroundColor,
        dpi: this._config.dpi,
        selection: true,
        fabricOptions: {
          preserveObjectStacking: true,
          enableRetinaScaling: false,
          allowTouchScrolling: false,
        },
      });
    }

    // 传递画布实例和CanvasEngine引用给ElementManager
    const canvas = this._canvasEngine.getCanvas();
    if (canvas) {
      this._elementManager.setCanvas(canvas);
      this._elementManager.setCanvasEngine(this._canvasEngine);
    }

    await this._elementManager.initialize();
    await this._dataBindingSystem.initialize();
    await this._exportManager.initialize();
    await this._historyManager.initialize();
    await this._pluginManager.initialize();
  }

  /**
   * 销毁子系统
   */
  private async _destroySubSystems(): Promise<void> {
    if (this._pluginManager) await this._pluginManager.destroy();
    if (this._historyManager) await this._historyManager.destroy();
    if (this._exportManager) await this._exportManager.destroy();
    if (this._dataBindingSystem) await this._dataBindingSystem.destroy();
    if (this._elementManager) await this._elementManager.destroy();
    if (this._canvasEngine) await this._canvasEngine.destroy();

    // 清空引用
    this._pluginManager = undefined;
    this._historyManager = undefined;
    this._exportManager = undefined;
    this._dataBindingSystem = undefined;
    this._elementManager = undefined;
    this._canvasEngine = undefined;
    this._eventSystem = undefined;
  }

  /**
   * 绑定内部事件
   */
  private _bindInternalEvents(): void {
    // 监听错误事件
    this._eventSystem.on('error', this._handleError);

    // 监听画布对象添加事件，确保数据同步
    this._eventSystem.on('canvas:object-added', this._handleCanvasObjectAdded);

    // 监听画布对象删除事件，同步删除元素数据
    this._eventSystem.on(
      'canvas:object-deleted',
      this._handleCanvasObjectDeleted
    );

    // 监听画布对象修改事件，同步元素位置和属性变化
    this._eventSystem.on(
      'canvas:object-modified',
      this._handleCanvasObjectModified
    );
  }

  /**
   * 解绑内部事件
   */
  private _unbindInternalEvents(): void {
    if (this._eventSystem) {
      this._eventSystem.off('error', this._handleError);
      this._eventSystem.off(
        'canvas:object-added',
        this._handleCanvasObjectAdded
      );
      this._eventSystem.off(
        'canvas:object-deleted',
        this._handleCanvasObjectDeleted
      );
      this._eventSystem.off(
        'canvas:object-modified',
        this._handleCanvasObjectModified
      );
    }
  }

  /**
   * 处理画布对象添加事件
   */
  private _handleCanvasObjectAdded = (data: { object: any }) => {
    // 这里可以添加额外的同步逻辑，目前ElementManager已经处理了添加逻辑
    console.debug('Canvas object added:', data.object);
  };

  /**
   * 处理画布对象删除事件
   */
  private _handleCanvasObjectDeleted = (data: {
    objects: any[];
    deletedIds: string[];
  }) => {
    // 删除对应的元素数据
    data.deletedIds.forEach(async (id) => {
      try {
        await this._elementManager!.deleteElement(id);
      } catch (error) {
        console.warn(`Failed to delete element data for id: ${id}`, error);
      }
    });
  };

  /**
   * 处理画布对象修改事件（拖拽、缩放、旋转等）
   */
  private _handleCanvasObjectModified = (data: { target: any }) => {
    const fabricObject = data.target;
    if (!fabricObject || !fabricObject.id) {
      return;
    }

    const elementId = fabricObject.id;
    const element = this._elementManager!.getElement(elementId);
    if (!element) {
      return;
    }

    // 同步更新元素数据
    const updates: Partial<ElementProperties> = {
      x: Math.round(fabricObject.left || 0),
      y: Math.round(fabricObject.top || 0),
      width: Math.round(fabricObject.width * (fabricObject.scaleX || 1)),
      height: Math.round(fabricObject.height * (fabricObject.scaleY || 1)),
      rotation: fabricObject.angle || 0,
    };

    // 同步画布层级到元素数据
    const canvas = this._canvasEngine!.getCanvas();
    if (canvas) {
      const objects = canvas.getObjects();
      const currentIndex = objects.indexOf(fabricObject);
      if (currentIndex !== -1) {
        const newZIndex = currentIndex + 1; // z-index从1开始
        if (newZIndex !== element.zIndex) {
          // 异步更新元素层级和属性
          this._elementManager!.updateElement(elementId, {
            properties: updates,
            zIndex: newZIndex,
          }).catch((error) => {
            console.warn(
              `Failed to sync element data after modification: ${elementId}`,
              error
            );
          });
        } else {
          // 只更新属性
          this._elementManager!.updateElement(elementId, {
            properties: updates,
          }).catch((error) => {
            console.warn(
              `Failed to sync element data after modification: ${elementId}`,
              error
            );
          });
        }
      }
    } else {
      // 如果无法获取画布，只更新属性
      this._elementManager!.updateElement(elementId, {
        properties: updates,
      }).catch((error) => {
        console.warn(
          `Failed to sync element data after modification: ${elementId}`,
          error
        );
      });
    }

    // 记录历史操作
    this._historyManager!.addEntry(
      'move',
      {
        elementId,
        oldPosition: { x: element.properties.x, y: element.properties.y },
        newPosition: { x: updates.x, y: updates.y },
      },
      `移动元素${elementId}`
    );
  };

  /**
   * 注册事件回调
   */
  private _registerEventCallbacks(): void {
    if (!this._config.callbacks) {
      return;
    }

    const callbacks = this._config.callbacks;

    if (callbacks.onElementCreated) {
      this._eventSystem.on('element:created', callbacks.onElementCreated);
    }

    if (callbacks.onElementUpdated) {
      this._eventSystem.on('element:updated', callbacks.onElementUpdated);
    }

    if (callbacks.onElementDeleted) {
      this._eventSystem.on('element:deleted', callbacks.onElementDeleted);
    }

    if (callbacks.onElementSelected) {
      this._eventSystem.on('element:selected', callbacks.onElementSelected);
    }

    if (callbacks.onCanvasChanged) {
      this._eventSystem.on('canvas:changed', callbacks.onCanvasChanged);
    }

    if (callbacks.onDataBound) {
      this._eventSystem.on('data:bound', callbacks.onDataBound);
    }

    if (callbacks.onError) {
      this._eventSystem.on('error', callbacks.onError);
    }

    if (callbacks.onStateChanged) {
      this._eventSystem.on('state:changed', callbacks.onStateChanged);
    }
  }

  /**
   * 加载插件
   */
  private async _loadPlugins(pluginConfigs: any[]): Promise<void> {
    for (const _pluginConfig of pluginConfigs) {
      // 这里需要根据配置动态加载插件
      // 具体实现取决于插件的加载机制
      // 加载插件配置
    }
  }

  /**
   * 清空所有内容
   */
  private async _clearAll(): Promise<void> {
    const elements = await this.getAllElements();
    for (const element of elements) {
      await this.deleteElement(element.id);
    }
  }

  /**
   * 设置引擎状态
   */
  private _setState(state: EngineState): void {
    const oldState = this._state;
    this._state = state;

    if (oldState !== state && this._eventSystem) {
      this._eventSystem.emit('state:changed', {
        oldState,
        newState: state,
        timestamp: Date.now(),
      });
    }
  }

  /**
   * 处理错误
   */
  private _handleError = (error: EngineError): void => {
    if (this._config.debug) {
      console.error('[PrinterEngine] Error:', error);
    }

    // 只有在_eventSystem存在时才发送错误事件
    if (this._eventSystem) {
      this._eventSystem.emit('error', error);
    }
  };

  /**
   * 确保引擎已初始化
   */
  private _ensureInitialized(): void {
    if (this._state === EngineState.UNINITIALIZED) {
      throw createError(
        ErrorCodes.INITIALIZATION_FAILED,
        '引擎尚未初始化，请先调用 initialize() 方法'
      );
    }

    if (this._state === EngineState.DESTROYED) {
      throw createError(
        ErrorCodes.INITIALIZATION_FAILED,
        '引擎已被销毁，无法执行操作'
      );
    }

    if (this._state === EngineState.ERROR) {
      throw createError(
        ErrorCodes.INITIALIZATION_FAILED,
        '引擎处于错误状态，无法执行操作'
      );
    }
  }

  /**
   * 确保子系统已创建
   */
  private _ensureSubSystems(): void {
    if (
      !this._eventSystem ||
      !this._elementManager ||
      !this._canvasEngine ||
      !this._dataBindingSystem ||
      !this._exportManager ||
      !this._historyManager ||
      !this._pluginManager
    ) {
      throw createError(
        ErrorCodes.INITIALIZATION_FAILED,
        '子系统尚未创建，请先调用 initialize() 方法'
      );
    }
  }
}

/**
 * 创建引擎实例的工厂函数
 * @returns 新的引擎实例
 */
export function createPrinterEngine(): PrinterEngine {
  return new PrinterEngine();
}

/**
 * 默认导出
 */
export default PrinterEngine;
