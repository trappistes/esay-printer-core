/**
 * 元素管理器 - 管理设计元素的生命周期
 * 基于Fabric.js 6.0框架实现
 */

import * as fabric from 'fabric';
import { EventSystem } from './EventSystem';
import {
  Element,
  ElementType,
  ElementProperties,
  ElementUpdateData,
  ElementFilter,
} from '../types';
import { createId } from '../lib/utils';
import { CanvasEngine } from './CanvasEngine';

/**
 * 元素管理器类
 * 负责管理所有设计元素的创建、更新、删除和查询
 * 基于Fabric.js 6.0框架实现
 */
export class ElementManager {
  /** 事件系统引用 */
  private _eventSystem: EventSystem;

  /** 元素存储 */
  private _elements: Map<string, Element> = new Map();

  /** Fabric对象映射 */
  private _fabricObjects: Map<string, fabric.Object> = new Map();

  /** Z-index映射 */
  private _zIndexMap: Map<number, string> = new Map();

  /** 下一个Z-index */
  private _nextZIndex = 1;

  /** Canvas引用 */
  private _canvas: fabric.Canvas | null = null;

  /** CanvasEngine引用 */
  private _canvasEngine: CanvasEngine | null = null;

  /** 历史事件监听器引用 */
  private _historyEventHandlers = {
    undoCreate: async (data: any) => {
      await this.deleteElement(data.elementId);
    },
    undoUpdate: async (data: any) => {
      if (data.element) {
        await this._restoreElement(data.elementId, data.element);
      }
    },
    undoDelete: async (data: any) => {
      if (data.element) {
        await this.importElement(data.element);
      }
    },
    undoMove: async (data: any) => {
      if (data.oldPosition) {
        await this.updateElement(data.elementId, {
          properties: {
            x: data.oldPosition.x,
            y: data.oldPosition.y,
          },
        });
      }
    },
    redoCreate: async (data: any) => {
      if (data.element) {
        await this.importElement(data.element);
      }
    },
    redoUpdate: async (data: any) => {
      if (data.element) {
        await this._restoreElement(data.elementId, data.element);
      }
    },
    redoDelete: async (data: any) => {
      await this.deleteElement(data.elementId);
    },
    redoMove: async (data: any) => {
      if (data.newPosition) {
        await this.updateElement(data.elementId, {
          properties: {
            x: data.newPosition.x,
            y: data.newPosition.y,
          },
        });
      }
    },
  };

  /**
   * 构造函数
   * @param eventSystem 事件系统实例
   */
  constructor(eventSystem: EventSystem) {
    this._eventSystem = eventSystem;
    this._elements = new Map();
    this._bindHistoryEvents();
  }

  /**
   * 初始化元素管理器
   */
  async initialize(): Promise<void> {
    // 初始化逻辑（如果需要）
    this._eventSystem.emit('element:manager:initialized');
  }

  /**
   * 设置画布引用
   * @param canvas Fabric.js画布实例
   */
  setCanvas(canvas: fabric.Canvas): void {
    this._canvas = canvas;
  }

  /**
   * 设置画布引擎引用
   * @param canvasEngine 画布引擎实例
   */
  setCanvasEngine(canvasEngine: CanvasEngine): void {
    this._canvasEngine = canvasEngine;
  }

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
    const id = createId();
    const now = Date.now();

    // 创建元素
    const element: Element = {
      id,
      type,
      properties: { ...properties },
      zIndex: this._nextZIndex++,
      visible: true,
      locked: false,
      createdAt: now,
      updatedAt: now,
    };

    // 创建对应的Fabric对象
    const fabricObject = await this._createFabricObject(type, properties);
    if (fabricObject) {
      fabricObject.set({
        id: id,
        left: properties.x || 0,
        top: properties.y || 0,
        visible: element.visible,
        selectable: !element.locked,
      });

      this._fabricObjects.set(id, fabricObject);

      // 添加到画布
      if (this._canvasEngine) {
        this._canvasEngine.addObject(fabricObject);
      } else if (this._canvas) {
        // 兼容性回退
        this._canvas.add(fabricObject);
        this._canvas.renderAll();
      }
    }

    this._elements.set(id, element);
    this._zIndexMap.set(element.zIndex, id);

    // 触发元素创建事件
    this._eventSystem.emit('element:created', { element, fabricObject });

