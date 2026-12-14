"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
} from "react";
import {
  WindowInstance,
  WindowPayload,
  FsEntryClient,
  CLIENT_MAX_FILE_SIZE,
  CLIENT_MAX_QUOTA,
  formatBytes,
} from "@/lib/os-types";

export interface ToastMessage {
  id: string;
  type: "info" | "success" | "error";
  text: string;
}

interface OSContextValue {
  desktopCode: string | null;
  bootPhase: "booting" | "login" | "desktop";
  loginLoading: boolean;
  loginError: string | null;
  theme: "dark" | "light";
  wallpaper: string;
  windows: WindowInstance[];
  activeWindowId: string | null;
  desktopEntries: FsEntryClient[];
  totalUsage: number;
  maxQuota: number;
  fsVersion: number;
  bootTimestamp: number;
  isFullscreen: boolean;
  toasts: ToastMessage[];
  connectDesktop: (code: string) => Promise<boolean>;
  logoutDesktop: () => void;
  openApp: (
    appId: string,
    options?: {
      title?: string;
      defaultWidth?: number;
      defaultHeight?: number;
      payload?: WindowPayload;
    }
  ) => void;
  closeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  toggleMinimizeWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  toggleMaximizeWindow: (id: string) => void;
  updateWindowBounds: (
    id: string,
    bounds: Partial<Pick<WindowInstance, "x" | "y" | "w" | "h">>
  ) => void;
  updateWindowTitle: (id: string, title: string) => void;
  setThemeAndSave: (theme: "dark" | "light") => Promise<void>;
  setWallpaperAndSave: (wallpaper: string) => Promise<void>;
  toggleFullscreen: () => Promise<void>;
  refreshDesktopFiles: () => Promise<void>;
  notifyFsChanged: () => Promise<void>;
  uploadFileToCloud: (
    folder: string,
    file: File | Blob,
    customFileName?: string
  ) => Promise<{ ok: boolean; path?: string; error?: string }>;
  saveTextToCloud: (
    filePath: string,
    content: string
  ) => Promise<{ ok: boolean; error?: string }>;
  readFileTextFromCloud: (
    filePath: string
  ) => Promise<{ ok: boolean; text?: string; error?: string }>;
  readFileBlobFromCloud: (
    filePath: string
  ) => Promise<{ ok: boolean; blob?: Blob; error?: string }>;
  openFileEntry: (entry: FsEntryClient) => void;
  addToast: (text: string, type?: "info" | "success" | "error") => void;
  dismissToast: (id: string) => void;
}

const OSContext = createContext<OSContextValue | null>(null);

const APP_TITLES_MAP: Record<string, { title: string; w: number; h: number }> = {
  explorer: { title: "Dosya Gezgini", w: 820, h: 520 },
  taskmgr: { title: "Görev Yöneticisi", w: 660, h: 460 },
  notepad: { title: "Not Defteri", w: 640, h: 460 },
  "photo-editor": { title: "Fotoğraf Editörü", w: 900, h: 580 },
  "pdf-tool": { title: "PDF Birleştir & Böl", w: 780, h: 540 },
  calculator: { title: "Hesap Makinesi", w: 360, h: 480 },
  "qr-generator": { title: "QR Kod Üretici", w: 540, h: 480 },
  "password-gen": { title: "Parola Üretici", w: 500, h: 470 },
  "json-formatter": { title: "JSON Biçimlendirici", w: 740, h: 500 },
  terminal: { title: "Bulut Terminal", w: 680, h: 440 },
};

