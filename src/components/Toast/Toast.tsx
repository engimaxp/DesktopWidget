/**
 * Toast - 操作提示组件
 * 
 * 显示操作结果提示，支持撤销操作
 */
import React, { useState, useEffect } from 'react';
import './Toast.css';

interface ToastProps {
  /** 提示消息 */
  message: string;
  /** 撤销回调 */
  onUndo?: () => void;
  /** 显示时长（毫秒） */
  duration?: number;
  /** 关闭回调 */
  onClose?: () => void;
}

/**
 * Toast组件
 */
export const Toast: React.FC<ToastProps> = ({
  message,
  onUndo,
  duration = 3000,
  onClose
}) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      onClose?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  if (!visible) return null;

  return (
    <div className="toast">
      <span className="toast-message">{message}</span>
      {onUndo && (
        <button className="toast-undo" onClick={onUndo}>
          撤销
        </button>
      )}
    </div>
  );
};

export default Toast;
