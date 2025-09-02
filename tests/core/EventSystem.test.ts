import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { EventSystem, EventListener } from '../../src/core/EventSystem';

describe('EventSystem', () => {
  let eventSystem: EventSystem;

  beforeEach(() => {
    eventSystem = new EventSystem();
  });

  describe('基本事件功能', () => {
    it('应该能够注册和触发事件', async () => {
      const mockCallback = jest.fn() as jest.MockedFunction<EventListener>;
      const eventData = { test: 'data' };

      eventSystem.on('test-event', mockCallback);
      await eventSystem.emit('test-event', eventData);

      expect(mockCallback).toHaveBeenCalledWith(
        eventData,
        'test-event',
        undefined
      );
      expect(mockCallback).toHaveBeenCalledTimes(1);
    });

    it('应该能够注册多个监听器', async () => {
      const mockCallback1 = jest.fn() as jest.MockedFunction<EventListener>;
      const mockCallback2 = jest.fn() as jest.MockedFunction<EventListener>;
      const eventData = { test: 'data' };

      eventSystem.on('test-event', mockCallback1);
      eventSystem.on('test-event', mockCallback2);
      await eventSystem.emit('test-event', eventData);

      expect(mockCallback1).toHaveBeenCalledWith(
        eventData,
        'test-event',
        undefined
      );
      expect(mockCallback2).toHaveBeenCalledWith(
        eventData,
        'test-event',
        undefined
      );
    });

    it('应该能够移除事件监听器', async () => {
      const mockCallback = jest.fn() as jest.MockedFunction<EventListener>;
      const eventData = { test: 'data' };

      eventSystem.on('test-event', mockCallback);
      eventSystem.off('test-event', mockCallback);
      await eventSystem.emit('test-event', eventData);

      expect(mockCallback).not.toHaveBeenCalled();
    });

    it('应该能够注册一次性事件监听器', async () => {
      const mockCallback = jest.fn() as jest.MockedFunction<EventListener>;
      const eventData = { test: 'data' };

      eventSystem.once('test-event', mockCallback);
      await eventSystem.emit('test-event', eventData);
      await eventSystem.emit('test-event', eventData);

      expect(mockCallback).toHaveBeenCalledTimes(1);
    });

    it('应该能够移除所有监听器', async () => {
      const mockCallback1 = jest.fn() as jest.MockedFunction<EventListener>;
      const mockCallback2 = jest.fn() as jest.MockedFunction<EventListener>;
      const eventData = { test: 'data' };

      eventSystem.on('test-event', mockCallback1);
      eventSystem.on('test-event', mockCallback2);
      eventSystem.removeAllListeners('test-event');
      await eventSystem.emit('test-event', eventData);

      expect(mockCallback1).not.toHaveBeenCalled();
      expect(mockCallback2).not.toHaveBeenCalled();
    });

    it('应该能够获取事件监听器数量', () => {
      const mockCallback1 = jest.fn() as jest.MockedFunction<EventListener>;
      const mockCallback2 = jest.fn() as jest.MockedFunction<EventListener>;

      expect(eventSystem.listenerCount('test-event')).toBe(0);

      eventSystem.on('test-event', mockCallback1);
      expect(eventSystem.listenerCount('test-event')).toBe(1);

      eventSystem.on('test-event', mockCallback2);
      expect(eventSystem.listenerCount('test-event')).toBe(2);

      eventSystem.off('test-event', mockCallback1);
      expect(eventSystem.listenerCount('test-event')).toBe(1);
    });
  });

  describe('错误处理', () => {
    it('应该处理监听器中的错误', async () => {
      const errorCallback = jest.fn(() => {
        throw new Error('Test error');
      }) as jest.MockedFunction<EventListener>;
      const normalCallback = jest.fn() as jest.MockedFunction<EventListener>;
      const eventData = { test: 'data' };

      eventSystem.on('test-event', errorCallback);
      eventSystem.on('test-event', normalCallback);

      // 应该不会抛出错误，其他监听器应该继续执行
      await expect(async () => {
        await eventSystem.emit('test-event', eventData);
      }).not.toThrow();

      expect(errorCallback).toHaveBeenCalledWith(
        eventData,
        'test-event',
        undefined
      );
      expect(normalCallback).toHaveBeenCalledWith(
        eventData,
        'test-event',
        undefined
      );
    });
  });

  describe('销毁功能', () => {
    it('应该能够销毁事件系统', async () => {
      const mockCallback = jest.fn() as jest.MockedFunction<EventListener>;
      const eventData = { test: 'data' };

      eventSystem.on('test-event', mockCallback);
      eventSystem.destroy();
      await eventSystem.emit('test-event', eventData);

      expect(mockCallback).not.toHaveBeenCalled();
    });
  });
});
