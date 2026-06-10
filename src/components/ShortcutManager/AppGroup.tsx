/**
 * AppGroup - 应用分组组件
 * 
 * 可折叠的分组卡片，包含标题和应用列表
 * 支持拖拽重排序
 */
import React, { useState } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import type { AppGroup as AppGroupType } from '../../types/index';
import { AppCard } from './AppCard';
import './AppGroup.css';

interface AppGroupProps {
  /** 分组数据 */
  group: AppGroupType;
  /** 更新分组回调 */
  onUpdateGroup: (group: AppGroupType) => void;
  /** 删除分组回调 */
  onDeleteGroup: (groupId: string) => void;
  /** 启动应用回调 */
  onLaunchApp: (path: string) => void;
  /** 删除应用回调 */
  onDeleteApp: (appId: string) => void;
  /** 添加应用回调 */
  onAddApp: (groupId: string) => void;
}

/**
 * 应用分组组件
 */
export const AppGroupComponent: React.FC<AppGroupProps> = ({
  group,
  onUpdateGroup,
  onDeleteGroup,
  onLaunchApp,
  onDeleteApp,
  onAddApp
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(group.title);

  // 拖拽功能（可拖动）
  const { attributes, listeners, setNodeRef: setDragRef, transform } = useDraggable({
    id: `group-${group.id}`
  });

  // 放置区域（可放置）
  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `group-${group.id}`
  });

  // 合并refs
  const setRef = (node: HTMLDivElement | null) => {
    setDragRef(node);
    setDropRef(node);
  };

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    zIndex: 1000
  } : undefined;

  /**
   * 处理标题编辑完成
   */
  const handleTitleBlur = () => {
    const trimmed = editTitle.trim();
    if (trimmed && trimmed !== group.title) {
      onUpdateGroup({ ...group, title: trimmed });
    } else {
      setEditTitle(group.title);
    }
    setIsEditing(false);
  };

  /**
   * 处理标题回车确认
   */
  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleTitleBlur();
    } else if (e.key === 'Escape') {
      setEditTitle(group.title);
      setIsEditing(false);
    }
  };

  /**
   * 切换折叠状态
   */
  const toggleCollapse = () => {
    onUpdateGroup({ ...group, collapsed: !group.collapsed });
  };

  return (
    <div
      ref={setRef}
      className={`app-group ${isOver ? 'app-group--over' : ''}`}
      style={style}
    >
      {/* 分组头部 */}
      <div className="app-group-header">
        {/* 拖拽手柄 */}
        <div className="drag-handle" {...attributes} {...listeners}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="8" cy="4" r="2" />
            <circle cx="16" cy="4" r="2" />
            <circle cx="8" cy="12" r="2" />
            <circle cx="16" cy="12" r="2" />
            <circle cx="8" cy="20" r="2" />
            <circle cx="16" cy="20" r="2" />
          </svg>
        </div>

        {/* 折叠按钮 */}
        <button className="collapse-btn" onClick={toggleCollapse}>
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              transform: group.collapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
              transition: 'transform 200ms ease'
            }}
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        {/* 标题 */}
        {isEditing ? (
          <input
            className="title-input"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={handleTitleBlur}
            onKeyDown={handleTitleKeyDown}
            autoFocus
          />
        ) : (
          <span
            className="group-title"
            onClick={() => setIsEditing(true)}
          >
            {group.title}
          </span>
        )}

        {/* 应用数量 */}
        <span className="app-count">{group.apps.length}</span>

        {/* 删除分组按钮 */}
        <button
          className="delete-group-btn"
          onClick={() => onDeleteGroup(group.id)}
          title="删除分组"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* 应用列表 */}
      {!group.collapsed && (
        <div className="app-list">
          {group.apps.length === 0 ? (
            <div className="empty-state">
              暂无快捷方式
            </div>
          ) : (
            group.apps.map((app) => (
              <AppCard
                key={app.id}
                app={app}
                onLaunch={onLaunchApp}
                onDelete={() => onDeleteApp(app.id)}
              />
            ))
          )}
        </div>
      )}

      {/* 添加应用按钮 */}
      {!group.collapsed && (
        <button className="add-app-btn" onClick={() => onAddApp(group.id)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          添加快捷方式
        </button>
      )}
    </div>
  );
};

export default AppGroupComponent;
