/**
 * edgeSnap - 边缘吸附计算（前端版本）
 * 
 * 用于在前端预计算吸附位置，减少IPC调用
 */
import type { SnapEdge, SnapResult, WorkArea } from '../types/index';

/**
 * 计算气泡吸附位置
 */
export function calculateSnapPosition(
  bubbleX: number,
  bubbleY: number,
  bubbleW: number,
  bubbleH: number,
  workArea: WorkArea,
  snapThreshold: number = 30
): SnapResult {
  const screenRight = workArea.x + workArea.width;
  const screenBottom = workArea.y + workArea.height;
  
  // 计算到各边缘的距离
  const distToLeft = Math.abs(bubbleX - workArea.x);
  const distToRight = Math.abs(screenRight - (bubbleX + bubbleW));
  const distToTop = Math.abs(bubbleY - workArea.y);
  const distToBottom = Math.abs(screenBottom - (bubbleY + bubbleH));
  
  // 找到最近的边缘
  let minDist = distToLeft;
  let edge: SnapEdge = 'Left';
  
  if (distToRight < minDist) {
    minDist = distToRight;
    edge = 'Right';
  }
  if (distToTop < minDist) {
    minDist = distToTop;
    edge = 'Top';
  }
  if (distToBottom < minDist) {
    minDist = distToBottom;
    edge = 'Bottom';
  }
  
  // 如果最近边缘超出阈值，不吸附
  if (minDist > snapThreshold) {
    return { x: bubbleX, y: bubbleY, edge: 'None' };
  }
  
  // 根据边缘方向计算吸附位置
  let snapX = bubbleX;
  let snapY = bubbleY;
  
  switch (edge) {
    case 'Left':
      snapX = workArea.x;
      break;
    case 'Right':
      snapX = screenRight - bubbleW;
      break;
    case 'Top':
      snapY = workArea.y;
      break;
    case 'Bottom':
      snapY = screenBottom - bubbleH;
      break;
  }
  
  // 确保吸附后位置在工作区域内
  const finalX = Math.max(workArea.x, Math.min(snapX, screenRight - bubbleW));
  const finalY = Math.max(workArea.y, Math.min(snapY, screenBottom - bubbleH));
  
  return { x: finalX, y: finalY, edge };
}

/**
 * 根据吸附边缘计算面板展开方向
 */
export function calculatePanelExpandDirection(
  snappedEdge: SnapEdge
): { originX: 'left' | 'right'; originY: 'top' | 'bottom' } {
  switch (snappedEdge) {
    case 'Right':
      return { originX: 'right', originY: 'top' };
    case 'Left':
      return { originX: 'left', originY: 'top' };
    case 'Bottom':
      return { originX: 'left', originY: 'bottom' };
    case 'Top':
      return { originX: 'left', originY: 'top' };
    default:
      return { originX: 'right', originY: 'top' };
  }
}
