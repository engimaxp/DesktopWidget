/**
 * windowUtils - 窗口工具函数
 */

/**
 * 获取Tauri窗口标签
 */
export async function getCurrentWindowLabel(): Promise<string> {
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    return getCurrentWindow().label;
  } catch {
    return 'main';
  }
}

/**
 * 检查是否在Tauri环境中
 */
export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI__' in window;
}
