/**
 * 插件管理器 - 处理插件的加载、卸载和生命周期管理
 */

import { EventSystem } from './EventSystem';
import {
  Plugin,
  PluginConfig,
  PluginInfo,
  PluginState,
  PluginHook,
  PluginContext,
} from '../types';
import { createError } from '../lib/utils';

/**
 * 插件管理器类
 * 负责管理插件的注册、加载、卸载和生命周期
 */
export class PluginManager {
  /** 事件系统引用 */
  private _eventSystem: EventSystem;

  /** 已注册的插件 */
  private _plugins = new Map<string, Plugin>();

  /** 插件状态 */
  private _pluginStates = new Map<string, PluginState>();

  /** 插件配置 */
  private _pluginConfigs = new Map<string, PluginConfig>();

  /** 插件钩子 */
  private _hooks = new Map<string, PluginHook[]>();

  /** 插件上下文 */
  private _context: PluginContext;

  /** 是否启用插件系统 */
  private _enabled = true;

  /**
   * 构造函数
   * @param eventSystem 事件系统实例
   * @param context 插件上下文
   */
  constructor(eventSystem: EventSystem, context: PluginContext) {
    this._eventSystem = eventSystem;
    this._context = context;
    this._bindEvents();
  }

  /**
   * 初始化插件管理器
   */
  async initialize(): Promise<void> {
    // 初始化逻辑（如果需要）
    this._eventSystem.emit('plugin:manager:initialized');
  }

  /**
   * 注册插件
   * @param plugin 插件实例
   * @param config 插件配置
   */
  async register(plugin: Plugin, config?: PluginConfig): Promise<boolean> {
    if (!this._enabled) {
      throw createError('PLUGIN_SYSTEM_DISABLED', '插件系统已禁用');
    }

    if (!plugin.info || !plugin.info.id) {
      throw createError('PLUGIN_VALIDATION_ERROR', '插件必须包含有效的信息');
    }

    const pluginId = plugin.info.id;

    // 检查插件是否已注册
    if (this._plugins.has(pluginId)) {
      throw new Error(`插件 ${pluginId} 已经注册`);
    }

    try {
      // 验证插件
      this._validatePlugin(plugin);

      // 检查依赖
      await this._checkDependencies(plugin.info);

      // 注册插件
      this._plugins.set(pluginId, plugin);
      this._pluginStates.set(pluginId, 'registered');

      if (config) {
        this._pluginConfigs.set(pluginId, config);
      }

      // 触发插件注册事件
      this._eventSystem.emit('plugin:registered', {
        plugin: plugin.info,
        config,
      });

      return true;
    } catch (error) {
      // 触发插件注册失败事件
      this._eventSystem.emit('plugin:register-failed', {
        plugin: plugin.info,
        error,
      });

      throw error;
    }
  }

  /**
   * 加载插件
   * @param pluginId 插件ID
   */
  async load(pluginId: string): Promise<boolean> {
    const plugin = this._plugins.get(pluginId);
    if (!plugin) {
      throw createError('PLUGIN_NOT_FOUND', `插件 ${pluginId} 未注册`);
    }

    const currentState = this._pluginStates.get(pluginId);
    if (currentState === 'loaded' || currentState === 'active') {
      return true; // 已加载
    }

    try {
      // 更新状态
      this._pluginStates.set(pluginId, 'loading');

      // 执行插件加载
      if (plugin.load) {
        await plugin.load(this._context, this._pluginConfigs.get(pluginId));
      }

      // 注册插件钩子
      if (plugin.hooks) {
        this._registerHooks(pluginId, plugin.hooks);
      }

      // 更新状态
      this._pluginStates.set(pluginId, 'loaded');

      // 触发插件加载事件
      this._eventSystem.emit('plugin:loaded', {
        plugin: plugin.info,
      });

      return true;
    } catch (error) {
      // 回滚状态
      this._pluginStates.set(pluginId, 'registered');

      // 触发插件加载失败事件
      this._eventSystem.emit('plugin:load-failed', {
        plugin: plugin.info,
        error,
      });

      throw error;
    }
  }

  /**
   * 激活插件
   * @param pluginId 插件ID
   */
  async activate(pluginId: string): Promise<boolean> {
    const plugin = this._plugins.get(pluginId);
    if (!plugin) {
      throw createError('PLUGIN_NOT_FOUND', `插件 ${pluginId} 未注册`);
    }

    const currentState = this._pluginStates.get(pluginId);
    if (currentState === 'active') {
      return true; // 已激活
    }

    if (currentState !== 'loaded') {
      // 先加载插件
      await this.load(pluginId);
    }

    try {
      // 更新状态
      this._pluginStates.set(pluginId, 'activating');

      // 执行插件激活
      if (plugin.activate) {
        await plugin.activate(this._context);
      }

      // 更新状态
      this._pluginStates.set(pluginId, 'active');

      // 触发插件激活事件
      this._eventSystem.emit('plugin:activated', {
        plugin: plugin.info,
      });

      return true;
    } catch (error) {
      // 回滚状态
      this._pluginStates.set(pluginId, 'loaded');

      // 触发插件激活失败事件
      this._eventSystem.emit('plugin:activate-failed', {
        plugin: plugin.info,
        error,
      });

      throw error;
    }
  }

