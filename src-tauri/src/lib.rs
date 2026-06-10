use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::Manager;
use tauri::Emitter;
use tauri_plugin_autostart::ManagerExt;

pub mod window;
pub mod edge_snap;
pub mod settings_store;

use settings_store::SettingsStore;

// ───────────────────────────── Data Structures ─────────────────────────────

/// 应用快捷方式项
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppItem {
    pub id: String,
    pub name: String,
    pub path: String,
    pub icon: Option<String>,
}

/// 位置坐标
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Position {
    pub x: f64,
    pub y: f64,
}

/// 应用分组，包含多个快捷方式
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppGroup {
    pub id: String,
    pub title: String,
    pub apps: Vec<AppItem>,
    #[serde(default)]
    pub collapsed: Option<bool>,
}

/// 应用配置，包含所有分组
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    pub groups: Vec<AppGroup>,
}

/// 窗口模式
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum WindowMode {
    Ball,
    Panel,
}

/// 气泡状态信息
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BubbleState {
    pub x: i32,
    pub y: i32,
    pub snapped_edge: edge_snap::SnapEdge,
}

// ──────── Hit-Test State (Windows) ────────
#[cfg(target_os = "windows")]
pub mod hit_test_state {
    use std::sync::Mutex;
    use super::edge_snap::HitRect;
    pub static RECTS: Mutex<Vec<HitRect>> = Mutex::new(Vec::new());
    pub static SCALE: Mutex<Option<f64>> = Mutex::new(None);
    pub static ORIG_WNDPROC: Mutex<Option<isize>> = Mutex::new(None);
}

// ───────────────────────────── Helpers ─────────────────────────────

/// 获取配置文件路径
fn get_config_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    Ok(dir.join("apps.json"))
}

/// 获取配置文件路径（App引用版本）
fn get_config_path_from_app(app: &tauri::App) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    Ok(dir.join("apps.json"))
}

/// 创建默认配置，包含系统工具和常用工具
fn create_default_config() -> AppConfig {
    AppConfig {
        groups: vec![
            AppGroup {
                id: "system-tools".to_string(),
                title: "系统工具".to_string(),
                collapsed: None,
                apps: vec![
                    AppItem {
                        id: "calc".to_string(),
                        name: "计算器".to_string(),
                        path: "calc.exe".to_string(),
                        icon: None,
                    },
                    AppItem {
                        id: "notepad".to_string(),
                        name: "记事本".to_string(),
                        path: "notepad.exe".to_string(),
                        icon: None,
                    },
                    AppItem {
                        id: "mspaint".to_string(),
                        name: "画图".to_string(),
                        path: "mspaint.exe".to_string(),
                        icon: None,
                    },
                ],
            },
            AppGroup {
                id: "common-tools".to_string(),
                title: "常用工具".to_string(),
                collapsed: None,
                apps: vec![
                    AppItem {
                        id: "cmd".to_string(),
                        name: "命令提示符".to_string(),
                        path: "cmd.exe".to_string(),
                        icon: None,
                    },
                    AppItem {
                        id: "powershell".to_string(),
                        name: "PowerShell".to_string(),
                        path: "powershell.exe".to_string(),
                        icon: None,
                    },
                    AppItem {
                        id: "explorer".to_string(),
                        name: "文件资源管理器".to_string(),
                        path: "explorer.exe".to_string(),
                        icon: None,
                    },
                ],
            },
        ],
    }
}

// ───────────────────────────── Tauri Commands ─────────────────────────────

/// 读取应用配置
#[tauri::command]
fn get_apps(app: tauri::AppHandle) -> Result<AppConfig, String> {
    let config_path = get_config_path(&app)?;
    if !config_path.exists() {
        return Ok(create_default_config());
    }
    let content = fs::read_to_string(&config_path).map_err(|e| e.to_string())?;
    let config: AppConfig = serde_json::from_str(&content).map_err(|e| e.to_string())?;
    Ok(config)
}

/// 保存应用配置
#[tauri::command]
fn save_apps(app: tauri::AppHandle, config: AppConfig) -> Result<(), String> {
    let config_path = get_config_path(&app)?;
    let content = serde_json::to_string_pretty(&config).map_err(|e| e.to_string())?;
    fs::write(&config_path, content).map_err(|e| e.to_string())?;
    Ok(())
}

/// 启动外部应用
#[tauri::command]
fn launch_app(path: String) -> Result<(), String> {
    std::process::Command::new(&path)
        .spawn()
        .map_err(|e| format!("Failed to launch '{}': {}", path, e))?;
    Ok(())
}

