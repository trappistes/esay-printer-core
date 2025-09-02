import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { HistoryManager } from '../../src/core/HistoryManager';
import { EventSystem } from '../../src/core/EventSystem';
import { HistoryEntry, HistoryAction } from '../../src/types';

type MockFunction = jest.MockedFunction<any>;

describe('HistoryManager', () => {
  let historyManager: HistoryManager;
  let eventSystem: EventSystem;
  let mockEventEmit: MockFunction;

  beforeEach(() => {
    eventSystem = new EventSystem();
    mockEventEmit = jest.spyOn(eventSystem, 'emit');
    historyManager = new HistoryManager(eventSystem);
  });

  describe('初始化', () => {
    it('应该正确初始化历史管理器', () => {
      expect(historyManager.canUndo()).toBe(false);
      expect(historyManager.canRedo()).toBe(false);
      expect(historyManager.getHistory().length).toBe(0);
    });
  });

  describe('添加历史记录', () => {
    it('应该能够添加历史记录', () => {
      historyManager.addEntry(
        'create',
        { elementId: 'element-1', elementType: 'rect' },
        '创建矩形'
      );

      expect(historyManager.getHistory().length).toBe(1);
      expect(historyManager.canUndo()).toBe(true);
      expect(historyManager.canRedo()).toBe(false);
      expect(mockEventEmit).toHaveBeenCalledWith('history:entry-added', {
        entry: expect.objectContaining({
          action: 'create',
          description: '创建矩形',
        }),
      });
    });

    it('应该能够添加多个历史记录', () => {
      historyManager.addEntry(
        'create',
        { elementId: 'element-1' },
        '创建元素1'
      );
      historyManager.addEntry(
        'update',
        { elementId: 'element-1', changes: { x: 100 } },
        '更新元素1位置'
      );

      expect(historyManager.getHistory().length).toBe(2);
      expect(historyManager.canUndo()).toBe(true);
      expect(historyManager.canRedo()).toBe(false);
    });

    it('添加新记录时应该清除重做历史', async () => {
      // 添加两个记录
      historyManager.addEntry(
        'create',
        { elementId: 'element-1' },
        '创建元素1'
      );
      historyManager.addEntry(
        'create',
        { elementId: 'element-2' },
        '创建元素2'
      );

      // 撤销一次
      await historyManager.undo();
      expect(historyManager.canRedo()).toBe(true);

      // 添加新记录
      historyManager.addEntry(
        'create',
        { elementId: 'element-3' },
        '创建元素3'
      );

      // 重做历史应该被清除
      expect(historyManager.canRedo()).toBe(false);
      expect(historyManager.getHistory().length).toBe(2);
    });
  });

  describe('撤销功能', () => {
    beforeEach(() => {
      // 添加一些测试数据
      historyManager.addEntry(
        'create',
        { elementId: 'element-1' },
        '创建元素1'
      );
      historyManager.addEntry(
        'update',
        { elementId: 'element-1', changes: { x: 100 } },
        '更新元素1位置'
      );
    });

    it('应该能够撤销操作', async () => {
      const result = await historyManager.undo();

      expect(result).toBe(true);
      expect(historyManager.canRedo()).toBe(true);
      expect(mockEventEmit).toHaveBeenCalledWith(
        'history:undo',
        expect.objectContaining({ entry: expect.any(Object) })
      );
    });

    it('应该能够连续撤销多个操作', async () => {
      const firstUndo = await historyManager.undo();
      const secondUndo = await historyManager.undo();

      expect(firstUndo).toBe(true);
      expect(secondUndo).toBe(true);
      expect(historyManager.canUndo()).toBe(false);
      expect(historyManager.canRedo()).toBe(true);
    });

    it('没有可撤销操作时应该返回false', async () => {
      // 撤销所有操作
      await historyManager.undo();
      await historyManager.undo();

      // 再次尝试撤销
      const undoResult = await historyManager.undo();
      expect(undoResult).toBe(false);
      expect(historyManager.canUndo()).toBe(false);
    });
  });

  describe('重做功能', () => {
    beforeEach(() => {
      // 添加测试数据并撤销
      historyManager.addEntry(
        'create',
        { elementId: 'element-1' },
        '创建元素1'
      );
      historyManager.addEntry(
        'update',
        { elementId: 'element-1', changes: { x: 100 } },
        '更新元素1位置'
      );
    });

    it('应该能够重做操作', async () => {
      await historyManager.undo(); // 撤销最后一个操作
      const result = await historyManager.redo();

      expect(result).toBe(true);
      expect(historyManager.canRedo()).toBe(false);
      expect(historyManager.canUndo()).toBe(true);
      expect(mockEventEmit).toHaveBeenCalledWith(
        'history:redo',
        expect.objectContaining({ entry: expect.any(Object) })
      );
    });

    it('应该能够连续重做多个操作', async () => {
      // 先撤销两个操作
      await historyManager.undo();
      await historyManager.undo();

      // 然后重做
      const firstRedo = await historyManager.redo();
      const secondRedo = await historyManager.redo();

      expect(firstRedo).toBe(true);
      expect(secondRedo).toBe(true);
      expect(historyManager.canRedo()).toBe(false);
      expect(historyManager.canUndo()).toBe(true);
    });

    it('没有可重做操作时应该返回false', async () => {
      // 重做唯一的操作
      const redoResult = await historyManager.redo();
      expect(redoResult).toBe(false);
      expect(historyManager.canRedo()).toBe(false);
    });
  });

  describe('历史记录限制', () => {
    it('应该限制历史记录数量', () => {
      const maxEntries = 50; // 默认限制

      // 添加超过限制的记录
      for (let i = 0; i < maxEntries + 10; i++) {
        historyManager.addEntry(
          'create',
          { elementId: `element-${i}` },
          `创建元素${i}`
        );
      }

      expect(historyManager.getHistory().length).toBe(maxEntries);
    });

    it('应该能够设置自定义历史记录限制', () => {
      const customLimit = 10;
      const customHistoryManager = new HistoryManager(eventSystem);
      customHistoryManager.setMaxHistorySize(customLimit);

      // 添加超过限制的记录
      for (let i = 0; i < customLimit + 5; i++) {
        customHistoryManager.addEntry(
          'create',
          { elementId: `element-${i}` },
          `创建元素${i}`
        );
      }

      expect(customHistoryManager.getHistory().length).toBe(customLimit);
    });
  });

  describe('清空历史', () => {
    beforeEach(() => {
      // 添加一些测试数据
      historyManager.addEntry(
        'create',
        { elementId: 'element-1' },
        '创建元素1'
      );
      historyManager.addEntry(
        'update',
        { elementId: 'element-1', changes: { x: 100 } },
        '更新元素1位置'
      );
    });

    it('应该能够清空所有历史记录', () => {
      historyManager.clear();

      expect(historyManager.getHistory().length).toBe(0);
      expect(historyManager.canUndo()).toBe(false);
      expect(historyManager.canRedo()).toBe(false);
    });
  });

  describe('获取历史记录', () => {
    beforeEach(() => {
      historyManager.addEntry(
        'create',
        { elementId: 'element-1' },
        '创建元素1'
      );
      historyManager.addEntry(
        'update',
        { elementId: 'element-1', changes: { x: 100 } },
        '更新元素1位置'
      );
    });

    it('应该能够获取所有历史记录', () => {
      const history = historyManager.getHistory();

      expect(history).toHaveLength(2);
      expect(history[0].action).toBe('create');
      expect(history[1].action).toBe('update');
    });

    it('应该能够获取指定数量的最近历史记录', () => {
      const recentHistory = historyManager.getHistory(1);

      expect(recentHistory).toHaveLength(1);
      expect(recentHistory[0].action).toBe('update');
    });
  });

  describe('事件触发', () => {
    it('添加记录时应该触发history:entry-added事件', () => {
      historyManager.addEntry(
        'create',
        { elementId: 'element-1' },
        '创建元素1'
      );

      expect(mockEventEmit).toHaveBeenCalledWith('history:entry-added', {
        entry: expect.objectContaining({
          action: 'create',
          description: '创建元素1',
        }),
      });
    });

    it('撤销时应该触发history:undo事件', async () => {
      historyManager.addEntry(
        'create',
        { elementId: 'element-1' },
        '创建元素1'
      );
      await historyManager.undo();

      expect(mockEventEmit).toHaveBeenCalledWith(
        'history:undo',
        expect.objectContaining({ entry: expect.any(Object) })
      );
    });

    it('重做时应该触发history:redo事件', async () => {
      historyManager.addEntry(
        'create',
        { elementId: 'element-1' },
        '创建元素1'
      );
      await historyManager.undo();
      await historyManager.redo();

      expect(mockEventEmit).toHaveBeenCalledWith(
        'history:redo',
        expect.objectContaining({ entry: expect.any(Object) })
      );
    });
  });

  describe('销毁功能', () => {
    it('应该能够销毁历史管理器', () => {
      historyManager.addEntry(
        'create',
        { elementId: 'element-1' },
        '创建元素1'
      );

      historyManager.destroy();

      expect(historyManager.getHistory().length).toBe(0);
      expect(historyManager.canUndo()).toBe(false);
      expect(historyManager.canRedo()).toBe(false);
    });
  });
});
