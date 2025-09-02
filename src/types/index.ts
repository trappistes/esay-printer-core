/**
 * 可视化打印模板设计器工具 - 核心类型定义
 * 基于无头设计模式，提供纯逻辑引擎的类型定义
 */

// ============================================================================
// 基础类型定义
// ============================================================================

/**
 * 尺寸接口
 */
export interface Size {
  /** 宽度 */
  width: number;
  /** 高度 */
  height: number;
}

/**
 * 点坐标接口
 */
export interface Point {
  /** X坐标 */
  x: number;
  /** Y坐标 */
  y: number;
}

/**
 * 背景配置接口
 */
export interface BackgroundConfig {
  /** 背景颜色 */
  color?: string;
  /** 背景图片URL */
  image?: string;
  /** 水平缩放 */
  scaleX?: number;
  /** 垂直缩放 */
  scaleY?: number;
  /** 水平原点 */
  originX?: 'left' | 'center' | 'right';
  /** 垂直原点 */
  originY?: 'top' | 'center' | 'bottom';
}

/**
 * 引擎配置接口
 */
export interface EngineConfig {
  /** 画布容器元素（可选，无头模式下可为空） */
  container?: HTMLElement;
  /** 画布宽度 */
  width: number;
  /** 画布高度 */
  height: number;
  /** DPI设置，默认72 */
  dpi?: number;
  /** 背景颜色，默认白色 */
  backgroundColor?: string;
  /** 画布配置 */
  canvas?: CanvasConfig;
  /** 插件配置 */
  plugins?: PluginConfig[];
  /** 事件回调配置 */
  callbacks?: EventCallbacks;
  /** 是否启用调试模式 */
  debug?: boolean;
}

/**
 * 引擎实例接口
 */
export interface EngineInstance {
  /** 引擎唯一标识 */
  id: string;
  /** 引擎配置 */
  config: EngineConfig;
  /** 引擎状态 */
  state: EngineState;
  /** 销毁引擎 */
  destroy(): Promise<void>;
}

/**
 * 引擎状态枚举
 */
export enum EngineState {
  /** 未初始化 */
  UNINITIALIZED = 'uninitialized',
  /** 初始化中 */
  INITIALIZING = 'initializing',
  /** 已就绪 */
  READY = 'ready',
  /** 运行中 */
  RUNNING = 'running',
  /** 错误状态 */
  ERROR = 'error',
  /** 已销毁 */
  DESTROYED = 'destroyed',
}

// ============================================================================
// 元素相关类型
// ============================================================================

/**
 * 元素类型枚举
 */
export enum ElementType {
  /** 文本元素 */
  TEXT = 'text',
  /** 图片元素 */
  IMAGE = 'image',
  /** 矩形元素 */
  RECT = 'rect',
  /** 圆形元素 */
  CIRCLE = 'circle',
  /** 线条元素 */
  LINE = 'line',
  /** 表格元素 */
  TABLE = 'table',
  /** 条形码元素 */
  BARCODE = 'barcode',
  /** 二维码元素 */
  QRCODE = 'qrcode',
  /** 自定义元素 */
  CUSTOM = 'custom',
}

/**
 * 元素接口
 */
export interface Element {
  /** 元素唯一标识 */
  id: string;
  /** 元素类型 */
  type: ElementType;
  /** 元素属性 */
  properties: ElementProperties;
  /** 层级索引 */
  zIndex: number;
  /** 是否可见 */
  visible: boolean;
  /** 是否锁定 */
  locked: boolean;
  /** 创建时间 */
  createdAt: number;
  /** 更新时间 */
  updatedAt: number;
}

/**
 * 元素属性接口
 */
