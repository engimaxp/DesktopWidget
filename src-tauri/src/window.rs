use std::sync::Mutex;
use tauri::{Monitor, WebviewWindow};

use crate::edge_snap::SnapEdge;

/// 模式状态
static MODE: Mutex<ModeState> = Mutex::new(ModeState::new(false));

struct ModeState {
    is_panel: bool,
    /// 存储右上角参考位置（屏幕坐标），用于消除积累误差
    reference_right_top: Option<(i32, i32)>,
}

impl ModeState {
    const fn new(is_panel: bool) -> Self {
        Self { is_panel, reference_right_top: None }
    }
}

/// 获取当前窗口模式
pub fn get_mode() -> &'static str {
    if let Ok(mode) = MODE.lock() {
        if mode.is_panel { "panel" } else { "ball" }
    } else {
        "ball"
    }
}

/// 设置窗口模式（Ball/Panel切换）
/// 
/// 使用右上角锚点，记录参考位置消除积累误差
pub fn set_mode(window: &WebviewWindow, mode: &str, _snap_edge: &SnapEdge) {
    let is_panel = mode == "panel";
    let current_pos = window
        .outer_position()
        .unwrap_or(tauri::PhysicalPosition { x: 0, y: 0 });
    let current_size = window.outer_size().unwrap_or(tauri::PhysicalSize {
        width: BALL_BOUNDS.0,
        height: BALL_BOUNDS.1,
    });

    let (target_w, target_h) = if is_panel { PANEL_BOUNDS } else { BALL_BOUNDS };

    log::info!("set_mode: mode={} current_pos=({},{}) current_size={}x{} target_size={}x{}", 
        mode, current_pos.x, current_pos.y, current_size.width, current_size.height, target_w, target_h);

    // 获取或计算参考的右上角位置
    let right_top_x = if let Ok(mut mode_state) = MODE.lock() {
        mode_state.is_panel = is_panel;
        mode_state.reference_right_top.get_or_insert_with(|| {
            // 首次：从当前位置计算右上角
            (current_pos.x + current_size.width as i32, current_pos.y)
        });
        mode_state.reference_right_top.unwrap()
    } else {
        (current_pos.x + current_size.width as i32, current_pos.y)
    };

    // 用参考位置计算新窗口位置（右上角锚点）
    let new_x = right_top_x.0 - target_w as i32;
    let new_y = right_top_x.1;

    log::info!("set_mode: right_top=({},{}), new_pos=({},{})", right_top_x.0, right_top_x.1, new_x, new_y);

    // 锁定resizable，两种模式都不可手动调整大小
    let _ = window.set_resizable(false);

    // 设位置和大小
    let _ = window.set_position(tauri::Position::Physical(tauri::PhysicalPosition {
        x: new_x,
        y: new_y,
    }));
    let _ = window.set_size(tauri::Size::Physical(tauri::PhysicalSize {
        width: target_w,
        height: target_h,
    }));
}

/// 气泡默认位置（居中）
pub const BALL_BOUNDS: (u32, u32) = (128, 128);

/// 面板尺寸
pub const PANEL_BOUNDS: (u32, u32) = (480, 680);

/// 将气泡定位到屏幕居中位置
pub fn position_ball_default(window: &WebviewWindow) {
    if let Some(monitor) = get_primary_monitor(window) {
        let work_area = monitor.work_area();
        // 居中计算
        let x = work_area.position.x + (work_area.size.width as i32 - BALL_BOUNDS.0 as i32) / 2;
        let y = work_area.position.y + (work_area.size.height as i32 - BALL_BOUNDS.1 as i32) / 2;
        let _ = window.set_position(tauri::Position::Physical(tauri::PhysicalPosition {
            x,
            y,
        }));
    }
}

/// 获取主显示器
fn get_primary_monitor(window: &WebviewWindow) -> Option<Monitor> {
    window.primary_monitor().ok().flatten().or_else(|| {
        window
            .available_monitors()
            .ok()
            .and_then(|monitors| monitors.first().cloned())
    })
}

// ───────────────────────────── Unit Tests ─────────────────────────────

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_mode_constants() {
        assert_eq!(BALL_BOUNDS, (128, 128));
        assert_eq!(PANEL_BOUNDS, (480, 680));
    }
}
