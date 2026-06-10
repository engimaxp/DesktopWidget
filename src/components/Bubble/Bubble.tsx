import React from 'react';
import './Bubble.css';

interface BubbleProps {
  onMouseDown: (e: React.MouseEvent) => void;
  onMouseMove: (e: React.MouseEvent) => void;
  onMouseUp: (e: React.MouseEvent) => void;
  opacity?: number;
  size?: number;
}

export const Bubble: React.FC<BubbleProps> = ({
  onMouseDown,
  onMouseMove,
  onMouseUp,
  opacity = 0.85,
  size = 110
}) => {
  return (
    <div
      className="bubble"
      style={{
        width: size,
        height: size,
        opacity: opacity
      }}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      title="点击展开 / 按住拖动"
    >
      <span className="bubble-icon" aria-hidden="true">
        <svg
          width={size * 0.45}
          height={size * 0.45}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="3" width="7" height="7" />
          <rect x="14" y="3" width="7" height="7" />
          <rect x="14" y="14" width="7" height="7" />
          <rect x="3" y="14" width="7" height="7" />
        </svg>
      </span>
    </div>
  );
};

export default Bubble;