export interface ElementProperties {
  /** X坐标 */
  x: number;
  /** Y坐标 */
  y: number;
  /** 宽度 */
  width: number;
  /** 高度 */
  height: number;
  /** 旋转角度（度） */
  rotation?: number;
  /** 透明度 (0-1) */
  opacity?: number;
  /** 样式配置 */
  style?: ElementStyle;
  /** 自定义数据 */
  data?: any;
  /** 数据绑定路径 */
  dataBinding?: string;
}

/**
 * 元素样式接口
 */
export interface ElementStyle {
  /** 填充颜色 */
  fill?: string;
  /** 边框颜色 */
  stroke?: string;
  /** 边框宽度 */
  strokeWidth?: number;
  /** 边框样式 */
  strokeDashArray?: number[];
  /** 字体配置（文本元素） */
  font?: FontStyle;
  /** 阴影配置 */
  shadow?: ShadowStyle;
  /** 边框圆角 */
  borderRadius?: number;
}

/**
 * 字体样式接口
 */
export interface FontStyle {
  /** 字体族 */
  fontFamily?: string;
  /** 字体大小 */
  fontSize?: number;
  /** 字体粗细 */
  fontWeight?: string | number;
  /** 字体样式 */
  fontStyle?: 'normal' | 'italic' | 'oblique';
  /** 文本装饰 */
  textDecoration?: 'none' | 'underline' | 'line-through';
  /** 文本对齐 */
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  /** 行高 */
  lineHeight?: number;
  /** 字符间距 */
  letterSpacing?: number;
}

/**
 * 阴影样式接口
 */
export interface ShadowStyle {
  /** 阴影颜色 */
  color: string;
  /** 水平偏移 */
  offsetX: number;
  /** 垂直偏移 */
  offsetY: number;
  /** 模糊半径 */
  blur: number;
}

/**
 * 元素更新数据接口
 */
export interface ElementUpdateData {
  /** 属性更新 */
  properties?: Partial<ElementProperties>;
  /** 可见性 */
  visible?: boolean;
  /** 锁定状态 */
  locked?: boolean;
  /** 层级索引 */
  zIndex?: number;
}

/**
 * 元素过滤器接口
 */
export interface ElementFilter {
  /** 元素类型 */
  type?: ElementType;
  /** 可见性 */
  visible?: boolean;
  /** 锁定状态 */
  locked?: boolean;
}

/**
 * 边界框接口
 */
export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

// ============================================================================
// 画布相关类型
// ============================================================================

/**
 * 画布状态接口
 */
export interface CanvasState {
  /** 画布宽度 */
  width: number;
  /** 画布高度 */
  height: number;
  /** 背景颜色 */
  backgroundColor: string;
  /** 缩放比例 */
  zoom: number;
  /** 视口变换矩阵 */
  viewportTransform: number[];
  /** 是否启用选择 */
  selection: boolean;
  /** 对象数量 */
  objectCount: number;
}

// ============================================================================
// 事件相关类型
// ============================================================================

/**
 * 事件回调接口
 */
export interface EventCallbacks {
  /** 元素创建事件 */
  onElementCreated?: (...args: any[]) => void;
  /** 元素更新事件 */
  onElementUpdated?: (...args: any[]) => void;
  /** 元素删除事件 */
  onElementDeleted?: (...args: any[]) => void;
  /** 元素选择事件 */
  onElementSelected?: (...args: any[]) => void;
  /** 画布状态变更事件 */
  onCanvasChanged?: (...args: any[]) => void;
  /** 数据绑定事件 */
  onDataBound?: (...args: any[]) => void;
  /** 错误事件 */
  onError?: (...args: any[]) => void;
  /** 状态变更事件 */
  onStateChanged?: (...args: any[]) => void;
}

/**
 * 事件类型枚举
 */
export enum EventType {
  ELEMENT_CREATED = 'element:created',
  ELEMENT_UPDATED = 'element:updated',
  ELEMENT_DELETED = 'element:deleted',
  ELEMENT_SELECTED = 'element:selected',
  CANVAS_CHANGED = 'canvas:changed',
  DATA_BOUND = 'data:bound',
  ERROR = 'error',
  STATE_CHANGED = 'state:changed',
}

