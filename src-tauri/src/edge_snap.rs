use serde::{Deserialize, Serialize};

/// 屏幕工作区域
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WorkArea {
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
}

/// 吸附边缘方向
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
pub enum SnapEdge {
    #[default]
    None,
    Left,
    Right,
    Top,
    Bottom,
}

/// 吸附计算结果
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SnapResult {
    pub x: i32,
    pub y: i32,
    pub edge: SnapEdge,
}

/// 用于WM_NCHITTEST的矩形区域
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HitRect {
    pub left: f64,
    pub top: f64,
    pub right: f64,
    pub bottom: f64,
}

/// 计算气泡吸附位置
/// 
/// # 参数
/// * `bubble_x` - 气泡当前X坐标
/// * `bubble_y` - 气泡当前Y坐标
/// * `bubble_w` - 气泡宽度
/// * `bubble_h` - 气泡高度
/// * `work_area` - 屏幕工作区域
/// * `snap_threshold` - 吸附阈值（像素）
/// 
/// # 返回
/// 吸附后的坐标和吸附的边缘方向
/// 
/// # 示例
/// ```
/// use desktop_widget_lib::edge_snap::*;
/// 
/// let work_area = WorkArea { x: 0, y: 0, width: 1920, height: 1040 };
/// let result = calculate_snap_position(1850, 500, 80, 80, &work_area, 30);
/// assert_eq!(result.edge, SnapEdge::Right);
/// assert_eq!(result.x, 1840); // 1920 - 80
/// ```
pub fn calculate_snap_position(
    bubble_x: i32,
    bubble_y: i32,
    bubble_w: i32,
    bubble_h: i32,
    work_area: &WorkArea,
    snap_threshold: i32,
) -> SnapResult {
    let screen_right = work_area.x + work_area.width;
    let screen_bottom = work_area.y + work_area.height;
    
    // 计算到各边缘的距离
    let dist_to_left = (bubble_x - work_area.x).abs();
    let dist_to_right = (screen_right - (bubble_x + bubble_w)).abs();
    let dist_to_top = (bubble_y - work_area.y).abs();
    let dist_to_bottom = (screen_bottom - (bubble_y + bubble_h)).abs();
    
    // 找到最近的边缘
    let mut min_dist = dist_to_left;
    let mut edge = SnapEdge::Left;
    
    if dist_to_right < min_dist {
        min_dist = dist_to_right;
        edge = SnapEdge::Right;
    }
    if dist_to_top < min_dist {
        min_dist = dist_to_top;
        edge = SnapEdge::Top;
    }
    if dist_to_bottom < min_dist {
        min_dist = dist_to_bottom;
        edge = SnapEdge::Bottom;
    }
    
    // 如果最近边缘超出阈值，不吸附
    if min_dist > snap_threshold {
        return SnapResult {
            x: bubble_x,
            y: bubble_y,
            edge: SnapEdge::None,
        };
    }
    
    // 根据边缘方向计算吸附位置
    let (snap_x, snap_y) = match edge {
        SnapEdge::Left => (work_area.x, bubble_y),
        SnapEdge::Right => (screen_right - bubble_w, bubble_y),
        SnapEdge::Top => (bubble_x, work_area.y),
        SnapEdge::Bottom => (bubble_x, screen_bottom - bubble_h),
        SnapEdge::None => (bubble_x, bubble_y),
    };
    
    // 确保吸附后位置在工作区域内
    let final_x = snap_x.clamp(work_area.x, screen_right - bubble_w);
    let final_y = snap_y.clamp(work_area.y, screen_bottom - bubble_h);
    
    SnapResult {
        x: final_x,
        y: final_y,
        edge,
    }
}

/// 计算弹出面板的展开方向和位置
/// 
/// # 参数
/// * `bubble_x` - 气泡X坐标
/// * `bubble_y` - 气泡Y坐标
/// * `bubble_w` - 气泡宽度
/// * `bubble_h` - 气泡高度
/// * `panel_w` - 面板宽度
/// * `panel_h` - 面板高度
/// * `snap_edge` - 气泡吸附的边缘
/// * `work_area` - 屏幕工作区域
/// 
/// # 返回
/// 面板应该放置的位置
pub fn calculate_panel_position(
    bubble_x: i32,
    bubble_y: i32,
    bubble_w: i32,
    bubble_h: i32,
    panel_w: i32,
    panel_h: i32,
    snap_edge: &SnapEdge,
    work_area: &WorkArea,
) -> (i32, i32) {
    let screen_right = work_area.x + work_area.width;
    let screen_bottom = work_area.y + work_area.height;
    
    let (panel_x, panel_y) = match snap_edge {
        SnapEdge::Right => {
            // 气泡在右侧，面板向左展开
            // 锚点：右上角
            (bubble_x - panel_w, bubble_y)
        }
        SnapEdge::Left => {
            // 气泡在左侧，面板向右展开
            // 锚点：左上角
            (bubble_x + bubble_w, bubble_y)
        }
        SnapEdge::Bottom => {
            // 气泡在底部，面板向上展开
            // 锚点：左下角
            (bubble_x, bubble_y - panel_h)
        }
        SnapEdge::Top => {
            // 气泡在顶部，面板向下展开
            // 锚点：左上角
            (bubble_x, bubble_y + bubble_h)
        }
        SnapEdge::None => {
            // 未吸附，默认向左展开
            (bubble_x - panel_w, bubble_y)
        }
    };
    
    // 确保面板在工作区域内
    let final_x = panel_x.clamp(work_area.x, screen_right - panel_w);
    let final_y = panel_y.clamp(work_area.y, screen_bottom - panel_h);
    
    (final_x, final_y)
}

