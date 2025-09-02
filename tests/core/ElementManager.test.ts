import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { ElementManager } from '../../src/core/ElementManager';
import { EventSystem } from '../../src/core/EventSystem';
import { ElementType, ElementProperties } from '../../src/types';
import * as fabric from 'fabric';

// Mock fabric.js
jest.mock('fabric', () => {
  return {
    Canvas: jest.fn().mockImplementation(() => ({
      add: jest.fn(),
      remove: jest.fn(),
      bringObjectToFront: jest.fn(),
      renderAll: jest.fn(),
      clear: jest.fn(),
      getObjects: jest.fn(() => []),
    })),
    Rect: jest.fn().mockImplementation(() => ({
      set: jest.fn(),
      setCoords: jest.fn(),
      left: 0,
      top: 0,
      width: 100,
      height: 100,
    })),
    Circle: jest.fn().mockImplementation(() => ({
      set: jest.fn(),
      setCoords: jest.fn(),
      left: 0,
      top: 0,
      radius: 50,
    })),
    Text: jest.fn().mockImplementation(() => ({
      set: jest.fn(),
      setCoords: jest.fn(),
      left: 0,
      top: 0,
      text: 'Sample Text',
    })),
  };
});

describe('ElementManager', () => {
  let elementManager: ElementManager;
  let eventSystem: EventSystem;
  let mockCanvas: any;

  beforeEach(async () => {
    eventSystem = new EventSystem();
    mockCanvas = new fabric.Canvas();
    elementManager = new ElementManager(eventSystem);
    await elementManager.initialize();
    elementManager.setCanvas(mockCanvas);
  });

  describe('初始化', () => {
    it('应该正确初始化', () => {
      expect(elementManager).toBeDefined();
      expect(elementManager.getAllElements()).toEqual([]);
    });
  });

  describe('元素创建', () => {
    it('应该能够创建矩形元素', async () => {
      const properties: ElementProperties = {
        x: 10,
        y: 20,
        width: 100,
        height: 50,
      };

      const element = await elementManager.createElement(
        ElementType.RECT,
        properties
      );

      expect(element).toBeDefined();
      expect(element.type).toBe(ElementType.RECT);
      expect(element.properties.x).toBe(10);
      expect(element.properties.y).toBe(20);
      expect(element.properties.width).toBe(100);
      expect(element.properties.height).toBe(50);
      expect(mockCanvas.add).toHaveBeenCalled();
    });

    it('应该能够创建圆形元素', async () => {
      const properties: ElementProperties = {
        x: 15,
        y: 25,
        width: 60,
        height: 60,
      };

      const element = await elementManager.createElement(
        ElementType.CIRCLE,
        properties
      );

      expect(element).toBeDefined();
      expect(element.type).toBe(ElementType.CIRCLE);
      expect(element.properties.width).toBe(60);
      expect(mockCanvas.add).toHaveBeenCalled();
    });

    it('应该能够创建文本元素', async () => {
      const properties: ElementProperties = {
        x: 5,
        y: 15,
        width: 100,
        height: 20,
        data: 'Hello World',
        style: {
          font: {
            fontSize: 16,
          },
          fill: '#000000',
        },
      };

      const element = await elementManager.createElement(
        ElementType.TEXT,
        properties
      );

      expect(element).toBeDefined();
      expect(element.type).toBe(ElementType.TEXT);
      expect(element.properties.data).toBe('Hello World');
      expect(element.properties.style?.font?.fontSize).toBe(16);
      expect(mockCanvas.add).toHaveBeenCalled();
    });

    it('应该为每个元素生成唯一ID', async () => {
      const properties: ElementProperties = {
        x: 0,
        y: 0,
        width: 50,
        height: 50,
      };

      const element1 = await elementManager.createElement(
        ElementType.RECT,
        properties
      );
      const element2 = await elementManager.createElement(ElementType.RECT, {
        ...properties,
      });

      expect(element1.id).toBeDefined();
      expect(element2.id).toBeDefined();
      expect(element1.id).not.toBe(element2.id);
    });
  });

  describe('元素更新', () => {
    it('应该能够更新元素属性', async () => {
      const properties: ElementProperties = {
        x: 10,
        y: 20,
        width: 100,
        height: 50,
      };

      const element = await elementManager.createElement(
        ElementType.RECT,
        properties
      );
      await elementManager.updateElement(element.id, {
        properties: {
          ...element.properties,
          x: 30,
          width: 150,
        },
      });

      const updatedElement = elementManager.getElement(element.id);
      expect(updatedElement?.properties.x).toBe(30);
      expect(updatedElement?.properties.y).toBe(20); // 保持不变
      expect(updatedElement?.properties.width).toBe(150);
      expect(updatedElement?.properties.height).toBe(50); // 保持不变
    });

    it('更新不存在的元素应该抛出错误', async () => {
      await expect(async () => {
        await elementManager.updateElement('non-existent-id', {
          properties: {
            x: 10,
            y: 0,
            width: 100,
            height: 100,
          },
        });
      }).rejects.toThrow('元素不存在: non-existent-id');
    });
  });

  describe('元素删除', () => {
    it('应该能够删除元素', async () => {
      const properties: ElementProperties = {
        x: 10,
        y: 20,
        width: 100,
        height: 50,
      };

      const element = await elementManager.createElement(
        ElementType.RECT,
        properties
      );
      const result = await elementManager.deleteElement(element.id);

      expect(result).toBe(true);
      expect(elementManager.getElement(element.id)).toBeUndefined();
      expect(mockCanvas.remove).toHaveBeenCalled();
    });

    it('删除不存在的元素应该返回false', async () => {
      const result = await elementManager.deleteElement('non-existent-id');
      expect(result).toBe(false);
    });
  });

  describe('元素查询', () => {
    it('应该能够根据ID获取元素', async () => {
      const properties: ElementProperties = {
        x: 10,
        y: 20,
        width: 100,
        height: 50,
      };

      const element = await elementManager.createElement(
        ElementType.RECT,
        properties
      );
      const foundElement = elementManager.getElement(element.id);

      expect(foundElement).toBeDefined();
      expect(foundElement?.id).toBe(element.id);
    });

    it('获取不存在的元素应该返回undefined', () => {
      const foundElement = elementManager.getElement('non-existent-id');
      expect(foundElement).toBeUndefined();
    });

    it('应该能够获取所有元素', async () => {
      const properties: ElementProperties = {
        x: 0,
        y: 0,
        width: 50,
        height: 50,
      };

      await elementManager.createElement(ElementType.RECT, properties);
      await elementManager.createElement(ElementType.CIRCLE, properties);
      await elementManager.createElement(ElementType.TEXT, {
        ...properties,
        data: 'Test',
      });

      const allElements = elementManager.getAllElements();
      expect(allElements).toHaveLength(3);
    });
  });

  describe('清空功能', () => {
    it('应该能够清空所有元素', async () => {
      const properties: ElementProperties = {
        x: 0,
        y: 0,
        width: 50,
        height: 50,
      };

      await elementManager.createElement(ElementType.RECT, properties);
      await elementManager.createElement(ElementType.CIRCLE, properties);

      elementManager.clear();

      expect(elementManager.getAllElements()).toHaveLength(0);
      expect(mockCanvas.clear).toHaveBeenCalled();
    });
  });

  describe('事件触发', () => {
    it('创建元素时应该触发事件', async () => {
      const eventSpy = jest.spyOn(eventSystem, 'emit');
      const properties: ElementProperties = {
        x: 10,
        y: 20,
        width: 100,
        height: 50,
      };

      await elementManager.createElement(ElementType.RECT, properties);

      expect(eventSpy).toHaveBeenCalledWith(
        'element:created',
        expect.any(Object)
      );
    });

    it('更新元素时应该触发事件', async () => {
      const eventSpy = jest.spyOn(eventSystem, 'emit');
      const properties: ElementProperties = {
        x: 10,
        y: 20,
        width: 100,
        height: 50,
      };

      const element = await elementManager.createElement(
        ElementType.RECT,
        properties
      );
      await elementManager.updateElement(element.id, {
        properties: { ...element.properties, x: 30 },
      });

      expect(eventSpy).toHaveBeenCalledWith(
        'element:updated',
        expect.any(Object)
      );
    });

    it('删除元素时应该触发事件', async () => {
      const eventSpy = jest.spyOn(eventSystem, 'emit');
      const properties: ElementProperties = {
        x: 10,
        y: 20,
        width: 100,
        height: 50,
      };

      const element = await elementManager.createElement(
        ElementType.RECT,
        properties
      );
      await elementManager.deleteElement(element.id);

      expect(eventSpy).toHaveBeenCalledWith(
        'element:deleted',
        expect.any(Object)
      );
    });
  });
});
