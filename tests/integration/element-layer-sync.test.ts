/**
 * 元素层级同步测试
 * 测试画布中元素位置变化后，元素列表中的层级顺序信息是否正确更新
 */

import { PrinterEngine } from '../../src/core/PrinterEngine';
import { ElementType } from '../../src/types';

describe('Element Layer Sync', () => {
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
    await engine.destroy();
  });

  test('应该在元素拖拽后正确同步层级信息', async () => {
    // 创建三个元素
    const element1 = await engine.createElement(ElementType.TEXT, {
      x: 100,
      y: 100,
      width: 100,
      height: 50,
      data: { content: 'Element 1' },
    });

    const element2 = await engine.createElement(ElementType.TEXT, {
      x: 200,
      y: 100,
      width: 100,
      height: 50,
      data: { content: 'Element 2' },
    });

    const element3 = await engine.createElement(ElementType.TEXT, {
      x: 300,
      y: 100,
      width: 100,
      height: 50,
      data: { content: 'Element 3' },
    });

    // 验证初始层级顺序
    const initialElements = await engine.getAllElements();
    expect(initialElements[0].zIndex).toBe(1);
    expect(initialElements[1].zIndex).toBe(2);
    expect(initialElements[2].zIndex).toBe(3);
    expect(initialElements[0].id).toBe(element1.id);
    expect(initialElements[1].id).toBe(element2.id);
    expect(initialElements[2].id).toBe(element3.id);

    // 模拟拖拽第一个元素（这会触发object:modified事件）
    await engine.updateElement(element1.id, {
      x: 150,
      y: 150,
    });

    // 等待异步更新完成
    await new Promise((resolve) => setTimeout(resolve, 100));

    // 验证层级保持不变（只是位置改变）
    const updatedElements = await engine.getAllElements();
    const updatedElement1 = updatedElements.find((el) => el.id === element1.id);

    // 层级应该保持不变
    expect(updatedElement1?.zIndex).toBe(1);
    expect(updatedElement1?.properties.x).toBe(150);
    expect(updatedElement1?.properties.y).toBe(150);
  });

  test('应该在元素位置改变时保持正确的层级顺序', async () => {
    // 创建两个重叠的元素
    const element1 = await engine.createElement(ElementType.RECT, {
      x: 100,
      y: 100,
      width: 100,
      height: 100,
      style: { fill: '#ff0000' },
    });

    const element2 = await engine.createElement(ElementType.RECT, {
      x: 150,
      y: 150,
      width: 100,
      height: 100,
      style: { fill: '#00ff00' },
    });

    // 验证初始层级
    let elements = await engine.getAllElements();
    expect(elements[0].zIndex).toBe(1);
    expect(elements[1].zIndex).toBe(2);

    // 移动第一个元素（不改变层级）
    await engine.updateElement(element1.id, {
      x: 200,
      y: 200,
    });

    // 验证层级没有改变
    elements = await engine.getAllElements();
    const movedElement1 = elements.find((el) => el.id === element1.id);
    const element2AfterMove = elements.find((el) => el.id === element2.id);

    expect(movedElement1?.zIndex).toBe(1);
    expect(element2AfterMove?.zIndex).toBe(2);
    expect(movedElement1?.properties.x).toBe(200);
    expect(movedElement1?.properties.y).toBe(200);
  });

  test('应该在删除元素后重新整理层级顺序', async () => {
    // 创建三个元素
    const element1 = await engine.createElement(ElementType.TEXT, {
      x: 100,
      y: 100,
      width: 100,
      height: 50,
      data: { content: 'Element 1' },
    });

    const element2 = await engine.createElement(ElementType.TEXT, {
      x: 200,
      y: 100,
      width: 100,
      height: 50,
      data: { content: 'Element 2' },
    });

    const element3 = await engine.createElement(ElementType.TEXT, {
      x: 300,
      y: 100,
      width: 100,
      height: 50,
      data: { content: 'Element 3' },
    });

    // 删除中间的元素
    await engine.deleteElement(element2.id);

    // 验证剩余元素的层级
    const remainingElements = await engine.getAllElements();
    expect(remainingElements).toHaveLength(2);

    const remainingElement1 = remainingElements.find(
      (el) => el.id === element1.id
    );
    const remainingElement3 = remainingElements.find(
      (el) => el.id === element3.id
    );

    expect(remainingElement1?.zIndex).toBe(1);
    expect(remainingElement3?.zIndex).toBe(3); // 保持原有层级
  });
});
