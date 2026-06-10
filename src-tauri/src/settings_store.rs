use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{AppHandle, Manager};

use crate::edge_snap::SnapEdge;

/// 默认气泡透明度
const DEFAULT_BUBBLE_OPACITY: f64 = 0.85;
/// 默认气泡大小
const DEFAULT_BUBBLE_SIZE: u32 = 64;
/// 默认吸附阈值
const DEFAULT_SNAP_THRESHOLD: i32 = 30;

/// 应用设置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Settings {
    /// 开机自启动
    #[serde(default)]
    pub autostart: bool,
    /// 隐藏任务栏图标
    #[serde(default = "default_true")]
    pub skip_taskbar: bool,
    /// 气泡透明度 (0.3 - 1.0)
    #[serde(default = "default_bubble_opacity", rename = "bubbleOpacity")]
    pub bubble_opacity: f64,
    /// 气泡大小 (48 - 96)
    #[serde(default = "default_bubble_size", rename = "bubbleSize")]
    pub bubble_size: u32,
    /// 吸附阈值 (10 - 50)
    #[serde(default = "default_snap_threshold", rename = "snapThreshold")]
    pub snap_threshold: i32,
    /// 记住窗口位置
    #[serde(default = "default_true", rename = "rememberPosition")]
    pub remember_position: bool,
    /// 上次气泡X坐标
    #[serde(default, rename = "lastBallX")]
    pub last_ball_x: Option<i32>,
    /// 上次气泡Y坐标
    #[serde(default, rename = "lastBallY")]
    pub last_ball_y: Option<i32>,
    /// 上次吸附的边缘
    #[serde(default, rename = "lastSnapEdge")]
    pub last_snap_edge: SnapEdge,
}

fn default_true() -> bool {
    true
}

fn default_bubble_opacity() -> f64 {
    DEFAULT_BUBBLE_OPACITY
}

fn default_bubble_size() -> u32 {
    DEFAULT_BUBBLE_SIZE
}

fn default_snap_threshold() -> i32 {
    DEFAULT_SNAP_THRESHOLD
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            autostart: false,
            skip_taskbar: true,
            bubble_opacity: DEFAULT_BUBBLE_OPACITY,
            bubble_size: DEFAULT_BUBBLE_SIZE,
            snap_threshold: DEFAULT_SNAP_THRESHOLD,
            remember_position: true,
            last_ball_x: None,
            last_ball_y: None,
            last_snap_edge: SnapEdge::None,
        }
    }
}

/// 设置存储管理器
pub struct SettingsStore {
    inner: Mutex<Settings>,
    #[allow(dead_code)]
    app_handle: AppHandle,
}

impl SettingsStore {
    /// 创建新的设置存储
    pub fn new(app_handle: AppHandle) -> Self {
        let store = Self {
            inner: Mutex::new(Settings::default()),
            app_handle,
        };
        let _ = store.load();
        store
    }

    /// 获取设置文件路径
    fn data_path(&self) -> PathBuf {
        let app_data_dir = self
            .app_handle
            .path()
            .app_data_dir()
            .unwrap_or_else(|_| PathBuf::from("."));
        app_data_dir.join("settings.json")
    }

    /// 从磁盘加载设置
    fn load(&self) -> Result<(), String> {
        let path = self.data_path();
        if !path.exists() {
            return Ok(());
        }
        let content = fs::read_to_string(&path).map_err(|e| e.to_string())?;
        let settings: Settings = serde_json::from_str(&content).map_err(|e| e.to_string())?;
        let mut guard = self.inner.lock().map_err(|e| e.to_string())?;
        *guard = sanitize(settings);
        Ok(())
    }

    /// 保存设置到磁盘
    fn save(&self) -> Result<(), String> {
        let path = self.data_path();
        if let Some(parent) = path.parent() {
            let _ = fs::create_dir_all(parent);
        }
        let guard = self.inner.lock().map_err(|e| e.to_string())?;
        let content = serde_json::to_string_pretty(&*guard).map_err(|e| e.to_string())?;
        fs::write(&path, content).map_err(|e| e.to_string())?;
        Ok(())
    }

    /// 获取设置副本
    pub fn get(&self) -> Settings {
        self.inner
            .lock()
            .map(|g| g.clone())
            .unwrap_or_default()
    }

    /// 更新设置
    pub fn update(&self, new_settings: Settings) -> Result<Settings, String> {
        let cleaned = sanitize(new_settings);
        {
            let mut guard = self.inner.lock().map_err(|e| e.to_string())?;
            *guard = cleaned.clone();
        }
        self.save()?;
        Ok(cleaned)
    }

