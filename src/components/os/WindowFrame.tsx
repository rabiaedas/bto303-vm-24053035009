"use client";

import React, { useRef } from "react";
import { Minus, Square, Copy, X } from "lucide-react";
import { WindowInstance, AppDefinition } from "@/lib/os-types";
import { useOS } from "@/context/OSContext";
import { AppIcon } from "./AppIcon";

const TASKBAR_HEIGHT = 52;
const MIN_WIDTH = 320;
const MIN_HEIGHT = 220;

type ResizeDirection = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

export function WindowFrame({
  win,
  appDef,
  children,
}: {
  win: WindowInstance;
  appDef?: AppDefinition;
  children: React.ReactNode;
}) {
  const {
    activeWindowId,
    theme,
    focusWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximizeWindow,
    updateWindowBounds,
  } = useOS();

  const isActive = activeWindowId === win.id;
  const isDark = theme === "dark";

  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    w: number;
    h: number;
  } | null>(null);

  const resizeStateRef = useRef<{
    dir: ResizeDirection;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const handleTitlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Ignore button clicks in titlebar
    if ((e.target as HTMLElement).closest("button")) return;
    focusWindow(win.id);
    if (win.maximized) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
      w: win.w,
      h: win.h,
    };
  };

  const handleTitlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight - TASKBAR_HEIGHT;

    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;

    // Prevent window from leaving viewport bounds (Module 1: "ekranın dışına taşmaz")
    const maxX = Math.max(0, vw - st.w);
    const maxY = Math.max(0, vh - st.h);

    const nextX = Math.min(Math.max(0, st.origX + dx), maxX);
    const nextY = Math.min(Math.max(0, st.origY + dy), maxY);

    updateWindowBounds(win.id, { x: nextX, y: nextY });
  };

  const handleTitlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current) {
      dragStateRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    focusWindow(win.id);
    if (win.maximized) return;
    const dir = (e.currentTarget.dataset.dir || "se") as ResizeDirection;

    e.currentTarget.setPointerCapture(e.pointerId);
    resizeStateRef.current = {
      dir,
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
      origW: win.w,
      origH: win.h,
    };
  };

  const handleResizeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = resizeStateRef.current;
    if (!st) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight - TASKBAR_HEIGHT;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;

    let nextX = st.origX;
    let nextY = st.origY;
    let nextW = st.origW;
    let nextH = st.origH;

    if (st.dir.includes("e")) {
      nextW = Math.min(Math.max(MIN_WIDTH, st.origW + dx), vw - st.origX);
    }
    if (st.dir.includes("s")) {
      nextH = Math.min(Math.max(MIN_HEIGHT, st.origH + dy), vh - st.origY);
    }
    if (st.dir.includes("w")) {
      const possibleX = Math.max(0, Math.min(st.origX + dx, st.origX + st.origW - MIN_WIDTH));
      nextW = st.origW + (st.origX - possibleX);
      nextX = possibleX;
    }
    if (st.dir.includes("n")) {
      const possibleY = Math.max(0, Math.min(st.origY + dy, st.origY + st.origH - MIN_HEIGHT));
      nextH = st.origH + (st.origY - possibleY);
      nextY = possibleY;
    }

    updateWindowBounds(win.id, { x: nextX, y: nextY, w: nextW, h: nextH });
  };

  const handleResizeUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (resizeStateRef.current) {
      resizeStateRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const frameStyle: React.CSSProperties = win.maximized
    ? {
        left: 0,
        top: 0,
        width: "100vw",
        height: `calc(100vh - ${TASKBAR_HEIGHT}px)`,
        zIndex: win.z,
        display: win.minimized ? "none" : "flex",
      }
    : {
        left: win.x,
        top: win.y,
        width: win.w,
        height: win.h,
        zIndex: win.z,
        display: win.minimized ? "none" : "flex",
      };

  return (
    <div
      data-window-id={win.id}
      onPointerDown={() => {
        if (!isActive) focusWindow(win.id);
      }}
      style={frameStyle}
      className={`fixed flex-col overflow-hidden transition-shadow ${
        win.maximized ? "rounded-none" : "rounded-2xl"
      } ${
        isDark
          ? isActive
            ? "bg-slate-900/95 text-slate-100 border border-sky-400/40 shadow-2xl shadow-black/70"
            : "bg-slate-900/85 text-slate-300 border border-white/10 shadow-xl shadow-black/40"
          : isActive
          ? "bg-white/95 text-slate-900 border border-sky-500/45 shadow-2xl shadow-slate-900/25"
          : "bg-slate-50/90 text-slate-700 border border-slate-300/80 shadow-xl shadow-slate-900/15"
      } backdrop-blur-xl`}
    >
      {/* Title Bar */}
      <div
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={handleTitlePointerUp}
        onDoubleClick={() => toggleMaximizeWindow(win.id)}
        className={`flex items-center justify-between h-10 px-3.5 select-none shrink-0 cursor-grab active:cursor-grabbing border-b ${
          isDark
            ? isActive
              ? "bg-slate-800/90 border-white/10"
              : "bg-slate-900/70 border-white/5"
            : isActive
            ? "bg-slate-100/95 border-slate-200"
            : "bg-slate-200/70 border-slate-200"
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`flex items-center justify-center w-6 h-6 rounded-lg text-white shrink-0 ${
              appDef?.accentColor || "bg-sky-500"
            }`}
          >
            <AppIcon iconName={appDef?.iconName || win.app} className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-semibold truncate">{win.title}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-2">
          <button
            type="button"
            aria-label="Küçült"
            title="Küçült"
            onClick={(e) => {
              e.stopPropagation();
              minimizeWindow(win.id);
            }}
            className={`w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
              isDark
                ? "hover:bg-white/10 text-slate-300"
                : "hover:bg-slate-300/70 text-slate-700"
            }`}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label={win.maximized ? "Önceki Boyut" : "Büyüt"}
            title={win.maximized ? "Önceki Boyut" : "Tam Masaüstü Büyüt"}
            onClick={(e) => {
              e.stopPropagation();
              toggleMaximizeWindow(win.id);
            }}
            className={`w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
              isDark
                ? "hover:bg-white/10 text-slate-300"
                : "hover:bg-slate-300/70 text-slate-700"
            }`}
          >
            {win.maximized ? (
              <Copy className="w-3 h-3" />
            ) : (
              <Square className="w-3 h-3" />
            )}
          </button>
          <button
            type="button"
            aria-label="Kapat"
            title="Kapat"
            onClick={(e) => {
              e.stopPropagation();
              closeWindow(win.id);
            }}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-rose-500 hover:text-white text-rose-400 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Window Content */}
      <div className="flex-1 min-h-0 overflow-auto relative">{children}</div>

      {/* 8-Direction Resize Handles when not maximized */}
      {!win.maximized && (
        <>
          <div
            data-dir="e"
            onPointerDown={handleResizePointerDown}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeUp}
            className="absolute top-2 bottom-2 right-0 w-1.5 cursor-ew-resize z-20"
          />
          <div
            data-dir="w"
            onPointerDown={handleResizePointerDown}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeUp}
            className="absolute top-2 bottom-2 left-0 w-1.5 cursor-ew-resize z-20"
          />
          <div
            data-dir="s"
            onPointerDown={handleResizePointerDown}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeUp}
            className="absolute bottom-0 left-2 right-2 h-1.5 cursor-ns-resize z-20"
          />
          <div
            data-dir="n"
            onPointerDown={handleResizePointerDown}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeUp}
            className="absolute top-0 left-2 right-2 h-1.5 cursor-ns-resize z-20"
          />
          <div
            data-dir="se"
            onPointerDown={handleResizePointerDown}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeUp}
            className="absolute bottom-0 right-0 w-3.5 h-3.5 cursor-nwse-resize z-30"
          />
          <div
            data-dir="sw"
            onPointerDown={handleResizePointerDown}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeUp}
            className="absolute bottom-0 left-0 w-3.5 h-3.5 cursor-nesw-resize z-30"
          />
          <div
            data-dir="ne"
            onPointerDown={handleResizePointerDown}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeUp}
            className="absolute top-0 right-0 w-3.5 h-3.5 cursor-nesw-resize z-30"
          />
          <div
            data-dir="nw"
            onPointerDown={handleResizePointerDown}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeUp}
            className="absolute top-0 left-0 w-3.5 h-3.5 cursor-nwse-resize z-30"
          />
        </>
      )}
    </div>
  );
}
