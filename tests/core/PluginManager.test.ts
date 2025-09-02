import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { PluginManager } from '../../src/core/PluginManager';
import { EventSystem } from '../../src/core/EventSystem';
import {
  Plugin,
  PluginConfig,
  PluginInfo,
  PluginCapability,
  PluginContext,
} from '../../src/types';

// Mock插件示例
class MockPlugin implements Plugin {
  name: string;
  version: string;
  dependencies?: string[];
  info: PluginInfo;
  hooks?: any[];
  private _initialized = false;
  private _destroyed = false;

  constructor(config: Partial<PluginInfo> = {}) {
    this.name = config.name || 'Mock Plugin';
    this.version = config.version || '1.0.0';
    this.dependencies = config.dependencies || [];
    this.info = {
      id: config.id || 'mock-plugin',
      name: this.name,
      version: this.version,
      description: config.description || 'A mock plugin for testing',
      author: config.author || 'Test Author',
      dependencies: this.dependencies,
    };
  }

  async initialize(context: PluginContext): Promise<void> {
    if (this._initialized) {
      throw new Error('插件已经初始化');
    }
    this._initialized = true;
  }

  async destroy(): Promise<void> {
    this._destroyed = true;
    this._initialized = false;
  }

  configure(config: PluginConfig): void {
    // 配置逻辑
  }

  getCapabilities(): PluginCapability[] {
    return [];
  }

  async load?(context: PluginContext, config?: PluginConfig): Promise<void> {
    await this.initialize(context);
  }

  async activate?(context: PluginContext): Promise<void> {
    // 激活逻辑
  }

  async deactivate?(context: PluginContext): Promise<void> {
    // 停用逻辑
  }

  async unload?(context: PluginContext): Promise<void> {
    await this.destroy();
  }

  isInitialized(): boolean {
    return this._initialized;
  }

  isDestroyed(): boolean {
    return this._destroyed;
  }
}

// 依赖插件示例
class DependentPlugin extends MockPlugin {
  constructor() {
    super({
      id: 'dependent-plugin',
      name: 'Dependent Plugin',
      dependencies: ['mock-plugin'],
    });
  }
}

// 会抛出错误的插件
class ErrorPlugin extends MockPlugin {
  constructor() {
    super({
      id: 'error-plugin',
      name: 'Error Plugin',
    });
  }

  async initialize(context: PluginContext): Promise<void> {
    throw new Error('初始化失败');
  }
}

describe('PluginManager', () => {
  let pluginManager: PluginManager;
  let eventSystem: EventSystem;
  let mockEventEmit: any;

  beforeEach(() => {
    eventSystem = new EventSystem();
    mockEventEmit = jest
      .spyOn(eventSystem, 'emit')
      .mockImplementation(() => Promise.resolve(true));

    const mockContext: PluginContext = {
      engine: {} as any,
      eventSystem,
      utils: {
        createId: () => 'test-id',
        deepClone: <T>(obj: T): T => JSON.parse(JSON.stringify(obj)),
        merge: <T>(...objects: Partial<T>[]): T =>
          Object.assign({}, ...objects) as T,
      },
    };

    pluginManager = new PluginManager(eventSystem, mockContext);
  });

  describe('初始化', () => {
    it('应该正确初始化插件管理器', () => {
      expect(pluginManager.getLoadedPlugins()).toHaveLength(0);
      expect(pluginManager.getAllPlugins()).toHaveLength(0);
    });
  });

  describe('插件注册', () => {
    it('应该能够注册插件', async () => {
      const plugin = new MockPlugin();

      const result = await pluginManager.register(plugin);
      expect(result).toBe(true);

      expect(pluginManager.getAllPlugins()).toHaveLength(1);
      expect(pluginManager.getPlugin('mock-plugin')).not.toBeNull();
      expect(pluginManager.getPluginState('mock-plugin')).toBe('registered');
    });

    it('应该能够注册多个插件', async () => {
      const plugin1 = new MockPlugin({ id: 'plugin-1', name: 'Plugin 1' });
      const plugin2 = new MockPlugin({ id: 'plugin-2', name: 'Plugin 2' });

      await pluginManager.register(plugin1);
      await pluginManager.register(plugin2);

      expect(pluginManager.getAllPlugins()).toHaveLength(2);
      expect(pluginManager.getLoadedPlugins()).toHaveLength(0); // 只注册未加载
    });

    it('重复注册相同ID的插件应该抛出错误', async () => {
      const plugin1 = new MockPlugin();
      const plugin2 = new MockPlugin(); // 相同ID

      await pluginManager.register(plugin1);

      await expect(pluginManager.register(plugin2)).rejects.toThrow(
        '插件 mock-plugin 已经注册'
      );
    });
  });

  describe('插件卸载', () => {
    beforeEach(async () => {
      const plugin = new MockPlugin();
      await pluginManager.register(plugin);
    });

    it('应该能够卸载插件', async () => {
      const result = await pluginManager.unregister('mock-plugin');
      expect(result).toBe(true);

      expect(pluginManager.getLoadedPlugins()).toHaveLength(0);
      expect(pluginManager.getPlugin('mock-plugin')).toBeNull();
    });

    it('卸载不存在的插件应该返回true', async () => {
      const result = await pluginManager.unregister('non-existent');
      expect(result).toBe(true);
    });
  });

  describe('插件查询', () => {
    beforeEach(async () => {
      const plugin1 = new MockPlugin({ id: 'plugin-1', name: 'Plugin 1' });
      const plugin2 = new MockPlugin({ id: 'plugin-2', name: 'Plugin 2' });

      await pluginManager.register(plugin1);
      await pluginManager.register(plugin2);
      await pluginManager.load('plugin-1');
      await pluginManager.load('plugin-2');
    });

    it('应该能够获取所有插件', () => {
      const plugins = pluginManager.getAllPlugins();
      expect(plugins).toHaveLength(2);
      expect(plugins.map((p) => p.id)).toContain('plugin-1');
      expect(plugins.map((p) => p.id)).toContain('plugin-2');
    });

    it('应该能够获取已加载的插件', () => {
      const loadedPlugins = pluginManager.getLoadedPlugins();
      expect(loadedPlugins).toHaveLength(2);
    });

    it('应该能够获取插件信息', () => {
      const info = pluginManager.getPlugin('plugin-1');
      expect(info).not.toBeNull();
      expect(info?.id).toBe('plugin-1');
    });

    it('获取不存在的插件应该返回null', () => {
      const info = pluginManager.getPlugin('non-existent');
      expect(info).toBeNull();
    });
  });

  describe('销毁功能', () => {
    it('应该能够销毁插件管理器', async () => {
      const plugin1 = new MockPlugin({ id: 'plugin-1' });
      const plugin2 = new MockPlugin({ id: 'plugin-2' });

      await pluginManager.register(plugin1);
      await pluginManager.register(plugin2);
      await pluginManager.load('plugin-1');
      await pluginManager.load('plugin-2');

      await pluginManager.destroy();

      expect(pluginManager.getAllPlugins()).toHaveLength(0);
      expect(pluginManager.getLoadedPlugins()).toHaveLength(0);
    });
  });
});
