/**
 * 画布引擎 - 基于Fabric.js的画布逻辑封装
 */

import * as fabric from 'fabric';
import { EventSystem } from './EventSystem';
import {
  BackgroundConfig,
  CanvasConfig,
  CanvasState,
  Size,
  Point,
} from '../types';

/**
 * 画布引擎类
 * 负责管理Fabric.js画布实例和相关操作
 */
export class CanvasEngine {
  /** 事件系统引用 */
  private _eventSystem: EventSystem;

  /** Fabric.js画布实例 */
  private _canvas: fabric.Canvas | null = null;

  /** 画布配置 */
  private _config: CanvasConfig | null = null;

  /** 画布容器元素 */
  private _container: HTMLElement | null = null;

  /** 是否已初始化 */
  private _initialized = false;

  /**
   * 构造函数
   * @param eventSystem 事件系统实例
   */
  constructor(eventSystem: EventSystem) {
    this._eventSystem = eventSystem;
  }

  /**
   * 初始化画布
   * @param container 画布容器元素或选择器
   * @param config 画布配置
   */
  async initialize(
    container: HTMLElement | string,
    config: CanvasConfig
  ): Promise<void> {
    if (this._initialized) {
      throw new Error('画布引擎已经初始化');
    }

    // 获取容器元素
    if (typeof container === 'string') {
      const element = document.querySelector(container) as HTMLElement;
      if (!element) {
        throw new Error(`找不到容器元素: ${container}`);
      }
      this._container = element;
    } else {
      this._container = container;
    }

    // 创建canvas元素
    const canvasElement = document.createElement('canvas');
    this._container.appendChild(canvasElement);

    // 初始化Fabric.js画布
    this._canvas = new fabric.Canvas(canvasElement, {
      width: config.width || 800,
      height: config.height || 600,
      backgroundColor: config.backgroundColor || '#ffffff',
      selection: config.selection !== false,
      preserveObjectStacking: true,
      ...config.fabricOptions,
    });

    this._config = { ...config };

    // 绑定画布事件
    this._bindCanvasEvents();

    this._initialized = true;

    // 触发初始化完成事件
    this._eventSystem.emit('canvas:initialized', {
      canvas: this._canvas,
      config: this._config,
    });
  }

  /**
   * 无头模式初始化画布（用于测试环境或无DOM环境）
   * @param config 画布配置
   */
  async initializeHeadless(config: CanvasConfig): Promise<void> {
    if (this._initialized) {
      throw new Error('画布引擎已经初始化');
    }

    // 在无头模式下，创建一个虚拟的canvas元素
    const canvasElement = document.createElement('canvas');

    // 初始化Fabric.js画布（无头模式）
    this._canvas = new fabric.Canvas(canvasElement, {
      width: config.width || 800,
      height: config.height || 600,
      backgroundColor: config.backgroundColor || '#ffffff',
      selection: config.selection !== false,
      preserveObjectStacking: true,
      ...config.fabricOptions,
    });

    this._config = { ...config };

    // 在无头模式下不绑定DOM事件
    this._initialized = true;

    // 触发初始化完成事件
    this._eventSystem.emit('canvas:initialized', {
      canvas: this._canvas,
      config: this._config,
    });
  }

  /**
   * 获取画布实例
   */
  getCanvas(): fabric.Canvas | null {
    return this._canvas;
  }

  /**
   * 获取画布状态
   */
  getState(): CanvasState {
    if (!this._canvas || !this._config) {
      throw new Error('画布未初始化');
    }

    return {
      width: this._canvas.getWidth(),
      height: this._canvas.getHeight(),
      backgroundColor: this._canvas.backgroundColor as string,
      zoom: this._canvas.getZoom(),
      viewportTransform: this._canvas.viewportTransform?.slice() || [
        1, 0, 0, 1, 0, 0,
      ],
      selection: this._canvas.selection,
      objectCount: this._canvas.getObjects().length,
    };
  }

  /**
   * 设置画布尺寸
   * @param size 新尺寸
   */
  setSize(size: Size): void {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    const oldSize = {
      width: this._canvas.getWidth(),
      height: this._canvas.getHeight(),
    };

    this._canvas.setDimensions(size);

    // 触发尺寸变化事件
    this._eventSystem.emit('canvas:resized', {
      oldSize,
      newSize: size,
    });
  }

