"use client";

import React, { useState, useEffect } from "react";
import {
  Activity,
  Cpu,
  Wifi,
  WifiOff,
  Clock,
  Layers,
  XCircle,
  Eye,
} from "lucide-react";
import { formatBytes } from "@/lib/os-types";
import { useOS } from "@/context/OSContext";

interface PerformanceWithMemory extends Performance {
  memory?: {
    usedJSHeapSize: number;
    totalJSHeapSize: number;
    jsHeapSizeLimit: number;
  };
}

const APP_ESTIMATED_LOAD_MB: Record<string, number> = {
  "photo-editor": 48,
  "pdf-tool": 42,
  explorer: 18,
  taskmgr: 14,
  terminal: 16,
  "json-formatter": 15,
  "qr-generator": 14,
  notepad: 12,
  "password-gen": 10,
  calculator: 9,
};

export function TaskManagerApp() {
  const {
    windows,
    activeWindowId,
    bootTimestamp,
    theme,
    focusWindow,
    closeWindow,
  } = useOS();

  const [selectedWinId, setSelectedWinId] = useState<string | null>(null);
  const [uptimeSec, setUptimeSec] = useState<number>(0);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [heapInfo, setHeapInfo] = useState<{
    used: number;
    limit: number;
  } | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    const updateMetrics = () => {
      setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
      setUptimeSec(
        bootTimestamp > 0
          ? Math.max(0, Math.floor((Date.now() - bootTimestamp) / 1000))
          : 0
      );
      const perf = performance as PerformanceWithMemory;
      if (perf && perf.memory) {
        setHeapInfo({
          used: perf.memory.usedJSHeapSize,
          limit: perf.memory.jsHeapSizeLimit,
        });
      } else {
        setHeapInfo(null);
      }
    };

    const initial = setTimeout(updateMetrics, 0);
    const timer = setInterval(updateMetrics, 1000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [bootTimestamp]);

  const isDark = theme === "dark";

  const formatUptime = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(
      s
    ).padStart(2, "0")}`;
  };

  const estimatedWindowSumMb = windows.reduce(
    (acc, w) => acc + (APP_ESTIMATED_LOAD_MB[w.app] ?? 12),
    24 // base OS kernel UI overhead
  );

  return (
    <div className="h-full flex flex-col p-4 gap-3 text-xs select-none">
      {/* Top System Summary Cards (Module 4: Sistem bilgisi + Kaynak göstergesi) */}
      <div className="grid grid-cols-3 gap-2.5 shrink-0">
        <div
          className={`p-3 rounded-xl border ${
            isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-100 border-slate-200"
          }`}
        >
          <div className="flex items-center gap-1.5 opacity-70 mb-1">
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span>Açık Pencere</span>
          </div>
          <div className="text-lg font-bold tabular-nums">{windows.length} Süreç</div>
        </div>

        <div
          className={`p-3 rounded-xl border ${
            isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-100 border-slate-200"
          }`}
        >
          <div className="flex items-center gap-1.5 opacity-70 mb-1">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>Çalışma Süresi</span>
          </div>
          <div className="text-lg font-bold tabular-nums">{formatUptime(uptimeSec)}</div>
        </div>

        <div
          className={`p-3 rounded-xl border ${
            isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-100 border-slate-200"
          }`}
        >
          <div className="flex items-center gap-1.5 opacity-70 mb-1">
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-rose-400" />
            )}
            <span>Ağ Durumu</span>
          </div>
          <div
            className={`text-sm font-bold ${
              isOnline ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {isOnline ? "Çevrimiçi (Bulut Bağlı)" : "Çevrimdışı"}
          </div>
        </div>
      </div>

      {/* Resource / Memory Indicator */}
      <div
        className={`p-3 rounded-xl border shrink-0 ${
          isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-100 border-slate-200"
        }`}
      >
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5 font-semibold">
            <Cpu className="w-3.5 h-3.5 text-purple-400" />
            <span>Kaynak ve Bellek Kullanımı</span>
          </div>
          <span className="font-mono font-semibold">
            {heapInfo
              ? `${formatBytes(heapInfo.used)} / ${formatBytes(heapInfo.limit)}`
              : `Tahmini Yük: ~${estimatedWindowSumMb} MB`}
          </span>
        </div>
        {heapInfo ? (
          <div className="w-full h-2 rounded-full bg-slate-700/40 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-purple-500"
              style={{
                width: `${Math.min(
                  100,
                  Math.max(4, Math.round((heapInfo.used / heapInfo.limit) * 100))
                )}%`,
              }}
            />
          </div>
        ) : (
          <div className="text-[11px] opacity-75">
            Tarayıcınız doğrudan JS bellek API&apos;si (`performance.memory`) bilgisi paylaşmıyor;
            bunun yerine pencere başına tahmini sistem yükü (~{estimatedWindowSumMb} MB) gösterilmektedir.
          </div>
        )}
      </div>

      {/* Process / Open Windows Table */}
      <div
        className={`flex-1 min-h-0 rounded-xl border overflow-y-auto ${
          isDark ? "border-white/10 bg-slate-950/40" : "border-slate-200 bg-white"
        }`}
      >
        <table className="w-full text-left border-collapse">
          <thead>
            <tr
              className={`border-b text-[11px] opacity-65 ${
                isDark ? "border-white/10" : "border-slate-200"
              }`}
            >
              <th className="py-2 px-3 font-semibold">PID</th>
              <th className="py-2 px-2 font-semibold">Uygulama / Pencere Başlığı</th>
              <th className="py-2 px-2 font-semibold">Durum</th>
              <th className="py-2 px-2 font-semibold">Tahmini Yük</th>
              <th className="py-2 px-3 font-semibold text-right">İşlem</th>
            </tr>
          </thead>
          <tbody>
            {windows.map((w) => {
              const isSelected = selectedWinId === w.id;
              const estMb = APP_ESTIMATED_LOAD_MB[w.app] ?? 12;
              return (
                <tr
                  key={w.id}
                  onClick={() => setSelectedWinId(w.id)}
                  className={`border-b transition cursor-pointer ${
                    isDark ? "border-white/5" : "border-slate-100"
                  } ${
                    isSelected
                      ? isDark
                        ? "bg-sky-500/20"
                        : "bg-sky-100"
                      : isDark
                      ? "hover:bg-white/5"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <td className="py-2 px-3 font-mono opacity-75">{w.id}</td>
                  <td className="py-2 px-2 font-medium truncate max-w-[200px]">
                    {w.title}
                  </td>
                  <td className="py-2 px-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        w.minimized
                          ? "bg-amber-500/15 text-amber-400"
                          : activeWindowId === w.id
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-sky-500/15 text-sky-400"
                      }`}
                    >
                      <Activity className="w-2.5 h-2.5" />
                      {w.minimized
                        ? "Küçültüldü"
                        : activeWindowId === w.id
                        ? "Etkin"
                        : "Çalışıyor"}
                    </span>
                  </td>
                  <td className="py-2 px-2 font-mono opacity-80">~{estMb} MB</td>
                  <td
                    className="py-2 px-3 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => focusWindow(w.id)}
                        title="Öne Getir"
                        className="p-1 rounded hover:bg-sky-500/20 text-sky-400 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          closeWindow(w.id);
                          if (selectedWinId === w.id) setSelectedWinId(null);
                        }}
                        title="Görevi Sonlandır"
                        className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500 text-rose-400 hover:text-white font-semibold transition cursor-pointer inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3 h-3" />
                        <span>Sonlandır</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Bottom End Task Bar */}
      <div className="flex items-center justify-between shrink-0 pt-1">
        <span className="text-[11px] opacity-65">
          Bir pencere seçip &quot;Görevi Sonlandır&quot; ile anında kapatabilirsiniz.
        </span>
        <button
          type="button"
          disabled={!selectedWinId}
          onClick={() => {
            if (selectedWinId) {
              closeWindow(selectedWinId);
              setSelectedWinId(null);
            }
          }}
          className="px-3.5 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 disabled:opacity-40 text-white font-semibold transition cursor-pointer"
        >
          Seçili Görevi Sonlandır
        </button>
      </div>
    </div>
  );
}