export function OSProvider({ children }: { children: React.ReactNode }) {
  const [bootPhase, setBootPhase] = useState<"booting" | "login" | "desktop">("booting");
  const [desktopCode, setDesktopCode] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [wallpaper, setWallpaper] = useState<string>("aurora");
  const [windows, setWindows] = useState<WindowInstance[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  const [desktopEntries, setDesktopEntries] = useState<FsEntryClient[]>([]);
  const [totalUsage, setTotalUsage] = useState<number>(0);
  const [maxQuota, setMaxQuota] = useState<number>(CLIENT_MAX_QUOTA);
  const [fsVersion, setFsVersion] = useState<number>(0);
  const [bootTimestamp, setBootTimestamp] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const zCounterRef = useRef<number>(10);
  const winCounterRef = useRef<number>(1);

  useEffect(() => {
    const t = setTimeout(() => setBootTimestamp(Date.now()), 0);
    return () => clearTimeout(t);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (text: string, type: "info" | "success" | "error" = "info") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  // Fullscreen listener (handles Esc key exit accurately!)
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const connectWithCodeInternal = useCallback(
    async (rawCode: string, isAutoRestore = false): Promise<boolean> => {
      const trimmed = rawCode.trim();
      if (!/^[a-zA-Z0-9]{3,20}$/.test(trimmed)) {
        const msg =
          "Geçersiz masaüstü kodu! Lütfen yalnızca İngilizce harf ve rakamlardan oluşan 3–20 karakterlik bir kod girin.";
        setLoginError(msg);
        return false;
      }

      setLoginLoading(true);
      setLoginError(null);
      try {
        const res = await fetch(
          `/api/fs?code=${encodeURIComponent(trimmed)}&folder=${encodeURIComponent("Masaüstü")}&includeDesktop=1`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setLoginError(data.error || "Masaüstüne bağlanılamadı.");
          if (isAutoRestore) {
            sessionStorage.removeItem("bulutos_code");
            setBootPhase("login");
          }
          return false;
        }

        setDesktopCode(trimmed);
        sessionStorage.setItem("bulutos_code", trimmed);
        setDesktopEntries(data.entries || []);
        if (data.settings) {
          setWallpaper(data.settings.wallpaper || "aurora");
          setTheme(data.settings.theme === "light" ? "light" : "dark");
        }
        setTotalUsage(typeof data.totalUsage === "number" ? data.totalUsage : 0);
        setMaxQuota(typeof data.maxQuota === "number" ? data.maxQuota : CLIENT_MAX_QUOTA);
        setBootPhase("desktop");
        return true;
      } catch {
        setLoginError("Sunucuya bağlanılamadı. Ağ bağlantınızı kontrol edin.");
        if (isAutoRestore) setBootPhase("login");
        return false;
      } finally {
        setLoginLoading(false);
      }
    },
    []
  );

  // Boot splash effect (short splash screen -> login or restored session)
  useEffect(() => {
    const savedCode =
      typeof window !== "undefined" ? sessionStorage.getItem("bulutos_code") : null;
    const timer = setTimeout(() => {
      if (savedCode && /^[a-zA-Z0-9]{3,20}$/.test(savedCode)) {
        connectWithCodeInternal(savedCode, true);
      } else {
        setBootPhase("login");
      }
    }, 1150);
    return () => clearTimeout(timer);
  }, [connectWithCodeInternal]);

  const connectDesktop = useCallback(
    async (code: string) => {
      return connectWithCodeInternal(code, false);
    },
    [connectWithCodeInternal]
  );

  const logoutDesktop = useCallback(() => {
    sessionStorage.removeItem("bulutos_code");
    setDesktopCode(null);
    setWindows([]);
    setActiveWindowId(null);
    setDesktopEntries([]);
    setLoginError(null);
    setBootPhase("login");
  }, []);

  const refreshDesktopFiles = useCallback(async () => {
    if (!desktopCode) return;
    try {
      const res = await fetch(
        `/api/fs?code=${encodeURIComponent(desktopCode)}&folder=${encodeURIComponent("Masaüstü")}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (res.ok && data.ok) {
        setDesktopEntries(data.entries || []);
        if (typeof data.totalUsage === "number") setTotalUsage(data.totalUsage);
      }
    } catch {
      // silent network retry handled by user actions
    }
  }, [desktopCode]);

  const notifyFsChanged = useCallback(async () => {
    setFsVersion((v) => v + 1);
    await refreshDesktopFiles();
  }, [refreshDesktopFiles]);

  const openApp = useCallback(
    (
      appId: string,
      options?: {
        title?: string;
        defaultWidth?: number;
        defaultHeight?: number;
        payload?: WindowPayload;
      }
    ) => {
      const defaults = APP_TITLES_MAP[appId] ?? { title: appId, w: 640, h: 460 };
      const w = options?.defaultWidth ?? defaults.w;
      const h = options?.defaultHeight ?? defaults.h;
      const vw = typeof window !== "undefined" ? window.innerWidth : 1366;
      const vh = typeof window !== "undefined" ? window.innerHeight - 52 : 716;

      const idx = winCounterRef.current++;
      const nextZ = ++zCounterRef.current;

      const offset = ((idx - 1) % 7) * 28;
      const clampedW = Math.min(w, Math.max(320, vw - 40));
      const clampedH = Math.min(h, Math.max(240, vh - 40));
      const x = Math.min(Math.max(24, 90 + offset), Math.max(24, vw - clampedW - 24));
      const y = Math.min(Math.max(20, 48 + offset), Math.max(20, vh - clampedH - 20));

      const id = `w${idx}`;
      const newWin: WindowInstance = {
        id,
        app: appId,
        title: options?.title ?? defaults.title,
        x,
        y,
        w: clampedW,
        h: clampedH,
        z: nextZ,
        minimized: false,
        maximized: false,
        openedAt: Date.now(),
        payload: options?.payload,
      };

      setWindows((prev) => [...prev, newWin]);
      setActiveWindowId(id);
    },
    []
  );

  const closeWindow = useCallback((id: string) => {
    setWindows((prev) => {
      const remaining = prev.filter((w) => w.id !== id);
      const top = remaining
        .filter((w) => !w.minimized)
        .sort((a, b) => b.z - a.z)[0];
      setActiveWindowId(top ? top.id : null);
      return remaining;
    });
  }, []);

  const focusWindow = useCallback((id: string) => {
    const nextZ = ++zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, z: nextZ, minimized: false } : w))
    );
    setActiveWindowId(id);
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    setWindows((prev) => {
      const updated = prev.map((w) =>
        w.id === id ? { ...w, minimized: true } : w
      );
      const top = updated
        .filter((w) => !w.minimized)
        .sort((a, b) => b.z - a.z)[0];
      setActiveWindowId(top ? top.id : null);
      return updated;
    });
  }, []);

  const toggleMinimizeWindow = useCallback(
    (id: string) => {
      setWindows((prev) => {
        const target = prev.find((w) => w.id === id);
        if (!target) return prev;

        if (target.minimized) {
          const nextZ = ++zCounterRef.current;
          setActiveWindowId(id);
          return prev.map((w) =>
            w.id === id ? { ...w, minimized: false, z: nextZ } : w
          );
        }

        // If already frontmost active window, minimize it; otherwise bring to front
        const topVisible = [...prev]
          .filter((w) => !w.minimized)
          .sort((a, b) => b.z - a.z)[0];

        if (topVisible && topVisible.id === id) {
          const updated = prev.map((w) =>
            w.id === id ? { ...w, minimized: true } : w
          );
          const nextTop = updated
            .filter((w) => !w.minimized)
            .sort((a, b) => b.z - a.z)[0];
          setActiveWindowId(nextTop ? nextTop.id : null);
          return updated;
        } else {
          const nextZ = ++zCounterRef.current;
          setActiveWindowId(id);
          return prev.map((w) => (w.id === id ? { ...w, z: nextZ } : w));
        }
      });
    },
    []
  );

  const toggleMaximizeWindow = useCallback((id: string) => {
    const nextZ = ++zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, maximized: !w.maximized, minimized: false, z: nextZ } : w
      )
    );
    setActiveWindowId(id);
  }, []);

  const updateWindowBounds = useCallback(
    (id: string, bounds: Partial<Pick<WindowInstance, "x" | "y" | "w" | "h">>) => {
      setWindows((prev) =>
        prev.map((w) => (w.id === id ? { ...w, ...bounds } : w))
      );
    },
    []
  );

  const updateWindowTitle = useCallback((id: string, title: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, title } : w))
    );
  }, []);

  const setThemeAndSave = useCallback(
    async (nextTheme: "dark" | "light") => {
      setTheme(nextTheme);
      if (!desktopCode) return;
      try {
        const res = await fetch("/api/fs/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: desktopCode, theme: nextTheme }),
        });
        if (!res.ok) throw new Error();
      } catch {
        addToast("Tema ayarı buluta kaydedilirken hata oluştu.", "error");
      }
    },
    [desktopCode, addToast]
  );

  const setWallpaperAndSave = useCallback(
    async (nextWallpaper: string) => {
      setWallpaper(nextWallpaper);
      if (!desktopCode) return;
      try {
        const res = await fetch("/api/fs/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: desktopCode, wallpaper: nextWallpaper }),
        });
        if (!res.ok) throw new Error();
        addToast("Duvar kağıdı uzak ayarlara kaydedildi.", "success");
      } catch {
        addToast("Duvar kağıdı kaydedilemedi.", "error");
      }
    },
    [desktopCode, addToast]
  );

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      addToast("Tarayıcı tam ekran geçişine izin vermedi.", "error");
    }
  }, [addToast]);

  const uploadFileToCloud = useCallback(
    async (
      folder: string,
      file: File | Blob,
      customFileName?: string
    ): Promise<{ ok: boolean; path?: string; error?: string }> => {
      if (!desktopCode) {
        return { ok: false, error: "Aktif masaüstü oturumu yok." };
      }

      const fileName =
        customFileName || (file instanceof File ? file.name : "dosya.bin");

      // Pre-upload client-side size validation (Rule 4 & Module 5: reject BEFORE upload starts)
      if (file.size > CLIENT_MAX_FILE_SIZE) {
        const msg = `"${fileName}" dosyası (${formatBytes(file.size)}) 3 MB dosya boyutu sınırını aşıyor. Yükleme başlatılmadı.`;
        addToast(msg, "error");
        return { ok: false, error: msg };
      }

      if (totalUsage + file.size > maxQuota) {
        const msg = `20 MB masaüstü kotası aşılıyor! Mevcut kullanım: ${formatBytes(totalUsage)}, eklenecek: ${formatBytes(file.size)}. Yükleme başlatılmadı.`;
        addToast(msg, "error");
        return { ok: false, error: msg };
      }

      try {
        const formData = new FormData();
        formData.append("code", desktopCode);
        formData.append("folder", folder);
        formData.append("fileName", fileName);
        formData.append(
          "file",
          file instanceof File ? file : new File([file], fileName, { type: file.type })
        );

        const res = await fetch("/api/fs", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          const errMsg = data.error || "Dosya yüklenemedi.";
          addToast(errMsg, "error");
          return { ok: false, error: errMsg };
        }

        if (typeof data.totalUsage === "number") {
          setTotalUsage(data.totalUsage);
        }
        await notifyFsChanged();
        return { ok: true, path: data.path };
      } catch {
        const errMsg = "Ağ kesintisi: Dosya sunucuya gönderilemedi.";
        addToast(errMsg, "error");
        return { ok: false, error: errMsg };
      }
    },
    [desktopCode, totalUsage, maxQuota, addToast, notifyFsChanged]
  );

  const saveTextToCloud = useCallback(
    async (
      filePath: string,
      content: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!desktopCode) return { ok: false, error: "Oturum bulunamadı." };

      const byteSize = new TextEncoder().encode(content).byteLength;
      if (byteSize > CLIENT_MAX_FILE_SIZE) {
        const msg = "Metin boyutu 3 MB sınırını aşıyor. Kaydedilmedi.";
        addToast(msg, "error");
        return { ok: false, error: msg };
      }
      if (totalUsage + byteSize > maxQuota) {
        const msg = "20 MB masaüstü depolama kotası dolu.";
        addToast(msg, "error");
        return { ok: false, error: msg };
      }

      try {
        const res = await fetch("/api/fs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "writeText",
            code: desktopCode,
            path: filePath,
            content,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          const errMsg = data.error || "Dosya kaydedilemedi.";
          addToast(errMsg, "error");
          return { ok: false, error: errMsg };
        }
        if (typeof data.totalUsage === "number") {
          setTotalUsage(data.totalUsage);
        }
        await notifyFsChanged();
        return { ok: true };
      } catch {
        const errMsg = "Sunucuya erişilemediği için dosya kaydedilemedi.";
        addToast(errMsg, "error");
        return { ok: false, error: errMsg };
      }
    },
    [desktopCode, totalUsage, maxQuota, addToast, notifyFsChanged]
  );

  const readFileTextFromCloud = useCallback(
    async (filePath: string): Promise<{ ok: boolean; text?: string; error?: string }> => {
      if (!desktopCode) return { ok: false, error: "Oturum açık değil." };
      try {
        const res = await fetch(
          `/api/fs/download?code=${encodeURIComponent(desktopCode)}&path=${encodeURIComponent(filePath)}`,
          { cache: "no-store" }
        );
        if (!res.ok) {
          let errText = "Dosya okunamadı.";
          try {
            const j = await res.json();
            if (j.error) errText = j.error;
          } catch {
            // ignore
          }
          return { ok: false, error: errText };
        }
        const text = await res.text();
        return { ok: true, text };
      } catch {
        return { ok: false, error: "Ağ hatası nedeniyle dosya okunamadı." };
      }
    },
    [desktopCode]
  );

  const readFileBlobFromCloud = useCallback(
    async (filePath: string): Promise<{ ok: boolean; blob?: Blob; error?: string }> => {
      if (!desktopCode) return { ok: false, error: "Oturum açık değil." };
      try {
        const res = await fetch(
          `/api/fs/download?code=${encodeURIComponent(desktopCode)}&path=${encodeURIComponent(filePath)}`,
          { cache: "no-store" }
        );
        if (!res.ok) {
          return { ok: false, error: "Dosya indirilemedi." };
        }
        const blob = await res.blob();
        return { ok: true, blob };
      } catch {
        return { ok: false, error: "Ağ hatası nedeniyle dosya okunamadı." };
      }
    },
    [desktopCode]
  );

  const openFileEntry = useCallback(
    (entry: FsEntryClient) => {
      if (entry.type === "folder") {
        openApp("explorer", {
          title: `Dosya Gezgini — ${entry.name}`,
          payload: { initialPath: entry.path },
        });
        return;
      }

      const ext = entry.name.split(".").pop()?.toLowerCase() ?? "";
      if (["png", "jpg", "jpeg", "webp", "gif"].includes(ext)) {
        openApp("photo-editor", {
          title: `Fotoğraf Editörü — ${entry.name}`,
          payload: { filePath: entry.path, fileName: entry.name },
        });
        return;
      }
      if (ext === "pdf") {
        openApp("pdf-tool", {
          title: `PDF Birleştir & Böl — ${entry.name}`,
          payload: { filePath: entry.path, fileName: entry.name },
        });
        return;
      }
      if (ext === "json") {
        openApp("json-formatter", {
          title: `JSON Biçimlendirici — ${entry.name}`,
          payload: { filePath: entry.path, fileName: entry.name },
        });
        return;
      }
      if (["txt", "md", "log", "csv", "js", "ts", "html", "css"].includes(ext)) {
        openApp("notepad", {
          title: `Not Defteri — ${entry.name}`,
          payload: { filePath: entry.path, fileName: entry.name },
        });
        return;
      }

      // Trigger direct download for unsupported binary extensions
      if (desktopCode) {
        const url = `/api/fs/download?code=${encodeURIComponent(desktopCode)}&path=${encodeURIComponent(entry.path)}&download=1`;
        const a = document.createElement("a");
        a.href = url;
        a.download = entry.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    },
    [openApp, desktopCode]
  );

  return (
    <OSContext.Provider
      value={{
        desktopCode,
        bootPhase,
        loginLoading,
        loginError,
        theme,
        wallpaper,
        windows,
        activeWindowId,
        desktopEntries,
        totalUsage,
        maxQuota,
        fsVersion,
        bootTimestamp,
        isFullscreen,
        toasts,
        connectDesktop,
        logoutDesktop,
        openApp,
        closeWindow,
        focusWindow,
        toggleMinimizeWindow,
        minimizeWindow,
        toggleMaximizeWindow,
        updateWindowBounds,
        updateWindowTitle,
        setThemeAndSave,
        setWallpaperAndSave,
        toggleFullscreen,
        refreshDesktopFiles,
        notifyFsChanged,
        uploadFileToCloud,
        saveTextToCloud,
        readFileTextFromCloud,
        readFileBlobFromCloud,
        openFileEntry,
        addToast,
        dismissToast,
      }}
    >
      {children}
    </OSContext.Provider>
  );
}

export function useOS(): OSContextValue {
  const ctx = useContext(OSContext);
  if (!ctx) throw new Error("useOS must be used inside OSProvider");
  return ctx;
}