  /**
   * 设置画布背景
   * @param background 背景配置
   */
  setBackground(background: BackgroundConfig): void {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    if (background.color) {
      this._canvas.backgroundColor = background.color;
      this._canvas.renderAll();
    }

    if (background.image) {
      fabric.Image.fromURL(background.image, {
        crossOrigin: 'anonymous',
      })
        .then((img) => {
          if (!this._canvas) return;

          // 设置背景图片属性
          img.set({
            scaleX: background.scaleX || 1,
            scaleY: background.scaleY || 1,
            originX: background.originX || 'left',
            originY: background.originY || 'top',
          });

          // 设置背景图片
          this._canvas.backgroundImage = img;
          this._canvas.renderAll();
        })
        .catch((error) => {
          // 背景图片加载失败，使用默认背景
        });
    }

    // 触发背景变化事件
    this._eventSystem.emit('canvas:background-changed', { background });
  }

  /**
   * 添加对象到画布
   * @param object Fabric对象
   */
  addObject(object: fabric.Object): void {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    this._canvas.add(object);
    this._canvas.renderAll();

    // 触发对象添加事件
    this._eventSystem.emit('canvas:object-added', { object });
  }

  /**
   * 从画布移除对象
   * @param object Fabric对象
   */
  removeObject(object: fabric.Object): void {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    this._canvas.remove(object);
    this._canvas.renderAll();

    // 触发对象移除事件
    this._eventSystem.emit('canvas:object-removed', { object });
  }

  /**
   * 清空画布
   */
  clear(): void {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    this._canvas.clear();

    // 触发画布清空事件
    this._eventSystem.emit('canvas:cleared');
  }

  /**
   * 渲染画布
   */
  render(): void {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    this._canvas.renderAll();
  }

  /**
   * 设置缩放级别
   * @param zoom 缩放级别
   * @param point 缩放中心点
   */
  setZoom(zoom: number, point?: Point): void {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    if (point) {
      this._canvas.zoomToPoint(new fabric.Point(point.x, point.y), zoom);
    } else {
      this._canvas.setZoom(zoom);
    }

    // 触发缩放事件
    this._eventSystem.emit('canvas:zoomed', { zoom, point });
  }

  /**
   * 获取当前缩放级别
   */
  getZoom(): number {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    return this._canvas.getZoom();
  }

  /**
   * 平移画布
   * @param deltaX X轴偏移量
   * @param deltaY Y轴偏移量
   */
  pan(deltaX: number, deltaY: number): void {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    this._canvas.relativePan(new fabric.Point(deltaX, deltaY));
    this._canvas.renderAll();

    // 触发平移事件
    this._eventSystem.emit('canvas:panned', { deltaX, deltaY });
  }

  /**
   * 重置视图（缩放和平移）
   */
  resetView(): void {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    this._canvas.setZoom(1);
    this._canvas.absolutePan(new fabric.Point(0, 0));
    this._canvas.renderAll();

    // 触发视图重置事件
    this._eventSystem.emit('canvas:view-reset');
  }

  /**
   * 适应画布到容器
   */
  fitToContainer(): void {
    if (!this._canvas || !this._container) {
      throw new Error('画布未初始化');
    }

    const containerWidth = this._container.clientWidth;
    const containerHeight = this._container.clientHeight;
    const canvasWidth = this._canvas.getWidth();
    const canvasHeight = this._canvas.getHeight();

    const scaleX = containerWidth / canvasWidth;
    const scaleY = containerHeight / canvasHeight;
    const scale = Math.min(scaleX, scaleY);

    this._canvas.setZoom(scale);
    this._canvas.renderAll();

    // 触发适应容器事件
    this._eventSystem.emit('canvas:fitted-to-container', { scale });
  }

  /**
   * 获取画布中心点
   */
  getCenter(): Point {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    return {
      x: this._canvas.getWidth() / 2,
      y: this._canvas.getHeight() / 2,
    };
  }

  /**
   * 将屏幕坐标转换为画布坐标
   * @param screenPoint 屏幕坐标
   */
  screenToCanvas(screenPoint: Point): Point {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    const pointer = this._canvas.getPointer({
      x: screenPoint.x,
      y: screenPoint.y,
    } as any);
    return { x: pointer.x, y: pointer.y };
  }

