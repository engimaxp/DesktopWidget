/**
 * useUndoRedo - 撤销/重做状态管理Hook
 * 
 * 使用快照模式实现撤销/重做功能
 * 最大支持30步撤销
 */
import { useReducer, useCallback, useEffect, useMemo } from 'react';
import { debounce } from '../utils/debounce';
import { saveApps } from '../bridge';
import type { AppGroup, HistoryEntry } from '../types/index';

// 最大历史记录步数
const MAX_HISTORY_SIZE = 30;

// 历史状态
interface HistoryState {
  past: HistoryEntry[];
  present: AppGroup[];
  future: HistoryEntry[];
}

// 历史操作类型
type HistoryAction =
  | { type: 'PUSH'; payload: AppGroup[]; description: string }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'CLEAR' }
  | { type: 'SET'; payload: AppGroup[] };

/**
 * 历史状态Reducer
 */
function historyReducer(state: HistoryState, action: HistoryAction): HistoryState {
  switch (action.type) {
    case 'PUSH': {
      const newPast = [
        ...state.past,
        { groups: state.present, timestamp: Date.now(), description: action.description }
      ];
      // 超出最大步数时，移除最旧的记录
      if (newPast.length > MAX_HISTORY_SIZE) {
        newPast.shift();
      }
      return {
        past: newPast,
        present: action.payload,
        future: [] // 新操作清空redo栈
      };
    }
    case 'UNDO': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        past: state.past.slice(0, -1),
        present: previous.groups,
        future: [
          { groups: state.present, timestamp: Date.now(), description: 'current' },
          ...state.future
        ]
      };
    }
    case 'REDO': {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      return {
        past: [
          ...state.past,
          { groups: state.present, timestamp: Date.now(), description: 'current' }
        ],
        present: next.groups,
        future: state.future.slice(1)
      };
    }
    case 'CLEAR':
      return {
        past: [],
        present: state.present,
        future: []
      };
    case 'SET':
      return {
        past: [],
        present: action.payload,
        future: []
      };
    default:
      return state;
  }
}

/**
 * 撤销/重做Hook
 * 
 * @param initialGroups 初始分组数据
 * @returns 撤销/重做相关状态和方法
 */
export function useUndoRedo(initialGroups: AppGroup[]) {
  const [state, dispatch] = useReducer(historyReducer, {
    past: [],
    present: initialGroups,
    future: []
  });

  // 推送新状态（用户操作时调用）
  const pushState = useCallback((newGroups: AppGroup[], description: string) => {
    dispatch({ type: 'PUSH', payload: newGroups, description });
  }, []);

  // 撤销
  const undo = useCallback(() => {
    dispatch({ type: 'UNDO' });
  }, []);

  // 重做
  const redo = useCallback(() => {
    dispatch({ type: 'REDO' });
  }, []);

  // 清空历史
  const clearHistory = useCallback(() => {
    dispatch({ type: 'CLEAR' });
  }, []);

  // 设置状态（不记录历史，用于初始加载）
  const setState = useCallback((newGroups: AppGroup[]) => {
    dispatch({ type: 'SET', payload: newGroups });
  }, []);

  // 获取上一个操作描述（用于Toast显示）
  const lastActionDescription = state.past.length > 0
    ? state.past[state.past.length - 1].description
    : null;

  // Debounced auto-save（500ms）
  const autoSave = useMemo(
    () => debounce(async (groups: AppGroup[]) => {
      await saveApps({ groups });
    }, 500),
    []
  );

  // 自动保存（仅在用户操作后触发）
  useEffect(() => {
    if (state.present.length > 0 || state.past.length > 0) {
      autoSave(state.present);
    }
  }, [state.present, autoSave]);

  return {
    groups: state.present,
    pushState,
    undo,
    redo,
    clearHistory,
    setState,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    lastActionDescription,
    historyLength: state.past.length
  };
}
