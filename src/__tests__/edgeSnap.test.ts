/**
 * edgeSnap 边缘吸附算法单元测试
 */
import { describe, it, expect } from 'vitest';
import { calculateSnapPosition, calculatePanelExpandDirection } from '../utils/edgeSnap';
import type { WorkArea } from '../types';

describe('calculateSnapPosition', () => {
  const defaultWorkArea: WorkArea = {
    x: 0,
    y: 0,
    width: 1920,
    height: 1040
  };

  it('should snap to right edge when within threshold', () => {
    const result = calculateSnapPosition(1850, 500, 64, 64, defaultWorkArea, 30);
    expect(result.edge).toBe('Right');
    expect(result.x).toBe(1856); // 1920 - 64
    expect(result.y).toBe(500);
  });

  it('should snap to left edge when within threshold', () => {
    const result = calculateSnapPosition(5, 500, 64, 64, defaultWorkArea, 30);
    expect(result.edge).toBe('Left');
    expect(result.x).toBe(0);
    expect(result.y).toBe(500);
  });

  it('should snap to bottom edge when within threshold', () => {
    const result = calculateSnapPosition(900, 1000, 64, 64, defaultWorkArea, 30);
    expect(result.edge).toBe('Bottom');
    expect(result.x).toBe(900);
    expect(result.y).toBe(976); // 1040 - 64
  });

  it('should snap to top edge when within threshold', () => {
    const result = calculateSnapPosition(900, 5, 64, 64, defaultWorkArea, 30);
    expect(result.edge).toBe('Top');
    expect(result.x).toBe(900);
    expect(result.y).toBe(0);
  });

  it('should not snap when far from edges', () => {
    const result = calculateSnapPosition(900, 500, 64, 64, defaultWorkArea, 30);
    expect(result.edge).toBe('None');
    expect(result.x).toBe(900);
    expect(result.y).toBe(500);
  });

  it('should handle work area with offset', () => {
    const offsetWorkArea: WorkArea = {
      x: 100,
      y: 50,
      width: 1820,
      height: 990
    };
    // 右边缘：100 + 1820 = 1920
    const result = calculateSnapPosition(1860, 500, 64, 64, offsetWorkArea, 30);
    expect(result.edge).toBe('Right');
    expect(result.x).toBe(1856); // 1920 - 64
  });

  it('should clamp position to work area', () => {
    const result = calculateSnapPosition(-10, 500, 64, 64, defaultWorkArea, 30);
    expect(result.x).toBeGreaterThanOrEqual(0);
  });
});

describe('calculatePanelExpandDirection', () => {
  it('should return right origin for Right edge', () => {
    const result = calculatePanelExpandDirection('Right');
    expect(result.originX).toBe('right');
    expect(result.originY).toBe('top');
  });

  it('should return left origin for Left edge', () => {
    const result = calculatePanelExpandDirection('Left');
    expect(result.originX).toBe('left');
    expect(result.originY).toBe('top');
  });

  it('should return bottom origin for Bottom edge', () => {
    const result = calculatePanelExpandDirection('Bottom');
    expect(result.originX).toBe('left');
    expect(result.originY).toBe('bottom');
  });

  it('should return default for None edge', () => {
    const result = calculatePanelExpandDirection('None');
    expect(result.originX).toBe('right');
    expect(result.originY).toBe('top');
  });
});