/// 获取自启动状态
#[tauri::command]
fn get_autostart_status(app: tauri::AppHandle) -> Result<bool, String> {
    app.autolaunch().is_enabled().map_err(|e| e.to_string())
}

/// 切换自启动
#[tauri::command]
fn toggle_autostart(app: tauri::AppHandle, enabled: bool) -> Result<(), String> {
    if enabled {
        app.autolaunch().enable().map_err(|e| e.to_string())?;
    } else {
        app.autolaunch().disable().map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// 导出配置到指定路径
#[tauri::command]
fn export_config(app: tauri::AppHandle, path: String) -> Result<(), String> {
    let config_path = get_config_path(&app)?;
    fs::copy(&config_path, &path).map_err(|e| e.to_string())?;
    Ok(())
}

/// 从指定路径导入配置
#[tauri::command]
fn import_config(path: String) -> Result<AppConfig, String> {
    let content = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    let config: AppConfig = serde_json::from_str(&content).map_err(|e| e.to_string())?;
    Ok(config)
}

/// 获取配置文件路径
#[tauri::command]
fn get_apps_file_path(app: tauri::AppHandle) -> Result<String, String> {
    let path = get_config_path(&app)?;
    Ok(path.to_string_lossy().to_string())
}

/// 提取应用图标（Windows下通过PowerShell）
#[tauri::command]
fn get_app_icon(path: String) -> Result<Option<String>, String> {
    Ok(extract_icon_base64(&path))
}

/// 调整窗口大小（仅在面板模式下有效，使用右上角锚点）
#[tauri::command]
fn resize_window(app: tauri::AppHandle, width: f64, height: f64) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        let mode = window::get_mode();
        if mode == "panel" {
            let scale = window.scale_factor().map_err(|e| e.to_string())?;
            let w = (width * scale) as u32;
            let h = (height * scale) as u32;
            
            // 获取当前位置和大小
            let pos = window.outer_position().unwrap_or(tauri::PhysicalPosition { x: 0, y: 0 });
            let size = window.outer_size().unwrap_or(tauri::PhysicalSize { width: 0, height: 0 });
            
            // 使用右上角锚点：右上角位置 = pos.x + size.width, pos.y
            // 新位置 = 右上角x - 新宽度, 右上角y
            let right_top_x = pos.x + size.width as i32;
            let new_x = right_top_x - w as i32;
            let new_y = pos.y;  // Y坐标不变
            
            let _ = window.set_size(tauri::PhysicalSize { width: w, height: h });
            let _ = window.set_position(tauri::PhysicalPosition { x: new_x, y: new_y });
        }
    }
    Ok(())
}

/// 设置窗口模式（Ball/Panel）
#[tauri::command]
fn set_window_mode(app: tauri::AppHandle, mode: String) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        let settings = app.state::<SettingsStore>();
        let snap_edge = settings.get().last_snap_edge.clone();
        window::set_mode(&window, &mode, &snap_edge);
        if mode == "ball" {
            // 保存气泡位置
            if let Ok(pos) = window.outer_position() {
                let _ = settings.update_ball_position(pos.x, pos.y);
            }
        }
    }
    Ok(())
}

/// 获取当前窗口模式
#[tauri::command]
fn get_window_mode() -> Result<String, String> {
    Ok(window::get_mode().to_string())
}

/// 开始窗口拖拽
#[tauri::command]
fn start_dragging(app: tauri::AppHandle) -> Result<(), String> {
    let window = app.get_webview_window("main").ok_or("window not found")?;
    window.start_dragging().map_err(|e| e.to_string())?;
    Ok(())
}

/// 切换面板显示/隐藏
#[tauri::command]
fn toggle_panel(app: tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let current = window::get_mode();
        let next = if current == "panel" { "ball" } else { "panel" };
        let settings = app.state::<SettingsStore>();
        let snap_edge = settings.get().last_snap_edge.clone();
        window::set_mode(&window, next, &snap_edge);
        let _ = window.show();
        let _ = window.set_focus();
        let _ = app.emit("window:mode", next);
    }
}

/// 获取屏幕工作区域（内部使用，不经过IPC）
fn get_screen_work_area_internal(app: &tauri::App) -> Result<edge_snap::WorkArea, String> {
    if let Some(window) = app.get_webview_window("main") {
        if let Some(monitor) = window.primary_monitor().map_err(|e| e.to_string())? {
            let work_area = monitor.work_area();
            return Ok(edge_snap::WorkArea {
                x: work_area.position.x,
                y: work_area.position.y,
                width: work_area.size.width as i32,
                height: work_area.size.height as i32,
            });
        }
    }
    Ok(edge_snap::WorkArea { x: 0, y: 0, width: 1920, height: 1040 })
}

