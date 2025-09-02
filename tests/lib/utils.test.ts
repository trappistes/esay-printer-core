import {
  describe,
  it,
  expect,
  jest,
  beforeEach,
  afterEach,
} from '@jest/globals';
import {
  cn,
  createId,
  createError,
  deepClone,
  debounce,
  throttle,
} from '../../src/lib/utils';

describe('Utils', () => {
  describe('cn', () => {
    it('应该合并CSS类名', () => {
      expect(cn('class1', 'class2')).toBe('class1 class2');
    });

    it('应该处理条件类名', () => {
      const condition1 = true;
      const condition2 = false;
      expect(cn('class1', condition1 && 'class2', condition2 && 'class3')).toBe(
        'class1 class2'
      );
    });

    it('应该过滤空值', () => {
      expect(cn('class1', null, undefined, '', 'class2')).toBe('class1 class2');
    });
  });

  describe('createId', () => {
    it('应该生成唯一ID', () => {
      const id1 = createId();
      const id2 = createId();
      expect(id1).not.toBe(id2);
      expect(typeof id1).toBe('string');
      expect(id1.length).toBeGreaterThan(0);
    });

    it('应该生成指定前缀的ID', () => {
      const id = createId('test');
      expect(id).toMatch(/^test_/);
    });

    it('应该生成默认前缀的ID', () => {
      const id = createId();
      expect(id).toMatch(/^id_/);
    });
  });

  describe('createError', () => {
    it('应该创建错误对象', () => {
      const error = createError('TEST_CODE', 'Test error');
      expect(error.code).toBe('TEST_CODE');
      expect(error.message).toBe('Test error');
      expect(error.timestamp).toBeDefined();
    });

    it('应该创建带原始错误的错误对象', () => {
      const originalError = new Error('Original error');
      const error = createError('TEST_CODE', 'Test error', originalError);
      expect(error.code).toBe('TEST_CODE');
      expect(error.message).toBe('Test error: Original error');
      expect(error.details).toBe(originalError);
      expect(error.stack).toBe(originalError.stack);
    });
  });

  describe('deepClone', () => {
    it('应该深度克隆对象', () => {
      const original = {
        a: 1,
        b: {
          c: 2,
          d: [3, 4, { e: 5 }],
        },
      };
      const cloned = deepClone(original);

      expect(cloned).toEqual(original);
      expect(cloned).not.toBe(original);
      expect(cloned.b).not.toBe(original.b);
      expect(cloned.b.d).not.toBe(original.b.d);
      expect(cloned.b.d[2]).not.toBe(original.b.d[2]);
    });

    it('应该克隆数组', () => {
      const original = [1, { a: 2 }, [3, 4]];
      const cloned = deepClone(original);

      expect(cloned).toEqual(original);
      expect(cloned).not.toBe(original);
      expect(cloned[1]).not.toBe(original[1]);
      expect(cloned[2]).not.toBe(original[2]);
    });

    it('应该处理null和undefined', () => {
      expect(deepClone(null)).toBe(null);
      expect(deepClone(undefined)).toBe(undefined);
    });

    it('应该处理基本类型', () => {
      expect(deepClone(42)).toBe(42);
      expect(deepClone('string')).toBe('string');
      expect(deepClone(true)).toBe(true);
    });

    it('应该处理Date对象', () => {
      const date = new Date();
      const cloned = deepClone(date);
      expect(cloned).toEqual(date);
      expect(cloned).not.toBe(date);
    });
  });

  describe('debounce', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('应该延迟执行函数', () => {
      const fn = jest.fn();
      const debouncedFn = debounce(fn, 100);

      debouncedFn();
      expect(fn).not.toHaveBeenCalled();

      jest.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('应该在多次调用时重置延迟', () => {
      const fn = jest.fn();
      const debouncedFn = debounce(fn, 100);

      debouncedFn();
      jest.advanceTimersByTime(50);
      debouncedFn();
      jest.advanceTimersByTime(50);
      expect(fn).not.toHaveBeenCalled();

      jest.advanceTimersByTime(50);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('应该传递参数', () => {
      const fn = jest.fn();
      const debouncedFn = debounce(fn, 100);

      debouncedFn('arg1', 'arg2');
      jest.advanceTimersByTime(100);

      expect(fn).toHaveBeenCalledWith('arg1', 'arg2');
    });
  });

  describe('throttle', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('应该立即执行第一次调用', () => {
      const fn = jest.fn();
      const throttledFn = throttle(fn, 100);

      throttledFn();
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('应该在限制时间内忽略后续调用', () => {
      const fn = jest.fn();
      const throttledFn = throttle(fn, 100);

      throttledFn();
      throttledFn();
      throttledFn();

      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('应该在限制时间后允许新的调用', () => {
      const fn = jest.fn();
      const throttledFn = throttle(fn, 100);

      throttledFn();
      expect(fn).toHaveBeenCalledTimes(1);

      jest.advanceTimersByTime(100);
      throttledFn();
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('应该传递参数', () => {
      const fn = jest.fn();
      const throttledFn = throttle(fn, 100);

      throttledFn('arg1', 'arg2');
      expect(fn).toHaveBeenCalledWith('arg1', 'arg2');
    });
  });
});
