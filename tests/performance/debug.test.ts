/**
 * 调试测试 - 用于隔离性能基准测试中的问题
 */

import { PrinterEngine } from '../../src/core/PrinterEngine';
import { ElementType } from '../../src/types';

describe('调试测试', () => {
  let engine: PrinterEngine;

  beforeEach(async () => {
    engine = new PrinterEngine();
    await engine.initialize({
      width: 800,
      height: 600,
      canvas: {
        width: 800,
        height: 600,
        dpi: 72,
        backgroundColor: '#ffffff',
      },
    });
  });

  afterEach(async () => {
    if (engine) {
      await engine.destroy();
    }
  });

  test('单个文本元素创建', async () => {
    try {
      const element = await engine.createElement(ElementType.TEXT, {
        x: 100,
        y: 100,
        width: 200,
        height: 50,
        data: '测试文本',
      });

      expect(element).toBeDefined();
      expect(element.type).toBe(ElementType.TEXT);
      console.log('文本元素创建成功:', element.id);
    } catch (error) {
      console.error('文本元素创建失败:', error);
      throw error;
    }
  });

  test('单个矩形元素创建', async () => {
    try {
      const element = await engine.createElement(ElementType.RECT, {
        x: 50,
        y: 50,
        width: 100,
        height: 100,
      });

      expect(element).toBeDefined();
      expect(element.type).toBe(ElementType.RECT);
      console.log('矩形元素创建成功:', element.id);
    } catch (error) {
      console.error('矩形元素创建失败:', error);
      throw error;
    }
  });
});