    return element;
  }

  /**
   * 更新元素
   * @param id 元素ID
   * @param updateData 更新数据
   * @returns 更新后的元素
   */
  async updateElement(
    id: string,
    updateData: ElementUpdateData
  ): Promise<Element> {
    const element = this._elements.get(id);
    if (!element) {
      throw new Error(`元素不存在: ${id}`);
    }

    const oldElement = { ...element };
    const fabricObject = this._fabricObjects.get(id);

    // 更新属性
    if (updateData.properties) {
      element.properties = { ...element.properties, ...updateData.properties };

      // 同步更新fabric对象属性
      if (fabricObject) {
        fabricObject.set({
          left: updateData.properties.x ?? fabricObject.left,
          top: updateData.properties.y ?? fabricObject.top,
          width: updateData.properties.width ?? fabricObject.width,
          height: updateData.properties.height ?? fabricObject.height,
          angle: updateData.properties.rotation ?? fabricObject.angle,
          opacity: updateData.properties.opacity ?? fabricObject.opacity,
        });

        // 更新样式属性
        if (updateData.properties.style) {
          if (updateData.properties.style.fill) {
            fabricObject.set('fill', updateData.properties.style.fill);
          }
          if (updateData.properties.style.stroke) {
            fabricObject.set('stroke', updateData.properties.style.stroke);
          }
          if (updateData.properties.style.strokeWidth) {
            fabricObject.set(
              'strokeWidth',
              updateData.properties.style.strokeWidth
            );
          }
        }
      }
    }

    // 更新其他字段
    if (updateData.visible !== undefined) {
      element.visible = updateData.visible;
      if (fabricObject) {
        fabricObject.set('visible', updateData.visible);
      }
    }

    // 更新锁定状态
    if (updateData.locked !== undefined) {
      element.locked = updateData.locked;
      if (fabricObject) {
        fabricObject.set('selectable', !updateData.locked);
        fabricObject.set('evented', !updateData.locked);
      }
    }

    // 更新层级
    if (
      updateData.zIndex !== undefined &&
      updateData.zIndex !== element.zIndex
    ) {
      this._zIndexMap.delete(element.zIndex);
      element.zIndex = updateData.zIndex;
      this._zIndexMap.set(element.zIndex, id);

      // 更新fabric对象层级
      if (fabricObject && this._canvas) {
        this._canvas.bringObjectToFront(fabricObject);
      }
    }

    // 更新更新时间
    element.updatedAt = Date.now();

    // 重新渲染画布
    if (fabricObject && this._canvas) {
      this._canvas.renderAll();
    }

    // 触发元素更新事件
    this._eventSystem.emit('element:updated', {
      element,
      oldElement,
      updateData,
      fabricObject,
    });

    return element;
  }

  /**
   * 删除元素
   * @param id 元素ID
   * @returns 是否删除成功
   */
  async deleteElement(id: string): Promise<boolean> {
    const element = this._elements.get(id);
    if (!element) {
      return false;
    }

    const fabricObject = this._fabricObjects.get(id);

    // 从画布中移除fabric对象
    if (fabricObject) {
      if (this._canvasEngine) {
        this._canvasEngine.removeObject(fabricObject);
      } else if (this._canvas) {
        this._canvas.remove(fabricObject);
        this._canvas.renderAll();
      }
    }

    // 清理存储
    this._elements.delete(id);
    this._fabricObjects.delete(id);
    this._zIndexMap.delete(element.zIndex);

    // 触发元素删除事件
    this._eventSystem.emit('element:deleted', { element, fabricObject });

    return true;
  }

  /**
   * 获取元素
   * @param id 元素ID
   * @returns 元素或undefined
   */
  getElement(id: string): Element | undefined {
    return this._elements.get(id);
  }

  /**
   * 获取所有元素
   * @param filter 过滤条件
   * @returns 元素数组
   */
  getAllElements(filter?: ElementFilter): Element[] {
    let elements = Array.from(this._elements.values());

    if (filter) {
      // 按类型过滤
      if (filter.type) {
        elements = elements.filter((el) => el.type === filter.type);
      }

      // 按可见性过滤
      if (filter.visible !== undefined) {
        elements = elements.filter((el) => el.visible === filter.visible);
      }

      // 按锁定状态过滤
      if (filter.locked !== undefined) {
        elements = elements.filter((el) => el.locked === filter.locked);
      }
    }

    // 按z-index排序
    return elements.sort((a, b) => a.zIndex - b.zIndex);
  }

  /**
   * 清空所有元素
   */
  clear(): void {
    const elements = Array.from(this._elements.values());

    // 清空Fabric画布
    if (this._canvas) {
      this._canvas.clear();
    }

    // 清空所有集合
    this._fabricObjects.clear();
    this._elements.clear();
    this._zIndexMap.clear();
    this._nextZIndex = 1;

    // 触发清空事件
    this._eventSystem.emit('elements:cleared', { elements });
  }

  /**
   * 导入元素
   * @param elementData 元素数据
   * @returns 导入的元素
   */
  async importElement(elementData: Element): Promise<Element> {
    // 确保元素ID唯一
    if (this._elements.has(elementData.id)) {
      elementData.id = createId();
    }

    // 确保z-index唯一
    if (this._zIndexMap.has(elementData.zIndex)) {
      elementData.zIndex = this._nextZIndex++;
    } else {
      this._nextZIndex = Math.max(this._nextZIndex, elementData.zIndex + 1);
    }

    this._elements.set(elementData.id, elementData);
    this._zIndexMap.set(elementData.zIndex, elementData.id);

    // 触发元素导入事件
    this._eventSystem.emit('element:imported', { element: elementData });

    return elementData;
  }

  /**
   * 获取元素数量
   */
  getElementCount(): number {
    return this._elements.size;
  }

  /**
   * 检查元素是否存在
   * @param id 元素ID
   */
  hasElement(id: string): boolean {
    return this._elements.has(id);
  }

  /**
   * 获取下一个z-index值
   */
  getNextZIndex(): number {
    return this._nextZIndex;
  }

  /**
   * 创建Fabric对象
   * @param type 元素类型
   * @param properties 元素属性
   * @returns Fabric对象
   */
  private async _createFabricObject(
    type: ElementType,
    properties: ElementProperties
  ): Promise<fabric.Object | null> {
    // 在测试环境中返回模拟对象
    if (typeof window !== 'undefined' && (window as any).__TEST_ENV__) {
      const mockFn = () => {};
      const mockObject = {
        type,
        set: (props: any) => {
          if (typeof props === 'object') {
            Object.assign(mockObject, props);
          }
          return mockObject;
        },
        get: mockFn,
        on: mockFn,
        off: mockFn,
        fire: mockFn,
        animate: mockFn,
        clone: mockFn,
        toObject: () => ({ type, ...properties }),
        toJSON: () => ({ type, ...properties }),
        left: properties.x || 0,
        top: properties.y || 0,
        width: properties.width || 100,
        height: properties.height || 100,
        scaleToWidth: mockFn,
        scaleToHeight: mockFn,
        _set: mockFn,
        _render: mockFn,
        render: mockFn,
        _renderFill: mockFn,
        _renderStroke: mockFn,
        _renderPaintInOrder: mockFn,
        calcTransformMatrix: mockFn,
        calcOwnMatrix: mockFn,
        transformMatrixKey: mockFn,
        setCoords: mockFn,
        getBoundingRect: mockFn,
        getCoords: mockFn,
        intersectsWithRect: mockFn,
        intersectsWithObject: mockFn,
        isContainedWithinRect: mockFn,
        isContainedWithinObject: mockFn,
        containsPoint: mockFn,
        isOnScreen: mockFn,
        onSelect: mockFn,
        onDeselect: mockFn,
        drawBorders: mockFn,
        drawControls: mockFn,
        drawObject: mockFn,
        _renderControls: mockFn,
        _drawControl: mockFn,
        _setStrokeStyles: mockFn,
        _setFillStyles: mockFn,
        _setShadow: mockFn,
        _removeShadow: mockFn,
        _applyPatternGradientTransform: mockFn,
        _renderTextDecoration: mockFn,
        _renderTextCommon: mockFn,
        _renderText: mockFn,
        _renderChars: mockFn,
        _renderChar: mockFn,
        _getLeftOffset: () => 0,
        _getTopOffset: () => 0,
        _clearCache: mockFn,
        hasStateChanged: mockFn,
        saveState: mockFn,
        setupState: mockFn,
        matrixCache: null,
        ownMatrixCache: null,
        _cacheCanvas: null,
        _cacheContext: null,
        isMoving: false,
        version: '1.0.0',
        canvas: null,
        group: null,
        aCoords: {},
        lineCoords: {},
        oCoords: {},
        visible: true,
        includeDefaultValues: true,
        stateProperties: [],
        cacheProperties: [],
        dirty: true,
        paintFirst: 'fill',
        selectable: true,
        evented: true,
        absolutePositioned: false,
      };
      return mockObject as any;
    }

    switch (type) {
      // 文本元素
      case ElementType.TEXT: {
        console.log(properties);
        const textContent = properties.data?.text || 'Text';
        const fontSize = properties.style?.font?.fontSize || 16;
        const fill = properties.style?.fill || '#000000';
        const fontFamily = properties.style?.font?.fontFamily || 'Arial';

        return new fabric.Text(textContent, {
          fontSize,
          fill,
          fontFamily,
        });
      }

      // 图片元素
      case ElementType.IMAGE: {
        const src = properties.data?.src;
        if (src) {
          return new Promise((resolve) => {
            fabric.Image.fromURL(src, {
              crossOrigin: 'anonymous',
            })
              .then((img) => {
                if (properties.width) img.scaleToWidth(properties.width);
                if (properties.height) img.scaleToHeight(properties.height);
                resolve(img);
              })
              .catch(() => {
                // 如果图片加载失败，创建一个占位符矩形
                resolve(
                  new fabric.Rect({
                    width: properties.width || 100,
                    height: properties.height || 100,
                    fill: '#f0f0f0',
                    stroke: '#ccc',
                    strokeWidth: 1,
                  })
                );
              });
          });
        }
        return null;
      }

      // 矩形元素
      case ElementType.RECT: {
        return new fabric.Rect({
          width: properties.width || 100,
          height: properties.height || 100,
          fill: properties.style?.fill || '#000000',
        });
      }

      // 圆形元素
      case ElementType.CIRCLE: {
        const radius =
          Math.min(properties.width || 100, properties.height || 100) / 2;
        return new fabric.Circle({
          radius,
          fill: properties.style?.fill || '#000000',
        });
      }

      // 折线元素
      case ElementType.LINE: {
        return new fabric.Line([0, 0, properties.width || 100, 0], {
          stroke: properties.style?.stroke || '#000000',
          strokeWidth: properties.style?.strokeWidth || 1,
        });
      }

      default:
        return null;
    }
  }

  /**
   * 绑定历史事件监听器
   */
  private _bindHistoryEvents(): void {
    // 监听撤销事件
    this._eventSystem.on(
      'history:undo-create',
      this._historyEventHandlers.undoCreate
    );
    this._eventSystem.on(
      'history:undo-update',
      this._historyEventHandlers.undoUpdate
    );
    this._eventSystem.on(
      'history:undo-delete',
      this._historyEventHandlers.undoDelete
    );
    this._eventSystem.on(
      'history:undo-move',
      this._historyEventHandlers.undoMove
    );

    // 监听重做事件
    this._eventSystem.on(
      'history:redo-create',
      this._historyEventHandlers.redoCreate
    );
    this._eventSystem.on(
      'history:redo-update',
      this._historyEventHandlers.redoUpdate
    );
    this._eventSystem.on(
      'history:redo-delete',
      this._historyEventHandlers.redoDelete
    );
    this._eventSystem.on(
      'history:redo-move',
      this._historyEventHandlers.redoMove
    );
  }

  /**
   * 恢复元素状态（用于撤销/重做）
   * @param elementId 元素ID
   * @param elementData 元素数据
   */
  private async _restoreElement(
    elementId: string,
    elementData: Element
  ): Promise<void> {
    // 直接替换元素数据
    this._elements.set(elementId, { ...elementData });

    // 更新对应的Fabric对象
    const fabricObject = this._fabricObjects.get(elementId);
    if (fabricObject && this._canvas) {
      // 更新Fabric对象属性
      fabricObject.set({
        left: elementData.properties.x || 0,
        top: elementData.properties.y || 0,
        visible: elementData.visible,
        selectable: !elementData.locked,
      });

      // 如果有其他属性需要更新
      if (elementData.properties.width !== undefined) {
        fabricObject.set('width', elementData.properties.width);
      }
      if (elementData.properties.height !== undefined) {
        fabricObject.set('height', elementData.properties.height);
      }
      if (elementData.properties.rotation !== undefined) {
        fabricObject.set('angle', elementData.properties.rotation);
      }

      this._canvas.renderAll();
    }
  }

  /**
   * 销毁管理器
   */
  destroy(): void {
    // 清理历史事件监听器
    this._unbindHistoryEvents();

    // 清理数据
    this.clear();
    this._fabricObjects.clear();
    this._canvas = null;

    this._eventSystem.emit('element:manager:destroyed');
  }

  /**
   * 解绑历史事件监听器
   */
  private _unbindHistoryEvents(): void {
    this._eventSystem.off(
      'history:undo-create',
      this._historyEventHandlers.undoCreate
    );
    this._eventSystem.off(
      'history:undo-update',
      this._historyEventHandlers.undoUpdate
    );
    this._eventSystem.off(
      'history:undo-delete',
      this._historyEventHandlers.undoDelete
    );
    this._eventSystem.off(
      'history:undo-move',
      this._historyEventHandlers.undoMove
    );
    this._eventSystem.off(
      'history:redo-create',
      this._historyEventHandlers.redoCreate
    );
    this._eventSystem.off(
      'history:redo-update',
      this._historyEventHandlers.redoUpdate
    );
    this._eventSystem.off(
      'history:redo-delete',
      this._historyEventHandlers.redoDelete
    );
    this._eventSystem.off(
      'history:redo-move',
      this._historyEventHandlers.redoMove
    );
  }
}