  /**
   * 将画布坐标转换为屏幕坐标
   * @param canvasPoint 画布坐标
   */
  canvasToScreen(canvasPoint: Point): Point {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    const vpt = this._canvas.viewportTransform;
    if (!vpt) {
      return canvasPoint;
    }

    return {
      x: canvasPoint.x * vpt[0] + vpt[4],
      y: canvasPoint.y * vpt[3] + vpt[5],
    };
  }

  /**
   * 选择元素
   * @param elementIds 元素ID数组
   */
  selectElements(elementIds: string[]): void {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    // 清除当前选择
    this._canvas.discardActiveObject();

    // 查找要选择的对象
    const objectsToSelect = this._canvas
      .getObjects()
      .filter((obj) => elementIds.includes((obj as any).id));

    if (objectsToSelect.length === 1) {
      // 单个对象选择
      this._canvas.setActiveObject(objectsToSelect[0]);
    } else if (objectsToSelect.length > 1) {
      // 多个对象选择
      const selection = new fabric.ActiveSelection(objectsToSelect);
      this._canvas.setActiveObject(selection);
    }

    this._canvas.renderAll();
  }

  /**
   * 获取选中的元素
   */
  getSelectedElements(): string[] {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    const activeObject = this._canvas.getActiveObject();
    if (!activeObject) {
      return [];
    }

    if (activeObject.type === 'activeSelection') {
      // 多选情况
      const selection = activeObject as fabric.ActiveSelection;
      return selection
        .getObjects()
        .map((obj) => (obj as any).id)
        .filter((id) => id);
    } else {
      // 单选情况
      const id = (activeObject as any).id;
      return id ? [id] : [];
    }
  }

  /**
   * 清除选择
   */
  clearSelection(): void {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    this._canvas.discardActiveObject();
    this._canvas.renderAll();
  }

  /**
   * 设置网格显示
   * @param enabled 是否显示网格
   * @param gridSize 网格大小
   */
  setGrid(enabled: boolean, gridSize: number = 20): void {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    if (enabled) {
      // 创建网格背景
      const canvasWidth = this._canvas.getWidth();
      const canvasHeight = this._canvas.getHeight();

      const gridPattern = this._createGridPattern(
        gridSize,
        canvasWidth,
        canvasHeight
      );
      this._canvas.backgroundColor = gridPattern;
      this._canvas.renderAll();
    } else {
      // 移除网格
      this._canvas.backgroundColor = this._config?.backgroundColor || '#ffffff';
      this._canvas.renderAll();
    }

    // 触发网格变化事件
    this._eventSystem.emit('canvas:grid-changed', { enabled, gridSize });
  }

  /**
   * 设置对象吸附
   * @param enabled 是否启用吸附
   * @param snapDistance 吸附距离
   */
  setSnapping(enabled: boolean, snapDistance: number = 10): void {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    if (enabled) {
      this._canvas.on('object:moving', (e) => {
        const obj = e.target;
        if (!obj) return;

        // 吸附到网格
        const gridSize = 20; // 可以从配置中获取
        obj.set({
          left: Math.round(obj.left! / gridSize) * gridSize,
          top: Math.round(obj.top! / gridSize) * gridSize,
        });
      });
    } else {
      this._canvas.off('object:moving');
    }

    // 触发吸附设置变化事件
    this._eventSystem.emit('canvas:snapping-changed', {
      enabled,
      snapDistance,
    });
  }

  /**
   * 复制选中的对象
   */
  copySelection(): void {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    const activeObject = this._canvas.getActiveObject();
    if (!activeObject) {
      return;
    }

    activeObject.clone().then((cloned: fabric.Object) => {
      cloned.set({
        left: cloned.left! + 10,
        top: cloned.top! + 10,
      });

      if (cloned.type === 'activeSelection') {
        // 处理多选复制
        const activeSelection = cloned as fabric.ActiveSelection;
        activeSelection.canvas = this._canvas!;
        activeSelection.forEachObject((obj) => {
          this._canvas!.add(obj);
        });
        activeSelection.setCoords();
      } else {
        this._canvas!.add(cloned);
      }

      this._canvas!.setActiveObject(cloned);
      this._canvas!.renderAll();

      // 触发复制事件
      this._eventSystem.emit('canvas:object-copied', {
        original: activeObject,
        copy: cloned,
      });
    });
  }

