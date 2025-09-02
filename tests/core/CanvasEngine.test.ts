import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { CanvasEngine } from '../../src/core/CanvasEngine';
import { EventSystem } from '../../src/core/EventSystem';
import { CanvasConfig } from '../../src/types';
import * as fabric from 'fabric';

// Mock Fabric.js
jest.mock('fabric', () => {
  const mockCanvas = {
    setWidth: jest.fn(),
    setHeight: jest.fn(),
    setDimensions: jest.fn(),
    getWidth: jest.fn(() => 800),
    getHeight: jest.fn(() => 600),
    getZoom: jest.fn(() => 1),
    setZoom: jest.fn(),
    zoomToPoint: jest.fn(),
    absolutePan: jest.fn(),
    relativePan: jest.fn(),
    viewportTransform: [1, 0, 0, 1, 0, 0],
    setViewportTransform: jest.fn(),
    vptCoords: jest.fn(),
    getCenter: jest.fn(() => ({ left: 400, top: 300 })),
    add: jest.fn(),
    remove: jest.fn(),
    clear: jest.fn(),
    renderAll: jest.fn(),
    getObjects: jest.fn(() => []),
    getActiveObject: jest.fn(),
    setActiveObject: jest.fn(),
    discardActiveObject: jest.fn(),
    backgroundColor: '#ffffff',
    on: jest.fn(),
    off: jest.fn(),
    dispose: jest.fn(),
    getPointer: jest.fn(() => ({ x: 100, y: 200 })),
  };

  return {
    Canvas: jest.fn().mockImplementation(() => mockCanvas),
    Point: jest.fn().mockImplementation((x, y) => ({ x, y })),
    Pattern: jest.fn().mockImplementation((options) => options),
    ActiveSelection: jest.fn().mockImplementation((objects) => ({
      type: 'activeSelection',
      getObjects: () => objects,
    })),
  };
});

// Mock DOM elements
Object.defineProperty(document, 'createElement', {
  value: jest.fn(() => ({
    getContext: jest.fn(() => ({
      strokeStyle: '',
      lineWidth: 0,
      beginPath: jest.fn(),
      moveTo: jest.fn(),
      lineTo: jest.fn(),
      stroke: jest.fn(),
    })),
    width: 0,
    height: 0,
    appendChild: jest.fn(),
  })),
});