/**
 * 事件数据接口
 */
export interface EventData {
  type: EventType;
  timestamp: number;
  payload: any;
}

// ============================================================================
// 数据相关类型
// ============================================================================

/**
 * 数据源接口
 */
export interface DataSource {
  /** 数据源标识 */
  id: string;
  /** 数据源名称 */
  name: string;
  /** 数据内容 */
  data: Record<string, any>;
  /** 数据模式定义 */
  schema?: DataSchema;
}

/**
 * 数据模式接口
 */
export interface DataSchema {
  [key: string]: {
    type: 'string' | 'number' | 'boolean' | 'object' | 'array';
    description?: string;
    required?: boolean;
  };
}

/**
 * 数据绑定接口
 */
export interface DataBinding {
  /** 元素ID */
  elementId: string;
  /** 元素属性名 */
  property: string;
  /** 数据路径 */
  dataPath: string;
  /** 绑定类型 */
  bindingType?: 'text' | 'image' | 'style' | 'visibility';
  /** 转换函数 */
  transform?: (value: any) => any;
}

/**
 * 数据绑定规则接口
 */
export interface DataBindingRule {
  /** 规则ID */
  id: string;
  /** 规则名称 */
  name: string;
  /** 条件表达式 */
  condition: string;
  /** 绑定配置 */
  binding: DataBinding;
}

/**
 * 数据上下文接口
 */
export interface DataContext {
  /** 上下文数据 */
  [key: string]: any;
}

// ============================================================================
// 导出相关类型
// ============================================================================

/**
 * 导出格式类型
 */
export type ExportFormat = 'pdf' | 'png' | 'jpg' | 'svg' | 'json';

/**
 * 导出选项接口
 */
export interface ExportOptions {
  /** 导出格式 */
  format?: ExportFormat;
  /** 图片质量 (0-1) */
  quality?: number;
  /** DPI设置 */
  dpi?: number;
  /** 缩放比例 */
  scale?: number;
  /** 是否包含背景 */
  includeBackground?: boolean;
  /** 导出区域 */
  region?: BoundingBox;
  /** 左边距 */
  left?: number;
  /** 上边距 */
  top?: number;
  /** 宽度 */
  width?: number;
  /** 高度 */
  height?: number;
  /** SVG选项 */
  suppressPreamble?: boolean;
  /** 视图框 */
  viewBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  /** PDF标题 */
  title?: string;
  /** 自定义选项 */
  customOptions?: Record<string, any>;
}

// ============================================================================
// 插件相关类型
// ============================================================================

/**
 * 插件配置接口
 */
export interface PluginConfig {
  /** 插件名称 */
  name: string;
  /** 插件版本 */
  version?: string;
  /** 插件选项 */
  options?: Record<string, any>;
}

/**
 * 插件接口
 */
export interface Plugin {
  /** 插件名称 */
  name: string;
  /** 插件版本 */
  version: string;
  /** 插件依赖 */
  dependencies?: string[];
  /** 插件初始化 */
  initialize(context: PluginContext): Promise<void>;
  /** 插件销毁 */
  destroy(): Promise<void>;
  /** 插件配置 */
  configure(config: PluginConfig): void;
  /** 插件能力声明 */
  getCapabilities(): PluginCapability[];
}

/**
 * 插件上下文接口
 */
export interface PluginContext {
  /** 引擎实例 */
  engine: EngineInstance;
  /** 事件系统 */
  eventSystem: EventSystem;
  /** 工具函数 */
  utils: PluginUtils;
}

/**
 * 插件能力枚举
 */
export enum PluginCapability {
  CUSTOM_ELEMENT = 'custom_element',
  DATA_SOURCE = 'data_source',
  EXPORT_FORMAT = 'export_format',
  THEME_STYLE = 'theme_style',
}