  /**
   * 停用插件
   * @param pluginId 插件ID
   */
  async deactivate(pluginId: string): Promise<boolean> {
    const plugin = this._plugins.get(pluginId);
    if (!plugin) {
      throw createError('PLUGIN_NOT_FOUND', `插件 ${pluginId} 未注册`);
    }

    const currentState = this._pluginStates.get(pluginId);
    if (currentState !== 'active') {
      return true; // 未激活
    }

    try {
      // 更新状态
      this._pluginStates.set(pluginId, 'deactivating');

      // 执行插件停用
      if (plugin.deactivate) {
        await plugin.deactivate(this._context);
      }

      // 更新状态
      this._pluginStates.set(pluginId, 'loaded');

      // 触发插件停用事件
      this._eventSystem.emit('plugin:deactivated', {
        plugin: plugin.info,
      });

      return true;
    } catch (error) {
      // 回滚状态
      this._pluginStates.set(pluginId, 'active');

      // 触发插件停用失败事件
      this._eventSystem.emit('plugin:deactivate-failed', {
        plugin: plugin.info,
        error,
      });

      throw error;
    }
  }

  /**
   * 卸载插件
   * @param pluginId 插件ID
   */
  async unload(pluginId: string): Promise<boolean> {
    const plugin = this._plugins.get(pluginId);
    if (!plugin) {
      throw createError('PLUGIN_NOT_FOUND', `插件 ${pluginId} 未注册`);
    }

    const currentState = this._pluginStates.get(pluginId);

    try {
      // 如果插件已激活，先停用
      if (currentState === 'active') {
        await this.deactivate(pluginId);
      }

      // 更新状态
      this._pluginStates.set(pluginId, 'unloading');

      // 执行插件卸载
      if (plugin.unload) {
        await plugin.unload(this._context);
      }

      // 移除插件钩子
      this._unregisterHooks(pluginId);

      // 更新状态
      this._pluginStates.set(pluginId, 'registered');

      // 触发插件卸载事件
      this._eventSystem.emit('plugin:unloaded', {
        plugin: plugin.info,
      });

      return true;
    } catch (error) {
      // 回滚状态
      this._pluginStates.set(pluginId, currentState || 'registered');

      // 触发插件卸载失败事件
      this._eventSystem.emit('plugin:unload-failed', {
        plugin: plugin.info,
        error,
      });

      throw error;
    }
  }

  /**
   * 注销插件
   * @param pluginId 插件ID
   */
  async unregister(pluginId: string): Promise<boolean> {
    const plugin = this._plugins.get(pluginId);
    if (!plugin) {
      return true; // 未注册
    }

    try {
      // 先卸载插件
      await this.unload(pluginId);

      // 移除插件
      this._plugins.delete(pluginId);
      this._pluginStates.delete(pluginId);
      this._pluginConfigs.delete(pluginId);

      // 触发插件注销事件
      this._eventSystem.emit('plugin:unregistered', {
        plugin: plugin.info,
      });

      return true;
    } catch (error) {
      // 触发插件注销失败事件
      this._eventSystem.emit('plugin:unregister-failed', {
        plugin: plugin.info,
        error,
      });

      throw error;
    }
  }

  /**
   * 获取插件信息
   * @param pluginId 插件ID
   */
  getPlugin(pluginId: string): PluginInfo | null {
    const plugin = this._plugins.get(pluginId);
    return plugin ? plugin.info : null;
  }

  /**
   * 获取插件状态
   * @param pluginId 插件ID
   */
  getPluginState(pluginId: string): PluginState | null {
    return this._pluginStates.get(pluginId) || null;
  }

  /**
   * 获取所有插件
   */
  getAllPlugins(): PluginInfo[] {
    return Array.from(this._plugins.values()).map((plugin) => plugin.info);
  }

  /**
   * 获取已加载插件
   */
  getLoadedPlugins(): Plugin[] {
    const loadedPlugins: Plugin[] = [];

    for (const [pluginId, state] of this._pluginStates) {
      if (state === 'loaded' || state === 'active') {
        const plugin = this._plugins.get(pluginId);
        if (plugin) {
          loadedPlugins.push(plugin);
        }
      }
    }

    return loadedPlugins;
  }

