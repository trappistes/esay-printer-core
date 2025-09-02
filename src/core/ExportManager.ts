/**
 * 导出管理器 - 处理模板的导出和导入功能
 */

import * as fabric from 'fabric';
import { jsPDF } from 'jspdf';
import {
  ExportOptions,
  ExportFormat,
  TemplateData,
  Element,
  CanvasState,
} from '../types';

/**
 * 导出管理器类
 * 负责处理各种格式的导出和模板数据的序列化
 */
export class ExportManager {
  private _eventSystem: any;
  private _canvasEngine: any;

  /**
   * 构造函数
   * @param eventSystem 事件系统实例
   * @param canvasEngine 画布引擎实例
   */
  constructor(eventSystem: any, canvasEngine: any) {
    this._eventSystem = eventSystem;
    this._canvasEngine = canvasEngine;
  }

  /**
   * 初始化导出管理器
   */
  async initialize(): Promise<void> {
    // 初始化逻辑（如果需要）
    this._eventSystem.emit('export:manager:initialized');
  }
  /**
   * 导出为PDF
   * @param canvasState 画布状态
   * @param options 导出选项
   */
  async exportToPDF(
    canvasState: CanvasState,
    options: ExportOptions = {}
  ): Promise<Blob> {
    const canvas = this._canvasEngine.getCanvas();
    if (!canvas) {
      throw new Error('画布未初始化');
    }

    try {
      // 获取画布尺寸
      const canvasWidth = canvas.getWidth();
      const canvasHeight = canvas.getHeight();

      // 创建PDF文档，根据画布尺寸设置页面大小
      const orientation = canvasWidth > canvasHeight ? 'landscape' : 'portrait';
      const pdf = new jsPDF({
        orientation,
        unit: 'px',
        format: [canvasWidth, canvasHeight],
      });

      // 获取画布的图像数据
      const dataURL = canvas.toDataURL({
        format: 'png',
        quality: options.quality || 1,
        multiplier: options.scale || 1,
        left: options.left,
        top: options.top,
        width: options.width,
        height: options.height,
      });

      // 将图像添加到PDF
      pdf.addImage(dataURL, 'PNG', 0, 0, canvasWidth, canvasHeight);

      // 如果有标题，添加到PDF
      if (options.title) {
        pdf.setFontSize(16);
        pdf.text(options.title, 20, 30);
      }

      // 转换为Blob
      const pdfBlob = pdf.output('blob');

      // 触发导出事件
      this._eventSystem.emit('export:pdf:completed', {
        format: 'pdf',
        size: pdfBlob.size,
        options,
      });

      return pdfBlob;
    } catch (error) {
      this._eventSystem.emit('export:pdf:error', { error });
      throw new Error(
        `PDF导出失败: ${error instanceof Error ? error.message : '未知错误'}`
      );
    }
  }