/**
 * 插件工具接口
 */
export interface PluginUtils {
  /** 创建唯一ID */
  createId(): string;
  /** 深度克隆对象 */
  deepClone<T>(obj: T): T;
  /** 合并对象 */
  merge<T>(...objects: Partial<T>[]): T;
}

// ============================================================================
// 错误相关类型
// ============================================================================

/**
 * 引擎错误接口
 */
export interface EngineError {
  /** 错误代码 */
  code: string;
  /** 错误消息 */
  message: string;
  /** 错误详情 */
  details?: any;
  /** 错误时间戳 */
  timestamp: string;
  /** 错误堆栈 */
  stack?: string;
}

/**
 * 错误代码枚举
 */
export enum ErrorCodes {
  INITIALIZATION_FAILED = 'E001',
  INVALID_ELEMENT_TYPE = 'E002',
  ELEMENT_NOT_FOUND = 'E003',
  INVALID_PROPERTIES = 'E004',
  EXPORT_FAILED = 'E005',
  DATA_BINDING_FAILED = 'E006',
  PLUGIN_LOAD_FAILED = 'E007',
  CANVAS_OPERATION_FAILED = 'E008',
}

// ============================================================================
// 序列化相关类型
// ============================================================================

/**
 * 模板数据接口
 */
export interface TemplateData {
  /** 模板版本 */
  version: string;
  /** 模板元数据 */
  metadata: TemplateMetadata;
  /** 画布配置 */
  canvas: CanvasConfig;
  /** 元素数据列表 */
  elements: ElementData[];
  /** 数据绑定列表 */
  dataBindings: DataBinding[];
  /** 样式定义 */
  styles: StyleDefinition[];
}

/**
 * 模板元数据接口
 */
export interface TemplateMetadata {
  /** 模板名称 */
  name: string;
  /** 模板描述 */
  description?: string;
  /** 模板作者 */
  author?: string;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
  /** 模板标签 */
  tags?: string[];
}

/**
 * 画布配置接口
 */
export interface CanvasConfig {
  /** 画布宽度 */
  width: number;
  /** 画布高度 */
  height: number;
  /** 背景颜色 */
  backgroundColor: string;
  /** DPI设置 */
  dpi: number;
  /** 是否启用选择功能 */
  selection?: boolean;
  /** Fabric.js原生配置选项 */
  fabricOptions?: Record<string, any>;
}

/**
 * 元素数据接口
 */
export interface ElementData {
  /** 元素ID */
  id: string;
  /** 元素类型 */
  type: string;
  /** 元素属性 */
  properties: Record<string, any>;
  /** 元素样式 */
  style: Record<string, any>;
  /** 子元素（如果有） */
  children?: ElementData[];
}

/**
 * 样式定义接口
 */
export interface StyleDefinition {
  /** 样式ID */
  id: string;
  /** 样式名称 */
  name: string;
  /** 样式属性 */
  properties: Record<string, any>;
}

// ============================================================================
// 历史管理相关类型
// ============================================================================

/**
 * 历史操作类型
 */
export type HistoryAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'move'
  | 'resize'
  | 'rotate'
  | 'group'
  | 'ungroup'
  | 'copy'
  | 'paste';

/**
 * 历史记录条目接口
 */
export interface HistoryEntry {
  /** 记录ID */
  id: string;
  /** 操作类型 */
  action: HistoryAction;
  /** 操作数据 */
  data: any;
  /** 操作描述 */
  description: string;
  /** 时间戳 */
  timestamp: number;
}

/**
 * 历史状态接口
 */
export interface HistoryState {
  /** 是否可以撤销 */
  canUndo: boolean;
  /** 是否可以重做 */
  canRedo: boolean;
  /** 当前历史索引 */
  currentIndex: number;
  /** 总历史记录数 */
  totalEntries: number;
  /** 是否启用历史记录 */
  enabled: boolean;
}

