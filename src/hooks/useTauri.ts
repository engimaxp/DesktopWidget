/**
 * useTauri - 应用数据管理Hook
 * 
 * 封装所有与快捷方式相关的CRUD操作
 * 集成撤销/重做功能
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { getApps, launchApp as invokeLaunchApp, getAppIcon } from '../bridge';
import { useUndoRedo } from './useUndoRedo';
import type { AppGroup, AppItem, AppConfig } from '../types/index';

/**
 * 生成唯一ID
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * 应用数据管理Hook
 */
export function useTauri() {
  const [loading, setLoading] = useState(true);
  const initialLoadDone = useRef(false);

  // 使用带撤销的历史管理
  const {
    groups,
    pushState,
    undo,
    redo,
    clearHistory,
    setState,
    canUndo,
    canRedo,
    lastActionDescription,
    historyLength
  } = useUndoRedo([]);

  // 初始加载
  useEffect(() => {
    if (!initialLoadDone.current) {
      initialLoadDone.current = true;
      loadConfig();
    }
  }, []);

  /**
   * 加载配置
   */
  const loadConfig = useCallback(async () => {
    try {
      setLoading(true);
      const config = await getApps();
      setState(config.groups);
    } catch (error) {
      console.error('Failed to load config:', error);
    } finally {
      setLoading(false);
    }
  }, [setState]);

  /**
   * 添加分组
   */
  const addGroup = useCallback((title: string) => {
    const newGroup: AppGroup = {
      id: `group-${generateId()}`,
      title,
      apps: [],
      collapsed: false
    };
    pushState([...groups, newGroup], `添加分组 "${title}"`);
  }, [groups, pushState]);

  /**
   * 更新分组
   */
  const updateGroup = useCallback((updatedGroup: AppGroup) => {
    const newGroups = groups.map(g =>
      g.id === updatedGroup.id ? updatedGroup : g
    );
    pushState(newGroups, `更新分组 "${updatedGroup.title}"`);
  }, [groups, pushState]);

  /**
   * 删除分组
   */
  const deleteGroup = useCallback((groupId: string) => {
    const group = groups.find(g => g.id === groupId);
    const newGroups = groups.filter(g => g.id !== groupId);
    pushState(newGroups, `删除分组 "${group?.title || ''}"`);
  }, [groups, pushState]);

  /**
   * 添加快捷方式到分组
   */
  const addAppToGroup = useCallback(async (
    groupId: string,
    name: string,
    path: string,
    icon?: string
  ) => {
    const newApp: AppItem = {
      id: `app-${generateId()}`,
      name,
      path,
      icon
    };
    const newGroups = groups.map(g =>
      g.id === groupId ? { ...g, apps: [...g.apps, newApp] } : g
    );
    pushState(newGroups, `添加 "${name}"`);
    
    // 如果没有提供图标，尝试提取
    if (!icon) {
      try {
        const extractedIcon = await getAppIcon(path);
        if (extractedIcon) {
          // 更新刚添加的应用的图标
          const updatedGroups = newGroups.map(g => {
            if (g.id !== groupId) return g;
            return {
              ...g,
              apps: g.apps.map(a =>
                a.id === newApp.id ? { ...a, icon: extractedIcon } : a
              )
            };
          });
          pushState(updatedGroups, `更新 "${name}" 图标`);
        }
      } catch (error) {
        console.error('Failed to extract icon:', error);
      }
    }
  }, [groups, pushState]);

  /**
   * 删除快捷方式
   */
  const deleteAppFromGroup = useCallback((groupId: string, appId: string) => {
    const group = groups.find(g => g.id === groupId);
    const app = group?.apps.find(a => a.id === appId);
    const newGroups = groups.map(g =>
      g.id === groupId
        ? { ...g, apps: g.apps.filter(a => a.id !== appId) }
        : g
    );
    pushState(newGroups, `删除 "${app?.name || '快捷方式'}"`);
  }, [groups, pushState]);

  /**
   * 重排序快捷方式
   */
  const reorderApps = useCallback((groupId: string, oldIndex: number, newIndex: number) => {
    const newGroups = groups.map(g => {
      if (g.id !== groupId) return g;
      const newApps = [...g.apps];
      const [moved] = newApps.splice(oldIndex, 1);
      newApps.splice(newIndex, 0, moved);
      return { ...g, apps: newApps };
    });
    pushState(newGroups, '重新排序快捷方式');
  }, [groups, pushState]);

  /**
   * 重排序分组
   */
  const reorderGroups = useCallback((oldIndex: number, newIndex: number) => {
    const newGroups = [...groups];
    const [moved] = newGroups.splice(oldIndex, 1);
    newGroups.splice(newIndex, 0, moved);
    pushState(newGroups, '重新排序分组');
  }, [groups, pushState]);

  /**
   * 启动应用
   */
  const launch = useCallback(async (path: string) => {
    try {
      await invokeLaunchApp(path);
    } catch (error) {
      console.error('Failed to launch app:', error);
    }
  }, []);

  /**
   * 导入配置
   */
  const importConfig = useCallback((config: AppConfig) => {
    pushState(config.groups, '导入配置');
  }, [pushState]);

  /**
   * 导出配置
   */
  const exportConfig = useCallback((): AppConfig => {
    return { groups };
  }, [groups]);

  return {
    groups,
    loading,
    addGroup,
    updateGroup,
    deleteGroup,
    addAppToGroup,
    deleteAppFromGroup,
    reorderApps,
    reorderGroups,
    launch,
    importConfig,
    exportConfig,
    loadConfig,
    undo,
    redo,
    clearHistory,
    canUndo,
    canRedo,
    lastActionDescription,
    historyLength
  };
}