  /**
   * 导出为PNG图片
   * @param canvasState 画布状态
   * @param options 导出选项
   */
  async exportToPNG(
    canvasState: CanvasState,
    options: ExportOptions = {}
  ): Promise<Blob> {
    const canvas = this._canvasEngine.getCanvas();
    if (!canvas) {
      throw new Error('画布未初始化');
    }
    return new Promise((resolve, reject) => {
      try {
        const dataURL = canvas.toDataURL({
          format: 'png',
          quality: options.quality || 1,
          multiplier: options.scale || 1,
          left: options.left,
          top: options.top,
          width: options.width,
          height: options.height,
        });

        // 将DataURL转换为Blob
        this._dataURLToBlob(dataURL).then(resolve).catch(reject);
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * 导出为SVG
   * @param canvasState 画布状态
   * @param options 导出选项
   */
  async exportToSVG(
    canvasState: CanvasState,
    options: ExportOptions = {}
  ): Promise<string> {
    const canvas = this._canvasEngine.getCanvas();
    if (!canvas) {
      throw new Error('画布未初始化');
    }
    return new Promise((resolve, reject) => {
      try {
        const svgString = canvas.toSVG({
          suppressPreamble: options.suppressPreamble || false,
          width: options.width,
          height: options.height,
          viewBox: options.viewBox,
        });

        resolve(svgString);
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * 导出为JPEG图片
   * @param canvas Fabric画布实例
   * @param options 导出选项
   */
  async exportToJPEG(
    canvas: fabric.Canvas,
    options: ExportOptions = {}
  ): Promise<Blob> {
    return new Promise((resolve, reject) => {
      try {
        const dataURL = canvas.toDataURL({
          format: 'jpeg',
          quality: options.quality || 0.8,
          multiplier: options.scale || 1,
          left: options.left,
          top: options.top,
          width: options.width,
          height: options.height,
        });

        // 将DataURL转换为Blob
        this._dataURLToBlob(dataURL).then(resolve).catch(reject);
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * 导出模板数据为JSON
   * @param canvas Fabric画布实例
   * @param elements 元素数据
   * @param canvasState 画布状态
   * @param metadata 元数据
   */
  exportToJSON(
    canvas: fabric.Canvas,
    elements: Element[],
    canvasState: CanvasState,
    metadata?: Record<string, any>
  ): TemplateData {
    const templateData: TemplateData = {
      version: '1.0.0',
      metadata: {
        name: metadata?.name || 'Untitled Template',
        description: metadata?.description,
        author: metadata?.author,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        tags: metadata?.tags,
      },
      canvas: {
        width: canvasState.width,
        height: canvasState.height,
        backgroundColor: canvasState.backgroundColor,
        dpi: 300,
        selection: canvasState.selection,
        fabricOptions: canvas.toObject(),
      },
      elements: elements.map((element) => ({
        id: element.id,
        type: element.type,
        properties: element.properties,
        style: element.properties.style || {},
      })),
      dataBindings: [],
      styles: [],
    };

    return templateData;
  }

  /**
   * 从JSON导入模板数据
   * @param jsonData JSON字符串或对象
   */
  importFromJSON(jsonData: string | TemplateData): TemplateData {
    let templateData: TemplateData;

    if (typeof jsonData === 'string') {
      try {
        templateData = JSON.parse(jsonData);
      } catch (error) {
        throw new Error(`无效的JSON数据: ${error.message}`);
      }
    } else {
      templateData = jsonData;
    }

    // 验证模板数据结构
    this._validateTemplateData(templateData);

    return templateData;
  }

  /**
   * 应用模板数据到画布
   * @param canvas Fabric画布实例
   * @param templateData 模板数据
   */
  async applyTemplateToCanvas(
    canvas: fabric.Canvas,
    templateData: TemplateData
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // 清空当前画布
        canvas.clear();

        // 设置画布属性
        if (templateData.canvas.width && templateData.canvas.height) {
          canvas.setDimensions({
            width: templateData.canvas.width,
            height: templateData.canvas.height,
          });
        }

        if (templateData.canvas.backgroundColor) {
          canvas.backgroundColor = templateData.canvas.backgroundColor;
          canvas.renderAll();
        }

        // 加载画布对象
        if (templateData.canvas.fabricOptions) {
          canvas.loadFromJSON(templateData.canvas.fabricOptions, () => {
            canvas.renderAll();
            resolve();
          });
        } else {
          resolve();
        }
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * 获取支持的导出格式
   */
  getSupportedFormats(): ExportFormat[] {
    return ['png', 'jpg', 'svg', 'pdf', 'json'];
  }

  /**
   * 根据格式导出
   * @param format 导出格式
   * @param canvas Fabric画布实例
   * @param options 导出选项
   * @param elements 元素数据（JSON格式需要）
   * @param canvasState 画布状态（JSON格式需要）
   * @param metadata 元数据（JSON格式需要）
   */
  async exportByFormat(
    format: ExportFormat,
    canvas: fabric.Canvas,
    options: ExportOptions = {},
    elements?: Element[],
    canvasState?: CanvasState,
    metadata?: Record<string, any>
  ): Promise<Blob | TemplateData> {
    // 从fabric.Canvas构造CanvasState
    const state: CanvasState = canvasState || {
      width: canvas.getWidth(),
      height: canvas.getHeight(),
      backgroundColor: (canvas.backgroundColor as string) || '#ffffff',
      zoom: canvas.getZoom(),
      viewportTransform: canvas.viewportTransform || [1, 0, 0, 1, 0, 0],
      selection: canvas.selection,
      objectCount: canvas.getObjects().length,
    };

    switch (format) {
      case 'png':
        return this.exportToPNG(state, options);
      case 'jpg':
        return this.exportToJPEG(canvas, options);
      case 'svg': {
        const svgString = await this.exportToSVG(state, options);
        const blob = new Blob([svgString], { type: 'image/svg+xml' });
        return blob;
      }
      case 'pdf':
        return this.exportToPDF(state, options);
      case 'json':
        if (!elements) {
          throw new Error('导出JSON格式需要提供elements参数');
        }
        return this.exportToJSON(canvas, elements, state, metadata);
      default:
        throw new Error(`不支持的导出格式: ${format}`);
    }
  }

  /**
   * 将DataURL转换为Blob
   * @param dataURL DataURL字符串
   */
  private async _dataURLToBlob(dataURL: string): Promise<Blob> {
    return new Promise((resolve, reject) => {
      try {
        const arr = dataURL.split(',');
        const mime = arr[0].match(/:(.*?);/)?.[1];
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);

        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }

        resolve(new Blob([u8arr], { type: mime }));
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * 验证模板数据结构
   * @param templateData 模板数据
   */
  private _validateTemplateData(templateData: any): void {
    if (!templateData || typeof templateData !== 'object') {
      throw new Error('模板数据必须是一个对象');
    }

    if (!templateData.version) {
      throw new Error('模板数据缺少版本信息');
    }

    if (!templateData.canvas) {
      throw new Error('模板数据缺少画布信息');
    }

    if (!Array.isArray(templateData.elements)) {
      throw new Error('模板数据的elements字段必须是数组');
    }
  }

  /**
   * 创建下载链接
   * @param blob Blob对象
   * @param filename 文件名
   */
  createDownloadLink(blob: Blob, filename: string): string {
    return URL.createObjectURL(blob);
  }

  /**
   * 触发文件下载
   * @param blob Blob对象
   * @param filename 文件名
   */
  downloadFile(blob: Blob, filename: string): void {
    const url = this.createDownloadLink(blob, filename);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /**
   * 销毁导出管理器
   */
  async destroy(): Promise<void> {
    // 清理资源（如果需要）
    this._eventSystem.emit('export:manager:destroyed');
  }
}