/// 获取屏幕工作区域（IPC命令）
#[tauri::command]
fn get_screen_work_area(app: tauri::AppHandle) -> Result<edge_snap::WorkArea, String> {
    if let Some(window) = app.get_webview_window("main") {
        if let Some(monitor) = window.primary_monitor().map_err(|e| e.to_string())? {
            let work_area = monitor.work_area();
            return Ok(edge_snap::WorkArea {
                x: work_area.position.x,
                y: work_area.position.y,
                width: work_area.size.width as i32,
                height: work_area.size.height as i32,
            });
        }
    }
    // 默认返回主显示器工作区域
    Ok(edge_snap::WorkArea {
        x: 0,
        y: 0,
        width: 1920,
        height: 1040,
    })
}

/// 执行边缘吸附（自动获取窗口位置）
#[tauri::command]
fn snap_to_edge(app: tauri::AppHandle) -> Result<edge_snap::SnapResult, String> {
    let window = app.get_webview_window("main").ok_or("window not found")?;
    
    // 获取窗口当前位置和大小
    let pos = window.outer_position().map_err(|e| e.to_string())?;
    let size = window.outer_size().map_err(|e| e.to_string())?;
    let work_area = get_screen_work_area(app.clone())?;
    
    log::info!("snap_to_edge: pos=({},{}) size={}x{} work_area=({},{},{},{})", 
        pos.x, pos.y, size.width, size.height,
        work_area.x, work_area.y, work_area.width, work_area.height);
    
    // 计算吸附位置（使用较大的阈值）
    let result = edge_snap::calculate_snap_position(
        pos.x, pos.y,
        size.width as i32, size.height as i32,
        &work_area,
        50,  // 增大阈值到50像素
    );
    
    log::info!("snap_to_edge result: edge={:?} pos=({},{})", result.edge, result.x, result.y);
    
    // 如果需要吸附，移动窗口
    if result.edge != edge_snap::SnapEdge::None {
        let _ = window.set_position(tauri::Position::Physical(tauri::PhysicalPosition {
            x: result.x,
            y: result.y,
        }));
    }
    
    // 更新设置中的吸附边缘
    let settings = app.state::<SettingsStore>();
    let _ = settings.update_snap_edge(result.edge.clone());
    
    Ok(result)
}

/// 获取设置
#[tauri::command]
fn get_settings(app: tauri::AppHandle) -> Result<settings_store::Settings, String> {
    let settings = app.state::<SettingsStore>();
    Ok(settings.get())
}

/// 保存设置
#[tauri::command]
fn save_settings(app: tauri::AppHandle, new_settings: settings_store::Settings) -> Result<settings_store::Settings, String> {
    let settings = app.state::<SettingsStore>();
    settings.update(new_settings)
}

/// 打开设置窗口（独立弹窗）
#[tauri::command]
async fn open_settings_window(app: tauri::AppHandle) -> Result<(), String> {
    // 检查设置窗口是否已存在
    if let Some(window) = app.get_webview_window("settings") {
        let _ = window.show();
        let _ = window.set_focus();
        return Ok(());
    }
    
    // 创建设置窗口
    tauri::WebviewWindowBuilder::new(
        &app,
        "settings",
        tauri::WebviewUrl::App("index.html".into()),
    )
    .title("设置")
    .inner_size(360.0, 460.0)
    .resizable(false)
    .decorations(false)
    .transparent(false)
    .always_on_top(true)
    .center()
    .build()
    .map_err(|e| e.to_string())?;
    
    Ok(())
}

// ───────────────────────────── Icon Extraction (Windows) ─────────────────────────────

