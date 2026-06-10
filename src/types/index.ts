/// 应用快捷方式项
export interface AppItem {
  id: string;
  name: string;
  path: string;
  icon?: string;
}

/// 应用分组
export interface AppGroup {
  id: string;
  title: string;
  apps: AppItem[];
  collapsed?: boolean;
}

/// 应用配置
export interface AppConfig {
  groups: AppGroup[];
}

/// 窗口模式
export type WindowMode = 'ball' | 'panel';

/// 吸附边缘方向
export type SnapEdge = 'Left' | 'Right' | 'Top' | 'Bottom' | 'None';

/// 气泡状态
export interface BubbleState {
  x: number;
  y: number;
  snappedEdge: SnapEdge;
}

/// 屏幕工作区域
export interface WorkArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

/// 吸附计算结果
export interface SnapResult {
  x: number;
  y: number;
  edge: SnapEdge;
}

/// 应用设置
export interface Settings {
  autostart: boolean;
  skipTaskbar: boolean;
  bubbleOpacity: number;
  bubbleSize: number;
  snapThreshold: number;
  rememberPosition: boolean;
  lastBallX?: number;
  lastBallY?: number;
  lastSnapEdge: SnapEdge;
}

/// 历史记录条目（用于撤销/重做）
export interface HistoryEntry {
  groups: AppGroup[];
  timestamp: number;
  description: string;
}
