import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { ExportManager } from '../../src/core/ExportManager';
import { EventSystem } from '../../src/core/EventSystem';
import {
  Element,
  ElementType,
  CanvasState,
  ExportOptions,
} from '../../src/types';
import { jsPDF } from 'jspdf';

// Mock Fabric.js
const mockFabricCanvas = {
  toJSON: jest.fn(() => ({
    version: '6.0.0',
    objects: [],
    background: '#ffffff',
    width: 800,
    height: 600,
  })),
  toObject: jest.fn(() => ({ objects: [] })),
  toDataURL: jest.fn(
    () =>
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
  ),
  toSVG: jest.fn(() => '<svg></svg>'),
  getObjects: jest.fn(() => []),
  renderAll: jest.fn(),
  clear: jest.fn(),
  add: jest.fn(),
  setWidth: jest.fn(),
  setHeight: jest.fn(),
  getWidth: jest.fn(() => 800),
  getHeight: jest.fn(() => 600),
  loadFromJSON: jest.fn((data: any, callback?: () => void) => {
    if (callback) callback();
  }),
  backgroundColor: '#ffffff',
  setDimensions: jest.fn(),
};

// Mock URL.createObjectURL
Object.defineProperty(global, 'URL', {
  value: {
    createObjectURL: jest.fn(() => 'blob:mock-url'),
    revokeObjectURL: jest.fn(),
  },
});

// Mock Blob
class MockBlob {
  size = 0;
  type = 'application/octet-stream';
  arrayBuffer = jest.fn();
  text = jest.fn();

  constructor(content?: any[], options?: any) {
    if (options?.type) {
      this.type = options.type;
    }
  }
}

Object.defineProperty(global, 'Blob', {
  value: MockBlob,
});

// Mock jsPDF
jest.mock('jspdf', () => {
  const mockPDF = {
    addImage: jest.fn(),
    setFontSize: jest.fn(),
    text: jest.fn(),
    output: jest.fn(() => {
      // 使用全局的MockBlob
      const MockBlobConstructor = global.Blob;
      return new MockBlobConstructor(['mock pdf'], { type: 'application/pdf' });
    }),
  };

  return {
    jsPDF: jest.fn().mockImplementation(() => mockPDF),
  };
});

// Mock Canvas Engine
class MockCanvasEngine {
  private _canvas: any;

  constructor() {
    this._canvas = mockFabricCanvas;
  }

  getCanvas() {
    return this._canvas;
  }
}

