import { ElementManager } from '../../src/core/ElementManager';
import { HistoryManager } from '../../src/core/HistoryManager';
import { EventSystem } from '../../src/core/EventSystem';
import { ElementType } from '../../src/types';

describe('撤销重做集成测试', () => {
  let elementManager: ElementManager;
  let historyManager: HistoryManager;
  let eventSystem: EventSystem;

  beforeEach(() => {
    eventSystem = new EventSystem();
    elementManager = new ElementManager(eventSystem);
    historyManager = new HistoryManager(eventSystem);
  });

  afterEach(() => {
    historyManager.clear();
  });

  test('元素创建的撤销重做', async () => {
    // 创建元素
    const element = await elementManager.createElement(ElementType.TEXT, {
      x: 100,
      y: 100,
      width: 200,
      height: 50,
    });

    const elementId = element.id;
    expect(elementManager.getElement(elementId)).toBeTruthy();
    expect(historyManager.canUndo()).toBe(true);

    // 撤销创建
    const undoResult = await historyManager.undo();
    expect(undoResult).toBe(true);
    expect(elementManager.getElement(elementId)).toBeUndefined();
    expect(historyManager.canRedo()).toBe(true);

    // 重做创建
    const redoResult = await historyManager.redo();
    expect(redoResult).toBe(true);
    expect(elementManager.getElement(elementId)).toBeTruthy();
  });

  test('元素更新的撤销重做', async () => {
    // 创建元素
    const element = await elementManager.createElement(ElementType.RECT, {
      x: 50,
      y: 50,
      width: 100,
      height: 100,
    });

    const elementId = element.id;

    // 更新元素
    await elementManager.updateElement(elementId, {
      properties: { x: 150, y: 150 },
    });

    let updatedElement = elementManager.getElement(elementId);
    expect(updatedElement?.properties.x).toBe(150);
    expect(updatedElement?.properties.y).toBe(150);

    // 撤销更新
    await historyManager.undo();
    updatedElement = elementManager.getElement(elementId);
    expect(updatedElement?.properties.x).toBe(50);
    expect(updatedElement?.properties.y).toBe(50);

    // 重做更新
    await historyManager.redo();
    updatedElement = elementManager.getElement(elementId);
    expect(updatedElement?.properties.x).toBe(150);
    expect(updatedElement?.properties.y).toBe(150);
  });

  test('元素删除的撤销重做', async () => {
    // 创建元素
    const element = await elementManager.createElement(ElementType.CIRCLE, {
      x: 200,
      y: 200,
      width: 80,
      height: 80,
    });

    const elementId = element.id;
    expect(elementManager.getElement(elementId)).toBeTruthy();

    // 删除元素
    await elementManager.deleteElement(elementId);
    expect(elementManager.getElement(elementId)).toBeUndefined();

    // 撤销删除
    await historyManager.undo();
    expect(elementManager.getElement(elementId)).toBeTruthy();

    // 重做删除
    await historyManager.redo();
    expect(elementManager.getElement(elementId)).toBeUndefined();
  });

  test('撤销重做操作不产生新的历史记录', async () => {
    // 创建元素
    const element = await elementManager.createElement(ElementType.TEXT, {
      x: 0,
      y: 0,
      width: 100,
      height: 30,
    });

    const historyCountAfterCreate = historyManager.getHistory().length;
    expect(historyCountAfterCreate).toBe(1);

    // 执行撤销
    await historyManager.undo();
    const historyCountAfterUndo = historyManager.getHistory().length;
    expect(historyCountAfterUndo).toBe(historyCountAfterCreate); // 撤销不应增加历史记录

    // 执行重做
    await historyManager.redo();
    const historyCountAfterRedo = historyManager.getHistory().length;
    expect(historyCountAfterRedo).toBe(historyCountAfterCreate); // 重做不应增加历史记录
  });
});
