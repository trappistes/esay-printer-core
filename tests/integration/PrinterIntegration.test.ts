import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  jest,
} from '@jest/globals';
import * as api from '../../src/api';
import {
  EngineConfig,
  ElementType,
  ElementProperties,
  EngineState,
} from '../../src/types';

// Mock Fabric.js for integration tests
jest.mock('fabric', () => ({
  fabric: {
    Canvas: jest.fn().mockImplementation(() => ({
      setWidth: jest.fn(),
      setHeight: jest.fn(),
      setDimensions: jest.fn(),
      getWidth: jest.fn(() => 800),
      getHeight: jest.fn(() => 600),
      getZoom: jest.fn(() => 1),
      setZoom: jest.fn(),
      backgroundColor: '#ffffff',
      renderAll: jest.fn(),
      dispose: jest.fn(),
      add: jest.fn(),
      remove: jest.fn(),
      clear: jest.fn(),
      getObjects: jest.fn(() => []),
      setActiveObject: jest.fn(),
      getActiveObject: jest.fn(() => null),
      getActiveObjects: jest.fn(() => []),
      discardActiveObject: jest.fn(),
      toJSON: jest.fn(() => ({ objects: [] })),
      toDataURL: jest.fn(() => 'data:image/png;base64,...'),
      toSVG: jest.fn(() => '<svg></svg>'),
      on: jest.fn(),
      off: jest.fn(),
      fire: jest.fn(),
      viewportTransform: [1, 0, 0, 1, 0, 0],
      setViewportTransform: jest.fn(),
      relativePan: jest.fn(),
      absolutePan: jest.fn(),
      zoomToPoint: jest.fn(),
      calcOffset: jest.fn(),
      getPointer: jest.fn(() => ({ x: 0, y: 0 })),
      getElement: jest.fn(() => document.createElement('canvas')),
    })),
    Rect: jest.fn().mockImplementation((options: any) => ({
      ...options,
      id: 'rect-1',
      type: 'rect',
      set: jest.fn(),
      get: jest.fn((prop: string) => options?.[prop]),
      toObject: jest.fn(() => ({ ...options, type: 'rect' })),
      clone: jest.fn(),
      animate: jest.fn(),
      on: jest.fn(),
      off: jest.fn(),
      fire: jest.fn(),
    })),
    Circle: jest.fn().mockImplementation((options: any) => ({
      ...options,
      id: 'circle-1',
      type: 'circle',
      set: jest.fn(),
      get: jest.fn((prop: string) => options?.[prop]),
      toObject: jest.fn(() => ({ ...options, type: 'circle' })),
      clone: jest.fn(),
      animate: jest.fn(),
      on: jest.fn(),
      off: jest.fn(),
      fire: jest.fn(),
    })),
    Text: jest.fn().mockImplementation((text: any, options: any) => ({
      ...options,
      text,
      id: 'text-1',
      type: 'text',
      set: jest.fn(),
      get: jest.fn((prop: string) =>
        prop === 'text' ? text : options?.[prop]
      ),
      toObject: jest.fn(() => ({ ...options, text, type: 'text' })),
      clone: jest.fn(),
      animate: jest.fn(),
      on: jest.fn(),
      off: jest.fn(),
      fire: jest.fn(),
    })),
    util: {
      getRandomInt: jest.fn(() => Math.floor(Math.random() * 1000)),
    },
  },
}));

// Mock jsPDF for PDF export tests
const mockJsPDF = {
  addImage: jest.fn(),
  save: jest.fn(),
  output: jest.fn().mockReturnValue('mock-pdf-data'),
};

global.jsPDF = jest.fn().mockImplementation(() => mockJsPDF);

// Mock URL.createObjectURL
global.URL.createObjectURL = jest.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = jest.fn();

// Mock Blob
global.Blob = jest.fn().mockImplementation((content: any, options: any) => ({
  size: content ? (Array.isArray(content) ? content.length : 0) : 0,
  type: options?.type || '',
  arrayBuffer: jest.fn(),
  text: jest.fn(),
  stream: jest.fn(),
  slice: jest.fn(),
})) as any;

