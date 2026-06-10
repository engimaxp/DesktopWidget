import { useState, useEffect, useCallback, useRef } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { listen } from '@tauri-apps/api/event';
import {
  DndContext, PointerSensor, useSensor, useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { Bubble } from './components/Bubble/Bubble';
import { PopupPanel } from './components/Popup/PopupPanel';
import { AppGroupComponent } from './components/ShortcutManager/AppGroup';
import { AddAppDialog } from './components/ShortcutManager/AddAppDialog';
import { SettingsPanel } from './components/Settings/SettingsPanel';
import { Toast } from './components/Toast/Toast';
import { useTauri } from './hooks/useTauri';
import { useBubble } from './hooks/useBubble';
import { useSettings } from './hooks/useSettings';
import { openSettingsWindow } from './bridge';
import type { WindowMode, AppConfig } from './types';
import './App.css';

function MainWindow() {
  const { groups, loading, addGroup, updateGroup, deleteGroup,
    addAppToGroup, deleteAppFromGroup, reorderGroups,
    launch, loadConfig,
    undo, redo, canUndo, canRedo, lastActionDescription,
  } = useTauri();

  const { snappedEdge, handleMouseDown, handleMouseMove, handleMouseUp, switchToPanel, switchToBall } = useBubble();
  const { settings } = useSettings();

  const [windowMode, setWindowMode] = useState<WindowMode>('ball');
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [activeGroupIdForAdd, setActiveGroupIdForAdd] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const initialLoadDone = useRef(false);

  useEffect(() => {
    if (!initialLoadDone.current) { initialLoadDone.current = true; loadConfig(); }
  }, [loadConfig]);

  useEffect(() => {
    const unlistenSettings = listen('open-settings', () => { openSettingsWindow(); });
    const unlistenMode = listen<string>('window:mode', (event) => {
      setWindowMode(event.payload as WindowMode);
    });
    return () => { unlistenSettings.then(fn => fn()); unlistenMode.then(fn => fn()); };
  }, []);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (addDialogOpen) setAddDialogOpen(false);
        else if (windowMode === 'panel') { switchToBall(); setWindowMode('ball'); }
      }
      if (e.ctrlKey && e.key === 'z' && !e.shiftKey) { e.preventDefault(); if (canUndo) { undo(); showToast('已撤销'); } }
      if ((e.ctrlKey && e.shiftKey && e.key === 'Z') || (e.ctrlKey && e.key === 'y')) { e.preventDefault(); if (canRedo) { redo(); showToast('已重做'); } }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [addDialogOpen, windowMode, canUndo, canRedo, undo, redo, switchToBall]);

  const showToast = useCallback((message: string) => { setToastMessage(message); setTimeout(() => setToastMessage(null), 3000); }, []);

  useEffect(() => { if (lastActionDescription) showToast(`已撤销: ${lastActionDescription}`); }, [lastActionDescription, showToast]);

  const handleBubbleClick = useCallback(async () => {
    if (windowMode === 'ball') { await switchToPanel(); setWindowMode('panel'); }
  }, [windowMode, switchToPanel]);
  const handleClosePanel = useCallback(async () => { await switchToBall(); setWindowMode('ball'); }, [switchToBall]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = groups.findIndex(g => `group-${g.id}` === active.id);
    const newIndex = groups.findIndex(g => `group-${g.id}` === over.id);
    if (oldIndex !== -1 && newIndex !== -1) reorderGroups(oldIndex, newIndex);
  }, [groups, reorderGroups]);

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
    <div className="app-container">
      {windowMode === 'ball' && (
        <Bubble
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={(e) => handleMouseUp(e, handleBubbleClick)}
          opacity={settings?.bubbleOpacity}
          size={settings?.bubbleSize}
        />
      )}
      {windowMode === 'panel' && (
        <PopupPanel
          visible={true}
          onClose={handleClosePanel}
          onUndo={undo} onRedo={redo}
          canUndo={canUndo} canRedo={canRedo}
          snappedEdge={snappedEdge}
        >
          {loading ? (
            <div className="loading-state"><span>加载中...</span></div>
          ) : (
            <div className="groups-container">
              {groups.map(group => (
                <AppGroupComponent
                  key={group.id} group={group}
                  onUpdateGroup={updateGroup} onDeleteGroup={deleteGroup}
                  onLaunchApp={launch}
                  onDeleteApp={(appId) => deleteAppFromGroup(group.id, appId)}
                  onAddApp={(gid) => { setActiveGroupIdForAdd(gid); setAddDialogOpen(true); }}
                />
              ))}
              {groups.length === 0 && (
                <div className="empty-groups">
                  <p>暂无分组</p>
                  <button className="btn btn-primary" onClick={() => addGroup('新分组')}>添加分组</button>
                </div>
              )}
            </div>
          )}
        </PopupPanel>
      )}

      <AddAppDialog
        open={addDialogOpen}
        onClose={() => setAddDialogOpen(false)}
        onSubmit={(name, path, _icon) => { if (activeGroupIdForAdd) addAppToGroup(activeGroupIdForAdd, name, path); }}
      />

      {toastMessage && <Toast message={toastMessage} onUndo={canUndo ? undo : undefined} />}
    </div>
    </DndContext>
  );
}

function SettingsWindow() {
  const { settings, updateSettings } = useSettings();
  const { addGroup, importConfig, loadConfig } = useTauri();
  const initialLoadDone = useRef(false);

  useEffect(() => {
    document.body.style.background = '#f8fafc';
    if (!initialLoadDone.current) { initialLoadDone.current = true; loadConfig(); }
    return () => { document.body.style.background = ''; };
  }, [loadConfig]);

  return (
    <SettingsPanel
      open={true}
      onClose={() => getCurrentWindow().close().catch(() => {})}
      settings={settings}
      onUpdateSettings={updateSettings}
      onImportConfig={(config: AppConfig) => importConfig(config)}
      onAddGroup={addGroup}
    />
  );
}

export default function App() {
  const [isSettings, setIsSettings] = useState(false);

  useEffect(() => {
    try {
      const label = getCurrentWindow().label;
      setIsSettings(label === 'settings');
    } catch {
      setIsSettings(false);
    }
  }, []);

  return isSettings ? <SettingsWindow /> : <MainWindow />;
}