// ============================================================================
// 插件系统相关类型
// ============================================================================

/**
 * 插件信息接口
 */
export interface PluginInfo {
  /** 插件ID */
  id: string;
  /** 插件名称 */
  name: string;
  /** 插件版本 */
  version: string;
  /** 插件描述 */
  description?: string;
  /** 插件作者 */
  author?: string;
  /** 插件依赖 */
  dependencies?: string[];
  /** 插件主页 */
  homepage?: string;
}

/**
 * 插件状态类型
 */
export type PluginState =
  | 'registered'
  | 'loading'
  | 'loaded'
  | 'activating'
  | 'active'
  | 'deactivating'
  | 'unloading'
  | 'error';

/**
 * 插件钩子接口
 */
export interface PluginHook {
  /** 钩子名称 */
  name: string;
  /** 钩子处理函数 */
  handler: (data: any, context: PluginContext) => Promise<any> | any;
  /** 钩子优先级 */
  priority?: number;
  /** 出错时是否继续执行 */
  continueOnError?: boolean;
  /** 插件ID */
  pluginId?: string;
}

/**
 * 完整插件接口
 */
export interface Plugin {
  /** 插件信息 */
  info: PluginInfo;
  /** 插件钩子 */
  hooks?: PluginHook[];
  /** 插件加载 */
  load?(context: PluginContext, config?: PluginConfig): Promise<void>;
  /** 插件激活 */
  activate?(context: PluginContext): Promise<void>;
  /** 插件停用 */
  deactivate?(context: PluginContext): Promise<void>;
  /** 插件卸载 */
  unload?(context: PluginContext): Promise<void>;
}

// ============================================================================
// 事件系统相关类型
// ============================================================================

/**
 * 事件监听器类型
 */
export type EventListener = (...args: any[]) => void | Promise<void>;

/**
 * 事件拦截器接口
 */
export interface EventInterceptor {
  /** 拦截器ID */
  id: string;
  /** 事件类型模式 */
  eventPattern: string | RegExp;
  /** 拦截器处理函数 */
  handler: (eventType: string, data: any) => boolean | Promise<boolean>;
  /** 优先级 */
  priority?: number;
}

/**
 * 事件记录接口
 */
export interface EventRecord {
  /** 事件类型 */
  eventType: string;
  /** 事件数据 */
  data: any;
  /** 时间戳 */
  timestamp: number;
  /** 事件ID */
  id: string;
}

/**
 * 事件系统配置接口
 */
export interface EventSystemConfig {
  /** 是否启用事件历史记录 */
  enableHistory?: boolean;
  /** 最大历史记录数 */
  maxHistorySize?: number;
  /** 是否启用事件拦截 */
  enableInterception?: boolean;
}

// ============================================================================
// API相关类型
// ============================================================================

/**
 * 事件系统接口
 */
export interface EventSystem {
  /** 注册事件监听器 */
  on(event: EventType | string, callback: (data: any) => void): void;
  /** 移除事件监听器 */
  off(event: EventType | string, callback?: (data: any) => void): void;
  /** 触发事件 */
  emit(event: EventType | string, data: any): void;
  /** 一次性事件监听器 */
  once(event: EventType | string, callback: (data: any) => void): void;
}

/**
 * 核心API接口
 */
export interface PrinterEngineAPI {
  // 初始化接口
  initialize(config: EngineConfig): Promise<EngineInstance>;

  // 元素操作接口
  createElement(
    type: ElementType,
    properties: ElementProperties
  ): Promise<Element>;
  updateElement(
    id: string,
    properties: Partial<ElementProperties>
  ): Promise<Element>;
  deleteElement(id: string): Promise<boolean>;
  getElementById(id: string): Promise<Element | null>;
  getAllElements(): Promise<Element[]>;

  // 画布操作接口
  setCanvasSize(width: number, height: number): Promise<void>;
  getCanvasState(): Promise<CanvasState>;
  setCanvasBackground(color: string): Promise<void>;

