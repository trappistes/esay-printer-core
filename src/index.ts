/**
 * Easy Printer Core - 无头可视化打印模板设计工具
 * 主入口文件，导出核心API
 */

// 导出核心引擎
export { PrinterEngine } from './core/PrinterEngine';

// 导出API接口层
export * as api from './api';

// 导出类型定义
export * from './types';

// 导出版本信息
export const VERSION = '1.0.0';

// 导出默认配置
export const DEFAULT_CONFIG = {
  debug: false,
  canvas: {
    width: 800,
    height: 600,
    backgroundColor: '#ffffff',
  },
  plugins: [],
  callbacks: {},
};

// 导入PrinterEngine用于工厂函数
import { PrinterEngine } from './core/PrinterEngine';

// 便捷创建引擎实例的工厂函数
export const createEngine = (config?: any) => {
  return new PrinterEngine(config);
};

// 异步创建引擎实例的工厂函数
export const createEngineAsync = async (config?: any) => {
  const { PrinterEngine } = await import('./core/PrinterEngine');
  return new PrinterEngine(config);
};