  /**
   * 删除选中的对象
   */
  deleteSelection(): void {
    if (!this._canvas) {
      throw new Error('画布未初始化');
    }

    const activeObject = this._canvas.getActiveObject();
    if (!activeObject) {
      return;
    }

    let objectsToDelete: fabric.Object[] = [];

    if (activeObject.type === 'activeSelection') {
      // 删除多选对象
      const activeSelection = activeObject as fabric.ActiveSelection;
      objectsToDelete = activeSelection.getObjects();
      this._canvas.discardActiveObject();
    } else {
      // 删除单个对象
      objectsToDelete = [activeObject];
    }

    // 从画布中移除对象并收集ID
    const deletedIds: string[] = [];
    objectsToDelete.forEach((obj) => {
      this._canvas!.remove(obj);
      // 获取对象的ID
      const objectId = (obj as any).id;
      if (objectId) {
        deletedIds.push(objectId);
      }
    });

    this._canvas.renderAll();

    // 触发删除事件，包含被删除对象的ID
    this._eventSystem.emit('canvas:object-deleted', {
      objects: objectsToDelete,
      deletedIds: deletedIds,
    });
  }

  /**
   * 创建网格图案
   * @private
   */
  private _createGridPattern(
    gridSize: number,
    width: number,
    height: number
  ): fabric.Pattern {
    const patternCanvas = document.createElement('canvas');
    const patternCtx = patternCanvas.getContext('2d')!;

    patternCanvas.width = gridSize;
    patternCanvas.height = gridSize;

    patternCtx.strokeStyle = '#e0e0e0';
    patternCtx.lineWidth = 1;
    patternCtx.beginPath();
    patternCtx.moveTo(0, 0);
    patternCtx.lineTo(gridSize, 0);
    patternCtx.moveTo(0, 0);
    patternCtx.lineTo(0, gridSize);
    patternCtx.stroke();

    return new fabric.Pattern({
      source: patternCanvas,
      repeat: 'repeat',
    });
  }

  /**
   * 绑定画布事件
   */
  private _bindCanvasEvents(): void {
    if (!this._canvas) return;

    // 选中对象创建事件
    this._canvas.on('selection:created', (e) => {
      this._eventSystem.emit('canvas:selection-created', e);
    });

    // 选中对象更新事件
    this._canvas.on('selection:updated', (e) => {
      this._eventSystem.emit('canvas:selection-updated', e);
    });

    // 选中对象清除事件
    this._canvas.on('selection:cleared', (e) => {
      this._eventSystem.emit('canvas:selection-cleared', e);
    });

    // 对象修改事件
    this._canvas.on('object:modified', (e) => {
      this._eventSystem.emit('canvas:object-modified', e);
    });

    // 对象移动事件
    this._canvas.on('object:moving', (e) => {
      this._eventSystem.emit('canvas:object-moving', e);
    });

    // 对象缩放事件
    this._canvas.on('object:scaling', (e) => {
      this._eventSystem.emit('canvas:object-scaling', e);
    });

    // 对象旋转事件
    this._canvas.on('object:rotating', (e) => {
      this._eventSystem.emit('canvas:object-rotating', e);
    });

    // 鼠标按下事件
    this._canvas.on('mouse:down', (e) => {
      this._eventSystem.emit('canvas:mouse-down', e);
    });

    // 鼠标松开事件
    this._canvas.on('mouse:up', (e) => {
      this._eventSystem.emit('canvas:mouse-up', e);
    });

    // 鼠标移动事件
    this._canvas.on('mouse:move', (e) => {
      this._eventSystem.emit('canvas:mouse-move', e);
    });
  }

  /**
   * 销毁画布
   */
  destroy(): void {
    if (this._canvas) {
      // 清理画布事件监听器
      this._canvas.off();
      this._canvas.dispose();
      this._canvas = null;
    }

    if (this._container) {
      // 清空容器
      this._container.innerHTML = '';
      this._container = null;
    }

    this._config = null;
    this._initialized = false;

    // 触发销毁事件
    this._eventSystem.emit('canvas:destroyed');
  }
}