  // 选择操作接口
  selectElements(elementIds: string[]): Promise<void>;
  getSelectedElements(): Promise<string[]>;
  clearSelection(): Promise<void>;

  // 数据绑定接口
  bindData(elementId: string, dataPath: string): Promise<void>;
  setDataSource(dataSource: DataSource): Promise<void>;
  getDataSource(): Promise<DataSource | null>;

  // 导出接口
  exportToPDF(options?: ExportOptions): Promise<Blob>;
  exportToPNG(options?: ExportOptions): Promise<Blob>;
  exportToSVG(options?: ExportOptions): Promise<string>;
  exportToJSON(): Promise<TemplateData>;

  // 导入接口
  importFromJSON(data: TemplateData): Promise<void>;

  // 历史操作接口
  undo(): Promise<boolean>;
  redo(): Promise<boolean>;
  canUndo(): Promise<boolean>;
  canRedo(): Promise<boolean>;

  // 插件接口
  loadPlugin(plugin: Plugin): Promise<void>;
  unloadPlugin(name: string): Promise<void>;
  getLoadedPlugins(): Promise<Plugin[]>;
}
// 性能监控相关类型定义
export interface PerformanceMetrics {
  // 初始化性能
  initializationTime: number;

  // 操作响应性能
  operationResponseTime: number;
  lastOperationTime: number;

  // 渲染性能
  renderTime: number;
  frameRate: number;

  // 内存性能
  memoryUsage: number;
  memoryPeak: number;

  // CPU性能
  cpuUsage: number;

  // 扩展性能
  elementCount: number;
  batchOperationTime: number;
  exportTime: number;
  memoryRecoveryEfficiency: number;
}

export interface PerformanceThresholds {
  initializationTime: number; // 500ms
  operationResponseTime: number; // 50ms
  renderTime: number; // 16ms (60fps)
  frameRate: number; // 60fps
  memoryUsage: number; // 50MB
  cpuUsage: number; // 30%
  batchOperationTime: number; // 200ms
  exportTime: number; // 2000ms
  memoryRecoveryEfficiency: number; // 95%
}

export interface PerformanceAlert {
  id: string;
  type: 'warning' | 'critical';
  metric: keyof PerformanceMetrics;
  value: number;
  threshold: number;
  timestamp: number;
  message: string;
}

export interface PerformanceReport {
  timestamp: number;
  duration: number;
  metrics: PerformanceMetrics;
  alerts: PerformanceAlert[];
  recommendations: string[];
}

export interface PerformanceMonitorConfig {
  enabled: boolean;
  sampleInterval: number; // 监控采样间隔(ms)
  alertThresholds: PerformanceThresholds;
  enableRealTimeMonitoring: boolean;
  enableMemoryProfiling: boolean;
  enableCPUProfiling: boolean;
  maxReportHistory: number;
}

export interface PerformanceMonitor {
  // 监控控制
  start(): void;
  stop(): void;
  reset(): void;

  // 性能记录
  recordInitialization(startTime: number, endTime: number): void;
  recordOperation(operationType: string, duration: number): void;
  recordRender(duration: number): void;
  recordMemoryUsage(usage: number): void;
  recordCPUUsage(usage: number): void;
  recordBatchOperation(elementCount: number, duration: number): void;
  recordExport(format: ExportFormat, duration: number): void;

  // 性能获取
  getCurrentMetrics(): PerformanceMetrics;
  getPerformanceReport(): PerformanceReport;
  getAlerts(): PerformanceAlert[];

  // 配置管理
  updateConfig(config: Partial<PerformanceMonitorConfig>): void;
  getConfig(): PerformanceMonitorConfig;

  // 事件回调
  onAlert(callback: (alert: PerformanceAlert) => void): void;
  onReport(callback: (report: PerformanceReport) => void): void;
}