// ───────────────────────────── Unit Tests ─────────────────────────────

#[cfg(test)]
mod tests {
    use super::*;

    fn default_work_area() -> WorkArea {
        WorkArea {
            x: 0,
            y: 0,
            width: 1920,
            height: 1040,
        }
    }

    #[test]
    fn test_snap_to_right_edge() {
        let work_area = default_work_area();
        let result = calculate_snap_position(1850, 500, 64, 64, &work_area, 30);
        assert_eq!(result.edge, SnapEdge::Right);
        assert_eq!(result.x, 1856); // 1920 - 64
        assert_eq!(result.y, 500);
    }

    #[test]
    fn test_snap_to_left_edge() {
        let work_area = default_work_area();
        let result = calculate_snap_position(5, 500, 64, 64, &work_area, 30);
        assert_eq!(result.edge, SnapEdge::Left);
        assert_eq!(result.x, 0);
        assert_eq!(result.y, 500);
    }

    #[test]
    fn test_snap_to_bottom_edge() {
        let work_area = default_work_area();
        let result = calculate_snap_position(900, 1000, 64, 64, &work_area, 30);
        assert_eq!(result.edge, SnapEdge::Bottom);
        assert_eq!(result.x, 900);
        assert_eq!(result.y, 976); // 1040 - 64
    }

    #[test]
    fn test_snap_to_top_edge() {
        let work_area = default_work_area();
        let result = calculate_snap_position(900, 5, 64, 64, &work_area, 30);
        assert_eq!(result.edge, SnapEdge::Top);
        assert_eq!(result.x, 900);
        assert_eq!(result.y, 0);
    }

    #[test]
    fn test_no_snap_when_far_from_edges() {
        let work_area = default_work_area();
        let result = calculate_snap_position(900, 500, 64, 64, &work_area, 30);
        assert_eq!(result.edge, SnapEdge::None);
        assert_eq!(result.x, 900);
        assert_eq!(result.y, 500);
    }

    #[test]
    fn test_snap_with_offset_work_area() {
        let work_area = WorkArea {
            x: 100,
            y: 50,
            width: 1820,
            height: 990,
        };
        // 右边缘：100 + 1820 = 1920
        let result = calculate_snap_position(1860, 500, 64, 64, &work_area, 30);
        assert_eq!(result.edge, SnapEdge::Right);
        assert_eq!(result.x, 1856); // 1920 - 64
    }

    #[test]
    fn test_panel_position_right_edge() {
        let work_area = default_work_area();
        let (x, y) = calculate_panel_position(
            1856, 500, 64, 64, 360, 480,
            &SnapEdge::Right, &work_area,
        );
        // 面板向左展开：1856 - 360 = 1496
        assert_eq!(x, 1496);
        assert_eq!(y, 500);
    }

    #[test]
    fn test_panel_position_left_edge() {
        let work_area = default_work_area();
        let (x, y) = calculate_panel_position(
            0, 500, 64, 64, 360, 480,
            &SnapEdge::Left, &work_area,
        );
        // 面板向右展开：0 + 64 = 64
        assert_eq!(x, 64);
        assert_eq!(y, 500);
    }

    #[test]
    fn test_panel_position_bottom_edge() {
        let work_area = default_work_area();
        let (x, y) = calculate_panel_position(
            900, 976, 64, 64, 360, 480,
            &SnapEdge::Bottom, &work_area,
        );
        // 面板向上展开：976 - 480 = 496
        assert_eq!(x, 900);
        assert_eq!(y, 496);
    }

    #[test]
    fn test_panel_position_clamped_to_screen() {
        let work_area = default_work_area();
        // 测试面板被限制在屏幕内
        let (x, _y) = calculate_panel_position(
            10, 10, 64, 64, 360, 480,
            &SnapEdge::Left, &work_area,
        );
        // 面板向右展开：10 + 64 = 74，但应该被限制在0
        assert!(x >= work_area.x);
    }

    #[test]
    fn test_hit_rect_creation() {
        let rect = HitRect {
            left: 0.0,
            top: 0.0,
            right: 100.0,
            bottom: 100.0,
        };
        assert_eq!(rect.left, 0.0);
        assert_eq!(rect.right, 100.0);
    }

    #[test]
    fn test_snap_edge_equality() {
        assert_eq!(SnapEdge::Left, SnapEdge::Left);
        assert_ne!(SnapEdge::Left, SnapEdge::Right);
        assert_ne!(SnapEdge::Top, SnapEdge::Bottom);
    }
}
