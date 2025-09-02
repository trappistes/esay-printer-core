import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { DataBindingSystem } from '../../src/core/DataBindingSystem';
import { EventSystem } from '../../src/core/EventSystem';
import { DataSource, DataBinding } from '../../src/types';

// Mock数据源
class MockDataSource implements DataSource {
  id: string;
  name: string;
  data: Record<string, any>;
  private _connected = false;

  constructor(id: string, data: Record<string, any> = {}) {
    this.id = id;
    this.name = `Mock DataSource ${id}`;
    this.data = data;
  }

  async connect(): Promise<void> {
    this._connected = true;
  }

  async disconnect(): Promise<void> {
    this._connected = false;
  }

  isConnected(): boolean {
    return this._connected;
  }

  async getData(path?: string): Promise<any> {
    if (!this._connected) {
      throw new Error('数据源未连接');
    }

    if (!path) {
      return this.data;
    }

    return this._getNestedValue(this.data, path);
  }

  async setData(path: string, value: any): Promise<void> {
    if (!this._connected) {
      throw new Error('数据源未连接');
    }

    this._setNestedValue(this.data, path, value);
  }

  private _getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  private _setNestedValue(obj: any, path: string, value: any): void {
    const keys = path.split('.');
    const lastKey = keys.pop()!;
    const target = keys.reduce((current, key) => {
      if (!current[key]) current[key] = {};
      return current[key];
    }, obj);
    target[lastKey] = value;
  }

  updateData(data: Record<string, any>): void {
    this.data = { ...this.data, ...data };
  }
}

// 会抛出错误的数据源
class ErrorDataSource extends MockDataSource {
  async connect(): Promise<void> {
    throw new Error('连接失败');
  }

  async getData(): Promise<any> {
    throw new Error('获取数据失败');
  }
}

