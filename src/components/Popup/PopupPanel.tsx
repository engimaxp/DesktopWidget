/**
 * PopupPanel - 弹出面板容器
 * 
 * 包含头部（拖拽区域+操作按钮）和内容区域
 * 支持根据吸附方向动态设置展开动画原点
 */
import React from 'react';
import type { SnapEdge } from '../../types/index';
import './PopupPanel.css';

interface PopupPanelProps {
  /** 是否显示 */
  visible: boolean;
  /** 关闭回调 */
  onClose: () => void;
  /** 撤销回调 */
  onUndo: () => void;
  /** 重做回调 */
  onRedo: () => void;
  /** 是否可以撤销 */
  canUndo: boolean;
  /** 是否可以重做 */
  canRedo: boolean;
  /** 吸附边缘方向 */
  snappedEdge: SnapEdge;
  /** 子组件 */
  children: React.ReactNode;
}

/**
 * 根据吸附方向获取CSS类名
 */
function getSnapClassName(edge: SnapEdge): string {
  switch (edge) {
    case 'Right':
      return 'popup-panel--snap-right';
    case 'Left':
      return 'popup-panel--snap-left';
    case 'Bottom':
      return 'popup-panel--snap-bottom';
    case 'Top':
      return 'popup-panel--snap-top';
    default:
      return 'popup-panel--snap-right';
  }
}

/**
 * 弹出面板组件
 */
export const PopupPanel: React.FC<PopupPanelProps> = ({
  visible,
  onClose,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  snappedEdge,
  children
}) => {
  const snapClass = getSnapClassName(snappedEdge);
  
  return (
    <div
      className={`popup-panel ${visible ? 'popup-panel--visible' : ''} ${snapClass}`}
    >
      {/* 头部：拖拽区域 + 操作按钮 */}
      <div className="popup-header" data-tauri-drag-region>
        <h2 className="popup-title" data-tauri-drag-region>应用快捷方式</h2>
        <div className="header-actions">
          <button
            className={`icon-btn ${!canUndo ? 'icon-btn--disabled' : ''}`}
            onClick={onUndo}
            disabled={!canUndo}
            title="撤销 (Ctrl+Z)"
            data-no-drag="true"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 7v6h6" />
              <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
            </svg>
          </button>
          <button
            className={`icon-btn ${!canRedo ? 'icon-btn--disabled' : ''}`}
            onClick={onRedo}
            disabled={!canRedo}
            title="重做 (Ctrl+Shift+Z)"
            data-no-drag="true"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 7v6h-6" />
              <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
            </svg>
          </button>
          <button
            className="icon-btn"
            onClick={onClose}
            title="关闭"
            data-no-drag="true"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>
      
      {/* 内容区域 - 不设置拖拽区域，允许正常鼠标操作 */}
      <div className="popup-content" data-no-drag="true">
        {children}
      </div>
    </div>
  );
};

export default PopupPanel;
