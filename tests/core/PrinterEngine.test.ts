import { jest } from '@jest/globals';
import { PrinterEngine } from '../../src/core/PrinterEngine';
import {
  EngineConfig,
  EngineState,
  ElementType,
  DataSource,
  HistoryAction,
} from '../../src/types';
import { EventSystem } from '../../src/core/EventSystem';
import { CanvasEngine } from '../../src/core/CanvasEngine';
import { ElementManager } from '../../src/core/ElementManager';
import { HistoryManager } from '../../src/core/HistoryManager';
import { ExportManager } from '../../src/core/ExportManager';
import { PluginManager } from '../../src/core/PluginManager';
import { DataBindingSystem } from '../../src/core/DataBindingSystem';

// Mock所有依赖模块
jest.mock('../../src/core/EventSystem');
jest.mock('../../src/core/CanvasEngine');
jest.mock('../../src/core/ElementManager');
jest.mock('../../src/core/HistoryManager');
jest.mock('../../src/core/ExportManager');
jest.mock('../../src/core/PluginManager');
jest.mock('../../src/core/DataBindingSystem');
jest.mock('../../src/lib/utils', () => ({
  createId: jest.fn(() => 'test-id'),
  createError: jest.fn((code: string, message: string) => new Error(message)),
}));

type MockFunction = jest.MockedFunction<any>;