    /// 更新气泡位置
    pub fn update_ball_position(&self, x: i32, y: i32) -> Result<(), String> {
        let mut should_save = false;
        {
            let mut guard = self.inner.lock().map_err(|e| e.to_string())?;
            if guard.remember_position {
                guard.last_ball_x = Some(x);
                guard.last_ball_y = Some(y);
                should_save = true;
            }
        }
        if should_save {
            self.save()?;
        }
        Ok(())
    }

    /// 更新吸附边缘
    pub fn update_snap_edge(&self, edge: SnapEdge) -> Result<(), String> {
        {
            let mut guard = self.inner.lock().map_err(|e| e.to_string())?;
            guard.last_snap_edge = edge;
        }
        self.save()?;
        Ok(())
    }
}

/// 清理和验证设置值
fn sanitize(mut s: Settings) -> Settings {
    // 限制气泡透明度范围
    if s.bubble_opacity < 0.3 {
        s.bubble_opacity = 0.3;
    }
    if s.bubble_opacity > 1.0 {
        s.bubble_opacity = 1.0;
    }
    
    // 限制气泡大小范围
    if s.bubble_size < 48 {
        s.bubble_size = 48;
    }
    if s.bubble_size > 96 {
        s.bubble_size = 96;
    }
    
    // 限制吸附阈值范围
    if s.snap_threshold < 10 {
        s.snap_threshold = 10;
    }
    if s.snap_threshold > 50 {
        s.snap_threshold = 50;
    }
    
    s
}

// ───────────────────────────── Unit Tests ─────────────────────────────

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_default_settings() {
        let settings = Settings::default();
        assert!(!settings.autostart);
        assert!(settings.skip_taskbar);
        assert_eq!(settings.bubble_opacity, DEFAULT_BUBBLE_OPACITY);
        assert_eq!(settings.bubble_size, DEFAULT_BUBBLE_SIZE);
        assert_eq!(settings.snap_threshold, DEFAULT_SNAP_THRESHOLD);
        assert!(settings.remember_position);
        assert!(settings.last_ball_x.is_none());
        assert!(settings.last_ball_y.is_none());
        assert_eq!(settings.last_snap_edge, SnapEdge::None);
    }

    #[test]
    fn test_settings_serialization() {
        let settings = Settings::default();
        let json = serde_json::to_string_pretty(&settings).expect("Should serialize");
        let deserialized: Settings = serde_json::from_str(&json).expect("Should deserialize");
        assert_eq!(deserialized.bubble_opacity, settings.bubble_opacity);
        assert_eq!(deserialized.bubble_size, settings.bubble_size);
        assert_eq!(deserialized.snap_threshold, settings.snap_threshold);
    }

    #[test]
    fn test_sanitize_limits_bubble_opacity() {
        let mut settings = Settings::default();
        
        settings.bubble_opacity = 0.1;
        let sanitized = sanitize(settings.clone());
        assert_eq!(sanitized.bubble_opacity, 0.3);
        
        settings.bubble_opacity = 1.5;
        let sanitized = sanitize(settings);
        assert_eq!(sanitized.bubble_opacity, 1.0);
    }

    #[test]
    fn test_sanitize_limits_bubble_size() {
        let mut settings = Settings::default();
        
        settings.bubble_size = 30;
        let sanitized = sanitize(settings.clone());
        assert_eq!(sanitized.bubble_size, 48);
        
        settings.bubble_size = 120;
        let sanitized = sanitize(settings);
        assert_eq!(sanitized.bubble_size, 96);
    }

    #[test]
    fn test_sanitize_limits_snap_threshold() {
        let mut settings = Settings::default();
        
        settings.snap_threshold = 5;
        let sanitized = sanitize(settings.clone());
        assert_eq!(sanitized.snap_threshold, 10);
        
        settings.snap_threshold = 100;
        let sanitized = sanitize(settings);
        assert_eq!(sanitized.snap_threshold, 50);
    }

    #[test]
    fn test_settings_with_custom_values() {
        let settings = Settings {
            autostart: true,
            skip_taskbar: false,
            bubble_opacity: 0.7,
            bubble_size: 80,
            snap_threshold: 40,
            remember_position: false,
            last_ball_x: Some(100),
            last_ball_y: Some(200),
            last_snap_edge: SnapEdge::Right,
        };
        
        let json = serde_json::to_string(&settings).expect("Should serialize");
        let deserialized: Settings = serde_json::from_str(&json).expect("Should deserialize");
        
        assert!(deserialized.autostart);
        assert!(!deserialized.skip_taskbar);
        assert_eq!(deserialized.bubble_opacity, 0.7);
        assert_eq!(deserialized.bubble_size, 80);
        assert_eq!(deserialized.snap_threshold, 40);
        assert!(!deserialized.remember_position);
        assert_eq!(deserialized.last_ball_x, Some(100));
        assert_eq!(deserialized.last_ball_y, Some(200));
        assert_eq!(deserialized.last_snap_edge, SnapEdge::Right);
    }
}