describe('CanvasEngine', () => {
  let canvasEngine: CanvasEngine;
  let eventSystem: EventSystem;
  let mockCanvasElement: HTMLCanvasElement;
  let config: CanvasConfig;

  beforeEach(() => {
    eventSystem = new EventSystem();
    mockCanvasElement = document.createElement('canvas') as HTMLCanvasElement;
    config = {
      width: 800,
      height: 600,
      backgroundColor: '#ffffff',
      dpi: 300,
    };
    canvasEngine = new CanvasEngine(eventSystem);
  });

  describe('初始化', () => {
    it('应该正确初始化画布引擎', async () => {
      await canvasEngine.initialize(mockCanvasElement, config);

      expect(canvasEngine.getCanvas()).toBeDefined();
      expect(fabric.Canvas).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Object)
      );
    });

    it('重复初始化应该抛出错误', async () => {
      await canvasEngine.initialize(mockCanvasElement, config);

      await expect(
        canvasEngine.initialize(mockCanvasElement, config)
      ).rejects.toThrow('画布引擎已经初始化');
    });
  });

  describe('画布状态', () => {
    beforeEach(async () => {
      await canvasEngine.initialize(mockCanvasElement, config);
    });

    it('应该能够获取画布状态', () => {
      const state = canvasEngine.getState();

      expect(state).toBeDefined();
      expect(state.width).toBe(800);
      expect(state.height).toBe(600);
      expect(state.zoom).toBe(1);
      expect(state.backgroundColor).toBe('#ffffff');
    });

    it('应该能够设置画布尺寸', async () => {
      const mockCanvas = canvasEngine.getCanvas();

      await canvasEngine.setSize({ width: 1000, height: 800 });

      expect(mockCanvas?.setDimensions).toHaveBeenCalledWith({
        width: 1000,
        height: 800,
      });
    });

    it('应该能够设置背景颜色', async () => {
      const mockCanvas = canvasEngine.getCanvas();

      await canvasEngine.setBackground({ color: '#ff0000' });

      expect(mockCanvas?.backgroundColor).toBe('#ff0000');
      expect(mockCanvas?.renderAll).toHaveBeenCalled();
    });
  });

  describe('缩放功能', () => {
    beforeEach(async () => {
      await canvasEngine.initialize(mockCanvasElement, config);
    });

    it('应该能够设置缩放级别', () => {
      const mockCanvas = canvasEngine.getCanvas();

      canvasEngine.setZoom(1.5);

      expect(mockCanvas?.setZoom).toHaveBeenCalledWith(1.5);
      expect(mockCanvas?.renderAll).toHaveBeenCalled();
    });

    it('应该能够获取当前缩放级别', () => {
      const zoom = canvasEngine.getZoom();
      expect(zoom).toBe(1);
    });
  });

  describe('平移功能', () => {
    beforeEach(async () => {
      await canvasEngine.initialize(mockCanvasElement, config);
    });

    it('应该能够平移画布', () => {
      const mockCanvas = canvasEngine.getCanvas();

      canvasEngine.pan(100, 50);

      expect(mockCanvas?.relativePan).toHaveBeenCalledWith(
        expect.objectContaining({ x: 100, y: 50 })
      );
      expect(mockCanvas?.renderAll).toHaveBeenCalled();
    });

    it('应该能够重置视图', () => {
      const mockCanvas = canvasEngine.getCanvas();

      canvasEngine.resetView();

      expect(mockCanvas?.setZoom).toHaveBeenCalledWith(1);
      expect(mockCanvas?.absolutePan).toHaveBeenCalledWith(expect.any(Object));
      expect(mockCanvas?.renderAll).toHaveBeenCalled();
    });

    it('应该能够适应容器', () => {
      const mockCanvas = canvasEngine.getCanvas();
      const containerWidth = 1200;
      const containerHeight = 900;

      canvasEngine.fitToContainer();

      // 计算预期的缩放比例
      const scaleX = containerWidth / 800;
      const scaleY = containerHeight / 600;
      const expectedZoom = Math.min(scaleX, scaleY);

      expect(mockCanvas?.setZoom).toHaveBeenCalledWith(expectedZoom);
    });
  });

  describe('网格功能', () => {
    beforeEach(async () => {
      await canvasEngine.initialize(mockCanvasElement, config);
    });

    it('应该能够启用网格', () => {
      const eventSpy = jest.spyOn(eventSystem, 'emit');

      canvasEngine.setGrid(true, 20);

      expect(eventSpy).toHaveBeenCalledWith('canvas:grid-changed', {
        enabled: true,
        gridSize: 20,
      });
    });

    it('应该能够禁用网格', () => {
      const mockCanvas = canvasEngine.getCanvas();
      const eventSpy = jest.spyOn(eventSystem, 'emit');

      canvasEngine.setGrid(false);

      expect(mockCanvas?.backgroundColor).toBe('#ffffff');
      expect(eventSpy).toHaveBeenCalledWith('canvas:grid-changed', {
        enabled: false,
        gridSize: 20,
      });
    });
  });

  describe('对象操作', () => {
    beforeEach(async () => {
      await canvasEngine.initialize(mockCanvasElement, config);
    });

    it('应该能够添加对象到画布', () => {
      const mockCanvas = canvasEngine.getCanvas();
      const mockObject = { type: 'rect' } as any;

      canvasEngine.addObject(mockObject);

      expect(mockCanvas?.add).toHaveBeenCalledWith(mockObject);
      expect(mockCanvas?.renderAll).toHaveBeenCalled();
    });

    it('应该能够从画布移除对象', () => {
      const mockCanvas = canvasEngine.getCanvas();
      const mockObject = { type: 'rect' } as any;

      canvasEngine.removeObject(mockObject);

      expect(mockCanvas?.remove).toHaveBeenCalledWith(mockObject);
      expect(mockCanvas?.renderAll).toHaveBeenCalled();
    });

    it('应该能够清空画布', () => {
      const mockCanvas = canvasEngine.getCanvas();

      canvasEngine.clear();

      expect(mockCanvas?.clear).toHaveBeenCalled();
      expect(mockCanvas?.renderAll).toHaveBeenCalled();
    });
  });

  describe('选择功能', () => {
    beforeEach(async () => {
      await canvasEngine.initialize(mockCanvasElement, config);
    });

    it('应该能够选择元素', () => {
      const mockCanvas = canvasEngine.getCanvas();
      const mockObjects = [{ id: '1' }, { id: '2' }] as any[];
      mockCanvas!.getObjects = jest.fn(() => mockObjects);

      canvasEngine.selectElements(['1', '2']);

      expect(mockCanvas?.setActiveObject).toHaveBeenCalled();
      expect(mockCanvas?.renderAll).toHaveBeenCalled();
    });

    it('应该能够获取选中的元素', () => {
      const mockCanvas = canvasEngine.getCanvas();
      const mockActiveObject = { type: 'rect', id: 'test-id' } as any;
      mockCanvas!.getActiveObject = jest.fn(() => mockActiveObject);

      const selectedElements = canvasEngine.getSelectedElements();

      expect(selectedElements).toEqual(['test-id']);
    });

    it('应该能够清除选择', () => {
      const mockCanvas = canvasEngine.getCanvas();

      canvasEngine.clearSelection();

      expect(mockCanvas?.discardActiveObject).toHaveBeenCalled();
      expect(mockCanvas?.renderAll).toHaveBeenCalled();
    });
  });

  describe('复制和删除功能', () => {
    beforeEach(async () => {
      await canvasEngine.initialize(mockCanvasElement, config);
    });

    it('应该能够复制选中的对象', async () => {
      const mockCanvas = canvasEngine.getCanvas();
      const cloned = {
        set: jest.fn(),
        left: 10,
        top: 10,
        type: 'rect',
      } as any;
      const mockActiveObject = {
        clone: jest.fn().mockImplementation(() => Promise.resolve(cloned)),
      } as any;
      mockCanvas!.getActiveObject = jest.fn(() => mockActiveObject);

      canvasEngine.copySelection();

      expect(mockActiveObject.clone).toHaveBeenCalled();
    });

    it('应该能够删除选中的对象', () => {
      const mockCanvas = canvasEngine.getCanvas();
      const mockActiveObject = { type: 'rect' } as any;
      mockCanvas!.getActiveObject = jest.fn(() => mockActiveObject);

      canvasEngine.deleteSelection();

      expect(mockCanvas?.remove).toHaveBeenCalledWith(mockActiveObject);
      expect(mockCanvas?.renderAll).toHaveBeenCalled();
    });
  });

  describe('坐标转换', () => {
    beforeEach(async () => {
      await canvasEngine.initialize(mockCanvasElement, config);
    });

    it('应该能够转换屏幕坐标到画布坐标', () => {
      const mockCanvas = canvasEngine.getCanvas();

      const canvasPoint = canvasEngine.screenToCanvas({ x: 150, y: 250 });

      expect(mockCanvas?.getPointer).toHaveBeenCalledWith(
        expect.objectContaining({ x: 150, y: 250 })
      );
      expect(canvasPoint).toEqual({ x: 100, y: 200 });
    });
  });

  describe('销毁功能', () => {
    beforeEach(async () => {
      await canvasEngine.initialize(mockCanvasElement, config);
    });

    it('应该能够销毁画布引擎', () => {
      const mockCanvas = canvasEngine.getCanvas();

      canvasEngine.destroy();

      expect(mockCanvas?.dispose).toHaveBeenCalled();
      expect(canvasEngine.getCanvas()).toBeNull();
    });
  });

  describe('错误处理', () => {
    it('未初始化时调用方法应该抛出错误', () => {
      expect(() => canvasEngine.getState()).toThrow('画布未初始化');
      expect(() => canvasEngine.setZoom(1.5)).toThrow('画布未初始化');
      expect(() => canvasEngine.clearSelection()).toThrow('画布未初始化');
    });
  });
});