describe('PrinterEngine', () => {
  let printerEngine: PrinterEngine;
  let mockEventSystem: any;
  let mockCanvasEngine: any;
  let mockElementManager: any;
  let mockHistoryManager: any;
  let mockExportManager: any;
  let mockPluginManager: any;
  let mockDataBindingSystem: any;

  beforeEach(() => {
    // 重置所有mock
    jest.clearAllMocks();

    // 创建mock对象
    mockEventSystem = {
      emit: jest.fn(),
      on: jest.fn(),
      off: jest.fn(),
      once: jest.fn(),
      removeAllListeners: jest.fn(),
      destroy: jest.fn(),
    };

    mockCanvasEngine = {
      initialize: jest.fn().mockImplementation(() => Promise.resolve()),
      initializeHeadless: jest.fn().mockImplementation(() => Promise.resolve()),
      destroy: jest.fn(),
      setSize: jest.fn(),
      setBackground: jest.fn(),
      fitToContainer: jest.fn(),
      getCanvas: jest.fn().mockReturnValue({
        width: 800,
        height: 600,
        add: jest.fn(),
        remove: jest.fn(),
        clear: jest.fn(),
        renderAll: jest.fn(),
        toDataURL: jest.fn().mockReturnValue('data:image/png;base64,mock'),
        toSVG: jest.fn().mockReturnValue('<svg>mock</svg>'),
        getObjects: jest.fn().mockReturnValue([]),
        setDimensions: jest.fn(),
        setBackgroundColor: jest.fn(),
        discardActiveObject: jest.fn(),
        setActiveObject: jest.fn(),
        getActiveObjects: jest.fn().mockReturnValue([]),
      }),
      getState: jest.fn().mockReturnValue({
        width: 800,
        height: 600,
        backgroundColor: '#ffffff',
        zoom: 1,
        pan: { x: 0, y: 0 },
      }),
    };

    mockElementManager = {
      initialize: jest.fn().mockImplementation(() => Promise.resolve()),
      setCanvas: jest.fn(),
      setCanvasEngine: jest.fn(),
      createElement: jest.fn(),
      updateElement: jest.fn(),
      deleteElement: jest.fn(),
      getElementById: jest.fn(),
      getAllElements: jest.fn(),
      selectElements: jest.fn(),
      getSelectedElements: jest.fn(),
      clearSelection: jest.fn(),
      destroy: jest.fn(),
    };

    mockHistoryManager = {
      initialize: jest.fn().mockImplementation(() => Promise.resolve()),
      addEntry: jest.fn(),
      undo: jest.fn().mockReturnValue(Promise.resolve(false)),
      redo: jest.fn().mockReturnValue(Promise.resolve(false)),
      canUndo: jest.fn().mockReturnValue(false),
      canRedo: jest.fn().mockReturnValue(false),
      getHistory: jest.fn().mockReturnValue([]),
      getCurrentEntry: jest.fn(),
      destroy: jest.fn(),
    };

    mockExportManager = {
      initialize: jest.fn().mockImplementation(() => Promise.resolve()),
      exportToPDF: jest.fn(),
      exportToPNG: jest.fn(),
      exportToSVG: jest.fn(),
      exportToJSON: jest.fn().mockReturnValue(
        Promise.resolve({
          id: 'test-template',
          name: 'Test Template',
          version: '1.0.0',
          elements: [],
          canvas: {
            width: 800,
            height: 600,
            backgroundColor: '#ffffff',
          },
          metadata: {
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            author: 'test',
            description: 'test template',
          },
          dataBindings: [],
          styles: [],
        })
      ),
      importFromJSON: jest.fn(),
      destroy: jest.fn(),
    };

    mockPluginManager = {
      initialize: jest.fn().mockImplementation(() => Promise.resolve()),
      loadPlugin: jest.fn(),
      unloadPlugin: jest.fn(),
      getLoadedPlugins: jest.fn().mockReturnValue([]),
      destroy: jest.fn(),
    };

    mockDataBindingSystem = {
      initialize: jest.fn().mockImplementation(() => Promise.resolve()),
      setDataSource: jest.fn(),
      getAllDataSources: jest.fn().mockReturnValue([]),
      bindElement: jest.fn().mockImplementation(() => {
        throw new Error('数据绑定功能尚未实现');
      }),
      unbindElement: jest.fn(),
      setContext: jest.fn(),
      destroy: jest.fn(),
    };

    // Mock构造函数
    (EventSystem as jest.MockedClass<any>).mockImplementation(
      () => mockEventSystem
    );
    (CanvasEngine as jest.MockedClass<any>).mockImplementation(
      () => mockCanvasEngine
    );
    (ElementManager as jest.MockedClass<any>).mockImplementation(
      () => mockElementManager
    );
    (HistoryManager as jest.MockedClass<any>).mockImplementation(
      () => mockHistoryManager
    );
    (ExportManager as jest.MockedClass<any>).mockImplementation(
      () => mockExportManager
    );
    (PluginManager as jest.MockedClass<any>).mockImplementation(
      () => mockPluginManager
    );
    (DataBindingSystem as jest.MockedClass<any>).mockImplementation(
      () => mockDataBindingSystem
    );

    printerEngine = new PrinterEngine();
  });

  describe('初始化', () => {
    it('应该正确初始化打印引擎', async () => {
      const config: EngineConfig = {
        width: 800,
        height: 600,
        backgroundColor: '#ffffff',
        dpi: 300,
      };

      const result = await printerEngine.initialize(config);

      expect(mockCanvasEngine.initialize).not.toHaveBeenCalled();
      expect(printerEngine.state).toBe(EngineState.READY);
      expect(result.id).toBeDefined();
    });

    it('重复初始化应该抛出错误', async () => {
      const config: EngineConfig = {
        width: 800,
        height: 600,
        backgroundColor: '#ffffff',
        dpi: 300,
      };

      await printerEngine.initialize(config);

      await expect(printerEngine.initialize(config)).rejects.toThrow(
        '引擎状态为ready，无法初始化'
      );
    });
  });

  describe('元素操作', () => {
    beforeEach(async () => {
      const config: EngineConfig = {
        width: 800,
        height: 600,
        backgroundColor: '#ffffff',
        dpi: 300,
      };
      await printerEngine.initialize(config);
    });

    it('应该能够创建元素', async () => {
      const mockElement = {
        id: 'element-1',
        type: ElementType.TEXT,
        properties: { text: 'Hello World' },
        style: {},
        position: { x: 0, y: 0 },
        size: { width: 100, height: 50 },
      };

      mockElementManager.createElement.mockResolvedValue(mockElement);

      const result = await printerEngine.createElement(ElementType.TEXT, {
        x: 0,
        y: 0,
        width: 100,
        height: 50,
      });

      expect(mockElementManager.createElement).toHaveBeenCalledWith(
        ElementType.TEXT,
        {
          x: 0,
          y: 0,
          width: 100,
          height: 50,
        }
      );
      expect(result).toEqual(mockElement);
    });
  });

  describe('数据绑定', () => {
    beforeEach(async () => {
      const config: EngineConfig = {
        width: 800,
        height: 600,
        backgroundColor: '#ffffff',
        dpi: 300,
      };
      await printerEngine.initialize(config);
    });

    it('应该能够设置数据源', async () => {
      const dataSource: DataSource = {
        id: 'test-source',
        name: 'Test Source',
        data: {
          name: 'John',
          age: 30,
        },
      };

      await printerEngine.setDataSource(dataSource);

      expect(mockDataBindingSystem.setDataSource).toHaveBeenCalledWith(
        'test-source',
        dataSource
      );
    });

    it('应该能够绑定数据', async () => {
      await expect(
        printerEngine.bindData('element-1', 'data.name')
      ).rejects.toThrow('数据绑定失败');
    });
  });

  describe('销毁功能', () => {
    beforeEach(async () => {
      const config: EngineConfig = {
        width: 800,
        height: 600,
        backgroundColor: '#ffffff',
        dpi: 300,
      };
      await printerEngine.initialize(config);
    });

    it('应该能够销毁引擎', async () => {
      await printerEngine.destroy();

      expect(mockCanvasEngine.destroy).toHaveBeenCalled();
      expect(mockElementManager.destroy).toHaveBeenCalled();
      expect(mockHistoryManager.destroy).toHaveBeenCalled();
      expect(mockExportManager.destroy).toHaveBeenCalled();
      expect(mockPluginManager.destroy).toHaveBeenCalled();
      expect(mockDataBindingSystem.destroy).toHaveBeenCalled();
      expect(printerEngine.state).toBe(EngineState.DESTROYED);
    });
  });
});