/// 通过PowerShell提取图标（Windows）
#[cfg(target_os = "windows")]
fn extract_icon_base64(file_path: &str) -> Option<String> {
    use std::process::Command;

    let ps_script = format!(
        r#"
        Add-Type -AssemblyName System.Drawing
        $path = '{}'
        if (-not (Test-Path $path)) {{ exit 1 }}
        $icon = [System.Drawing.Icon]::ExtractAssociatedIcon($path)
        if (-not $icon) {{ exit 1 }}
        $bmp = $icon.ToBitmap()
        $ms = New-Object System.IO.MemoryStream
        $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
        $bytes = $ms.ToArray()
        $ms.Close()
        $bmp.Dispose()
        $icon.Dispose()
        [System.Convert]::ToBase64String($bytes)
        "#,
        file_path.replace('\'', "''")
    );

    let output = Command::new("powershell")
        .args(["-NoProfile", "-NonInteractive", "-Command", &ps_script])
        .output()
        .ok()?;

    if !output.status.success() {
        return None;
    }

    let stdout = String::from_utf8(output.stdout).ok()?;
    let b64 = stdout.trim();
    if b64.is_empty() {
        return None;
    }

    Some(format!("data:image/png;base64,{}", b64))
}

#[cfg(not(target_os = "windows"))]
fn extract_icon_base64(_file_path: &str) -> Option<String> {
    None
}