describe('ExportManager', () => {
  let exportManager: ExportManager;
  let eventSystem: EventSystem;
  let mockCanvasEngine: MockCanvasEngine;
  let mockCanvas: any;
  let mockElements: Element[];
  let mockCanvasState: CanvasState;

  beforeEach(() => {
    // 重置所有mock
    jest.clearAllMocks();

    // 重置mockFabricCanvas的方法
    mockFabricCanvas.toDataURL = jest.fn(
      () =>
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
    );
    mockFabricCanvas.toSVG = jest.fn(() => '<svg></svg>');
    mockFabricCanvas.getWidth = jest.fn(() => 800);
    mockFabricCanvas.getHeight = jest.fn(() => 600);

    eventSystem = new EventSystem();
    mockCanvasEngine = new MockCanvasEngine();
    exportManager = new ExportManager(eventSystem, mockCanvasEngine);
    mockCanvas = mockCanvasEngine.getCanvas();

    // Mock elements
    mockElements = [
      {
        id: 'element-1',
        type: ElementType.RECT,
        properties: {
          x: 100,
          y: 100,
          width: 200,
          height: 150,
          style: {
            fill: '#ff0000',
            stroke: '#000000',
            strokeWidth: 2,
          },
        },
        zIndex: 1,
        visible: true,
        locked: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ];

    // Mock canvas state
    mockCanvasState = {
      width: 800,
      height: 600,
      backgroundColor: '#ffffff',
      zoom: 1,
      viewportTransform: [1, 0, 0, 1, 0, 0],
      selection: true,
      objectCount: 0,
    };
  });

  describe('初始化', () => {
    it('应该正确初始化导出管理器', async () => {
      const eventSpy = jest.spyOn(eventSystem, 'emit');

      await exportManager.initialize();

      expect(eventSpy).toHaveBeenCalledWith('export:manager:initialized');
    });
  });

  describe('PDF导出', () => {
    it('应该成功导出PDF', async () => {
      const options: ExportOptions = {
        quality: 1,
        scale: 1,
      };

      const result = await exportManager.exportToPDF(mockCanvasState, options);

      expect(result).toBeInstanceOf(MockBlob);
      expect(mockCanvas.toDataURL).toHaveBeenCalledWith({
        format: 'png',
        quality: 1,
        multiplier: 1,
        left: undefined,
        top: undefined,
        width: undefined,
        height: undefined,
      });
    });

    it('应该能够使用自定义选项导出PDF', async () => {
      const options = {
        quality: 0.8,
        scale: 2,
      };

      const result = await exportManager.exportToPDF(mockCanvasState, options);

      expect(result).toBeInstanceOf(MockBlob);
      expect(mockCanvas.toDataURL).toHaveBeenCalledWith({
        format: 'png',
        quality: 0.8,
        multiplier: 2,
      });
    });

    it('应该根据画布尺寸设置PDF方向', async () => {
      // 添加画布尺寸方法
      mockCanvas.getWidth = jest.fn().mockReturnValue(1000);
      mockCanvas.getHeight = jest.fn().mockReturnValue(600);

      await exportManager.exportToPDF(mockCanvasState);

      expect(jsPDF).toHaveBeenCalledWith({
        orientation: 'landscape',
        unit: 'px',
        format: [1000, 600],
      });

      // 测试纵向
      mockCanvas.getWidth.mockReturnValue(600);
      mockCanvas.getHeight.mockReturnValue(1000);

      await exportManager.exportToPDF(mockCanvasState);

      expect(jsPDF).toHaveBeenCalledWith({
        orientation: 'portrait',
        unit: 'px',
        format: [600, 1000],
      });
    });

    it('应该添加标题到PDF', async () => {
      const options: ExportOptions = {
        title: '测试标题',
      };

      await exportManager.exportToPDF(mockCanvasState, options);

      const mockPDFConstructor = jsPDF as unknown as jest.Mock;
      const mockPDFInstance = mockPDFConstructor.mock.results[
        mockPDFConstructor.mock.results.length - 1
      ].value as any;
      expect(mockPDFInstance.setFontSize).toHaveBeenCalledWith(16);
      expect(mockPDFInstance.text).toHaveBeenCalledWith('测试标题', 20, 30);
    });

    it('应该处理导出错误', async () => {
      mockCanvas.toDataURL.mockImplementation(() => {
        throw new Error('Canvas error');
      });

      await expect(exportManager.exportToPDF(mockCanvasState)).rejects.toThrow(
        'PDF导出失败: Canvas error'
      );
    });

    it('应该在画布未初始化时抛出错误', async () => {
      const mockCanvasEngineWithoutCanvas = {
        getCanvas: jest.fn().mockReturnValue(null),
      };
      const exportManagerWithoutCanvas = new ExportManager(
        eventSystem,
        mockCanvasEngineWithoutCanvas as any
      );

      await expect(
        exportManagerWithoutCanvas.exportToPDF(mockCanvasState)
      ).rejects.toThrow('画布未初始化');
    });
  });

  describe('PNG导出', () => {
    it('应该能够导出为PNG', async () => {
      const result = await exportManager.exportToPNG(mockCanvasState);

      expect(result).toBeInstanceOf(Blob);
      expect(mockCanvas.toDataURL).toHaveBeenCalledWith({
        format: 'png',
        quality: 1,
        multiplier: 1,
        left: undefined,
        top: undefined,
        width: undefined,
        height: undefined,
      });
    });

    it('应该能够使用自定义选项导出PNG', async () => {
      const options = {
        quality: 0.9,
        scale: 1.5,
        left: 10,
        top: 20,
        width: 400,
        height: 300,
      };

      const result = await exportManager.exportToPNG(mockCanvasState, options);

      expect(result).toBeInstanceOf(Blob);
      expect(mockCanvas.toDataURL).toHaveBeenCalledWith({
        format: 'png',
        quality: 0.9,
        multiplier: 1.5,
        left: 10,
        top: 20,
        width: 400,
        height: 300,
      });
    });
  });

  describe('SVG导出', () => {
    it('应该能够导出为SVG', async () => {
      const result = await exportManager.exportToSVG(mockCanvasState);

      expect(typeof result).toBe('string');
      expect(result).toBe('<svg></svg>');
      expect(mockCanvas.toSVG).toHaveBeenCalled();
    });

    it('SVG导出失败时应该抛出错误', async () => {
      mockCanvas.toSVG = jest.fn(() => {
        throw new Error('SVG导出失败');
      });

      await expect(exportManager.exportToSVG(mockCanvasState)).rejects.toThrow(
        'SVG导出失败'
      );
    });
  });

  describe('JPEG导出', () => {
    it('应该能够导出为JPEG', async () => {
      const result = await exportManager.exportToJPEG(mockCanvas);

      expect(result).toBeInstanceOf(Blob);
      expect(mockCanvas.toDataURL).toHaveBeenCalledWith(
        expect.objectContaining({
          format: 'jpeg',
          quality: 0.8,
          multiplier: 1,
        })
      );
    });
  });

  describe('JSON导出', () => {
    it('应该能够导出为JSON', () => {
      const result = exportManager.exportToJSON(
        mockCanvas,
        mockElements,
        mockCanvasState
      );

      expect(result).toHaveProperty('version');
      expect(result).toHaveProperty('canvas');
      expect(result).toHaveProperty('elements');
      expect(result).toHaveProperty('metadata');
      expect(result.elements).toHaveLength(mockElements.length);
      expect(result.elements[0]).toMatchObject({
        id: mockElements[0].id,
        type: mockElements[0].type,
        properties: mockElements[0].properties,
      });
      expect(result.elements[0]).toHaveProperty('style');
      expect(result.canvas).toMatchObject({
        width: mockCanvasState.width,
        height: mockCanvasState.height,
        backgroundColor: mockCanvasState.backgroundColor,
        selection: mockCanvasState.selection,
      });
      expect(result.canvas).toHaveProperty('dpi');
      expect(result.canvas).toHaveProperty('fabricOptions');
    });

    it('应该能够包含自定义元数据', () => {
      const metadata = {
        title: '测试模板',
        author: '测试用户',
        description: '这是一个测试模板',
      };

      const result = exportManager.exportToJSON(
        mockCanvas,
        mockElements,
        mockCanvasState,
        metadata
      );

      expect(result.metadata).toMatchObject({
        author: metadata.author,
        description: metadata.description,
      });
      expect(result.metadata).toHaveProperty('createdAt');
      expect(result.metadata).toHaveProperty('updatedAt');
    });
  });

  describe('JSON导入', () => {
    it('应该能够从JSON字符串导入', () => {
      const templateData = {
        version: '1.0.0',
        metadata: {
          name: '测试模板',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        canvas: {
          width: mockCanvasState.width,
          height: mockCanvasState.height,
          backgroundColor: mockCanvasState.backgroundColor,
          dpi: 72,
        },
        elements: [],
        dataBindings: [],
        styles: [],
      };

      const jsonString = JSON.stringify(templateData);
      const result = exportManager.importFromJSON(jsonString);

      expect(result).toEqual(templateData);
    });

    it('应该能够从模板数据对象导入', () => {
      const templateData = {
        version: '1.0.0',
        metadata: {
          name: '测试模板',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        canvas: {
          width: mockCanvasState.width,
          height: mockCanvasState.height,
          backgroundColor: mockCanvasState.backgroundColor,
          dpi: 72,
        },
        elements: [],
        dataBindings: [],
        styles: [],
      };

      const result = exportManager.importFromJSON(templateData);

      expect(result).toEqual(templateData);
    });

    it('导入无效JSON时应该抛出错误', () => {
      const invalidJson = '{invalid json';

      expect(() => exportManager.importFromJSON(invalidJson)).toThrow();
    });
  });

  describe('模板应用', () => {
    it('应该能够将模板应用到画布', async () => {
      const templateData = {
        version: '1.0.0',
        metadata: {
          name: '测试模板',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        canvas: {
          width: mockCanvasState.width,
          height: mockCanvasState.height,
          backgroundColor: mockCanvasState.backgroundColor,
          dpi: 72,
        },
        elements: [],
        dataBindings: [],
        styles: [],
      };

      await exportManager.applyTemplateToCanvas(mockCanvas, templateData);

      // 验证画布状态被应用
      expect(mockCanvas.setDimensions).toHaveBeenCalledWith({
        width: 800,
        height: 600,
      });
      expect(mockCanvas.backgroundColor).toBe('#ffffff');
    });
  });

  describe('格式支持', () => {
    it('应该返回支持的导出格式', () => {
      const formats = exportManager.getSupportedFormats();

      expect(formats).toContain('json');
      expect(formats).toContain('png');
      expect(formats).toContain('jpg');
      expect(formats).toContain('svg');
      expect(formats).toContain('pdf');
    });
  });

  describe('按格式导出', () => {
    it('应该能够按指定格式导出', async () => {
      const result = await exportManager.exportByFormat(
        'png',
        mockCanvas,
        {},
        mockElements,
        mockCanvasState
      );

      expect(result).toBeInstanceOf(Blob);
    });

    it('应该能够导出JSON格式', async () => {
      const result = await exportManager.exportByFormat(
        'json',
        mockCanvas,
        {},
        mockElements,
        mockCanvasState
      );

      expect(result).toHaveProperty('version');
      expect(result).toHaveProperty('canvas');
      expect(result).toHaveProperty('elements');
    });

    it('不支持的格式应该抛出错误', async () => {
      await expect(
        exportManager.exportByFormat(
          'unsupported' as any,
          mockCanvas,
          {},
          mockElements,
          mockCanvasState
        )
      ).rejects.toThrow('不支持的导出格式');
    });
  });

  describe('文件下载', () => {
    it('应该能够创建下载链接', () => {
      const blob = new Blob(['test content'], { type: 'text/plain' });
      const link = exportManager.createDownloadLink(blob, 'test.txt');

      expect(link).toBe('blob:mock-url');
      expect(global.URL.createObjectURL).toHaveBeenCalledWith(blob);
    });
  });

  describe('销毁功能', () => {
    it('应该能够销毁导出管理器', async () => {
      await exportManager.destroy();

      // 验证清理逻辑（如果有的话）
      expect(true).toBe(true); // 占位符断言
    });
  });
});
