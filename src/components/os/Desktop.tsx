"use client";

import React, { useState, useEffect } from "react";
import {
  FolderPlus,
  RefreshCw,
  Palette,
  Sun,
  Moon,
  Activity,
  FolderOpen,
  Maximize2,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
} from "lucide-react";
import { AppDefinition, WALLPAPERS } from "@/lib/os-types";
import { useOS } from "@/context/OSContext";
import { AppIcon, FileEntryIcon } from "./AppIcon";
import { WindowFrame } from "./WindowFrame";
import { Taskbar } from "./Taskbar";

export function Desktop({ apps }: { apps: AppDefinition[] }) {
  const {
    desktopCode,
    theme,
    wallpaper,
    windows,
    desktopEntries,
    toasts,
    openApp,
    openFileEntry,
    setWallpaperAndSave,
    setThemeAndSave,
    refreshDesktopFiles,
    notifyFsChanged,
    toggleFullscreen,
    uploadFileToCloud,
    addToast,
    dismissToast,
  } = useOS();

  const [selectedTile, setSelectedTile] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(
    null
  );
  const [newFolderModal, setNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    window.addEventListener("click", closeMenu);
    return () => window.removeEventListener("click", closeMenu);
  }, []);

  const currentWp =
    WALLPAPERS.find((w) => w.id === wallpaper) || WALLPAPERS[0];
  const isDark = theme === "dark";

  const desktopApps = apps.filter((a) => a.showOnDesktop !== false);

  const handleContextMenu = (e: React.MouseEvent) => {
    // Only trigger on desktop layer, not inside windows
    if ((e.target as HTMLElement).closest("[data-window-id]")) return;
    e.preventDefault();
    const menuW = 230;
    const menuH = 260;
    const x = Math.min(e.clientX, window.innerWidth - menuW - 12);
    const y = Math.min(e.clientY, window.innerHeight - 52 - menuH - 12);
    setContextMenu({ x: Math.max(8, x), y: Math.max(8, y) });
  };

  const handleCycleWallpaper = () => {
    const idx = WALLPAPERS.findIndex((w) => w.id === wallpaper);
    const next = WALLPAPERS[(idx + 1) % WALLPAPERS.length];
    setWallpaperAndSave(next.id);
    setContextMenu(null);
  };

  const handleCreateDesktopFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed || !desktopCode) return;

    try {
      const res = await fetch("/api/fs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "mkdir",
          code: desktopCode,
          path: `Masaüstü/${trimmed}`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        addToast(data.error || "Klasör oluşturulamadı.", "error");
        return;
      }
      addToast(`"${trimmed}" klasörü Masaüstünde oluşturuldu.`, "success");
      setNewFolderName("");
      setNewFolderModal(false);
      await notifyFsChanged();
    } catch {
      addToast("Sunucu bağlantı hatası.", "error");
    }
  };

  const handleDropOnDesktop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length === 0) return;

    for (const file of files) {
      const res = await uploadFileToCloud("Masaüstü", file);
      if (res.ok) {
        addToast(`"${file.name}" Masaüstüne yüklendi.`, "success");
      }
    }
  };

  return (
    <div
      onContextMenu={handleContextMenu}
      onClick={() => setSelectedTile(null)}
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDragOver) setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDropOnDesktop}
      style={{ background: currentWp.cssBackground }}
      className="fixed inset-0 overflow-hidden select-none"
    >
      {/* Drag & Drop upload indicator on desktop */}
      {isDragOver && (
        <div className="fixed inset-4 bottom-16 z-30 rounded-3xl border-2 border-dashed border-sky-400 bg-sky-500/15 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <div className="px-6 py-4 rounded-2xl bg-slate-900/90 text-white text-sm font-semibold shadow-2xl">
            Dosyaları Masaüstü klasörüne yüklemek için bırakın (Maks. 3 MB)
          </div>
        </div>
      )}

      {/* Desktop Icons Grid (Top-to-bottom, wraps columns cleanly for 1280x720 to 1920x1080) */}
      <div
        className="p-4 h-[calc(100vh-52px)] flex flex-col flex-wrap content-start gap-2"
      >
        {/* Registered Applications */}
        {desktopApps.map((app) => {
          const tileKey = `app:${app.id}`;
          const isSelected = selectedTile === tileKey;
          return (
            <button
              key={tileKey}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedTile(tileKey);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                openApp(app.id, {
                  title: app.title,
                  defaultWidth: app.defaultWidth,
                  defaultHeight: app.defaultHeight,
                });
                setSelectedTile(null);
              }}
              title={`${app.title} — Çift tıklayarak açın`}
              className={`w-[92px] py-2.5 px-1.5 rounded-2xl flex flex-col items-center gap-1.5 transition cursor-pointer group ${
                isSelected
                  ? "bg-sky-500/30 ring-1 ring-sky-300/70 backdrop-blur-sm"
                  : "hover:bg-white/10"
              }`}
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition ${app.accentColor}`}
              >
                <AppIcon iconName={app.iconName} className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-medium text-white text-center leading-tight line-clamp-2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                {app.title}
              </span>
            </button>
          );
        })}

        {/* Cloud Files & Folders inside Masaüstü/ (Module 5: Masaüstünde dosyalar) */}
        {desktopEntries.map((entry) => {
          const tileKey = `file:${entry.path}`;
          const isSelected = selectedTile === tileKey;
          return (
            <button
              key={tileKey}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedTile(tileKey);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                openFileEntry(entry);
                setSelectedTile(null);
              }}
              title={`${entry.name} — Çift tıklayarak açın`}
              className={`w-[92px] py-2.5 px-1.5 rounded-2xl flex flex-col items-center gap-1.5 transition cursor-pointer group ${
                isSelected
                  ? "bg-emerald-500/30 ring-1 ring-emerald-300/70 backdrop-blur-sm"
                  : "hover:bg-white/10"
              }`}
            >
              <div className="w-11 h-11 rounded-2xl bg-slate-900/70 border border-white/15 backdrop-blur-md flex items-center justify-center shadow-lg group-hover:scale-105 transition">
                <FileEntryIcon name={entry.name} type={entry.type} className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-medium text-white text-center leading-tight line-clamp-2 break-all drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                {entry.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Windows Layer */}
      {windows.map((win) => {
        const appDef = apps.find((a) => a.id === win.app);
        if (!appDef) return null;
        const Comp = appDef.component;
        return (
          <WindowFrame key={win.id} win={win} appDef={appDef}>
            <Comp windowId={win.id} payload={win.payload} />
          </WindowFrame>
        );
      })}

      {/* Right-Click Context Menu (Module 2: Bağlam menüsü) */}
      {contextMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className={`fixed w-56 rounded-2xl border shadow-2xl backdrop-blur-2xl py-1.5 z-[9995] text-xs ${
            isDark
              ? "bg-slate-900/95 border-white/15 text-slate-100"
              : "bg-white/95 border-slate-300 text-slate-900"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setContextMenu(null);
              setNewFolderModal(true);
            }}
            className={`w-full px-3.5 py-2 flex items-center gap-2.5 text-left transition cursor-pointer ${
              isDark ? "hover:bg-white/10" : "hover:bg-slate-200/70"
            }`}
          >
            <FolderPlus className="w-4 h-4 text-amber-400" />
            <span>Yeni Klasör Oluştur</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setContextMenu(null);
              openApp("explorer", {
                title: "Dosya Gezgini",
                payload: { initialPath: "Masaüstü" },
              });
            }}
            className={`w-full px-3.5 py-2 flex items-center gap-2.5 text-left transition cursor-pointer ${
              isDark ? "hover:bg-white/10" : "hover:bg-slate-200/70"
            }`}
          >
            <FolderOpen className="w-4 h-4 text-sky-400" />
            <span>Dosya Gezginini Aç</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setContextMenu(null);
              refreshDesktopFiles();
              addToast("Masaüstü yenilendi.", "info");
            }}
            className={`w-full px-3.5 py-2 flex items-center gap-2.5 text-left transition cursor-pointer ${
              isDark ? "hover:bg-white/10" : "hover:bg-slate-200/70"
            }`}
          >
            <RefreshCw className="w-4 h-4 text-emerald-400" />
            <span>Masaüstünü Yenile</span>
          </button>

          <div
            className={`my-1 h-px ${isDark ? "bg-white/10" : "bg-slate-200"}`}
          />

          <button
            type="button"
            onClick={handleCycleWallpaper}
            className={`w-full px-3.5 py-2 flex items-center gap-2.5 text-left transition cursor-pointer ${
              isDark ? "hover:bg-white/10" : "hover:bg-slate-200/70"
            }`}
          >
            <Palette className="w-4 h-4 text-purple-400" />
            <span>Sonraki Duvar Kağıdı</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setContextMenu(null);
              setThemeAndSave(isDark ? "light" : "dark");
            }}
            className={`w-full px-3.5 py-2 flex items-center gap-2.5 text-left transition cursor-pointer ${
              isDark ? "hover:bg-white/10" : "hover:bg-slate-200/70"
            }`}
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-300" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-500" />
            )}
            <span>{isDark ? "Açık Temaya Geç" : "Koyu Temaya Geç"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setContextMenu(null);
              toggleFullscreen();
            }}
            className={`w-full px-3.5 py-2 flex items-center gap-2.5 text-left transition cursor-pointer ${
              isDark ? "hover:bg-white/10" : "hover:bg-slate-200/70"
            }`}
          >
            <Maximize2 className="w-4 h-4 text-teal-400" />
            <span>Tam Ekran Değiştir</span>
          </button>

          <div
            className={`my-1 h-px ${isDark ? "bg-white/10" : "bg-slate-200"}`}
          />

          <button
            type="button"
            onClick={() => {
              setContextMenu(null);
              openApp("taskmgr", { title: "Görev Yöneticisi" });
            }}
            className={`w-full px-3.5 py-2 flex items-center gap-2.5 text-left transition cursor-pointer ${
              isDark ? "hover:bg-white/10" : "hover:bg-slate-200/70"
            }`}
          >
            <Activity className="w-4 h-4 text-rose-400" />
            <span>Görev Yöneticisi</span>
          </button>
        </div>
      )}

      {/* New Desktop Folder Modal */}
      {newFolderModal && (
        <div
          onClick={() => setNewFolderModal(false)}
          className="fixed inset-0 z-[9996] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateDesktopFolder}
            className={`w-full max-w-sm rounded-2xl border p-5 shadow-2xl ${
              isDark
                ? "bg-slate-900 border-white/15 text-white"
                : "bg-white border-slate-300 text-slate-900"
            }`}
          >
            <h3 className="text-sm font-bold mb-3">Masaüstünde Yeni Klasör</h3>
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Klasör adı..."
              autoFocus
              className={`w-full px-3.5 py-2 rounded-xl text-xs border mb-4 focus:outline-none ${
                isDark
                  ? "bg-slate-950 border-white/15 text-white focus:border-sky-400"
                  : "bg-slate-100 border-slate-300 text-slate-900 focus:border-sky-500"
              }`}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewFolderModal(false)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-medium opacity-75 hover:opacity-100 cursor-pointer"
              >
                İptal
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold cursor-pointer"
              >
                Oluştur
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Toast Notifications */}
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-2xl border shadow-xl backdrop-blur-xl text-xs ${
              t.type === "error"
                ? "bg-rose-950/90 border-rose-500/40 text-rose-100"
                : t.type === "success"
                ? "bg-emerald-950/90 border-emerald-500/40 text-emerald-100"
                : "bg-slate-900/90 border-white/15 text-slate-100"
            }`}
          >
            {t.type === "error" ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            ) : t.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            )}
            <span className="flex-1 leading-relaxed">{t.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="opacity-60 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Fixed Bottom Taskbar */}
      <Taskbar apps={apps} />
    </div>
  );
}