// ───────────────────────────── Entry Point ─────────────────────────────

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // ── 插件注册 ──
        .plugin(
            tauri_plugin_log::Builder::default()
                .level(log::LevelFilter::Info)
                .build(),
        )
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--from-autostart"]),
        ))
        .plugin(tauri_plugin_dialog::init())
        // ── Setup hook ──
        .setup(|app| {
            // 1. 确保app_data_dir存在，创建默认配置
            let config_path = get_config_path_from_app(app)?;
            if let Some(parent) = config_path.parent() {
                fs::create_dir_all(parent).map_err(|e| e.to_string())?;
            }
            if !config_path.exists() {
                let default_config = create_default_config();
                let content =
                    serde_json::to_string_pretty(&default_config).map_err(|e| e.to_string())?;
                fs::write(&config_path, content).map_err(|e| e.to_string())?;
                log::info!("Created default apps.json at {:?}", config_path);
            }

            // 2. 初始化设置存储
            let settings_store = SettingsStore::new(app.handle().clone());
            app.manage(settings_store);

            // 3. 构建托盘菜单
            let show_hide =
                tauri::menu::MenuItemBuilder::with_id("show_hide", "显示/隐藏").build(app)?;
            let settings =
                tauri::menu::MenuItemBuilder::with_id("settings", "设置").build(app)?;
            let quit =
                tauri::menu::MenuItemBuilder::with_id("quit", "退出").build(app)?;
            let menu = tauri::menu::MenuBuilder::new(app)
                .item(&show_hide)
                .separator()
                .item(&settings)
                .separator()
                .item(&quit)
                .build()?;

            // 4. 构建系统托盘
            let _tray = tauri::tray::TrayIconBuilder::new()
                .icon(tauri::include_image!("./icons/32x32.png"))
                .menu(&menu)
                .on_menu_event(|app, event| {
                    match event.id().as_ref() {
                        "show_hide" => {
                            if let Some(window) = app.get_webview_window("main") {
                                if window.is_visible().unwrap_or(false) {
                                    let _ = window.hide();
                                } else {
                                    let _ = window.show();
                                    let _ = window.set_focus();
                                }
                            }
                        }
                        "settings" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.emit("open-settings", ());
                            }
                        }
                        "quit" => {
                            app.exit(0);
                        }
                        _ => {}
                    }
                })
                .on_tray_icon_event(|tray, event| {
                    if let tauri::tray::TrayIconEvent::Click {
                        button: tauri::tray::MouseButton::Left,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        if let Some(window) = app.get_webview_window("main") {
                            if window.is_visible().unwrap_or(false) {
                                let _ = window.hide();
                            } else {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                    }
                })
                .build(app)?;

            // 5. 窗口初始化：设置位置并显示
            if let Some(window) = app.get_webview_window("main") {
                let settings = app.state::<SettingsStore>();
                let s = settings.get();
                let mut use_default = true;
                if s.remember_position {
                    if let (Some(x), Some(y)) = (s.last_ball_x, s.last_ball_y) {
                        // 检查保存的位置是否在屏幕范围内，防止off-screen
                        let work_area = get_screen_work_area_internal(app)?;
                        let clamped_x = (x).max(work_area.x).min(work_area.x + work_area.width - window::BALL_BOUNDS.0 as i32);
                        let clamped_y = (y).max(work_area.y).min(work_area.y + work_area.height - window::BALL_BOUNDS.1 as i32);
                        let _ = window.set_position(tauri::Position::Physical(
                            tauri::PhysicalPosition { x: clamped_x, y: clamped_y },
                        ));
                        use_default = false;
                    }
                }
                if use_default {
                    window::position_ball_default(&window);
                }
                let _ = window.set_skip_taskbar(true);
                
                // 先设大小再显示，防止窗口管理器自动调整
                let _ = window.set_size(tauri::Size::Physical(tauri::PhysicalSize {
                    width: window::BALL_BOUNDS.0,
                    height: window::BALL_BOUNDS.1,
                }));
                let _ = window.show();
                
                // 显示后再次强制设置大小
                let _ = window.set_size(tauri::Size::Physical(tauri::PhysicalSize {
                    width: window::BALL_BOUNDS.0,
                    height: window::BALL_BOUNDS.1,
                }));
                let _ = window.set_min_size(Some(tauri::Size::Physical(tauri::PhysicalSize {
                    width: window::BALL_BOUNDS.0,
                    height: window::BALL_BOUNDS.1,
                })));
                let _ = window.set_max_size(Some(tauri::Size::Physical(tauri::PhysicalSize {
                    width: window::BALL_BOUNDS.0,
                    height: window::BALL_BOUNDS.1,
                })));
            }

            // 6. Windows: 设置窗口样式（仅禁用最大化）
            #[cfg(target_os = "windows")]
            {
                use windows::Win32::Foundation::HWND;
                use windows::Win32::UI::WindowsAndMessaging::{
                    SetWindowLongW, GetWindowLongW, GWL_STYLE,
                };
                use raw_window_handle::HasWindowHandle;

                if let Some(window) = app.get_webview_window("main") {
                    if let Ok(handle) = window.window_handle() {
                        if let raw_window_handle::RawWindowHandle::Win32(w32) = handle.as_raw() {
                            let hwnd = HWND(w32.hwnd.get() as *mut _);
                            
                            // 移除WS_MAXIMIZEBOX，禁用双击最大化
                            let current_style = unsafe { GetWindowLongW(hwnd, GWL_STYLE) };
                            let ws_maximizebox: i32 = 0x00010000;
                            unsafe { SetWindowLongW(hwnd, GWL_STYLE, current_style & !ws_maximizebox); }
                            
                            log::info!("Window setup: WS_MAXIMIZEBOX removed");
                        }
                    }
                }
            }

            Ok(())
        })
        // ── 注册命令 ──
        .invoke_handler(tauri::generate_handler![
            get_apps,
            save_apps,
            launch_app,
            get_autostart_status,
            toggle_autostart,
            export_config,
            import_config,
            get_apps_file_path,
            get_app_icon,
            resize_window,
            set_window_mode,
            get_window_mode,
            start_dragging,
            toggle_panel,
            get_screen_work_area,
            snap_to_edge,
            get_settings,
            save_settings,
            open_settings_window,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

// ───────────────────────────── Unit Tests ─────────────────────────────

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_default_config_has_groups() {
        let config = create_default_config();
        assert!(!config.groups.is_empty(), "Default config should have at least one group");
        assert_eq!(config.groups.len(), 2, "Default config should have 2 groups");
        
        let system_tools = &config.groups[0];
        assert_eq!(system_tools.title, "系统工具");
        assert!(!system_tools.apps.is_empty(), "System tools should have apps");
        
        let common_tools = &config.groups[1];
        assert_eq!(common_tools.title, "常用工具");
        assert!(!common_tools.apps.is_empty(), "Common tools should have apps");
    }

    #[test]
    fn test_app_config_serialization() {
        let config = create_default_config();
        let json = serde_json::to_string_pretty(&config).expect("Should serialize to JSON");
        let deserialized: AppConfig = serde_json::from_str(&json).expect("Should deserialize from JSON");
        assert_eq!(deserialized.groups.len(), config.groups.len());
        assert_eq!(deserialized.groups[0].title, config.groups[0].title);
        assert_eq!(deserialized.groups[0].apps.len(), config.groups[0].apps.len());
    }

    #[test]
    fn test_app_item_creation() {
        let item = AppItem {
            id: "test-1".to_string(),
            name: "Test App".to_string(),
            path: "test.exe".to_string(),
            icon: None,
        };
        assert_eq!(item.id, "test-1");
        assert_eq!(item.name, "Test App");
        assert!(item.icon.is_none());
    }

    #[test]
    fn test_app_group_creation() {
        let group = AppGroup {
            id: "group-1".to_string(),
            title: "Test Group".to_string(),
            apps: vec![],
            collapsed: Some(false),
        };
        assert_eq!(group.id, "group-1");
        assert_eq!(group.apps.len(), 0);
        assert_eq!(group.collapsed, Some(false));
    }
}
