/**
 * useAutoLaunch - 自启动管理Hook
 */
import { useState, useEffect, useCallback } from 'react';
import { getAutostartStatus, toggleAutostart } from '../bridge';

/**
 * 自启动管理Hook
 */
export function useAutoLaunch() {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  // 获取初始状态
  useEffect(() => {
    getAutostartStatus()
      .then(setEnabled)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  /**
   * 切换自启动状态
   */
  const toggle = useCallback(async (newEnabled: boolean) => {
    try {
      await toggleAutostart(newEnabled);
      setEnabled(newEnabled);
    } catch (error) {
      console.error('Failed to toggle autostart:', error);
    }
  }, []);

  return {
    enabled,
    loading,
    toggle
  };
}