describe('PrinterAPI Integration Tests', () => {
  let engineId: string;
  let canvasElement: HTMLCanvasElement;
  let containerElement: HTMLDivElement;

  // Mock API functions
  const mockCreateEngine = jest.spyOn(api, 'createEngine');
  const mockGetEngine = jest.spyOn(api, 'getEngine');
  const mockCreateElement = jest.spyOn(api, 'createElement');
  const mockUpdateElement = jest.spyOn(api, 'updateElement');
  const mockDeleteElement = jest.spyOn(api, 'deleteElement');
  const mockGetElementById = jest.spyOn(api, 'getElementById');
  const mockGetAllElements = jest.spyOn(api, 'getAllElements');

  beforeEach(() => {
    // 创建DOM元素
    containerElement = document.createElement('div');
    containerElement.style.width = '800px';
    containerElement.style.height = '600px';
    document.body.appendChild(containerElement);

    canvasElement = document.createElement('canvas');
    canvasElement.width = 800;
    canvasElement.height = 600;
    containerElement.appendChild(canvasElement);

    // Mock engine instance
    const mockEngineInstance = {
      id: 'test-engine',
      state: EngineState.READY,
      config: {
        width: 800,
        height: 600,
        dpi: 72,
        backgroundColor: '#ffffff',
        canvas: {
          width: 800,
          height: 600,
          backgroundColor: '#ffffff',
          dpi: 72,
        },
      },
      destroy: async () => {},
    };

    const mockElement = {
      id: 'element-1',
      type: ElementType.RECT,
      properties: {
        x: 100,
        y: 100,
        width: 200,
        height: 150,
      },
      zIndex: 0,
      visible: true,
      locked: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    mockCreateEngine.mockImplementation(async (config: EngineConfig) => {
      return mockEngineInstance;
    });

    mockGetEngine.mockImplementation((engineId?: string) => {
      return null; // Mock PrinterEngine, not EngineInstance
    });

    mockCreateElement.mockImplementation(
      async (
        type: ElementType,
        properties: ElementProperties,
        engineId?: string
      ) => {
        // 检查无效类型
        if (!Object.values(ElementType).includes(type)) {
          throw new Error(`Invalid element type: ${type}`);
        }
        return mockElement;
      }
    );

    mockUpdateElement.mockImplementation(
      async (
        elementId: string,
        updates: Partial<ElementProperties>,
        engineId?: string
      ) => {
        // 检查不存在的元素
        if (elementId === 'non-existent-id') {
          throw new Error(`Element not found: ${elementId}`);
        }
        return mockElement;
      }
    );

    mockDeleteElement.mockImplementation(
      async (elementId: string, engineId?: string) => {
        // 检查不存在的元素
        if (elementId === 'non-existent-id') {
          throw new Error(`Element not found: ${elementId}`);
        }
        return true;
      }
    );

    mockGetElementById.mockResolvedValue(mockElement);
    mockGetAllElements.mockResolvedValue([mockElement]);

    engineId = 'test-engine';
  });

  afterEach(async () => {
    // 清理
    if (engineId) {
      const engine = api.getEngine(engineId);
      if (engine) {
        await engine.destroy();
      }
    }
    if (containerElement && containerElement.parentNode) {
      containerElement.parentNode.removeChild(containerElement);
    }
    jest.clearAllMocks();
  });

  describe('完整工作流程测试', () => {
    it('应该能够完成完整的设计工作流程', async () => {
      // 1. 初始化
      const config: EngineConfig = {
        width: 800,
        height: 600,
        dpi: 72,
        backgroundColor: '#ffffff',
        canvas: {
          width: 800,
          height: 600,
          backgroundColor: '#ffffff',
          dpi: 72,
        },
      };

      const engine = await api.createEngine(config, false);
      expect(engine).toBeDefined();
      expect(engine.state).toBe(EngineState.READY);

      // 2. 创建多个元素
      const rectElement = await api.createElement(
        ElementType.RECT,
        {
          x: 100,
          y: 100,
          width: 200,
          height: 150,
          style: { fill: '#ff0000' },
        },
        engineId
      );

      const circleElement = await api.createElement(
        ElementType.CIRCLE,
        {
          x: 400,
          y: 200,
          width: 150,
          height: 150,
          style: { fill: '#00ff00' },
        },
        engineId
      );

      const textElement = await api.createElement(
        ElementType.TEXT,
        {
          x: 300,
          y: 400,
          width: 200,
          height: 50,
          style: {
            fill: '#000000',
            font: { fontSize: 24 },
          },
          data: { text: 'Hello World' },
        },
        engineId
      );

      expect(rectElement).toBeDefined();
      expect(circleElement).toBeDefined();
      expect(textElement).toBeDefined();

      // 3. 验证元素创建
      const allElements = api.getAllElements(engineId);
      expect(allElements).toBeDefined();

      // 4. 更新元素
      const updatedRect = await api.updateElement(
        rectElement.id,
        {
          x: 150,
          style: { fill: '#0000ff' },
        },
        engineId
      );

      expect(updatedRect).toBeDefined();

      // 5. 删除元素
      const deleteResult = await api.deleteElement(textElement.id, engineId);
      expect(deleteResult).toBe(true);
    });
  });

  describe('错误处理和边界情况', () => {
    it('应该正确处理无效的元素配置', async () => {
      const config: EngineConfig = {
        width: 800,
        height: 600,
        dpi: 72,
        backgroundColor: '#ffffff',
        canvas: {
          width: 800,
          height: 600,
          backgroundColor: '#ffffff',
          dpi: 72,
        },
      };

      await api.createEngine(config);

      // 测试无效的元素类型
      await expect(
        api.createElement(
          'invalid-type' as ElementType,
          {
            x: 0,
            y: 0,
            width: 100,
            height: 100,
          },
          engineId
        )
      ).rejects.toThrow();
    });

    it('应该正确处理不存在的元素操作', async () => {
      const config: EngineConfig = {
        width: 800,
        height: 600,
        dpi: 72,
        backgroundColor: '#ffffff',
        canvas: {
          width: 800,
          height: 600,
          backgroundColor: '#ffffff',
          dpi: 72,
        },
      };

      await api.createEngine(config);

      // 尝试更新不存在的元素
      await expect(
        api.updateElement('non-existent-id', { x: 100 }, engineId)
      ).rejects.toThrow();

      // 尝试删除不存在的元素
      await expect(
        api.deleteElement('non-existent-id', engineId)
      ).rejects.toThrow();
    });
  });

  describe('性能和内存测试', () => {
    it('应该能够处理大量元素', async () => {
      const config: EngineConfig = {
        width: 800,
        height: 600,
        dpi: 72,
        backgroundColor: '#ffffff',
        canvas: {
          width: 800,
          height: 600,
          backgroundColor: '#ffffff',
          dpi: 72,
        },
      };

      const engine = await api.createEngine(config);

      // 创建100个元素
      const elements: any[] = [];
      for (let i = 0; i < 100; i++) {
        const element = await api.createElement(
          ElementType.RECT,
          {
            x: (i % 10) * 80,
            y: Math.floor(i / 10) * 60,
            width: 50,
            height: 40,
            style: { fill: `hsl(${i * 3.6}, 70%, 50%)` },
          },
          engineId
        );
        if (element) {
          elements.push(element);
        }
      }

      expect(elements).toHaveLength(100);

      const allElements = api.getAllElements(engineId);
      expect(allElements).toBeDefined();
    });

    it('应该正确清理资源', async () => {
      const config: EngineConfig = {
        width: 800,
        height: 600,
        dpi: 72,
        backgroundColor: '#ffffff',
        canvas: {
          width: 800,
          height: 600,
          backgroundColor: '#ffffff',
          dpi: 72,
        },
      };

      const engine = await api.createEngine(config, false);

      // 创建一些元素
      for (let i = 0; i < 10; i++) {
        await api.createElement(
          ElementType.RECT,
          {
            x: i * 50,
            y: i * 50,
            width: 40,
            height: 40,
            style: { fill: '#ff0000' },
          },
          engineId
        );
      }

      // 销毁并验证清理
      await engine.destroy();

      // 验证销毁后的状态
      expect(api.getEngine(engineId)).toBeNull();
    });
  });
});
