/**
 * useSettings - 设置管理Hook
 */
import { useState, useEffect, useCallback } from 'react';
import { getSettings, saveSettings } from '../bridge';
import type { Settings } from '../types/index';

/**
 * 设置管理Hook
 */
export function useSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);

  // 加载设置
  useEffect(() => {
    getSettings()
      .then(setSettings)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  /**
   * 更新设置
   */
  const updateSettings = useCallback(async (newSettings: Partial<Settings>) => {
    if (!settings) return;
    
    const updated = { ...settings, ...newSettings };
    try {
      await saveSettings(updated);
      setSettings(updated);
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  }, [settings]);

  return {
    settings,
    loading,
    updateSettings
  };
}
