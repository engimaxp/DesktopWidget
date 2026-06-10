/**
 * AddAppDialog - 添加应用对话框
 * 
 * 用于添加新的应用快捷方式
 */
import React, { useState } from 'react';
import './AddAppDialog.css';

interface AddAppDialogProps {
  /** 是否显示 */
  open: boolean;
  /** 关闭回调 */
  onClose: () => void;
  /** 提交回调 */
  onSubmit: (name: string, path: string, icon?: string) => void;
}

/**
 * 添加应用对话框
 */
export const AddAppDialog: React.FC<AddAppDialogProps> = ({
  open,
  onClose,
  onSubmit
}) => {
  const [name, setName] = useState('');
  const [path, setPath] = useState('');
  const [loading, setLoading] = useState(false);

  /**
   * 处理浏览按钮点击
   */
  const handleBrowseClick = async () => {
    // 使用Tauri的文件对话框获取完整路径
    try {
      const { open: openFileDialog } = await import('@tauri-apps/plugin-dialog');
      const selected = await openFileDialog({
        multiple: false,
        filters: [{
          name: '应用程序',
          extensions: ['exe', 'bat', 'cmd', 'com', 'lnk']
        }]
      });
      
      if (selected) {
        setPath(selected);
        // 从文件名提取应用名
        if (!name) {
          const fileName = selected.split(/[/\\]/).pop() || '';
          const appName = fileName.replace(/\.(exe|bat|cmd|com|lnk)$/i, '');
          setName(appName);
        }
      }
    } catch (error) {
      console.error('Failed to open file dialog:', error);
    }
  };

  /**
   * 处理表单提交
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim() || !path.trim()) return;
    
    setLoading(true);
    try {
      onSubmit(name.trim(), path.trim());
      // 重置表单
      setName('');
      setPath('');
      onClose();
    } catch (error) {
      console.error('Failed to add app:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * 处理ESC关闭
   */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!open) return null;

  return (
    <div className="dialog-overlay" onClick={onClose} onKeyDown={handleKeyDown}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <h3 className="dialog-title">添加快捷方式</h3>
          <button className="dialog-close" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="dialog-form">
          <div className="form-group">
            <label className="form-label">应用名称</label>
            <input
              type="text"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="输入应用名称"
              autoFocus
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">应用路径</label>
            <div className="path-input-group">
              <input
                type="text"
                className="form-input"
                value={path}
                onChange={(e) => setPath(e.target.value)}
                placeholder="选择或输入应用路径"
              />
              <button
                type="button"
                className="browse-btn"
                onClick={handleBrowseClick}
              >
                浏览
              </button>
            </div>
          </div>
          
          <div className="dialog-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
            >
              取消
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!name.trim() || !path.trim() || loading}
            >
              {loading ? '添加中...' : '添加'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddAppDialog;
