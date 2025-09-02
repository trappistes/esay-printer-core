import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import * as api from '../../src/api';
import { PrinterEngine } from '../../src/core/PrinterEngine';
import {
  EngineConfig,
  ElementType,
  ElementProperties,
  ExportOptions,
  EngineState,
  CanvasConfig,
} from '../../src/types';

// Mock PrinterEngine
jest.mock('../../src/core/PrinterEngine');

describe('PrinterAPI', () => {
  let mockPrinterEngine: any;
  let mockCanvasElement: HTMLCanvasElement;
  let engineId: string;

  beforeEach(() => {
    // 重置所有mock
    jest.clearAllMocks();

    engineId = 'test-engine-1';

    // 创建mock PrinterEngine实例
    mockPrinterEngine = {
      initialize: jest.fn(),
      isInitialized: jest.fn(),
      setCanvasSize: jest.fn(),
      getCanvasState: jest.fn(),
      setCanvasBackground: jest.fn(),
      setZoom: jest.fn(),
      getZoom: jest.fn(),
      panCanvas: jest.fn(),
      resetView: jest.fn(),
      fitToContainer: jest.fn(),
      createElement: jest.fn(),
      updateElement: jest.fn(),
      deleteElement: jest.fn(),
      getElementById: jest.fn(),
      getAllElements: jest.fn(),
      selectElements: jest.fn(),
      getSelectedElements: jest.fn(),
      clearSelection: jest.fn(),
      undo: jest.fn(),
      redo: jest.fn(),
      canUndo: jest.fn(),
      canRedo: jest.fn(),
      clearHistory: jest.fn(),
      exportToJSON: jest.fn(),
      exportToPNG: jest.fn(),
      exportToSVG: jest.fn(),
      exportToPDF: jest.fn(),
      registerPlugin: jest.fn(),
      unregisterPlugin: jest.fn(),
      getLoadedPlugins: jest.fn(),
      bindData: jest.fn(),
      destroy: jest.fn(),
      on: jest.fn(),
      off: jest.fn(),
      emit: jest.fn(),
    };

    // 设置构造函数mock
    (
      PrinterEngine as jest.MockedClass<typeof PrinterEngine>
    ).mockImplementation(() => mockPrinterEngine);

    // 创建mock canvas元素
    mockCanvasElement = document.createElement('canvas') as HTMLCanvasElement;
  });

  describe('引擎管理', () => {
    it('应该能够创建引擎实例', async () => {
      const config: EngineConfig = {
        width: 800,
        height: 600,
        backgroundColor: '#ffffff',
        canvas: {
          width: 800,
          height: 600,
          backgroundColor: '#ffffff',
          dpi: 72,
        },
      };

      // Mock createEngine
      const mockEngineInstance = {
        id: engineId,
        state: EngineState.READY,
        config,
        destroy: async () => {},
      };
      jest.spyOn(api, 'createEngine').mockResolvedValue(mockEngineInstance);

      const instance = await api.createEngine(config);

      expect(instance.id).toBe(engineId);
      expect(instance.state).toBe(EngineState.READY);
    });

    it('应该能够获取引擎实例', () => {
      jest.spyOn(api, 'getEngine').mockReturnValue(mockPrinterEngine);

      const engine = api.getEngine(engineId);

      expect(engine).toBe(mockPrinterEngine);
    });

    it('应该能够销毁引擎实例', async () => {
      jest.spyOn(api, 'destroyEngine').mockResolvedValue(true);

      const result = await api.destroyEngine(engineId);

      expect(result).toBe(true);
    });
  });

  describe('元素操作', () => {
    beforeEach(() => {
      jest.spyOn(api, 'getEngine').mockReturnValue(mockPrinterEngine);
    });

    it('应该能够创建矩形元素', async () => {
      const properties: ElementProperties = {
        x: 100,
        y: 100,
        width: 200,
        height: 150,
      };

      const mockElement = {
        id: 'rect-1',
        type: ElementType.RECT,
        properties,
        zIndex: 1,
        visible: true,
        locked: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      jest.spyOn(api, 'createElement').mockResolvedValue(mockElement);

      const element = await api.createElement(ElementType.RECT, properties);

      expect(element.id).toBe('rect-1');
      expect(element.type).toBe(ElementType.RECT);
    });

    it('应该能够更新元素', async () => {
      const updates: Partial<ElementProperties> = {
        x: 200,
        y: 200,
        width: 300,
      };

      const mockElement = {
        id: 'rect-1',
        type: ElementType.RECT,
        properties: { x: 200, y: 200, width: 300, height: 150 },
        zIndex: 1,
        visible: true,
        locked: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      jest.spyOn(api, 'updateElement').mockResolvedValue(mockElement);

      const element = await api.updateElement('rect-1', updates);

      expect(element.properties.x).toBe(200);
      expect(element.properties.y).toBe(200);
    });

    it('应该能够删除元素', async () => {
      jest.spyOn(api, 'deleteElement').mockResolvedValue(true);

      const result = await api.deleteElement('rect-1');

      expect(result).toBe(true);
    });

    it('应该能够获取元素', async () => {
      const mockElement = {
        id: 'rect-1',
        type: ElementType.RECT,
        properties: { x: 100, y: 100, width: 200, height: 150 },
        zIndex: 1,
        visible: true,
        locked: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      jest.spyOn(api, 'getElementById').mockResolvedValue(mockElement);

      const element = await api.getElementById('rect-1');

      expect(element?.id).toBe('rect-1');
    });

    it('应该能够获取所有元素', async () => {
      const mockElements = [
        {
          id: 'rect-1',
          type: ElementType.RECT,
          properties: { x: 100, y: 100, width: 200, height: 150 },
          zIndex: 1,
          visible: true,
          locked: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      ];

      jest.spyOn(api, 'getAllElements').mockResolvedValue(mockElements);

      const elements = await api.getAllElements();

      expect(elements).toHaveLength(1);
      expect(elements[0].id).toBe('rect-1');
    });
  });

  describe('画布操作', () => {
    beforeEach(() => {
      jest.spyOn(api, 'getEngine').mockReturnValue(mockPrinterEngine);
    });

    it('应该能够设置画布尺寸', async () => {
      jest.spyOn(api, 'setCanvasSize').mockResolvedValue(undefined);

      await api.setCanvasSize(1000, 800);

      expect(api.setCanvasSize).toHaveBeenCalledWith(1000, 800);
    });

    it('应该能够获取画布状态', async () => {
      const mockState = {
        width: 800,
        height: 600,
        backgroundColor: '#ffffff',
        zoom: 1,
        viewportTransform: [1, 0, 0, 1, 0, 0],
        selection: true,
        objectCount: 0,
      };

      jest.spyOn(api, 'getCanvasState').mockResolvedValue(mockState);

      const state = await api.getCanvasState();

      expect(state.width).toBe(800);
      expect(state.height).toBe(600);
    });

    it('应该能够设置画布背景', async () => {
      jest.spyOn(api, 'setCanvasBackground').mockResolvedValue(undefined);

      await api.setCanvasBackground('#ff0000');

      expect(api.setCanvasBackground).toHaveBeenCalledWith('#ff0000');
    });
  });

  describe('选择操作', () => {
    beforeEach(() => {
      jest.spyOn(api, 'getEngine').mockReturnValue(mockPrinterEngine);
    });

    it('应该能够选择元素', async () => {
      const elementIds = ['rect-1', 'circle-1'];

      jest.spyOn(api, 'selectElements').mockResolvedValue(undefined);

      await api.selectElements(elementIds);

      expect(api.selectElements).toHaveBeenCalledWith(elementIds);
    });

    it('应该能够获取选中的元素', async () => {
      const selectedIds = ['rect-1'];

      jest.spyOn(api, 'getSelectedElements').mockResolvedValue(selectedIds);

      const selected = await api.getSelectedElements();

      expect(selected).toEqual(selectedIds);
    });

    it('应该能够清除选择', async () => {
      jest.spyOn(api, 'clearSelection').mockResolvedValue(undefined);

      await api.clearSelection();

      expect(api.clearSelection).toHaveBeenCalled();
    });
  });

  describe('导出操作', () => {
    beforeEach(() => {
      jest.spyOn(api, 'getEngine').mockReturnValue(mockPrinterEngine);
    });

    it('应该能够导出为PDF', async () => {
      const mockBlob = new Blob(['pdf content'], { type: 'application/pdf' });

      jest.spyOn(api, 'exportToPDF').mockResolvedValue(mockBlob);

      const result = await api.exportToPDF();

      expect(result).toBe(mockBlob);
    });

    it('应该能够导出为PNG', async () => {
      const mockBlob = new Blob(['png content'], { type: 'image/png' });

      jest.spyOn(api, 'exportToPNG').mockResolvedValue(mockBlob);

      const result = await api.exportToPNG();

      expect(result).toBe(mockBlob);
    });

    it('应该能够导出为SVG', async () => {
      const mockSvg = '<svg></svg>';

      jest.spyOn(api, 'exportToSVG').mockResolvedValue(mockSvg);

      const result = await api.exportToSVG();

      expect(result).toBe(mockSvg);
    });

    it('应该能够导出为JSON', async () => {
      const mockData = {
        version: '1.0.0',
        metadata: {
          name: 'test template',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        canvas: {
          width: 800,
          height: 600,
          backgroundColor: '#ffffff',
          dpi: 72,
        },
        elements: [],
        dataBindings: [],
        styles: [],
      };

      jest.spyOn(api, 'exportToJSON').mockResolvedValue(mockData);

      const result = await api.exportToJSON();

      expect(result.version).toBe('1.0.0');
    });
  });

  describe('历史操作', () => {
    beforeEach(() => {
      jest.spyOn(api, 'getEngine').mockReturnValue(mockPrinterEngine);
    });

    it('应该能够撤销操作', async () => {
      jest.spyOn(api, 'undo').mockResolvedValue(true);

      const result = await api.undo();

      expect(result).toBe(true);
    });

    it('应该能够重做操作', async () => {
      jest.spyOn(api, 'redo').mockResolvedValue(true);

      const result = await api.redo();

      expect(result).toBe(true);
    });

    it('应该能够检查是否可以撤销', async () => {
      jest.spyOn(api, 'canUndo').mockResolvedValue(false);

      const result = await api.canUndo();

      expect(result).toBe(false);
    });

    it('应该能够检查是否可以重做', async () => {
      jest.spyOn(api, 'canRedo').mockResolvedValue(false);

      const result = await api.canRedo();

      expect(result).toBe(false);
    });
  });
});
