/**
 * useUndoRedo Hook 单元测试
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useUndoRedo } from '../hooks/useUndoRedo';
import type { AppGroup } from '../types';

// Mock bridge module
vi.mock('../bridge', () => ({
  saveApps: vi.fn().mockResolvedValue(undefined),
}));

const createTestGroups = (count: number): AppGroup[] => {
  return Array.from({ length: count }, (_, i) => ({
    id: `group-${i}`,
    title: `Group ${i}`,
    apps: [],
    collapsed: false
  }));
};

describe('useUndoRedo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should initialize with empty history', () => {
    const initialGroups = createTestGroups(2);
    const { result } = renderHook(() => useUndoRedo(initialGroups));
    
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);
    expect(result.current.groups).toEqual(initialGroups);
    expect(result.current.historyLength).toBe(0);
  });

  it('should push state and enable undo', () => {
    const initialGroups = createTestGroups(2);
    const { result } = renderHook(() => useUndoRedo(initialGroups));
    
    const newGroups = createTestGroups(3);
    act(() => {
      result.current.pushState(newGroups, 'Add group');
    });
    
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(false);
    expect(result.current.groups).toEqual(newGroups);
    expect(result.current.historyLength).toBe(1);
  });

  it('should undo to previous state', () => {
    const initialGroups = createTestGroups(2);
    const { result } = renderHook(() => useUndoRedo(initialGroups));
    
    const newGroups = createTestGroups(3);
    act(() => {
      result.current.pushState(newGroups, 'Add group');
    });
    
    act(() => {
      result.current.undo();
    });
    
    expect(result.current.groups).toEqual(initialGroups);
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(true);
  });

  it('should redo after undo', () => {
    const initialGroups = createTestGroups(2);
    const { result } = renderHook(() => useUndoRedo(initialGroups));
    
    const newGroups = createTestGroups(3);
    act(() => {
      result.current.pushState(newGroups, 'Add group');
    });
    
    act(() => {
      result.current.undo();
    });
    
    act(() => {
      result.current.redo();
    });
    
    expect(result.current.groups).toEqual(newGroups);
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(false);
  });

  it('should clear future on new push after undo', () => {
    const initialGroups = createTestGroups(2);
    const { result } = renderHook(() => useUndoRedo(initialGroups));
    
    const newGroups1 = createTestGroups(3);
    const newGroups2 = createTestGroups(4);
    
    act(() => {
      result.current.pushState(newGroups1, 'Add group 1');
    });
    
    act(() => {
      result.current.undo();
    });
    
    act(() => {
      result.current.pushState(newGroups2, 'Add group 2');
    });
    
    expect(result.current.canRedo).toBe(false);
    expect(result.current.groups).toEqual(newGroups2);
  });

  it('should clear history', () => {
    const initialGroups = createTestGroups(2);
    const { result } = renderHook(() => useUndoRedo(initialGroups));
    
    act(() => {
      result.current.pushState(createTestGroups(3), 'Add group');
    });
    
    act(() => {
      result.current.clearHistory();
    });
    
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);
  });

  it('should set state without history', () => {
    const initialGroups = createTestGroups(2);
    const { result } = renderHook(() => useUndoRedo(initialGroups));
    
    const newGroups = createTestGroups(5);
    act(() => {
      result.current.setState(newGroups);
    });
    
    expect(result.current.groups).toEqual(newGroups);
    expect(result.current.canUndo).toBe(false);
  });

  it('should respect MAX_HISTORY_SIZE', () => {
    const initialGroups = createTestGroups(1);
    const { result } = renderHook(() => useUndoRedo(initialGroups));
    
    // Push 35 times (exceeding MAX_HISTORY_SIZE = 30)
    for (let i = 0; i < 35; i++) {
      act(() => {
        result.current.pushState(createTestGroups(i + 2), `Operation ${i}`);
      });
    }
    
    expect(result.current.historyLength).toBe(30);
  });

  it('should handle multiple undo/redo operations', () => {
    const initialGroups = createTestGroups(1);
    const { result } = renderHook(() => useUndoRedo(initialGroups));
    
    const groups1 = createTestGroups(2);
    const groups2 = createTestGroups(3);
    const groups3 = createTestGroups(4);
    
    act(() => { result.current.pushState(groups1, 'Op 1'); });
    act(() => { result.current.pushState(groups2, 'Op 2'); });
    act(() => { result.current.pushState(groups3, 'Op 3'); });
    
    act(() => { result.current.undo(); });
    expect(result.current.groups).toEqual(groups2);
    
    act(() => { result.current.undo(); });
    expect(result.current.groups).toEqual(groups1);
    
    act(() => { result.current.redo(); });
    expect(result.current.groups).toEqual(groups2);
    
    act(() => { result.current.redo(); });
    expect(result.current.groups).toEqual(groups3);
  });
});
