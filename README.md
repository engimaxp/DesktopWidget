# DesktopWidget

桌面气泡组件 — 一个基于 Tauri 2 的 Windows 桌面工具，以浮动气泡形式驻留桌面，点击展开快捷方式管理面板。

## 功能

- **气泡模式** — 128×128 半透明浮动球，始终置顶，拖拽移动，边缘吸附
- **面板模式** — 点击气泡展开 480×680 管理面板，右上角锚点对齐，无跳跃切换
- **快捷方式管理** — 分组管理、CRUD、拖拽重排序、图标自动提取（PowerShell/.NET）
- **撤销/重做** — 快照模式，最大 30 步，Ctrl+Z / Ctrl+Shift+Z
- **设置窗口** — 独立弹窗，支持开机自启、气泡透明度/大小、吸附阈值
- **系统托盘** — 显示/隐藏、设置、退出

## 截图

（待补充）

## 技术栈

| 层级 | 技术 |
|------|------|
| 框架 | Tauri 2 |
| 前端 | React 19 + TypeScript + Vite |
| 后端 | Rust (serde, serde_json) |
| 拖拽 | @dnd-kit/core |
| 持久化 | JSON (apps.json + settings.json) |

## 项目结构

```
src/                          # 前端 React + TypeScript
├── App.tsx                   # 根组件（主窗口 / 设置窗口路由）
├── bridge.ts                 # Tauri IPC 封装
├── components/
│   ├── Bubble/               # 浮动气泡（拖拽+点击判定）
│   ├── Popup/                # 弹出面板容器
│   ├── ShortcutManager/      # 快捷方式管理（分组+卡片+添加）
│   ├── Settings/             # 设置面板
│   └── Toast/                # 操作提示
├── hooks/
│   ├── useBubble.ts          # 气泡状态（拖拽/吸附）
│   ├── useTauri.ts           # CRUD 操作 + 撤销集成
│   ├── useUndoRedo.ts        # 撤销/重做核心
│   ├── useSettings.ts        # 设置管理
│   └── useAutoLaunch.ts      # 自启动
├── types/                    # 类型定义
├── utils/                    # 工具函数
└── __tests__/                # Vitest 单元测试

src-tauri/                    # Rust 后端
├── src/
│   ├── lib.rs                # 入口、IPC commands、数据结构
│   ├── main.rs               # 程序入口
│   ├── window.rs             # 窗口模式切换、位置管理
│   ├── edge_snap.rs          # 边缘吸附算法
│   └── settings_store.rs     # JSON 设置持久化
├── tauri.conf.json           # Tauri 窗口配置
└── capabilities/             # 权限配置
```

## 开发

```bash
# 安装依赖
npm install

# 开发模式
npm run tauri dev

# 运行测试
npm run test          # 前端 Vitest
cargo test -p desktop-widget  # Rust 测试

# 构建生产版本
npm run tauri build
```

## 构建产物

```
src-tauri/target/release/
├── desktop-widget.exe
└── bundle/
    ├── msi/DesktopWidget_0.1.0_x64_en-US.msi
    └── nsis/DesktopWidget_0.1.0_x64-setup.exe
```

## 许可

MIT
