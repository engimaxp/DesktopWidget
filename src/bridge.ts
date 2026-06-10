/**
 * Tauri IPC 桥接层
 * 封装所有与 Rust 后端的通信
 */
import { invoke } from '@tauri-apps/api/core';
import type { AppConfig, Settings, WorkArea, SnapResult } from './types/index';

// ───────────────────────────── App CRUD ─────────────────────────────

/**
 * 获取应用配置
 */
export async function getApps(): Promise<AppConfig> {
  return invoke<AppConfig>('get_apps');
}

/**
 * 保存应用配置
 */
export async function saveApps(config: AppConfig): Promise<void> {
  return invoke('save_apps', { config });
}

/**
 * 启动外部应用
 */
export async function launchApp(path: string): Promise<void> {
  return invoke('launch_app', { path });
}

/**
 * 提取应用图标
 */
export async function getAppIcon(path: string): Promise<string | null> {
  return invoke<string | null>('get_app_icon', { path });
}

// ───────────────────────────── Window Management ─────────────────────────────

/**
 * 设置窗口模式（Ball/Panel）
 */
export async function setWindowMode(mode: string): Promise<void> {
  return invoke('set_window_mode', { mode });
}

/**
 * 获取当前窗口模式
 */
export async function getWindowMode(): Promise<string> {
  return invoke<string>('get_window_mode');
}

/**
 * 开始窗口拖拽
 */
export async function startDragging(): Promise<void> {
  return invoke('start_dragging');
}

/**
 * 切换面板显示/隐藏
 */
export async function togglePanel(): Promise<void> {
  return invoke('toggle_panel');
}

/**
 * 调整窗口大小
 */
export async function resizeWindow(width: number, height: number): Promise<void> {
  return invoke('resize_window', { width, height });
}

// ───────────────────────────── Edge Snapping ─────────────────────────────

/**
 * 获取屏幕工作区域
 */
export async function getScreenWorkArea(): Promise<WorkArea> {
  return invoke<WorkArea>('get_screen_work_area');
}

/**
 * 执行边缘吸附计算（自动获取窗口位置）
 */
export async function snapToEdge(): Promise<SnapResult> {
  return invoke<SnapResult>('snap_to_edge');
}

// ───────────────────────────── Settings ─────────────────────────────

/**
 * 获取设置
 */
export async function getSettings(): Promise<Settings> {
  return invoke<Settings>('get_settings');
}

/**
 * 保存设置
 */
export async function saveSettings(settings: Settings): Promise<Settings> {
  return invoke<Settings>('save_settings', { newSettings: settings });
}

/**
 * 获取自启动状态
 */
export async function getAutostartStatus(): Promise<boolean> {
  return invoke<boolean>('get_autostart_status');
}

/**
 * 切换自启动
 */
export async function toggleAutostart(enabled: boolean): Promise<void> {
  return invoke('toggle_autostart', { enabled });
}

// ───────────────────────────── Import/Export ─────────────────────────────

/**
 * 导出配置到指定路径
 */
export async function exportConfig(path: string): Promise<void> {
  return invoke('export_config', { path });
}

/**
 * 从指定路径导入配置
 */
export async function importConfig(path: string): Promise<AppConfig> {
  return invoke<AppConfig>('import_config', { path });
}

/**
 * 获取配置文件路径
 */
export async function getAppsFilePath(): Promise<string> {
  return invoke<string>('get_apps_file_path');
}

/**
 * 打开设置窗口（独立弹窗）
 */
export async function openSettingsWindow(): Promise<void> {
  return invoke('open_settings_window');
}
