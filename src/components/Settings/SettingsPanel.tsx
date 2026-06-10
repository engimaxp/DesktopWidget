/**
 * SettingsPanel - 设置面板
 * 
 * 参考RangeTranslator风格的Glassmorphism设置界面
 */
import React, { useState, useEffect } from 'react';
import { useAutoLaunch } from '../../hooks/useAutoLaunch';
import { exportConfig, importConfig } from '../../bridge';
import type { Settings, AppConfig } from '../../types/index';
import './SettingsPanel.css';

interface SettingsPanelProps {
  /** 是否显示 */
  open: boolean;
  /** 关闭回调 */
  onClose: () => void;
  /** 设置数据 */
  settings: Settings | null;
  /** 更新设置回调 */
  onUpdateSettings: (settings: Partial<Settings>) => void;
  /** 导入配置回调 */
  onImportConfig: (config: AppConfig) => void;
  /** 添加分组回调 */
  onAddGroup: (title: string) => void;
}

/**
 * 设置面板组件
 */
export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  open,
  onClose,
  settings,
  onUpdateSettings,
  onImportConfig,
  onAddGroup
}) => {
  const { enabled: autostartEnabled, toggle: toggleAutostart } = useAutoLaunch();
  const [newGroupName, setNewGroupName] = useState('');

  // ESC关闭
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  /**
   * 处理导出配置
   */
  const handleExport = async () => {
    try {
      const { save } = await import('@tauri-apps/plugin-dialog');
      const path = await save({
        defaultPath: 'desktop-widget-config.json',
        filters: [{
          name: 'JSON',
          extensions: ['json']
        }]
      });
      if (path) {
        await exportConfig(path);
      }
    } catch (error) {
      console.error('Failed to export config:', error);
    }
  };

  /**
   * 处理导入配置
   */
  const handleImport = async () => {
    try {
      const { open: openFileDialog } = await import('@tauri-apps/plugin-dialog');
      const path = await openFileDialog({
        multiple: false,
        filters: [{
          name: 'JSON',
          extensions: ['json']
        }]
      });
      if (path) {
        const config = await importConfig(path);
        onImportConfig(config);
      }
    } catch (error) {
      console.error('Failed to import config:', error);
    }
  };

  /**
   * 处理添加分组
   */
  const handleAddGroup = () => {
    if (newGroupName.trim()) {
      onAddGroup(newGroupName.trim());
      setNewGroupName('');
    }
  };

  if (!open || !settings) return null;

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-panel" onClick={(e) => e.stopPropagation()}>
        {/* 头部 */}
        <div className="settings-header" data-tauri-drag-region>
          <h2 className="settings-title" data-tauri-drag-region>设置</h2>
          <button className="settings-close" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* 内容 */}
        <div className="settings-content">
          {/* 开机自启 */}
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                  <line x1="12" y1="2" x2="12" y2="12" />
                </svg>
              </div>
              <div className="setting-text">
                <span className="setting-label">开机自启动</span>
                <span className="setting-desc">系统启动时自动运行</span>
              </div>
            </div>
            <div
              className={`switch ${autostartEnabled ? 'switch--active' : ''}`}
              onClick={() => toggleAutostart(!autostartEnabled)}
            >
              <div className="switch-thumb" />
            </div>
          </div>

          {/* 隐藏任务栏 */}
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
              </div>
              <div className="setting-text">
                <span className="setting-label">隐藏任务栏图标</span>
                <span className="setting-desc">仅通过托盘图标显示</span>
              </div>
            </div>
            <div
              className={`switch ${settings.skipTaskbar ? 'switch--active' : ''}`}
              onClick={() => onUpdateSettings({ skipTaskbar: !settings.skipTaskbar })}
            >
              <div className="switch-thumb" />
            </div>
          </div>

          {/* 记住位置 */}
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </div>
              <div className="setting-text">
                <span className="setting-label">记住窗口位置</span>
                <span className="setting-desc">下次启动时恢复位置</span>
              </div>
            </div>
            <div
              className={`switch ${settings.rememberPosition ? 'switch--active' : ''}`}
              onClick={() => onUpdateSettings({ rememberPosition: !settings.rememberPosition })}
            >
              <div className="switch-thumb" />
            </div>
          </div>

          {/* 气泡透明度 */}
          <div className="setting-item setting-item--column">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 2a10 10 0 0 1 0 20" fill="currentColor" opacity="0.3" />
                </svg>
              </div>
              <div className="setting-text">
                <span className="setting-label">气泡透明度</span>
                <span className="setting-desc">{Math.round(settings.bubbleOpacity * 100)}%</span>
              </div>
            </div>
            <input
              type="range"
              className="slider"
              min="30"
              max="100"
              value={Math.round(settings.bubbleOpacity * 100)}
              onChange={(e) => onUpdateSettings({ bubbleOpacity: parseInt(e.target.value) / 100 })}
            />
          </div>

          {/* 气泡大小 */}
          <div className="setting-item setting-item--column">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M8 12h8" />
                  <path d="M12 8v8" />
                </svg>
              </div>
              <div className="setting-text">
                <span className="setting-label">气泡大小</span>
                <span className="setting-desc">{settings.bubbleSize}px</span>
              </div>
            </div>
            <input
              type="range"
              className="slider"
              min="48"
              max="96"
              value={settings.bubbleSize}
              onChange={(e) => onUpdateSettings({ bubbleSize: parseInt(e.target.value) })}
            />
          </div>

          {/* 吸附阈值 */}
          <div className="setting-item setting-item--column">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                </svg>
              </div>
              <div className="setting-text">
                <span className="setting-label">吸附阈值</span>
                <span className="setting-desc">{settings.snapThreshold}px</span>
              </div>
            </div>
            <input
              type="range"
              className="slider"
              min="10"
              max="50"
              value={settings.snapThreshold}
              onChange={(e) => onUpdateSettings({ snapThreshold: parseInt(e.target.value) })}
            />
          </div>

          {/* 分隔线 */}
          <div className="settings-divider" />

          {/* 添加分组 */}
          <div className="setting-item setting-item--column">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <div className="setting-text">
                <span className="setting-label">添加新分组</span>
              </div>
            </div>
            <div className="add-group-input">
              <input
                type="text"
                className="form-input"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="输入分组名称"
                onKeyDown={(e) => e.key === 'Enter' && handleAddGroup()}
              />
              <button
                className="btn btn-primary btn-small"
                onClick={handleAddGroup}
                disabled={!newGroupName.trim()}
              >
                添加
              </button>
            </div>
          </div>

          {/* 导入/导出 */}
          <div className="setting-actions">
            <button className="btn btn-secondary" onClick={handleImport}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              导入配置
            </button>
            <button className="btn btn-secondary" onClick={handleExport}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              导出配置
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;