describe('DataBindingSystem', () => {
  let dataBindingSystem: DataBindingSystem;
  let eventSystem: EventSystem;
  let mockEventEmit: any;

  beforeEach(() => {
    eventSystem = new EventSystem();
    mockEventEmit = jest.spyOn(eventSystem, 'emit');
    dataBindingSystem = new DataBindingSystem(eventSystem);
  });

  describe('初始化', () => {
    it('应该正确初始化数据绑定系统', () => {
      expect(dataBindingSystem.getAllDataSources().size).toBe(0);
    });
  });

  describe('数据源管理', () => {
    it('应该能够设置数据源', () => {
      const dataSource = new MockDataSource('test-source');

      dataBindingSystem.setDataSource('test-source', dataSource);

      expect(dataBindingSystem.getDataSource('test-source')).toBe(dataSource);
      expect(dataBindingSystem.getAllDataSources().size).toBe(1);
    });

    it('应该能够覆盖已存在的数据源', () => {
      const dataSource1 = new MockDataSource('test-source');
      const dataSource2 = new MockDataSource('test-source');

      dataBindingSystem.setDataSource('test-source', dataSource1);
      dataBindingSystem.setDataSource('test-source', dataSource2);

      expect(dataBindingSystem.getDataSource('test-source')).toBe(dataSource2);
    });

    it('应该能够删除数据源', () => {
      const dataSource = new MockDataSource('test-source');
      dataBindingSystem.setDataSource('test-source', dataSource);

      const result = dataBindingSystem.removeDataSource('test-source');

      expect(result).toBe(true);
      expect(dataBindingSystem.getAllDataSources().size).toBe(0);
      expect(dataBindingSystem.getDataSource('test-source')).toBeUndefined();
    });

    it('删除不存在的数据源应该返回false', () => {
      const result = dataBindingSystem.removeDataSource('non-existent');
      expect(result).toBe(false);
    });
  });

  describe('数据绑定', () => {
    let dataSource: MockDataSource;

    beforeEach(() => {
      dataSource = new MockDataSource('test-source', {
        user: { name: 'John', age: 30 },
        products: [{ name: 'Product 1', price: 100 }],
      });
      dataBindingSystem.setDataSource('test-source', dataSource);
    });

    it('应该能够绑定元素到数据', () => {
      const binding: DataBinding = {
        elementId: 'element-1',
        property: 'text',
        dataPath: 'test-source.user.name',
        transform: (value) => `Hello, ${value}!`,
      };

      dataBindingSystem.bindElement('element-1', binding);

      const bindings = dataBindingSystem.getElementBindings('element-1');
      expect(bindings).toHaveLength(1);
      expect(bindings[0]).toEqual(binding);
    });

    it('应该能够解绑元素', () => {
      const binding: DataBinding = {
        elementId: 'element-1',
        property: 'text',
        dataPath: 'test-source.user.name',
      };

      dataBindingSystem.bindElement('element-1', binding);
      dataBindingSystem.unbindElement('element-1', 'text');

      const bindings = dataBindingSystem.getElementBindings('element-1');
      expect(bindings).toHaveLength(0);
    });

    it('应该能够解绑元素的所有绑定', () => {
      const binding1: DataBinding = {
        elementId: 'element-1',
        property: 'text',
        dataPath: 'test-source.user.name',
      };

      const binding2: DataBinding = {
        elementId: 'element-1',
        property: 'fontSize',
        dataPath: 'test-source.user.age',
      };

      dataBindingSystem.bindElement('element-1', binding1);
      dataBindingSystem.bindElement('element-1', binding2);
      dataBindingSystem.unbindElement('element-1');

      const bindings = dataBindingSystem.getElementBindings('element-1');
      expect(bindings).toHaveLength(0);
    });
  });

  describe('数据上下文', () => {
    it('应该能够设置数据上下文', () => {
      const context = { currentUser: 'John', theme: 'dark' };

      dataBindingSystem.setContext(context);

      expect(dataBindingSystem.getContext()).toEqual(context);
    });

    it('应该能够更新上下文值', () => {
      dataBindingSystem.setContext({ currentUser: 'John' });
      dataBindingSystem.updateContextValue('currentUser', 'Jane');

      expect(dataBindingSystem.getContext().currentUser).toBe('Jane');
    });
  });

  describe('路径解析', () => {
    beforeEach(() => {
      const dataSource = new MockDataSource('test-source', {
        user: { name: 'John', age: 30 },
      });
      dataBindingSystem.setDataSource('test-source', dataSource);
      dataBindingSystem.setContext({ prefix: 'Mr.' });
    });

    it('应该能够解析数据源路径', () => {
      const value = dataBindingSystem.resolvePath('test-source.user.name');
      expect(value).toBe('John');
    });

    it('应该能够解析上下文路径', () => {
      const value = dataBindingSystem.resolvePath('context.prefix');
      expect(value).toBe('Mr.');
    });

    it('解析不存在的路径应该返回undefined', () => {
      const value = dataBindingSystem.resolvePath('non-existent.path');
      expect(value).toBeUndefined();
    });
  });

  describe('清理功能', () => {
    it('应该能够清理所有数据', () => {
      const dataSource = new MockDataSource('test-source');
      dataBindingSystem.setDataSource('test-source', dataSource);
      dataBindingSystem.setContext({ test: 'value' });

      const binding: DataBinding = {
        elementId: 'element-1',
        property: 'text',
        dataPath: 'test-source.user.name',
      };
      dataBindingSystem.bindElement('element-1', binding);

      dataBindingSystem.clear();

      expect(dataBindingSystem.getAllDataSources().size).toBe(0);
      expect(dataBindingSystem.getContext()).toEqual({});
      expect(dataBindingSystem.getElementBindings('element-1')).toHaveLength(0);
    });

    it('应该能够销毁数据绑定系统', () => {
      const dataSource = new MockDataSource('test-source');
      dataBindingSystem.setDataSource('test-source', dataSource);

      dataBindingSystem.destroy();

      expect(dataBindingSystem.getAllDataSources().size).toBe(0);
    });
  });
});