  /**
   * 获取活跃插件
   */
  getActivePlugins(): PluginInfo[] {
    const activePlugins: PluginInfo[] = [];

    for (const [pluginId, state] of this._pluginStates) {
      if (state === 'active') {
        const plugin = this._plugins.get(pluginId);
        if (plugin) {
          activePlugins.push(plugin.info);
        }
      }
    }

    return activePlugins;
  }

  /**
   * 执行钩子
   * @param hookName 钩子名称
   * @param data 钩子数据
   */
  async executeHook(hookName: string, data?: any): Promise<any[]> {
    const hooks = this._hooks.get(hookName) || [];
    const results: any[] = [];

    for (const hook of hooks) {
      try {
        const result = await hook.handler(data, this._context);
        results.push(result);
      } catch (error) {
        // 触发钩子执行失败事件
        this._eventSystem.emit('plugin:hook-failed', {
          hookName,
          pluginId: hook.pluginId,
          error,
        });

        // 根据钩子配置决定是否继续执行
        if (!hook.continueOnError) {
          throw error;
        }
      }
    }

    return results;
  }

  /**
   * 设置插件系统启用状态
   * @param enabled 是否启用
   */
  setEnabled(enabled: boolean): void {
    this._enabled = enabled;

    // 触发启用状态变化事件
    this._eventSystem.emit('plugin:enabled-changed', { enabled });
  }

  /**
   * 验证插件
   * @param plugin 插件实例
   */
  private _validatePlugin(plugin: Plugin): void {
    if (!plugin.info) {
      throw createError('PLUGIN_VALIDATION_ERROR', '插件必须包含信息');
    }

    const { id, name, version } = plugin.info;

    if (!id || typeof id !== 'string') {
      throw createError('PLUGIN_VALIDATION_ERROR', '插件ID必须是非空字符串');
    }

    if (!name || typeof name !== 'string') {
      throw createError('PLUGIN_VALIDATION_ERROR', '插件名称必须是非空字符串');
    }

    if (!version || typeof version !== 'string') {
      throw createError('PLUGIN_VALIDATION_ERROR', '插件版本必须是非空字符串');
    }
  }

  /**
   * 检查插件依赖
   * @param info 插件信息
   */
  private async _checkDependencies(info: PluginInfo): Promise<void> {
    if (!info.dependencies || info.dependencies.length === 0) {
      return;
    }

    for (const dependency of info.dependencies) {
      const dependencyPlugin = this._plugins.get(dependency);

      if (!dependencyPlugin) {
        throw createError(
          'PLUGIN_DEPENDENCY_ERROR',
          `缺少依赖插件: ${dependency}`
        );
      }

      const dependencyState = this._pluginStates.get(dependency);
      if (dependencyState !== 'loaded' && dependencyState !== 'active') {
        throw createError(
          'PLUGIN_DEPENDENCY_ERROR',
          `依赖插件 ${dependency} 未加载`
        );
      }
    }
  }

  /**
   * 注册插件钩子
   * @param pluginId 插件ID
   * @param hooks 钩子列表
   */
  private _registerHooks(pluginId: string, hooks: PluginHook[]): void {
    for (const hook of hooks) {
      const hookName = hook.name;

      if (!this._hooks.has(hookName)) {
        this._hooks.set(hookName, []);
      }

      const hookList = this._hooks.get(hookName)!;
      hookList.push({
        ...hook,
        pluginId,
      });

      // 按优先级排序
      hookList.sort((a, b) => (b.priority || 0) - (a.priority || 0));
    }
  }

  /**
   * 注销插件钩子
   * @param pluginId 插件ID
   */
  private _unregisterHooks(pluginId: string): void {
    for (const [hookName, hooks] of this._hooks) {
      const filteredHooks = hooks.filter((hook) => hook.pluginId !== pluginId);

      if (filteredHooks.length === 0) {
        this._hooks.delete(hookName);
      } else {
        this._hooks.set(hookName, filteredHooks);
      }
    }
  }

  /**
   * 绑定事件监听器
   */
  private _bindEvents(): void {
    // 监听系统事件，传递给插件
    this._eventSystem.on('*', (eventName, data) => {
      // 执行相关钩子
      this.executeHook(`system:${eventName}`, data).catch((error) => {
        // 忽略钩子执行错误
      });
    });
  }

  /**
   * 销毁管理器
   */
  async destroy(): Promise<void> {
    // 停用所有插件
    const activePlugins = this.getActivePlugins();
    for (const plugin of activePlugins) {
      try {
        await this.deactivate(plugin.id);
      } catch (error) {
        // 忽略停用错误
      }
    }

    // 卸载所有插件
    const allPlugins = this.getAllPlugins();
    for (const plugin of allPlugins) {
      try {
        await this.unload(plugin.id);
      } catch (error) {
        // 忽略卸载错误
      }
    }

    // 清空数据
    this._plugins.clear();
    this._pluginStates.clear();
    this._pluginConfigs.clear();
    this._hooks.clear();

    this._enabled = false;
  }
}
