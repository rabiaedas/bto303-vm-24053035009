"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Cloud,
  Maximize2,
  Minimize2,
  Sun,
  Moon,
  LogOut,
  Palette,
  Search,
  HardDrive,
} from "lucide-react";
import { AppDefinition, WALLPAPERS, formatBytes } from "@/lib/os-types";
import { useOS } from "@/context/OSContext";
import { AppIcon } from "./AppIcon";

export function Taskbar({ apps }: { apps: AppDefinition[] }) {
  const {
    desktopCode,
    theme,
    wallpaper,
    windows,
    activeWindowId,
    totalUsage,
    maxQuota,
    isFullscreen,
    openApp,
    toggleMinimizeWindow,
    setThemeAndSave,
    setWallpaperAndSave,
    toggleFullscreen,
    logoutDesktop,
  } = useOS();

  const [startOpen, setStartOpen] = useState(false);
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [now, setNow] = useState<Date | null>(null);

  const startMenuRef = useRef<HTMLDivElement>(null);
  const startBtnRef = useRef<HTMLButtonElement>(null);
  const wpMenuRef = useRef<HTMLDivElement>(null);
  const wpBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const initial = setTimeout(() => setNow(new Date()), 0);
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, []);

  // Outside click closes Start Menu and Wallpaper Picker (Module 2)
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        startOpen &&
        startMenuRef.current &&
        !startMenuRef.current.contains(target) &&
        startBtnRef.current &&
        !startBtnRef.current.contains(target)
      ) {
        setStartOpen(false);
      }
      if (
        wallpaperOpen &&
        wpMenuRef.current &&
        !wpMenuRef.current.contains(target) &&
        wpBtnRef.current &&
        !wpBtnRef.current.contains(target)
      ) {
        setWallpaperOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [startOpen, wallpaperOpen]);

  const isDark = theme === "dark";

  const filteredApps = apps.filter(
    (a) =>
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const timeStr = now
    ? now.toLocaleTimeString("tr-TR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "--:--:--";
  const dateStr = now
    ? now.toLocaleDateString("tr-TR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "--.--.----";

  const quotaPercent = Math.min(100, Math.round((totalUsage / maxQuota) * 100));

  return (
    <>
      {/* Start Menu Popup */}
      {startOpen && (
        <div
          ref={startMenuRef}
          className={`fixed bottom-14 left-3 w-[430px] max-w-[calc(100vw-24px)] rounded-2xl border shadow-2xl backdrop-blur-2xl z-[9999] overflow-hidden select-none ${
            isDark
              ? "bg-slate-900/95 border-white/15 text-slate-100"
              : "bg-white/95 border-slate-300 text-slate-900"
          }`}
        >
          {/* Header & Search */}
          <div
            className={`p-4 border-b ${
              isDark ? "border-white/10" : "border-slate-200"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 via-sky-500 to-indigo-600 flex items-center justify-center text-white shadow">
                  <Cloud className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">BulutOS Başlat Menüsü</div>
                  <div className="text-[11px] opacity-70">
                    Uzak Masaüstü: <span className="font-mono font-semibold">{desktopCode}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStartOpen(false);
                  logoutDesktop();
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 text-xs font-medium transition cursor-pointer"
                title="Oturumu Kapat / Kod Değiştir"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Çıkış</span>
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Uygulama ara..."
                className={`w-full pl-8 pr-3 py-1.5 rounded-xl text-xs border focus:outline-none ${
                  isDark
                    ? "bg-slate-950/70 border-white/10 focus:border-sky-400 text-white"
                    : "bg-slate-100 border-slate-300 focus:border-sky-500 text-slate-900"
                }`}
              />
            </div>
          </div>

          {/* Apps Grid */}
          <div className="p-3 max-h-[340px] overflow-y-auto grid grid-cols-2 gap-1.5">
            {filteredApps.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => {
                  openApp(app.id, {
                    title: app.title,
                    defaultWidth: app.defaultWidth,
                    defaultHeight: app.defaultHeight,
                  });
                  setStartOpen(false);
                  setSearchQuery("");
                }}
                className={`flex items-center gap-2.5 p-2.5 rounded-xl text-left transition cursor-pointer ${
                  isDark ? "hover:bg-white/10" : "hover:bg-slate-200/70"
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm ${app.accentColor}`}
                >
                  <AppIcon iconName={app.iconName} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{app.title}</div>
                  <div className="text-[10px] opacity-65 truncate">
                    {app.isHeavy ? `${app.category} • Ağır İş` : app.category}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Footer Quota & Quick Settings */}
          <div
            className={`px-4 py-3 border-t flex items-center justify-between text-xs ${
              isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-100/80 border-slate-200"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <HardDrive className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <div className="truncate">
                <span className="font-medium">{formatBytes(totalUsage)}</span>
                <span className="opacity-60"> / 20 MB ({quotaPercent}%)</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setThemeAndSave(isDark ? "light" : "dark")}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1 cursor-pointer ${
                  isDark
                    ? "border-white/15 hover:bg-white/10"
                    : "border-slate-300 hover:bg-slate-200"
                }`}
              >
                {isDark ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
                <span>{isDark ? "Açık Tema" : "Koyu Tema"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleFullscreen();
                  setStartOpen(false);
                }}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1 cursor-pointer ${
                  isDark
                    ? "border-white/15 hover:bg-white/10"
                    : "border-slate-300 hover:bg-slate-200"
                }`}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3 h-3" />
                ) : (
                  <Maximize2 className="w-3 h-3" />
                )}
                <span>{isFullscreen ? "Pencere" : "Tam Ekran"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wallpaper Picker Popup */}
      {wallpaperOpen && (
        <div
          ref={wpMenuRef}
          className={`fixed bottom-14 right-3 w-72 rounded-2xl border shadow-2xl backdrop-blur-2xl z-[9999] p-3.5 select-none ${
            isDark
              ? "bg-slate-900/95 border-white/15 text-slate-100"
              : "bg-white/95 border-slate-300 text-slate-900"
          }`}
        >
          <div className="text-xs font-bold mb-2.5">Duvar Kağıdı Seçimi</div>
          <div className="grid grid-cols-2 gap-2">
            {WALLPAPERS.map((wp) => {
              const active = wallpaper === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => {
                    setWallpaperAndSave(wp.id);
                    setWallpaperOpen(false);
                  }}
                  className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                    active
                      ? "border-sky-400 ring-2 ring-sky-400/30"
                      : isDark
                      ? "border-white/10 hover:border-white/25"
                      : "border-slate-300 hover:border-slate-400"
                  }`}
                >
                  <div
                    className="w-full h-12 rounded-lg mb-1.5"
                    style={{ background: wp.previewGradient }}
                  />
                  <div className="text-[11px] font-medium truncate">{wp.name}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Taskbar */}
      <div
        className={`fixed bottom-0 left-0 right-0 h-[52px] px-3 flex items-center justify-between gap-2 border-t backdrop-blur-2xl z-[9990] select-none ${
          isDark
            ? "bg-slate-950/85 border-white/15 text-slate-100"
            : "bg-white/85 border-slate-300/90 text-slate-900"
        }`}
      >
        {/* Left: Start Button + Running Windows */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            ref={startBtnRef}
            type="button"
            onClick={() => {
              setStartOpen((v) => !v);
              setWallpaperOpen(false);
            }}
            className={`flex items-center gap-2 px-3.5 h-9 rounded-xl font-semibold text-xs transition shrink-0 cursor-pointer ${
              startOpen
                ? "bg-sky-500 text-white shadow-lg shadow-sky-500/30"
                : isDark
                ? "bg-white/10 hover:bg-white/20 text-white"
                : "bg-slate-900 hover:bg-slate-800 text-white"
            }`}
          >
            <Cloud className="w-4 h-4" />
            <span>Başlat</span>
          </button>

          <div className="h-5 w-px bg-current opacity-15 mx-0.5 shrink-0" />

          {/* Open Windows List (Module 2: button per open window) */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
            {windows.map((w) => {
              const appDef = apps.find((a) => a.id === w.app);
              const isFocused = activeWindowId === w.id && !w.minimized;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => toggleMinimizeWindow(w.id)}
                  title={w.title}
                  className={`flex items-center gap-2 px-3 h-9 rounded-xl text-xs font-medium max-w-[190px] shrink-0 border transition cursor-pointer ${
                    isFocused
                      ? isDark
                        ? "bg-sky-500/25 border-sky-400/50 text-white"
                        : "bg-sky-500/15 border-sky-500/45 text-sky-950"
                      : w.minimized
                      ? isDark
                        ? "bg-white/5 border-white/5 text-slate-400 hover:bg-white/10"
                        : "bg-slate-200/50 border-slate-300/60 text-slate-500 hover:bg-slate-200"
                      : isDark
                      ? "bg-white/10 border-white/10 text-slate-200 hover:bg-white/15"
                      : "bg-slate-200/80 border-slate-300 text-slate-800 hover:bg-slate-300/70"
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center text-white shrink-0 ${
                      appDef?.accentColor || "bg-sky-500"
                    }`}
                  >
                    <AppIcon iconName={appDef?.iconName || w.app} className="w-3 h-3" />
                  </span>
                  <span className="truncate">{w.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Tray Controls (Wallpaper, Theme, Fullscreen, Live Clock & Date) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            ref={wpBtnRef}
            type="button"
            onClick={() => {
              setWallpaperOpen((v) => !v);
              setStartOpen(false);
            }}
            title="Duvar Kağıdını Değiştir"
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
              isDark ? "hover:bg-white/10" : "hover:bg-slate-200"
            }`}
          >
            <Palette className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setThemeAndSave(isDark ? "light" : "dark")}
            title={isDark ? "Açık Temaya Geç" : "Koyu Temaya Geç"}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
              isDark ? "hover:bg-white/10" : "hover:bg-slate-200"
            }`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            data-testid="fullscreen-toggle"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Tam Ekrandan Çık (Esc)" : "Tam Ekrana Geç"}
            className={`flex items-center gap-1.5 px-2.5 h-9 rounded-xl text-xs font-medium border transition cursor-pointer ${
              isFullscreen
                ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                : isDark
                ? "bg-white/10 border-white/10 hover:bg-white/15"
                : "bg-slate-200/80 border-slate-300 hover:bg-slate-300/80"
            }`}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tam Ekrandan Çık</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tam Ekran</span>
              </>
            )}
          </button>

          <div
            className={`px-2.5 py-1 rounded-xl text-right leading-tight ${
              isDark ? "bg-white/5" : "bg-slate-200/60"
            }`}
          >
            <div className="text-xs font-semibold tabular-nums">{timeStr}</div>
            <div className="text-[10px] opacity-70 tabular-nums">{dateStr}</div>
          </div>
        </div>
      </div>
    </>
  );
}
