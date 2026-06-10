/**
 * AppCard - 应用快捷方式卡片
 * 
 * 显示应用图标和名称，支持点击启动和删除
 */
import React from 'react';
import type { AppItem } from '../../types/index';
import './AppCard.css';

interface AppCardProps {
  /** 应用数据 */
  app: AppItem;
  /** 启动应用回调 */
  onLaunch: (path: string) => void;
  /** 删除应用回调 */
  onDelete: () => void;
}

/**
 * 应用快捷方式卡片
 */
export const AppCard: React.FC<AppCardProps> = ({
  app,
  onLaunch,
  onDelete
}) => {
  /**
   * 处理点击启动
   */
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onLaunch(app.path);
  };

  /**
   * 处理删除
   */
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete();
  };

  /**
   * 获取应用首字母（用于无图标时的占位符）
   */
  const getInitial = () => {
    return app.name.charAt(0).toUpperCase();
  };

  return (
    <div className="app-card" onClick={handleClick} title={app.path}>
      {/* 应用图标 */}
      <div className="app-icon">
        {app.icon ? (
          <img src={app.icon} alt={app.name} className="app-icon-img" />
        ) : (
          <span className="app-icon-placeholder">{getInitial()}</span>
        )}
      </div>
      
      {/* 应用名称 */}
      <span className="app-name" title={app.name}>
        {app.name}
      </span>
      
      {/* 删除按钮 */}
      <button className="delete-btn" onClick={handleDelete} title="删除">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
};

export default AppCard;
