/**
 * Jest测试环境设置
 */

import { jest } from '@jest/globals';

// 设置测试环境标志
(global as any).__TEST_ENV__ = true;

// 模拟DOM环境
global.window = {
  __TEST_ENV__: true,
  location: { href: 'http://localhost:3000' },
  document: {
    createElement: jest.fn((tagName: string) => {
      if (tagName === 'canvas') {
        return {
          getContext: jest.fn(() => ({
            fillRect: jest.fn(),
            clearRect: jest.fn(),
            getImageData: jest.fn(() => ({ data: new Array(4) })),
            putImageData: jest.fn(),
            createImageData: jest.fn(() => ({ data: new Array(4) })),
            setTransform: jest.fn(),
            drawImage: jest.fn(),
            save: jest.fn(),
            fillText: jest.fn(),
            restore: jest.fn(),
            beginPath: jest.fn(),
            moveTo: jest.fn(),
            lineTo: jest.fn(),
            closePath: jest.fn(),
            stroke: jest.fn(),
            translate: jest.fn(),
            scale: jest.fn(),
            rotate: jest.fn(),
            arc: jest.fn(),
            fill: jest.fn(),
            measureText: jest.fn(() => ({ width: 0 })),
            transform: jest.fn(),
            rect: jest.fn(),
            clip: jest.fn(),
          })),
          width: 800,
          height: 600,
          style: {},
          setAttribute: jest.fn(),
          getAttribute: jest.fn(),
          addEventListener: jest.fn(),
          removeEventListener: jest.fn(),
          toDataURL: jest.fn(
            () =>
              'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
          ),
          toBlob: jest.fn((callback: BlobCallback) => {
            callback(new Blob(['fake-image-data'], { type: 'image/png' }));
          }),
        };
      }
      return {
        setAttribute: jest.fn(),
        getAttribute: jest.fn(),
        style: {},
        appendChild: jest.fn(),
        removeChild: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
      };
    }),
    createElementNS: jest.fn(() => ({
      setAttribute: jest.fn(),
      getAttribute: jest.fn(),
      style: {},
      appendChild: jest.fn(),
      removeChild: jest.fn(),
    })),
    body: {
      appendChild: jest.fn(),
      removeChild: jest.fn(),
    },
  },
} as any;

global.document = global.window.document as any;

// Polyfill for TextEncoder/TextDecoder
if (typeof global.TextEncoder === 'undefined') {
  const { TextEncoder, TextDecoder } = require('util');
  global.TextEncoder = TextEncoder;
  global.TextDecoder = TextDecoder;
}

// 模拟Canvas API
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  value: jest.fn(() => ({
    fillRect: jest.fn(),
    clearRect: jest.fn(),
    getImageData: jest.fn(() => ({ data: new Array(4) })),
    putImageData: jest.fn(),
    createImageData: jest.fn(() => ({ data: new Array(4) })),
    setTransform: jest.fn(),
    drawImage: jest.fn(),
    save: jest.fn(),
    fillText: jest.fn(),
    restore: jest.fn(),
    beginPath: jest.fn(),
    moveTo: jest.fn(),
    lineTo: jest.fn(),
    closePath: jest.fn(),
    stroke: jest.fn(),
    translate: jest.fn(),
    scale: jest.fn(),
    rotate: jest.fn(),
    arc: jest.fn(),
    fill: jest.fn(),
    measureText: jest.fn(() => ({ width: 0 })),
    transform: jest.fn(),
    rect: jest.fn(),
    clip: jest.fn(),
  })),
});

// Mock HTMLCanvasElement methods
Object.defineProperty(HTMLCanvasElement.prototype, 'toDataURL', {
  value: jest.fn(() => 'data:image/png;base64,'),
});

Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
  value: jest.fn((callback: BlobCallback) => {
    callback(new Blob([''], { type: 'image/png' }));
  }),
});

// Mock window.devicePixelRatio
Object.defineProperty(window, 'devicePixelRatio', {
  value: 1,
});

// 模拟requestAnimationFrame
global.requestAnimationFrame = (callback: FrameRequestCallback) => {
  return setTimeout(callback, 16);
};

global.cancelAnimationFrame = (id: number) => {
  clearTimeout(id);
};

// Global test timeout
// 模拟Fabric.js Canvas的toDataURL方法
jest.mock('fabric', () => ({
  Canvas: jest.fn().mockImplementation(() => ({
    getWidth: jest.fn(() => 800),
    getHeight: jest.fn(() => 600),
    getZoom: jest.fn(() => 1),
    setZoom: jest.fn(),
    toDataURL: jest.fn(
      () =>
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
    ),
    add: jest.fn(),
    remove: jest.fn(),
    clear: jest.fn(),
    renderAll: jest.fn(),
    setDimensions: jest.fn(),
    setBackgroundColor: jest.fn(),
    getObjects: jest.fn(() => []),
    getActiveObjects: jest.fn(() => []),
    discardActiveObject: jest.fn(),
    requestRenderAll: jest.fn(),
    on: jest.fn(),
    off: jest.fn(),
    fire: jest.fn(),
    dispose: jest.fn(),
    getCenter: jest.fn(() => ({ left: 400, top: 300 })),
    setViewportTransform: jest.fn(),
    getViewportTransform: jest.fn(() => [1, 0, 0, 1, 0, 0]),
  })),
  Rect: jest.fn(),
  Text: jest.fn(),
  Circle: jest.fn(),
  Image: jest.fn(),
  Group: jest.fn(),
  Object: jest.fn(),
}));

jest.setTimeout(10000);
